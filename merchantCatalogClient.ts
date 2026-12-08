import { auth } from '../lib/firebase';

export interface MerchantCatalogMatch {
  mid: string;
  tid: string;
  location: string;
  serviceType: string;
  outletName?: string;
  address?: string;
  merchantType?: string;
  posType?: string;
  systemCompany?: string;
  accountName?: string;
}

export interface MerchantLookupResponse {
  exact: MerchantCatalogMatch | null;
  suggestions: MerchantCatalogMatch[];
  catalogCount: number;
}

export interface MerchantPdfExtractResponse {
  fileName: string;
  pageCount: number;
  totalExtracted: number;
  rows: MerchantCatalogMatch[];
  firstMatch: MerchantCatalogMatch | null;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Please sign in to look up merchant records.');
  }
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function lookupMerchantCatalogClient(params: {
  mid?: string;
  tid?: string;
  q?: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<MerchantLookupResponse> {
  const headers = await getAuthHeaders();
  const qs = new URLSearchParams();
  if (params.mid) qs.set('mid', params.mid);
  if (params.tid) qs.set('tid', params.tid);
  if (params.q) qs.set('q', params.q);
  if (params.limit) qs.set('limit', String(params.limit));

  const res = await fetch(`/api/merchants/lookup?${qs.toString()}`, {
    method: 'GET',
    headers,
    signal: params.signal,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || 'Unable to search merchant catalog.');
  }

  return (await res.json()) as MerchantLookupResponse;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to read the selected PDF file.'));
    reader.readAsDataURL(file);
  });
}

export async function extractMerchantPdfClient(file: File): Promise<MerchantPdfExtractResponse> {
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error('Please choose a PDF file (.pdf).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('PDF file must be 12 MB or smaller.');
  }

  const headers = await getAuthHeaders();
  const pdfBase64 = await readFileAsBase64(file);

  const res = await fetch('/api/merchants/extract-pdf', {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fileName: file.name,
      pdfBase64,
    }),
  });

  const body = (await res.json().catch(() => null)) as
    | (MerchantPdfExtractResponse & { error?: string })
    | null;

  if (!res.ok || !body) {
    throw new Error(body?.error || 'Unable to extract merchant details from this PDF.');
  }

  return body;
}
