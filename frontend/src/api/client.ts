import {
  type OpportunityListResponse,
  type StageCatalogResponse,
  parseApiErrorPayload,
  parseOpportunityListResponse,
  parseStageCatalogResponse,
} from "./schemas";

const DEFAULT_API_BASE_URL = "http://127.0.0.1:8000";

function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (typeof configured === "string" && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE_URL;
}

async function fetchJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw parseApiErrorPayload(response.status, payload);
  }

  return payload;
}

export async function fetchStageCatalog(
  signal?: AbortSignal,
): Promise<StageCatalogResponse> {
  const payload = await fetchJson("/api/stages", signal);
  return parseStageCatalogResponse(payload);
}

export interface OpportunityListParams {
  readonly limit?: number;
  readonly cursor?: string | null;
  readonly signal?: AbortSignal;
}

export async function fetchOpportunities({
  limit = 100,
  cursor = null,
  signal,
}: OpportunityListParams = {}): Promise<OpportunityListResponse> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (cursor) {
    params.set("cursor", cursor);
  }
  const payload = await fetchJson(`/api/opportunities?${params.toString()}`, signal);
  return parseOpportunityListResponse(payload);
}
