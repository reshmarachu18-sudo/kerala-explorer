export interface Destination {
  id: number;
  name: string;
  slug: string;
  district: string | null;
  category: string | null;
  latitude: number | null;
  longitude: number | null;
  image: string | null;
  cardDescription: string | null;
  description: string | null;
  introduction: string | null;
  highlights: string[];
  experiences: string | null;
  bestTime: string | null;
  duration: string | null;
  gettingThere: string | null;
  stay: string | null;
  itinerary: string[];
  tips: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  versionToken?: string | null;
}

export interface DestinationCategoryCount {
  category: string;
  count: number;
}

export interface DestinationCategoriesResponse {
  categories: DestinationCategoryCount[];
  total: number;
}

export interface ApiRequestOptions {
  token: string | null | undefined;
  signal?: AbortSignal;
}

export interface GetDestinationsParams extends ApiRequestOptions {
  search?: string;
  category?: string;
}

export class DestinationApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "DestinationApiError";
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function getApiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new DestinationApiError(
      "Destination API base URL (NEXT_PUBLIC_API_URL) is not configured.",
      500
    );
  }
  return baseUrl;
}

export type ClerkTokenGetter = (options?: {
  skipCache?: boolean;
}) => Promise<string | null>;

/**
 * Execute a read-only GET query with Clerk session token retrieval and one
 * skipCache retry on 401. Never use this for write mutations.
 */
export async function fetchWithClerkTokenRefresh<T>(
  getToken: ClerkTokenGetter,
  requestFn: (token: string | null) => Promise<T>,
  signal?: AbortSignal
): Promise<T> {
  let token = await getToken();
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  if (!token) {
    token = await getToken({ skipCache: true });
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
  }

  try {
    return await requestFn(token);
  } catch (error) {
    if (
      error instanceof DestinationApiError &&
      error.status === 401 &&
      !signal?.aborted
    ) {
      const refreshedToken = await getToken({ skipCache: true });
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      return requestFn(refreshedToken);
    }
    throw error;
  }
}

