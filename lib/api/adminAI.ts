import {
  DestinationApiError,
  fetchApiWithClerkAuth,
  isAbortError,
  type ApiRequestOptions,
} from "@/lib/api/destinations";

export { DestinationApiError, isAbortError };

export type AIContentType =
  | "description"
  | "highlights"
  | "things_to_do"
  | "tips"
  | "improve_existing"
  | "all";

export type AIContentTone =
  | "informative"
  | "professional"
  | "friendly"
  | "travel_editorial";

export type AIContentLength = "short" | "medium" | "detailed";

export interface AdminAIGeneratedFields {
  description: string | null;
  highlights: string[] | null;
  experiences: string | null;
  tips: string | null;
}

export interface AdminAIContentGenerateRequest {
  destinationId: number;
  contentType: AIContentType;
  tone: AIContentTone;
  length: AIContentLength;
  factualNotes?: string | null;
}

export interface AdminAIContentGenerateResponse {
  destinationId: number;
  destinationName: string;
  destinationUpdatedAt: string | null;
  destinationVersionToken: string | null;
  contentType: AIContentType;
  tone: AIContentTone;
  length: AIContentLength;
  generatedContent: AdminAIGeneratedFields;
  existingContent: AdminAIGeneratedFields;
  sourceFieldsUsed: string[];
  missingInformationWarnings: string[];
  validationStatus: "valid" | "valid_with_warnings";
  provider: string;
  model: string;
  draftNotice: string;
}

export const AI_CONTENT_TYPE_OPTIONS: Array<{
  value: AIContentType;
  label: string;
  fieldMapping: string;
}> = [
  {
    value: "description",
    label: "Destination Description",
    fieldMapping: "Maps to destination.description",
  },
  {
    value: "highlights",
    label: "Destination Highlights",
    fieldMapping: "Maps to destination.highlights (list)",
  },
  {
    value: "things_to_do",
    label: "Things to Do",
    fieldMapping: "Maps to destination.experiences",
  },
  {
    value: "tips",
    label: "Travel Tips",
    fieldMapping: "Maps to destination.tips",
  },
  {
    value: "improve_existing",
    label: "Improve Existing Content",
    fieldMapping: "Refines populated description, highlights, experiences, and tips",
  },
  {
    value: "all",
    label: "Generate All Supported Content",
    fieldMapping: "Combined draft for description, highlights, experiences, and tips",
  },
];

export const AI_TONE_OPTIONS: Array<{ value: AIContentTone; label: string }> = [
  { value: "informative", label: "Informative" },
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "travel_editorial", label: "Travel editorial" },
];

export const AI_LENGTH_OPTIONS: Array<{ value: AIContentLength; label: string }> = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "detailed", label: "Detailed" },
];

export async function generateAdminDestinationContent(
  payload: AdminAIContentGenerateRequest,
  options: ApiRequestOptions
): Promise<AdminAIContentGenerateResponse> {
  return fetchApiWithClerkAuth<AdminAIContentGenerateResponse>(
    "/api/admin/ai/content/generate",
    {
      method: "POST",
      body: payload,
      token: options.token,
      signal: options.signal,
      unreachableMessage:
        "Unable to reach the AI content generation service right now.",
    }
  );
}
