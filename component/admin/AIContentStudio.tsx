"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  ExternalLink,
  FileCheck,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  getAdminDestinationById,
  getAdminDestinations,
  updateAdminDestination,
  type AdminDestinationPayload,
} from "@/lib/api/admin";
import {
  AI_CONTENT_TYPE_OPTIONS,
  AI_LENGTH_OPTIONS,
  AI_TONE_OPTIONS,
  DestinationApiError,
  generateAdminDestinationContent,
  isAbortError,
  type AIContentLength,
  type AIContentTone,
  type AIContentType,
  type AdminAIContentGenerateResponse,
} from "@/lib/api/adminAI";
import { formatIstDateTime } from "@/lib/api/adminUsers";
import {
  fetchWithClerkTokenRefresh,
  type Destination,
} from "@/lib/api/destinations";

type EditableFieldKey = "description" | "highlights" | "experiences" | "tips";

const FIELD_DISPLAY_META: Record<
  EditableFieldKey,
  { label: string; dbColumn: string }
> = {
  description: {
    label: "Destination Description",
    dbColumn: "description",
  },
  highlights: {
    label: "Destination Highlights",
    dbColumn: "highlights",
  },
  experiences: {
    label: "Things to Do",
    dbColumn: "experiences",
  },
  tips: {
    label: "Travel Tips",
    dbColumn: "tips",
  },
};

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function normalizeHighlightsList(items: string[]): string[] {
  return items.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function listsEqual(a: string[] | null | undefined, b: string[] | null | undefined): boolean {
  const cleanA = normalizeHighlightsList(a ?? []);
  const cleanB = normalizeHighlightsList(b ?? []);
  if (cleanA.length !== cleanB.length) return false;
  return cleanA.every((item, idx) => item === cleanB[idx]);
}

function stringsEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  return (a ?? "").trim() === (b ?? "").trim();
}

