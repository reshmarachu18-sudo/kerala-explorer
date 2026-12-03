import {
  DestinationApiError,
  fetchApiWithClerkAuth,
  getApiBaseUrl,
  isAbortError,
  type ApiRequestOptions,
} from "@/lib/api/destinations";

export { DestinationApiError, getApiBaseUrl, isAbortError };

export const IST_TIMEZONE = "Asia/Kolkata";
export const RECENTLY_ACTIVE_WINDOW_MINUTES = 15;
export const MAX_ANALYTICS_RANGE_DAYS = 90;

export type AdminUsersSortBy =
  | "created_at"
  | "name"
  | "email"
  | "last_login_at"
  | "last_active_at"
  | "total_sessions"
  | "total_conversations"
  | "total_chat_messages";

export type AdminLoginHistorySortBy =
  | "login_at"
  | "last_active_at"
  | "logout_at"
  | "user_name";

export type SortOrder = "asc" | "desc";

export interface AdminUserSummary {
  id: number;
  name: string | null;
  email: string | null;
  createdAt: string | null;
  firstLoginAt: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  totalSessions: number;
  totalConversations: number;
  totalChatMessages: number;
  latestDeviceType: string | null;
}

export interface AdminUserListResponse {
  items: AdminUserSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sortBy: string;
  sortOrder: string;
}

export interface AdminUserStatsResponse {
  totalUsers: number;
  newUsersToday: number;
  newUsersLast7Days: number;
  newUsersLast30Days: number;
  totalSessions: number;
  sessionsToday: number;
  recentlyActiveUsers: number;
  recentlyActiveWindowMinutes: number;
  usersWithLoginHistory: number;
  usersWithoutLoginHistory: number;
  reportingTimezone: string;
}

export interface AdminUserDetailResponse {
  id: number;
  name: string | null;
  email: string | null;
  createdAt: string | null;
  loginSessionCount: number;
  firstLoginAt: string | null;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  conversationCount: number;
  chatMessageCount: number;
  savedDestinationCount: number;
  savedItineraryCount: number;
  latestDeviceType: string | null;
}

export interface AdminLoginHistoryItem {
  id: number;
  loginAt: string;
  logoutAt: string | null;
  lastActiveAt: string;
  loginMethod: string | null;
  deviceType: string | null;
  browser: string | null;
  operatingSystem: string | null;
}

