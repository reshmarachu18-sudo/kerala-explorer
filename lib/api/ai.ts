import {
  DestinationApiError,
  fetchApiWithClerkAuth,
  fetchWithClerkTokenRefresh,
  isAbortError,
  type ApiRequestOptions,
} from "@/lib/api/destinations";

export interface AIDestinationMapRef {
  id: number;
  name: string;
  slug: string;
  category: string | null;
  district: string | null;
  image: string | null;
  duration: string | null;
  latitude: number;
  longitude: number;
  order: number;
}

export interface AIChatMessage {
  id: number;
  conversationId: number;
  message: string;
  response: string;
  destinations?: AIDestinationMapRef[];
  createdAt: string | null;
}

export interface AIConversationSummary {
  id: number;
  title: string;
  createdAt: string | null;
  updatedAt: string | null;
  messageCount: number;
  lastMessagePreview: string | null;
}

export interface AIChatResponse {
  conversation: AIConversationSummary;
  turn: AIChatMessage;
  provider: string;
  model: string;
}

export interface AIConversationListResponse {
  items: AIConversationSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AIConversationDetailResponse {
  conversation: AIConversationSummary;
  messages: AIChatMessage[];
  totalMessages: number;
  hasMore: boolean;
}

export interface AIConversationDeleteResponse {
  status: string;
  id: number;
}

export { DestinationApiError, fetchWithClerkTokenRefresh, isAbortError };

const AI_UNREACHABLE_MESSAGE = "Unable to reach the Kerala Explorer AI service.";

export async function sendAiChatMessage(
  payload: { message: string; conversationId?: number | null },
  options: ApiRequestOptions
): Promise<AIChatResponse> {
  return fetchApiWithClerkAuth<AIChatResponse>("/api/ai/chat", {
    method: "POST",
    body: {
      message: payload.message,
      conversationId: payload.conversationId ?? null,
    },
    token: options.token,
    signal: options.signal,
    unreachableMessage: AI_UNREACHABLE_MESSAGE,
  });
}

export async function getAiConversations({
  page = 1,
  pageSize = 20,
  token,
  signal,
}: ApiRequestOptions & {
  page?: number;
  pageSize?: number;
}): Promise<AIConversationListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  return fetchApiWithClerkAuth<AIConversationListResponse>(
    `/api/ai/conversations?${params.toString()}`,
    {
      token,
      signal,
      unreachableMessage: AI_UNREACHABLE_MESSAGE,
    }
  );
}

export async function getAiConversationDetail(
  conversationId: number,
  options: ApiRequestOptions & { limit?: number }
): Promise<AIConversationDetailResponse> {
  const params = new URLSearchParams({
    limit: String(options.limit ?? 50),
  });
  return fetchApiWithClerkAuth<AIConversationDetailResponse>(
    `/api/ai/conversations/${encodeURIComponent(String(conversationId))}?${params.toString()}`,
    {
      token: options.token,
      signal: options.signal,
      unreachableMessage: AI_UNREACHABLE_MESSAGE,
    }
  );
}

export async function deleteAiConversation(
  conversationId: number,
  options: ApiRequestOptions
): Promise<AIConversationDeleteResponse> {
  return fetchApiWithClerkAuth<AIConversationDeleteResponse>(
    `/api/ai/conversations/${encodeURIComponent(String(conversationId))}`,
    {
      method: "DELETE",
      token: options.token,
      signal: options.signal,
      unreachableMessage: AI_UNREACHABLE_MESSAGE,
    }
  );
}
