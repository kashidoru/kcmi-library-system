export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

export async function safeFetch(pathOrUrl: string, init?: RequestInit): Promise<any> {
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${API_BASE}${pathOrUrl}`;
  const response = await fetch(url, init);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(text || `HTTP ${response.status}`);
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}


