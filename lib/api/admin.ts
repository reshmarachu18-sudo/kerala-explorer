import {
  DestinationApiError,
  getApiBaseUrl,
  isAbortError,
  type ApiRequestOptions,
  type Destination,
  type DestinationCategoryCount,
} from "@/lib/api/destinations";

export interface AdminMeResponse {
  clerkId: string;
  isAdmin: boolean;
}

export interface AdminStatsResponse {
  totalDestinations: number;
  totalCategories: number;
  categoryCounts: DestinationCategoryCount[];
  recentDestinations: Destination[];
}

export interface AdminDestinationListResponse {
  items: Destination[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminDestinationPayload {
  name: string;
  slug?: string | null;
  district?: string | null;
  category: string;
  latitude?: number | null;
  longitude?: number | null;
  image?: string | null;
  cardDescription?: string | null;
  description?: string | null;
  introduction?: string | null;
  highlights: string[];
  experiences?: string | null;
  bestTime?: string | null;
  duration?: string | null;
  gettingThere?: string | null;
  stay?: string | null;
  itinerary: string[];
  tips?: string | null;
  expectedVersion?: string | null;
}

export interface AdminDeleteResponse {
  status: string;
  id: number;
  slug: string;
}

export interface AdminImageUploadResponse {
  imageRef: string;
  filename: string;
  format: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface GetAdminDestinationsParams extends ApiRequestOptions {
  search?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}

export { DestinationApiError, isAbortError };

export function formatAdminDate(isoString: string | null): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function parseErrorDetail(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const loc = Array.isArray((item as { loc?: unknown }).loc)
          ? (item as { loc: unknown[] }).loc.slice(1).join(".")
          : "";
        const msg = (item as { msg?: unknown }).msg;
        if (typeof msg === "string") {
          return loc ? `${loc}: ${msg}` : msg;
        }
        return null;
      })
      .filter((msg): msg is string => Boolean(msg));
    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }
  return fallback;
}

async function fetchAdminWithAuth<T>(
  path: string,
  {
    method = "GET",
    token,
    body,
    signal,
  }: ApiRequestOptions & {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
  }
): Promise<T> {
  if (!token) {
    throw new DestinationApiError(
      "Authentication session is missing or expired.",
      401
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new DestinationApiError(
      "Unable to reach the admin backend service.",
      0
    );
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const payload = (await response.json()) as unknown;
      message = parseErrorDetail(payload, message);
    } catch {
      // Ignore non-JSON error body.
    }
    throw new DestinationApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export async function getAdminMe(
  options: ApiRequestOptions
): Promise<AdminMeResponse> {
  return fetchAdminWithAuth<AdminMeResponse>("/api/admin/me", options);
}

export async function getAdminStats(
  options: ApiRequestOptions
): Promise<AdminStatsResponse> {
  return fetchAdminWithAuth<AdminStatsResponse>("/api/admin/stats", options);
}

export async function getAdminDestinations({
  search,
  category,
  page = 1,
  pageSize = 10,
  token,
  signal,
}: GetAdminDestinationsParams): Promise<AdminDestinationListResponse> {
  const params = new URLSearchParams();
  const trimmedSearch = search?.trim();
  if (trimmedSearch) params.set("search", trimmedSearch);

  const trimmedCategory = category?.trim();
  if (trimmedCategory && trimmedCategory.toLowerCase() !== "all") {
    params.set("category", trimmedCategory);
  }

  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return fetchAdminWithAuth<AdminDestinationListResponse>(
    `/api/admin/destinations?${params.toString()}`,
    { token, signal }
  );
}

export async function getAdminDestinationById(
  id: number | string,
  options: ApiRequestOptions
): Promise<Destination> {
  return fetchAdminWithAuth<Destination>(
    `/api/admin/destinations/${encodeURIComponent(String(id))}`,
    options
  );
}

export async function createAdminDestination(
  payload: AdminDestinationPayload,
  options: ApiRequestOptions
): Promise<Destination> {
  return fetchAdminWithAuth<Destination>("/api/admin/destinations", {
    method: "POST",
    body: payload,
    token: options.token,
    signal: options.signal,
  });
}

export async function updateAdminDestination(
  id: number | string,
  payload: AdminDestinationPayload,
  options: ApiRequestOptions
): Promise<Destination> {
  return fetchAdminWithAuth<Destination>(
    `/api/admin/destinations/${encodeURIComponent(String(id))}`,
    {
      method: "PUT",
      body: payload,
      token: options.token,
      signal: options.signal,
    }
  );
}

export async function deleteAdminDestination(
  id: number | string,
  options: ApiRequestOptions
): Promise<AdminDeleteResponse> {
  return fetchAdminWithAuth<AdminDeleteResponse>(
    `/api/admin/destinations/${encodeURIComponent(String(id))}`,
    {
      method: "DELETE",
      token: options.token,
      signal: options.signal,
    }
  );
}

export function uploadAdminDestinationImage(
  file: File,
  {
    token,
    signal,
    onProgress,
  }: ApiRequestOptions & { onProgress?: (percent: number) => void }
): Promise<AdminImageUploadResponse> {
  if (!token) {
    return Promise.reject(
      new DestinationApiError(
        "Authentication session is missing or expired.",
        401
      )
    );
  }

  return new Promise<AdminImageUploadResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append("file", file);

    let settled = false;
    const finishError = (err: unknown) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", handleAbort);
      reject(err);
    };
    const finishSuccess = (data: AdminImageUploadResponse) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", handleAbort);
      resolve(data);
    };

    const handleAbort = () => {
      xhr.abort();
      finishError(new DOMException("Aborted", "AbortError"));
    };

    if (signal) {
      if (signal.aborted) {
        finishError(new DOMException("Aborted", "AbortError"));
        return;
      }
      signal.addEventListener("abort", handleAbort, { once: true });
    }

    xhr.open("POST", `${getApiBaseUrl()}/api/admin/images/upload`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || event.total <= 0) return;
      const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress(pct);
    };

    xhr.onload = () => {
      let parsed: unknown = null;
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed && typeof parsed === "object") {
        finishSuccess(parsed as AdminImageUploadResponse);
        return;
      }

      const fallback = `Upload failed with status ${xhr.status}.`;
      finishError(
        new DestinationApiError(parseErrorDetail(parsed, fallback), xhr.status)
      );
    };

    xhr.onerror = () => {
      finishError(
        new DestinationApiError("Unable to reach the upload endpoint.", 0)
      );
    };

    xhr.onabort = () => {
      finishError(new DOMException("Aborted", "AbortError"));
    };

    xhr.send(formData);
  });
}