export function parseApiErrorDetail(payload: unknown, fallback: string): string {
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

export async function fetchApiWithClerkAuth<T>(
  path: string,
  {
    method = "GET",
    token,
    body,
    signal,
    unreachableMessage = "Unable to reach the destination backend service.",
  }: ApiRequestOptions & {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    unreachableMessage?: string;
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

  const url = `${getApiBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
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
    throw new DestinationApiError(unreachableMessage, 0);
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}.`;
    try {
      const payload = (await response.json()) as unknown;
      detail = parseApiErrorDetail(payload, detail);
    } catch {
      // Ignore non-JSON error payloads.
    }
    throw new DestinationApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

export async function getDestinations({
  search,
  category,
  token,
  signal,
}: GetDestinationsParams): Promise<Destination[]> {
  const params = new URLSearchParams();

  const trimmedSearch = search?.trim();
  if (trimmedSearch) {
    params.set("search", trimmedSearch);
  }

  const trimmedCategory = category?.trim();
  if (trimmedCategory && trimmedCategory.toLowerCase() !== "all") {
    params.set("category", trimmedCategory);
  }

  const query = params.toString();
  const path = query ? `/api/destinations?${query}` : "/api/destinations";

  return fetchApiWithClerkAuth<Destination[]>(path, { token, signal });
}

export async function searchDestinations(
  search: string,
  options: ApiRequestOptions & { category?: string }
): Promise<Destination[]> {
  return getDestinations({
    search,
    category: options.category,
    token: options.token,
    signal: options.signal,
  });
}

export async function getDestinationsByCategory(
  category: string,
  options: ApiRequestOptions & { search?: string }
): Promise<Destination[]> {
  return getDestinations({
    category,
    search: options.search,
    token: options.token,
    signal: options.signal,
  });
}

export async function getDestinationBySlug(
  slug: string,
  options: ApiRequestOptions
): Promise<Destination> {
  const cleanedSlug = slug.trim();
  if (!cleanedSlug) {
    throw new DestinationApiError("Destination not found", 404);
  }
  return fetchApiWithClerkAuth<Destination>(
    `/api/destinations/${encodeURIComponent(cleanedSlug)}`,
    options
  );
}

export async function getDestinationCategories(
  options: ApiRequestOptions
): Promise<DestinationCategoriesResponse> {
  return fetchApiWithClerkAuth<DestinationCategoriesResponse>(
    "/api/destinations/categories",
    options
  );
}

const SAFE_LOCAL_IMAGE_REGEX = /^\/[A-Za-z0-9._/-]+$/;
const MANAGED_MEDIA_IMAGE_REGEX = /^\/media\/destinations\/[0-9a-f]{32}\.webp$/;
const VALID_IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg"];

function isDisallowedFilesystemRef(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.startsWith("file:") ||
    /^[a-z]:[\\/]/i.test(value) ||
    value.startsWith("\\\\")
  );
}

export function validateDestinationImageRef(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (isDisallowedFilesystemRef(trimmed)) {
    return "Local filesystem paths and file:// URLs are not allowed in browser image fields.";
  }
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    trimmed.includes("<") ||
    trimmed.includes(">")
  ) {
    return "Invalid image URL or path.";
  }
  if (trimmed.startsWith("/")) {
    if (
      trimmed.includes("..") ||
      trimmed.includes("//") ||
      !SAFE_LOCAL_IMAGE_REGEX.test(trimmed)
    ) {
      return "Local image path contains invalid characters.";
    }
    if (trimmed.startsWith("/media/") && !MANAGED_MEDIA_IMAGE_REGEX.test(trimmed)) {
      return "Managed media reference must match /media/destinations/<id>.webp.";
    }
    if (!VALID_IMAGE_EXTS.some((ext) => lower.endsWith(ext))) {
      return "Local image path must end with .jpg, .jpeg, .png, .webp, .avif, or .svg.";
    }
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return null;
    }
  } catch {
    // Fall through to error message.
  }
  return "Enter a local path starting with '/' (e.g. /destinations/munnar.jpg), upload an image, or enter a valid http(s) URL.";
}

/**
 * Resolve stored image references (/destinations/..., /media/destinations/..., or external URLs)
 * to a renderable browser src without hardcoding backend hosts in SQLite.
 */
export function resolveDestinationImageSrc(
  image: string | null | undefined,
  fallback = "/munnar2.jpg"
): string {
  const trimmed = image?.trim();
  if (!trimmed || isDisallowedFilesystemRef(trimmed)) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    if (trimmed.startsWith("/media/")) {
      try {
        return `${getApiBaseUrl()}${trimmed}`;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "blob:") {
      return trimmed;
    }
  } catch {
    // Reject relative Windows paths, malformed schemes, or non-web URIs cleanly.
  }
  return fallback;
}

export function isValidCoordinatePair(
  latitude: number | null | undefined,
  longitude: number | null | undefined
): boolean {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return false;
  }
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

/**
 * Build a Google Maps directions URL using verified coordinates only (supports ordered waypoints).
 */
export function buildGoogleMapsDirectionsUrl(
  stops: ReadonlyArray<{ latitude: number; longitude: number }>
): string | null {
  const valid = stops.filter((s) =>
    isValidCoordinatePair(s.latitude, s.longitude)
  );
  if (valid.length === 0) return null;

  const formatPoint = (s: { latitude: number; longitude: number }) =>
    `${s.latitude.toFixed(6)},${s.longitude.toFixed(6)}`;

  if (valid.length === 1) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      formatPoint(valid[0])
    )}`;
  }

  const origin = formatPoint(valid[0]);
  const destination = formatPoint(valid[valid.length - 1]);
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
  });

  if (valid.length > 2) {
    const waypoints = valid
      .slice(1, -1)
      .map(formatPoint)
      .join("|");
    params.set("waypoints", waypoints);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
