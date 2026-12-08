import crypto from 'node:crypto';
import express from 'express';
import {
  STAFF_ACCOUNT_BY_KEY,
  normalizeUsernameKey,
} from './staffDirectory.ts';
import {
  lookupMerchantCatalog,
  verifyFirebaseBearerToken,
} from './merchantCatalogService.ts';
import { extractMerchantsFromPdfBuffer } from './merchantPdfParser.ts';

// Dummy salt & hash for constant-time rejection when username is unknown
const DUMMY_SALT = '7f3a9c12e4b08d51c2a76f90e1d4b835';
const DUMMY_HASH_BUF = crypto.scryptSync('__pos_ops_dummy_password__', DUMMY_SALT, 32);

const PDF_REVIEW_ADMIN_EMAILS = new Set([
  'khun_virakboth.a959460b5841552ddb98f8b4@staff.pos-ops.local',
  'khunvbgrizz@gmail.com',
]);

function scryptAsync(password: string, salt: string, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// In-memory sliding-window rate limiter for login attempts
interface RateBucket {
  timestamps: number[];
}

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS_PER_ACCOUNT = 8;
const MAX_ATTEMPTS_PER_IP = 30;
const accountBuckets = new Map<string, RateBucket>();
const ipBuckets = new Map<string, RateBucket>();

function pruneAndCount(map: Map<string, RateBucket>, key: string, now: number): number {
  const bucket = map.get(key);
  if (!bucket) return 0;
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);
  if (bucket.timestamps.length === 0) {
    map.delete(key);
    return 0;
  }
  return bucket.timestamps.length;
}

function recordFailure(map: Map<string, RateBucket>, key: string, now: number): void {
  const bucket = map.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < WINDOW_MS);
  bucket.timestamps.push(now);
  map.set(key, bucket);
}

function getClientIp(req: express.Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return String(ip).slice(0, 64);
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  const smallJson = express.json({ limit: '16kb' });
  const pdfUploadJson = express.json({ limit: '18mb' });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ ok: true, service: 'pos-integration-ops' });
  });

  // Server-verified Username + Password login endpoint
  app.post('/api/auth/username-login', smallJson, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const trimmedPassword = rawPassword.trim();
    const normalizedKey = normalizeUsernameKey(rawUsername);

    if (
      !normalizedKey ||
      !trimmedPassword ||
      rawUsername.length > 100 ||
      rawPassword.length > 100
    ) {
      res.status(400).json({ error: 'Please enter both your username and password.' });
      return;
    }

    const now = Date.now();
    const ip = getClientIp(req);
    const accountRateKey = `${ip}::${normalizedKey}`;

    if (
      pruneAndCount(accountBuckets, accountRateKey, now) >= MAX_ATTEMPTS_PER_ACCOUNT ||
      pruneAndCount(ipBuckets, ip, now) >= MAX_ATTEMPTS_PER_IP
    ) {
      res.status(429).json({
        error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
      });
      return;
    }

    try {
      const account = STAFF_ACCOUNT_BY_KEY.get(normalizedKey);
      const saltToCheck = account ? account.loginSalt : DUMMY_SALT;
      const expectedHash = account ? Buffer.from(account.loginHash, 'hex') : DUMMY_HASH_BUF;
      const candidateHash = await scryptAsync(trimmedPassword, saltToCheck, 32);

      const matched =
        Boolean(account) &&
        candidateHash.length === expectedHash.length &&
        crypto.timingSafeEqual(candidateHash, expectedHash);

      if (!matched || !account) {
        recordFailure(accountBuckets, accountRateKey, now);
        recordFailure(ipBuckets, ip, now);
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }

      accountBuckets.delete(accountRateKey);

      const fbKey = await scryptAsync(trimmedPassword, account.fbSalt, 24);
      const authSecret = fbKey.toString('base64url');

      res.status(200).json({
        username: account.username,
        role: account.role,
        authEmail: account.authEmail,
        authSecret,
      });
    } catch (err) {
      console.error('Username login verification error:', err);
      res.status(500).json({ error: 'Unable to verify credentials right now. Please try again.' });
    }
  });

  // Authenticated Merchant PDF Catalog Lookup (MID / TID auto-fill & search)
  app.get('/api/merchants/lookup', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Authentication required to look up merchant records.' });
      return;
    }

    const mid = typeof req.query.mid === 'string' ? req.query.mid.slice(0, 80) : '';
    const tid = typeof req.query.tid === 'string' ? req.query.tid.slice(0, 80) : '';
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
    const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 10;
    const limit = Number.isFinite(rawLimit) ? rawLimit : 10;

    const result = lookupMerchantCatalog({ mid, tid, q, limit });
    res.status(200).json(result);
  });

  // Authenticated Merchant PDF Extraction (restricted to Admin KHUN VIRAKBOTH)
  app.post('/api/merchants/extract-pdf', pdfUploadJson, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verifiedUser = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verifiedUser) {
      res.status(401).json({ error: 'Authentication required to extract merchant PDFs.' });
      return;
    }
    if (!PDF_REVIEW_ADMIN_EMAILS.has(verifiedUser.email.toLowerCase())) {
      res.status(403).json({
        error: 'Only Admin KHUN VIRAKBOTH can extract and review Merchant PDF files.',
      });
      return;
    }

    const rawFileName =
      typeof req.body?.fileName === 'string' ? req.body.fileName.trim() : 'merchant.pdf';
    const fileName = rawFileName.slice(0, 160) || 'merchant.pdf';
    const pdfBase64 = typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64 : '';

    if (!pdfBase64 || pdfBase64.length > 16 * 1024 * 1024) {
      res.status(400).json({ error: 'Please upload a valid PDF file up to 12 MB.' });
      return;
    }

    try {
      const cleanedBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim();
      const buffer = Buffer.from(cleanedBase64, 'base64');

      if (
        buffer.length < 8 ||
        buffer.length > 12 * 1024 * 1024 ||
        buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
      ) {
        res.status(400).json({ error: 'The selected file is not a valid PDF document.' });
        return;
      }

      const { pageCount, rows } = await extractMerchantsFromPdfBuffer(new Uint8Array(buffer), 400);
      res.status(200).json({
        fileName,
        pageCount,
        totalExtracted: rows.length,
        rows: rows.slice(0, 500),
        firstMatch: rows[0] ?? null,
      });
    } catch (err) {
      console.error('Merchant PDF extraction error:', err);
      res.status(422).json({
        error: 'Unable to read merchant data from this PDF. Please check the file and try again.',
      });
    }
  });

  // Never serve unknown /api/* routes as SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return app;
}