export interface AdminUserLoginHistoryListResponse {
  userId: number;
  items: AdminLoginHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminLoginHistoryEntry {
  id: number;
  userId: number;
  userName: string | null;
  userEmail: string | null;
  loginAt: string;
  logoutAt: string | null;
  lastActiveAt: string;
  loginMethod: string | null;
  deviceType: string | null;
  browser: string | null;
  operatingSystem: string | null;
}

export interface AdminLoginHistoryResponse {
  items: AdminLoginHistoryEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sortBy: string;
  sortOrder: string;
}

export interface TrendPoint {
  period: string;
  count: number;
}

export interface DistributionItem {
  label: string;
  count: number;
  percentage: number;
}

export interface AdminUserEngagementSummary {
  totalUsers: number;
  usersWithSessions: number;
  usersWithConversations: number;
  totalSessions: number;
  totalConversations: number;
  totalChatMessages: number;
  avgSessionsPerActiveUser: number;
  avgMessagesPerConversation: number;
  recentlyActiveUsers: number;
}

export interface AdminUserAnalyticsResponse {
  startDate: string;
  endDate: string;
  reportingTimezone: string;
  recentlyActiveWindowMinutes: number;
  dailyLoginTrends: TrendPoint[];
  dailyActiveUsersObserved: TrendPoint[];
  monthlyRegistrationTrends: TrendPoint[];
  deviceDistribution: DistributionItem[];
  browserDistribution: DistributionItem[];
  operatingSystemDistribution: DistributionItem[];
  loginMethodDistribution: DistributionItem[];
  totalConversations: number;
  totalChatMessages: number;
  engagementSummary: AdminUserEngagementSummary;
  notes: string[];
}

export interface GetAdminUsersParams extends ApiRequestOptions {
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: AdminUsersSortBy;
  sortOrder?: SortOrder;
}

export interface GetAdminUserLoginHistoryParams extends ApiRequestOptions {
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface GetAdminLoginHistoryParams extends ApiRequestOptions {
  userId?: number;
  search?: string;
  deviceType?: string;
  browser?: string;
  operatingSystem?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  sortBy?: AdminLoginHistorySortBy;
  sortOrder?: SortOrder;
}

export interface GetAdminUserAnalyticsParams extends ApiRequestOptions {
  startDate?: string;
  endDate?: string;
}

export async function getAdminUserStats(
  options: ApiRequestOptions
): Promise<AdminUserStatsResponse> {
  return fetchApiWithClerkAuth<AdminUserStatsResponse>("/api/admin/users/stats", {
    token: options.token,
    signal: options.signal,
    unreachableMessage: "Unable to load user statistics from the backend.",
  });
}

export async function getAdminUsers({
  search,
  page = 1,
  pageSize = 20,
  sortBy = "created_at",
  sortOrder = "desc",
  token,
  signal,
}: GetAdminUsersParams): Promise<AdminUserListResponse> {
  const params = new URLSearchParams();
  const trimmedSearch = search?.trim();
  if (trimmedSearch) params.set("search", trimmedSearch);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  params.set("sortBy", sortBy);
  params.set("sortOrder", sortOrder);

  return fetchApiWithClerkAuth<AdminUserListResponse>(
    `/api/admin/users?${params.toString()}`,
    {
      token,
      signal,
      unreachableMessage: "Unable to load application users from the backend.",
    }
  );
}

export async function getAdminUserDetail(
  userId: number | string,
  options: ApiRequestOptions
): Promise<AdminUserDetailResponse> {
  return fetchApiWithClerkAuth<AdminUserDetailResponse>(
    `/api/admin/users/${encodeURIComponent(String(userId))}`,
    {
      token: options.token,
      signal: options.signal,
      unreachableMessage: "Unable to load user details from the backend.",
    }
  );
}

export async function getAdminUserLoginHistory(
  userId: number | string,
  {
    startDate,
    endDate,
    page = 1,
    pageSize = 20,
    token,
    signal,
  }: GetAdminUserLoginHistoryParams
): Promise<AdminUserLoginHistoryListResponse> {
  const params = new URLSearchParams();
  if (startDate?.trim()) params.set("startDate", startDate.trim());
  if (endDate?.trim()) params.set("endDate", endDate.trim());
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));

  return fetchApiWithClerkAuth<AdminUserLoginHistoryListResponse>(
    `/api/admin/users/${encodeURIComponent(String(userId))}/login-history?${params.toString()}`,
    {
      token,
      signal,
      unreachableMessage: "Unable to load login history for this user.",
    }
  );
}

export async function getAdminLoginHistory({
  userId,
  search,
  deviceType,
  browser,
  operatingSystem,
  startDate,
  endDate,
  page = 1,
  pageSize = 20,
  sortBy = "login_at",
  sortOrder = "desc",
  token,
  signal,
}: GetAdminLoginHistoryParams): Promise<AdminLoginHistoryResponse> {
  const params = new URLSearchParams();
  if (typeof userId === "number" && Number.isFinite(userId) && userId > 0) {
    params.set("userId", String(userId));
  }
  if (search?.trim()) params.set("search", search.trim());
  if (deviceType?.trim() && deviceType.trim().toLowerCase() !== "all") {
    params.set("deviceType", deviceType.trim());
  }
  if (browser?.trim() && browser.trim().toLowerCase() !== "all") {
    params.set("browser", browser.trim());
  }
  if (
    operatingSystem?.trim() &&
    operatingSystem.trim().toLowerCase() !== "all"
  ) {
    params.set("operatingSystem", operatingSystem.trim());
  }
  if (startDate?.trim()) params.set("startDate", startDate.trim());
  if (endDate?.trim()) params.set("endDate", endDate.trim());
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  params.set("sortBy", sortBy);
  params.set("sortOrder", sortOrder);

  return fetchApiWithClerkAuth<AdminLoginHistoryResponse>(
    `/api/admin/login-history?${params.toString()}`,
    {
      token,
      signal,
      unreachableMessage: "Unable to load global login history.",
    }
  );
}