export default function AIContentStudio() {
  const searchParams = useSearchParams();
  const initialDestParam = searchParams.get("destinationId")?.trim() || "";
  const { isLoaded, isSignedIn, getToken } = useAuth();

  // Destination selector state
  const [destSearchInput, setDestSearchInput] = useState("");
  const [debouncedDestSearch, setDebouncedDestSearch] = useState("");
  const [destOptions, setDestOptions] = useState<Destination[]>([]);
  const [resolvedListKey, setResolvedListKey] = useState("");
  const [destListError, setDestListError] = useState<string | null>(null);

  const [selectedDestId, setSelectedDestId] = useState<number | null>(() => {
    const parsed = Number(initialDestParam);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  });
  const selectedDestIdRef = useRef<number | null>(selectedDestId);
  useEffect(() => {
    selectedDestIdRef.current = selectedDestId;
  }, [selectedDestId]);

  const [selectedDestinationState, setSelectedDestination] = useState<Destination | null>(
    null
  );
  const [resolvedDetailKey, setResolvedDetailKey] = useState("");
  const [destDetailError, setDestDetailError] = useState<string | null>(null);

  const activeListKey = `${isLoaded}|${Boolean(isSignedIn)}|${debouncedDestSearch}`;
  const destListLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedListKey !== activeListKey);

  const activeDetailKey = `${isLoaded}|${Boolean(isSignedIn)}|${selectedDestId ?? ""}`;
  const destDetailLoading =
    Boolean(isSignedIn) &&
    selectedDestId !== null &&
    resolvedDetailKey !== activeDetailKey;
  const selectedDestination =
    selectedDestId !== null ? selectedDestinationState : null;

  // Generation parameters
  const [contentType, setContentType] = useState<AIContentType>("description");
  const [tone, setTone] = useState<AIContentTone>("informative");
  const [length, setLength] = useState<AIContentLength>("medium");
  const [factualNotes, setFactualNotes] = useState("");

  // Active generation & draft state
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [draft, setDraft] = useState<AdminAIContentGenerateResponse | null>(null);

  const [editedDescription, setEditedDescription] = useState("");
  const [editedHighlights, setEditedHighlights] = useState<string[]>([]);
  const [editedExperiences, setEditedExperiences] = useState("");
  const [editedTips, setEditedTips] = useState("");
  const [selectedFields, setSelectedFields] = useState<Record<EditableFieldKey, boolean>>({
    description: false,
    highlights: false,
    experiences: false,
    tips: false,
  });
  const [hasDraftEdits, setHasDraftEdits] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Review & save workflow state
  const [isPreparingReview, setIsPreparingReview] = useState(false);
  const [reviewRecord, setReviewRecord] = useState<Destination | null>(null);
  const [reviewConflictFields, setReviewConflictFields] = useState<string[]>([]);
  const [reviewTimestampMismatch, setReviewTimestampMismatch] = useState(false);
  const [conflictAcknowledged, setConflictAcknowledged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const genAbortRef = useRef<AbortController | null>(null);
  const genSeqRef = useRef(0);

  // Debounce destination selector search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedDestSearch(destSearchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [destSearchInput]);

  // Load destinations for searchable selector
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadOptions() {
      try {
        const res = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminDestinations({
              search: debouncedDestSearch,
              page: 1,
              pageSize: 50,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setDestOptions(res.items);
        setDestListError(null);
        setResolvedListKey(activeListKey);

        if (selectedDestIdRef.current === null && res.items.length > 0) {
          setSelectedDestId(res.items[0].id);
        }
      } catch (err) {
        if (isAbortError(err)) return;
        setDestListError(
          err instanceof Error
            ? err.message
            : "Unable to load destinations for selection."
        );
        setResolvedListKey(activeListKey);
      }
    }

    void loadOptions();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, debouncedDestSearch, activeListKey]);

  // Load full selected destination detail whenever selectedDestId changes
  useEffect(() => {
    if (!isLoaded || !isSignedIn || selectedDestId === null) {
      return;
    }
    const controller = new AbortController();
    const targetId = selectedDestId;

    async function loadSelected() {
      try {
        const record = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminDestinationById(targetId, {
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setSelectedDestination(record);
        setDestDetailError(null);
        setResolvedDetailKey(activeDetailKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setSelectedDestination(null);
        setDestDetailError(
          err instanceof Error
            ? err.message
            : "Unable to load the selected destination record."
        );
        setResolvedDetailKey(activeDetailKey);
      }
    }

    void loadSelected();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, selectedDestId, activeDetailKey]);

  useEffect(() => {
    if (!reviewRecord || isSaving) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setReviewRecord(null);
        setSaveError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reviewRecord, isSaving]);

  useEffect(() => {
    return () => {
      genAbortRef.current?.abort();
    };
  }, []);

  const clearDraftState = () => {
    setDraft(null);
    setEditedDescription("");
    setEditedHighlights([]);
    setEditedExperiences("");
    setEditedTips("");
    setSelectedFields({
      description: false,
      highlights: false,
      experiences: false,
      tips: false,
    });
    setHasDraftEdits(false);
    setGenError(null);
    setReviewRecord(null);
    setSaveError(null);
  };

  const handleDestinationChange = (nextIdStr: string) => {
    const nextId = Number(nextIdStr);
    if (!Number.isInteger(nextId) || nextId <= 0 || nextId === selectedDestId) {
      return;
    }
    if (
      draft &&
      !window.confirm(
        hasDraftEdits
          ? "You have unsaved edits in your AI draft. Switch destination and discard this draft?"
          : "Discard the current AI draft and switch to the selected destination?"
      )
    ) {
      return;
    }

    genAbortRef.current?.abort();
    genSeqRef.current += 1;
    setIsGenerating(false);
    clearDraftState();
    setSaveSuccessMessage(null);
    setSelectedDestId(nextId);
  };

  const runGeneration = async () => {
    if (!selectedDestination || isGenerating) return;

    genAbortRef.current?.abort();
    const controller = new AbortController();
    genAbortRef.current = controller;
    const reqSeq = ++genSeqRef.current;
    const reqDestId = selectedDestination.id;

    setIsGenerating(true);
    setGenError(null);
    setSaveSuccessMessage(null);

    try {
      const token = await getToken();
      if (controller.signal.aborted) return;

      const result = await generateAdminDestinationContent(
        {
          destinationId: reqDestId,
          contentType,
          tone,
          length,
          factualNotes: factualNotes.trim() || null,
        },
        { token, signal: controller.signal }
      );

      if (
        controller.signal.aborted ||
        genSeqRef.current !== reqSeq ||
        selectedDestIdRef.current !== reqDestId
      ) {
        return;
      }

      setDraft(result);
      setEditedDescription(result.generatedContent.description ?? "");
      setEditedHighlights(result.generatedContent.highlights ?? []);
      setEditedExperiences(result.generatedContent.experiences ?? "");
      setEditedTips(result.generatedContent.tips ?? "");
      setSelectedFields({
        description: result.generatedContent.description !== null,
        highlights: result.generatedContent.highlights !== null,
        experiences: result.generatedContent.experiences !== null,
        tips: result.generatedContent.tips !== null,
      });
      setHasDraftEdits(false);
    } catch (err) {
      if (
        isAbortError(err) ||
        genSeqRef.current !== reqSeq ||
        selectedDestIdRef.current !== reqDestId
      ) {
        return;
      }
      if (err instanceof DestinationApiError) {
        setGenError(err.message);
      } else {
        setGenError(
          err instanceof Error
            ? err.message
            : "Unable to generate AI content right now."
        );
      }
    } finally {
      if (genSeqRef.current === reqSeq) {
        setIsGenerating(false);
      }
    }
  };

  const handleRegenerateClick = () => {
    if (
      hasDraftEdits &&
      !window.confirm(
        "Regenerating will replace your manual edits in the current draft. Continue?"
      )
    ) {
      return;
    }
    void runGeneration();
  };

  const handleDiscardDraft = () => {
    if (
      hasDraftEdits &&
      !window.confirm("Discard this AI draft and all unsaved manual edits?")
    ) {
      return;
    }
    clearDraftState();
  };

  const activeDraftFieldKeys: EditableFieldKey[] = draft
    ? (["description", "highlights", "experiences", "tips"] as EditableFieldKey[]).filter(
        (key) => draft.generatedContent[key] !== null
      )
    : [];

  const handleCopyContent = async () => {
    if (!draft) return;
    const sections: string[] = [];
    if (draft.generatedContent.description !== null && editedDescription.trim()) {
      sections.push(`Description:\n${editedDescription.trim()}`);
    }
    if (draft.generatedContent.highlights !== null) {
      const cleaned = normalizeHighlightsList(editedHighlights);
      if (cleaned.length > 0) {
        sections.push(
          `Highlights:\n${cleaned.map((item) => `- ${item}`).join("\n")}`
        );
      }
    }
    if (draft.generatedContent.experiences !== null && editedExperiences.trim()) {
      sections.push(`Things to Do:\n${editedExperiences.trim()}`);
    }
    if (draft.generatedContent.tips !== null && editedTips.trim()) {
      sections.push(`Travel Tips:\n${editedTips.trim()}`);
    }
    if (sections.length === 0) return;

    try {
      await navigator.clipboard.writeText(sections.join("\n\n"));
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      setGenError("Clipboard access is unavailable in this browser context.");
    }
  };

  const selectedKeysToApply = activeDraftFieldKeys.filter((k) => selectedFields[k]);

  const validateSelectedDraftFields = (): string | null => {
    if (selectedKeysToApply.length === 0) {
      return "Select at least one generated content field before applying changes.";
    }
    if (selectedFields.description && !editedDescription.trim()) {
      return "Description is selected for application but cannot be blank.";
    }
    if (
      selectedFields.highlights &&
      normalizeHighlightsList(editedHighlights).length === 0
    ) {
      return "Highlights is selected for application but has no non-empty items.";
    }
    if (selectedFields.experiences && !editedExperiences.trim()) {
      return "Things to Do is selected for application but cannot be blank.";
    }
    if (selectedFields.tips && !editedTips.trim()) {
      return "Travel Tips is selected for application but cannot be blank.";
    }
    return null;
  };

  const computeDraftConflicts = (
    fresh: Destination,
    currentDraft: AdminAIContentGenerateResponse
  ): { conflicts: string[]; versionChanged: boolean } => {
    const conflicts: string[] = [];
    if (
      selectedFields.description &&
      !stringsEqual(fresh.description, currentDraft.existingContent.description)
    ) {
      conflicts.push("Description");
    }
    if (
      selectedFields.highlights &&
      !listsEqual(fresh.highlights, currentDraft.existingContent.highlights)
    ) {
      conflicts.push("Highlights");
    }
    if (
      selectedFields.experiences &&
      !stringsEqual(fresh.experiences, currentDraft.existingContent.experiences)
    ) {
      conflicts.push("Things to Do");
    }
    if (
      selectedFields.tips &&
      !stringsEqual(fresh.tips, currentDraft.existingContent.tips)
    ) {
      conflicts.push("Travel Tips");
    }

    const versionChanged =
      Boolean(
        currentDraft.destinationVersionToken &&
          fresh.versionToken &&
          fresh.versionToken !== currentDraft.destinationVersionToken
      ) ||
      Boolean(
        currentDraft.destinationUpdatedAt &&
          fresh.updatedAt &&
          fresh.updatedAt !== currentDraft.destinationUpdatedAt
      );

    return { conflicts, versionChanged };
  };

  const openReviewModal = async () => {
    if (!draft || !selectedDestination || isPreparingReview) return;
    const invalidMsg = validateSelectedDraftFields();
    if (invalidMsg) {
      setGenError(invalidMsg);
      return;
    }

    setGenError(null);
    setSaveError(null);
    setIsPreparingReview(true);
    setConflictAcknowledged(false);

    try {
      const fresh = await fetchWithClerkTokenRefresh(getToken, (token) =>
        getAdminDestinationById(selectedDestination.id, { token })
      );

      const { conflicts, versionChanged } = computeDraftConflicts(fresh, draft);
      setReviewTimestampMismatch(versionChanged);
      setReviewConflictFields(conflicts);
      setReviewRecord(fresh);
    } catch (err) {
      setGenError(
        err instanceof Error
          ? err.message
          : "Unable to verify latest destination record before saving."
      );
    } finally {
      setIsPreparingReview(false);
    }
  };

  const handleConfirmApply = async () => {
    if (!reviewRecord || !draft || isSaving) return;
    const hasConflict = reviewTimestampMismatch || reviewConflictFields.length > 0;
    if (hasConflict && !conflictAcknowledged) {
      setSaveError(
        "Please acknowledge the newer database changes before saving this draft."
      );
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    const payload: AdminDestinationPayload = {
      name: reviewRecord.name,
      slug: reviewRecord.slug,
      district: reviewRecord.district,
      category: reviewRecord.category || "Kerala",
      latitude: reviewRecord.latitude,
      longitude: reviewRecord.longitude,
      image: reviewRecord.image,
      cardDescription: reviewRecord.cardDescription,
      description: selectedFields.description
        ? editedDescription.trim()
        : reviewRecord.description,
      introduction: reviewRecord.introduction,
      highlights: selectedFields.highlights
        ? normalizeHighlightsList(editedHighlights)
        : reviewRecord.highlights,
      experiences: selectedFields.experiences
        ? editedExperiences.trim()
        : reviewRecord.experiences,
      bestTime: reviewRecord.bestTime,
      duration: reviewRecord.duration,
      gettingThere: reviewRecord.gettingThere,
      stay: reviewRecord.stay,
      itinerary: reviewRecord.itinerary,
      tips: selectedFields.tips ? editedTips.trim() : reviewRecord.tips,
      expectedVersion:
        reviewRecord.versionToken ?? draft.destinationVersionToken ?? undefined,
    };

    try {
      const token = await getToken();
      const updated = await updateAdminDestination(reviewRecord.id, payload, {
        token,
      });
      setSelectedDestination(updated);
      setDestOptions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      const appliedLabels = selectedKeysToApply
        .map((k) => FIELD_DISPLAY_META[k].label)
        .join(", ");
      clearDraftState();
      setSaveSuccessMessage(
        `Applied approved AI changes (${appliedLabels}) to "${updated.name}" while preserving all unrelated destination fields.`
      );
    } catch (err) {
      if (err instanceof DestinationApiError && err.status === 409) {
        try {
          const latest = await fetchWithClerkTokenRefresh(getToken, (token) =>
            getAdminDestinationById(reviewRecord.id, { token })
          );
          const { conflicts, versionChanged } = computeDraftConflicts(
            latest,
            draft
          );
          setReviewRecord(latest);
          setSelectedDestination(latest);
          setDestOptions((prev) =>
            prev.map((item) => (item.id === latest.id ? latest : item))
          );
          setReviewTimestampMismatch(versionChanged || true);
          setReviewConflictFields(conflicts);
          setConflictAcknowledged(false);
          setSaveError(
            `${err.message} The latest record has been loaded into this review dialog — verify the changes and confirm before saving again.`
          );
        } catch {
          setConflictAcknowledged(false);
          setSaveError(
            `${err.message} Close and re-open Review & Save to inspect the latest destination record.`
          );
        }
      } else {
        setSaveError(
          err instanceof Error
            ? err.message
            : "Failed to save approved changes to the destination record."
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const selectedTypeMeta = AI_CONTENT_TYPE_OPTIONS.find(
    (opt) => opt.value === contentType
  );
  const hasConflict = reviewTimestampMismatch || reviewConflictFields.length > 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Breadcrumb & Header */}
      <div className="rounded-2xl border border-[#e5e2d8] bg-white p-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]"
        >
          <Link href="/admin" className="hover:underline">
            Admin Studio
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>AI Tools</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-[#14291c]">AI Content Studio</span>
        </nav>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-3xl text-[#14291c]">
              AI Content Studio
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-gray-600">
              Draft and refine destination copy strictly from stored Kerala
              Explorer database facts. Nothing is written to the database until
              you review and explicitly approve changes.
            </p>
          </div>
          {selectedDestination && (
            <Link
              href={`/admin/destinations/${selectedDestination.id}/edit`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#14291c]/20 px-4 py-2.5 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
            >
              <span>Open Full Editor</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {saveSuccessMessage && (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <span>{saveSuccessMessage}</span>
          </div>
          {selectedDestination && (
            <Link
              href={`/admin/destinations/${selectedDestination.id}/edit`}
              className="shrink-0 text-xs font-semibold text-emerald-900 underline"
            >
              Inspect Destination Record
            </Link>
          )}
        </div>
      )}

      {/* Destination Selector & Context */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-5 lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
              Step 1 · Select Destination
            </p>
            <h3 className="mt-1 font-serif text-xl text-[#14291c]">
              Destination Source
            </h3>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={destSearchInput}
              onChange={(e) => setDestSearchInput(e.target.value)}
              placeholder="Filter destinations by name or district..."
              aria-label="Filter destinations"
              className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-3 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="ai-destination-select"
              className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              Catalogue Entry
            </label>
            <select
              id="ai-destination-select"
              value={selectedDestId ?? ""}
              onChange={(e) => handleDestinationChange(e.target.value)}
              disabled={destListLoading || destOptions.length === 0}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2.5 text-xs font-medium text-[#14291c] outline-none focus:border-[#A27C45] disabled:opacity-60"
            >
              {destOptions.length === 0 ? (
                <option value="">
                  {destListLoading
                    ? "Loading destinations..."
                    : "No matching destinations"}
                </option>
              ) : (
                destOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.district ? ` · ${item.district}` : ""}
                    {item.category ? ` (${item.category})` : ""}
                  </option>
                ))
              )}
            </select>
            {destListError && (
              <p className="mt-2 text-xs text-red-700">{destListError}</p>
            )}
          </div>

          {/* Selected Destination Fact Summary */}
          {destDetailLoading ? (
            <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F2] p-4 text-xs text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#A27C45]" />
              Loading destination record...
            </div>
          ) : destDetailError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              {destDetailError}
            </div>
          ) : selectedDestination ? (
            <dl className="space-y-2 rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-gray-500">District</dt>
                <dd className="font-medium text-[#14291c]">
                  {selectedDestination.district || "Not recorded"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gray-500">Category</dt>
                <dd className="font-medium text-[#14291c]">
                  {selectedDestination.category || "Not recorded"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gray-500">Best Time</dt>
                <dd className="font-medium text-[#14291c]">
                  {selectedDestination.bestTime || "Not recorded"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gray-500">Last Updated</dt>
                <dd className="font-medium text-[#14291c]">
                  {formatIstDateTime(selectedDestination.updatedAt)}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>

        {/* Step 2: Generation Controls */}
        <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-5 lg:col-span-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
              Step 2 · Configure AI Draft
            </p>
            <h3 className="mt-1 font-serif text-xl text-[#14291c]">
              Content Parameters
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label
                htmlFor="ai-content-type"
                className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
              >
                Content Type
              </label>
              <select
                id="ai-content-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as AIContentType)}
                disabled={isGenerating}
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2.5 text-xs font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {AI_CONTENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {selectedTypeMeta && (
                <p className="mt-1 text-[11px] text-gray-500">
                  {selectedTypeMeta.fieldMapping}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="ai-tone"
                className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
              >
                Tone (Indian English)
              </label>
              <select
                id="ai-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as AIContentTone)}
                disabled={isGenerating}
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2.5 text-xs font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {AI_TONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-length"
                className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
              >
                Length
              </label>
              <select
                id="ai-length"
                value={length}
                onChange={(e) => setLength(e.target.value as AIContentLength)}
                disabled={isGenerating}
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2.5 text-xs font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {AI_LENGTH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ai-factual-notes"
                className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
              >
                Optional Administrator Factual Notes
              </label>
              <span className="text-[11px] text-gray-400">
                {factualNotes.length} / 1200
              </span>
            </div>
            <textarea
              id="ai-factual-notes"
              rows={3}
              maxLength={1200}
              value={factualNotes}
              onChange={(e) => setFactualNotes(e.target.value)}
              disabled={isGenerating}
              placeholder="Add only verified local facts you want reflected (for example, seasonal waterfall flow or recent walkway improvements)."
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          {genError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{genError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-gray-500">
              Uses existing destination fields only · Never saves automatically
            </p>
            <button
              type="button"
              onClick={() => void runGeneration()}
              disabled={!selectedDestination || destDetailLoading || isGenerating}
              className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Draft...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Content
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Draft Workspace */}
      {isGenerating && !draft ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#e5e2d8] bg-white py-16 text-center"
        >
          <Loader2 className="h-7 w-7 animate-spin text-[#A27C45]" />
          <p className="text-xs font-semibold uppercase tracking-[2px] text-[#14291c]">
            Drafting Grounded Content with Gemini...
          </p>
          <p className="max-w-md text-xs text-gray-500">
            Validating response structure against Kerala Explorer destination
            fields. Your saved record remains untouched.
          </p>
        </div>
      ) : !draft ? (
        <div className="rounded-2xl border border-dashed border-[#e5e2d8] bg-white p-10 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-[#A27C45]" />
          <h3 className="mt-3 font-serif text-2xl text-[#14291c]">
            Ready to Draft Destination Content
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm text-gray-500">
            Choose a destination and content type above, then click{" "}
            <strong className="font-medium text-[#14291c]">
              Generate Content
            </strong>{" "}
            to inspect existing database copy alongside an editable AI draft.
          </p>
        </div>
      ) : (
        <section className="space-y-5">
          {/* AI Draft Notice & Metadata */}
          <div className="space-y-4 rounded-2xl border border-[#A27C45]/40 bg-white p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-[#F8F7F2] p-2 text-[#A27C45]">
                  <FileCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[2px] text-[#A27C45]">
                    AI Draft · Requires Administrator Review
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#14291c]">
                    {draft.draftNotice}
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    Destination: <strong>{draft.destinationName}</strong> ·
                    Model: {draft.model} · Validation:{" "}
                    {draft.validationStatus === "valid_with_warnings"
                      ? "Valid with warnings"
                      : "Valid"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyContent()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45]"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Content
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleRegenerateClick}
                  disabled={isGenerating}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Regenerate
                </button>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Discard Draft
                </button>
                <button
                  type="button"
                  onClick={() => void openReviewModal()}
                  disabled={isPreparingReview || isGenerating}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#14291c] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45] disabled:opacity-50"
                >
                  {isPreparingReview ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Checking Latest...
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Review &amp; Apply
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Source fields chips */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#e5e2d8] pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                Source Fields Used:
              </span>
              {draft.sourceFieldsUsed.map((field) => (
                <span
                  key={field}
                  className="rounded-full border border-[#e5e2d8] bg-[#F8F7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#14291c]"
                >
                  {field}
                </span>
              ))}
            </div>

            {/* Missing Information Warnings */}
            {draft.missingInformationWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  Missing-Information &amp; Verification Warnings
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {draft.missingInformationWarnings.map((warning, idx) => (
                    <li key={idx}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Side-by-Side Comparison Panels */}
          <div className="space-y-5">
            {activeDraftFieldKeys.map((fieldKey) => {
              const meta = FIELD_DISPLAY_META[fieldKey];
              const existingVal = draft.existingContent[fieldKey];

              return (
                <div
                  key={fieldKey}
                  className="rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e2d8] pb-3.5">
                    <div>
                      <h4 className="font-serif text-xl text-[#14291c]">
                        {meta.label}
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        Target field: <code>{meta.dbColumn}</code>
                      </p>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e5e2d8] bg-[#F8F7F2] px-3.5 py-1.5 text-xs font-semibold text-[#14291c]">
                      <input
                        type="checkbox"
                        checked={selectedFields[fieldKey]}
                        onChange={(e) =>
                          setSelectedFields((prev) => ({
                            ...prev,
                            [fieldKey]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#14291c]"
                      />
                      Apply This Field
                    </label>
                  </div>

                  <div className="mt-4 grid gap-5 lg:grid-cols-2">
                    {/* Left: Existing Content */}
                    <div className="flex flex-col rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-4">
                      <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                        Existing Database Content
                      </span>
                      {fieldKey === "highlights" ? (
                        Array.isArray(existingVal) && existingVal.length > 0 ? (
                          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-6 text-[#14291c]">
                            {existingVal.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-3 text-xs italic text-gray-500">
                            No highlights currently recorded in the database.
                          </p>
                        )
                      ) : typeof existingVal === "string" &&
                        existingVal.trim() ? (
                        <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-[#14291c]">
                          {existingVal}
                        </p>
                      ) : (
                        <p className="mt-3 text-xs italic text-gray-500">
                          No existing content recorded for {meta.label.toLowerCase()}.
                        </p>
                      )}
                    </div>

                    {/* Right: Editable AI Draft */}
                    <div className="flex flex-col rounded-xl border border-[#A27C45]/40 bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                          Editable AI Draft
                        </span>
                        {fieldKey !== "highlights" && (
                          <span className="text-[11px] text-gray-500">
                            {countWords(
                              fieldKey === "description"
                                ? editedDescription
                                : fieldKey === "experiences"
                                  ? editedExperiences
                                  : editedTips
                            )}{" "}
                            words ·{" "}
                            {
                              (fieldKey === "description"
                                ? editedDescription
                                : fieldKey === "experiences"
                                  ? editedExperiences
                                  : editedTips
                              ).length
                            }{" "}
                            chars
                          </span>
                        )}
                      </div>

                      {fieldKey === "highlights" ? (
                        <div className="mt-3 space-y-2">
                          {editedHighlights.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item}
                                aria-label={`Highlight ${idx + 1}`}
                                onChange={(e) => {
                                  const next = [...editedHighlights];
                                  next[idx] = e.target.value;
                                  setEditedHighlights(next);
                                  setHasDraftEdits(true);
                                }}
                                className="w-full rounded-lg border border-[#e5e2d8] bg-[#F8F7F2]/50 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
                              />
                              <button
                                type="button"
                                aria-label={`Remove highlight ${idx + 1}`}
                                onClick={() => {
                                  setEditedHighlights((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  );
                                  setHasDraftEdits(true);
                                }}
                                className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              setEditedHighlights((prev) => [...prev, ""]);
                              setHasDraftEdits(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-3.5 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Highlight
                          </button>
                        </div>
                      ) : (
                        <textarea
                          rows={8}
                          aria-label={`Edit ${meta.label} draft`}
                          value={
                            fieldKey === "description"
                              ? editedDescription
                              : fieldKey === "experiences"
                                ? editedExperiences
                                : editedTips
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (fieldKey === "description") setEditedDescription(val);
                            else if (fieldKey === "experiences")
                              setEditedExperiences(val);
                            else setEditedTips(val);
                            setHasDraftEdits(true);
                          }}
                          className="mt-3 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/40 p-3 text-xs leading-6 text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Explicit Review & Save Confirmation Modal */}
      {reviewRecord && draft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-apply-modal-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5e2d8] bg-white p-6 shadow-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
              Final Approval Required
            </p>
            <h3
              id="review-apply-modal-title"
              className="mt-1.5 font-serif text-2xl text-[#14291c]"
            >
              Confirm Updates to {reviewRecord.name}
            </h3>
            <p className="mt-2 text-xs leading-6 text-gray-600">
              Only the selected fields below will be updated. Image, coordinates,
              slug, district, category, seasonal timing, duration, transport,
              stay, itinerary, card description, introduction, and unselected
              fields remain preserved unchanged.
            </p>

            {hasConflict && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  Stale Draft Conflict Detected
                </p>
                <p className="mt-1.5 leading-5">
                  The saved destination record changed after this AI draft was
                  generated
                  {reviewConflictFields.length > 0
                    ? ` (modified fields: ${reviewConflictFields.join(", ")})`
                    : ""}
                  . Review carefully before overwriting newer content.
                </p>
                <label className="mt-3 flex cursor-pointer items-start gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={conflictAcknowledged}
                    onChange={(e) => setConflictAcknowledged(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#14291c]"
                  />
                  <span>
                    I have reviewed the conflict warning and want to apply my
                    selected draft changes.
                  </span>
                </label>
              </div>
            )}

            <div className="mt-4 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                Fields Selected to Save ({selectedKeysToApply.length})
              </p>
              <ul className="space-y-2 text-xs">
                {selectedKeysToApply.map((k) => (
                  <li
                    key={k}
                    className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-3"
                  >
                    <p className="font-semibold text-[#14291c]">
                      {FIELD_DISPLAY_META[k].label}
                    </p>
                    <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-gray-600">
                      {k === "highlights"
                        ? normalizeHighlightsList(editedHighlights).join(" · ")
                        : k === "description"
                          ? editedDescription.trim()
                          : k === "experiences"
                            ? editedExperiences.trim()
                            : editedTips.trim()}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {saveError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {saveError}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!isSaving) {
                    setReviewRecord(null);
                    setSaveError(null);
                  }
                }}
                disabled={isSaving}
                className="rounded-full border border-[#e5e2d8] px-5 py-2.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmApply()}
                disabled={isSaving || (hasConflict && !conflictAcknowledged)}
                className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Confirm &amp; Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
