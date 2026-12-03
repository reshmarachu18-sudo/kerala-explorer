import {
  DestinationApiError,
  getApiBaseUrl,
  isAbortError,
  parseApiErrorDetail,
  type ApiRequestOptions,
} from "@/lib/api/destinations";

export interface AuthSessionSyncResponse {
  tracked: boolean;
  created: boolean;
  updated: boolean;
  throttled: boolean;
}

export interface AuthSessionLogoutResponse {
  loggedOut: boolean;
  updated: boolean;
}

/**
 * Notify the backend to record or throttle-update the caller's verified Clerk session.
 * Never accepts or sends a client-specified user or session ID in the payload.
 */
export async function syncAuthenticatedSession({
  token,
  signal,
}: ApiRequestOptions): Promise<AuthSessionSyncResponse> {
  if (!token) {
    throw new DestinationApiError(
      "Authentication session is missing or expired.",
      401
    );
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/auth/session/sync`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new DestinationApiError("Unable to reach session tracking service.", 0);
  }

  if (!response.ok) {
    let detail = `Session sync failed with status ${response.status}.`;
    try {
      const payload = (await response.json()) as unknown;
      detail = parseApiErrorDetail(payload, detail);
    } catch {
      // Ignore non-JSON error payloads.
    }
    throw new DestinationApiError(detail, response.status);
  }

  return (await response.json()) as AuthSessionSyncResponse;
}

/**
 * Record confirmed logout for the caller's verified active Clerk session.
 */
export async function notifySessionLogout({
  token,
}: {
  token: string | null | undefined;
}): Promise<AuthSessionLogoutResponse | null> {
  if (!token) return null;

  try {
    const response = await fetch(`${getApiBaseUrl()}/api/auth/session/logout`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      keepalive: true,
    });
    if (!response.ok) return null;
    return (await response.json()) as AuthSessionLogoutResponse;
  } catch {
    return null;
  }
}