export async function getAdminUserAnalytics({
  startDate,
  endDate,
  token,
  signal,
}: GetAdminUserAnalyticsParams): Promise<AdminUserAnalyticsResponse> {
  const params = new URLSearchParams();
  if (startDate?.trim()) params.set("startDate", startDate.trim());
  if (endDate?.trim()) params.set("endDate", endDate.trim());

  const queryString = params.toString();
  const path = queryString
    ? `/api/admin/analytics/users?${queryString}`
    : "/api/admin/analytics/users";

  return fetchApiWithClerkAuth<AdminUserAnalyticsResponse>(path, {
    token,
    signal,
    unreachableMessage: "Unable to load user engagement analytics.",
  });
}

export function formatIstDate(
  isoString: string | null | undefined,
  fallback = "Not recorded"
): string {
  if (!isoString) return fallback;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return fallback;
  const formatted = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: IST_TIMEZONE,
  }).format(date);
  return `${formatted} IST`;
}

export function formatIstDateTime(
  isoString: string | null | undefined,
  fallback = "Not recorded"
): string {
  if (!isoString) return fallback;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return fallback;
  const datePart = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: IST_TIMEZONE,
  }).format(date);
  const timePart = new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: IST_TIMEZONE,
  }).format(date);
  return `${datePart}, ${timePart} IST`;
}

export function formatIstDayLabel(dayIso: string): string {
  const parts = dayIso.split("-");
  if (parts.length !== 3) return dayIso;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return dayIso;
  const utcMidday = new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: IST_TIMEZONE,
  }).format(utcMidday);
}

export function formatIstMonthLabel(monthIso: string): string {
  const parts = monthIso.split("-");
  if (parts.length !== 2) return monthIso;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!year || !month) return monthIso;
  const utcMidday = new Date(Date.UTC(year, month - 1, 15, 6, 30, 0));
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: IST_TIMEZONE,
  }).format(utcMidday);
}

export function getTodayIstDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: IST_TIMEZONE,
  }).format(new Date());
}

export function shiftIsoDateString(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

export function countInclusiveDays(startDate: string, endDate: string): number | null {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.floor((end - start) / 86_400_000) + 1;
}

const PLACEHOLDER_USER_NAMES = new Set([
  "unknown",
  "unknown name",
  "unnamed",
  "unnamed user",
  "name not provided",
  "null",
  "none",
  "n/a",
]);

export function formatUserDisplayName(
  name: string | null | undefined
): string {
  const collapsed = name ? name.replace(/\s+/g, " ").trim() : "";
  if (!collapsed || PLACEHOLDER_USER_NAMES.has(collapsed.toLowerCase())) {
    return "Name not provided";
  }
  return collapsed;
}

export function formatUserEmail(email: string | null | undefined): string {
  const trimmed = email?.trim();
  return trimmed ? trimmed : "Email not recorded";
}

export function displayMetadata(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "Unknown";
}

export function describeAdminApiError(
  error: unknown,
  fallback = "Unable to load data from the admin backend."
): { status: number; title: string; message: string } {
  if (error instanceof DestinationApiError) {
    if (error.status === 401) {
      return {
        status: 401,
        title: "Session Expired",
        message:
          "Your authentication session has expired or could not be verified. Please refresh or sign in again.",
      };
    }
    if (error.status === 403) {
      return {
        status: 403,
        title: "Access Denied",
        message:
          "Your account does not have administrator permissions to view user management records.",
      };
    }
    if (error.status === 404) {
      return {
        status: 404,
        title: "Record Not Found",
        message:
          error.message || "The requested application user could not be found.",
      };
    }
    if (error.status === 422) {
      return {
        status: 422,
        title: "Invalid Filter Parameters",
        message:
          error.message ||
          "Please verify the selected date range and filter values.",
      };
    }
    if (error.status >= 500 || error.status === 0) {
      return {
        status: error.status,
        title: "Backend Service Unavailable",
        message: error.message || fallback,
      };
    }
    return {
      status: error.status,
      title: `Request Error (${error.status})`,
      message: error.message || fallback,
    };
  }

  return {
    status: 0,
    title: "Request Failed",
    message: error instanceof Error ? error.message : fallback,
  };
}
