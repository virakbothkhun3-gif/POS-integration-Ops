import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MerchantCatalogRow } from './merchantPdfParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveExistingPath(candidates: string[]): string {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

// Read Firebase project ID from firebase-applet-config.json
const FIREBASE_CONFIG_PATH = resolveExistingPath([
  path.resolve(__dirname, '..', 'firebase-applet-config.json'),
  path.resolve(process.cwd(), 'firebase-applet-config.json'),
]);
let FIREBASE_PROJECT_ID = '';
try {
  const parsed = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8')) as {
    projectId?: string;
  };
  FIREBASE_PROJECT_ID = String(parsed.projectId ?? '').trim();
} catch (err) {
  console.error('Failed to read firebase-applet-config.json for token verification:', err);
}

// Load pre-extracted merchant catalog from Merchant_information PDF
const CATALOG_PATH = resolveExistingPath([
  path.resolve(__dirname, 'merchantCatalog.json'),
  path.resolve(process.cwd(), 'server', 'merchantCatalog.json'),
]);
let catalogRows: MerchantCatalogRow[] = [];
const byMid = new Map<string, MerchantCatalogRow>();
const byTid = new Map<string, MerchantCatalogRow>();

function loadCatalog(): void {
  try {
    if (!fs.existsSync(CATALOG_PATH)) {
      console.warn('Merchant catalog file not found at', CATALOG_PATH);
      return;
    }
    const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) as MerchantCatalogRow[];
    if (!Array.isArray(raw)) return;
    catalogRows = raw;
    byMid.clear();
    byTid.clear();
    for (const row of catalogRows) {
      if (row.mid) byMid.set(row.mid.toUpperCase(), row);
      if (row.tid) byTid.set(row.tid.toUpperCase(), row);
    }
    console.log(`Loaded merchant PDF catalog: ${catalogRows.length} records`);
  } catch (err) {
    console.error('Failed to load merchantCatalog.json:', err);
  }
}

loadCatalog();

export function getMerchantCatalogCount(): number {
  return catalogRows.length;
}

export function lookupMerchantCatalog(params: {
  mid?: string;
  tid?: string;
  q?: string;
  limit?: number;
}): {
  exact: MerchantCatalogRow | null;
  suggestions: MerchantCatalogRow[];
  catalogCount: number;
} {
  const midClean = (params.mid ?? '').replace(/\s+/g, '').toUpperCase();
  const tidClean = (params.tid ?? '').replace(/\s+/g, '').toUpperCase();
  const qClean = (params.q ?? '').trim().toUpperCase();
  const maxResults = Math.min(Math.max(params.limit ?? 10, 1), 25);

  let exact: MerchantCatalogRow | null = null;
  if (midClean) {
    exact = byMid.get(midClean) ?? null;
  }
  if (!exact && tidClean) {
    exact = byTid.get(tidClean) ?? null;
  }

  const searchTerm = qClean || midClean || tidClean;
  const suggestions: MerchantCatalogRow[] = [];

  if (searchTerm.length >= 2) {
    const seen = new Set<string>();
    const addSuggestion = (row: MerchantCatalogRow) => {
      const key = `${row.mid}::${row.tid}`;
      if (seen.has(key)) return;
      seen.add(key);
      suggestions.push(row);
    };

    if (exact) {
      addSuggestion(exact);
    }

    // Pass 1: Prefix matches on MID or TID (fast & highest relevance)
    for (let i = 0; i < catalogRows.length && suggestions.length < maxResults; i += 1) {
      const row = catalogRows[i];
      if (
        (midClean && row.mid.startsWith(midClean)) ||
        (tidClean && row.tid.startsWith(tidClean)) ||
        (qClean && (row.mid.startsWith(qClean) || row.tid.startsWith(qClean)))
      ) {
        addSuggestion(row);
      }
    }

    // Pass 2: Substring matches on MID, TID, or LOCATION if we still have room
    if (suggestions.length < maxResults && searchTerm.length >= 3) {
      for (let i = 0; i < catalogRows.length && suggestions.length < maxResults; i += 1) {
        const row = catalogRows[i];
        if (
          row.mid.includes(searchTerm) ||
          row.tid.includes(searchTerm) ||
          row.location.toUpperCase().includes(searchTerm)
        ) {
          addSuggestion(row);
        }
      }
    }
  }

  return {
    exact,
    suggestions,
    catalogCount: catalogRows.length,
  };
}

// ---------------------------------------------------------------------------
// Firebase ID Token Verification (RS256 against Google Secure Token Certs)
// ---------------------------------------------------------------------------
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: Record<string, string> | null = null;
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < certsExpiresAt) {
    return cachedCerts;
  }

  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase verification certificates (${resp.status}).`);
  }

  const cacheControl = resp.headers.get('cache-control') ?? '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSec = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 60), 86400) : 3600;

  const certs = (await resp.json()) as Record<string, string>;
  cachedCerts = certs;
  certsExpiresAt = now + ttlSec * 1000;
  return certs;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json) as T;
}

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined
): Promise<VerifiedFirebaseUser | null> {
  if (!FIREBASE_PROJECT_ID || !authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;

  try {
    const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
      return null;
    }

    const certs = await getFirebasePublicCerts();
    let pem = certs[header.kid];
    if (!pem) {
      // Force one refresh in case keys just rotated
      cachedCerts = null;
      const freshCerts = await getFirebasePublicCerts();
      pem = freshCerts[header.kid];
      if (!pem) return null;
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();

    const sigBuf = Buffer.from(sigB64, 'base64url');
    const validSig = verifier.verify(pem, sigBuf);
    if (!validSig) return null;

    const payload = decodeBase64UrlJson<{
      aud?: string;
      iss?: string;
      sub?: string;
      email?: string;
      exp?: number;
      iat?: number;
    }>(payloadB64);

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
      payload.iss !== expectedIss ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return null;
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
    };
  } catch {
    return null;
  }
}
