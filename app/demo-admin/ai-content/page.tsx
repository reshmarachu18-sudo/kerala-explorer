"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import {
  AI_CONTENT_TYPE_OPTIONS,
  AI_LENGTH_OPTIONS,
  AI_TONE_OPTIONS,
  type AIContentLength,
  type AIContentTone,
  type AIContentType,
} from "@/lib/api/adminAI";
import { generateSimulatedAIContent } from "@/lib/demoAdminData";

type EditableFieldKey = "description" | "highlights" | "experiences" | "tips";
type ReviewTabKey = "all" | EditableFieldKey;

const FIELD_META: Record<EditableFieldKey, { label: string }> = {
  description: { label: "Destination Description" },
  highlights: { label: "Destination Highlights" },
  experiences: { label: "Things to Do" },
  tips: { label: "Travel Tips" },
};

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export default function DemoAIContentStudioPage() {
  const { destinations, updateDestination, resetNonce } = useDemoAdmin();

  const [destSearch, setDestSearch] = useState("");
  const [selectedDestId, setSelectedDestId] = useState<number | null>(
    () => destinations[0]?.id ?? null
  );

  const [contentType, setContentType] = useState<AIContentType>("all");
  const [tone, setTone] = useState<AIContentTone>("travel_editorial");
  const [length, setLength] = useState<AIContentLength>("medium");
  const [factualNotes, setFactualNotes] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<ReviewTabKey>("all");
  const [simulatedMeta, setSimulatedMeta] = useState<{
    destinationId: number;
    destinationName: string;
    modelLabel: string;
    sourceFieldsUsed: string[];
  } | null>(null);

  const [editedDescription, setEditedDescription] = useState("");
  const [editedHighlights, setEditedHighlights] = useState<string[]>([]);
  const [editedExperiences, setEditedExperiences] = useState("");
  const [editedTips, setEditedTips] = useState("");
  const [selectedFields, setSelectedFields] = useState<
    Record<EditableFieldKey, boolean>
  >({
    description: false,
    highlights: false,
    experiences: false,
    tips: false,
  });

  const [copiedNotice, setCopiedNotice] = useState(false);
  const [applySuccessMessage, setApplySuccessMessage] = useState<string | null>(
    null
  );

  const timerRef = useRef<number | null>(null);

  const [seenResetNonce, setSeenResetNonce] = useState(resetNonce);
  if (seenResetNonce !== resetNonce) {
    setSeenResetNonce(resetNonce);
    setSimulatedMeta(null);
    setActiveTab("all");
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
    setApplySuccessMessage(null);
    if (destinations[0]) {
      setSelectedDestId(destinations[0].id);
    }
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const filteredDestinations = useMemo(() => {
    const q = destSearch.trim().toLowerCase();
    if (!q) return destinations;
    return destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.district || "").toLowerCase().includes(q) ||
        (d.category || "").toLowerCase().includes(q)
    );
  }, [destinations, destSearch]);

  const activeDestId =
    selectedDestId !== null &&
    destinations.some((d) => d.id === selectedDestId)
      ? selectedDestId
      : destinations[0]?.id ?? null;

  const selectedDestination =
    destinations.find((d) => d.id === activeDestId) ?? null;

  const handleGenerate = () => {
    if (!selectedDestination || isGenerating) return;
    setApplySuccessMessage(null);
    setIsGenerating(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    const targetDest = selectedDestination;
    timerRef.current = window.setTimeout(() => {
      const result = generateSimulatedAIContent({
        destination: targetDest,
        contentType,
        tone,
        length,
        factualNotes,
      });

      const gen = result.generatedContent;
      setSimulatedMeta({
        destinationId: targetDest.id,
        destinationName: targetDest.name,
        modelLabel: result.modelLabel,
        sourceFieldsUsed: result.sourceFieldsUsed,
      });
      setActiveTab("all");
      setEditedDescription(gen.description ?? "");
      setEditedHighlights(gen.highlights ? [...gen.highlights] : []);
      setEditedExperiences(gen.experiences ?? "");
      setEditedTips(gen.tips ?? "");
      setSelectedFields({
        description: Boolean(gen.description),
        highlights: Boolean(gen.highlights && gen.highlights.length > 0),
        experiences: Boolean(gen.experiences),
        tips: Boolean(gen.tips),
      });
      setIsGenerating(false);
      timerRef.current = null;
    }, 350);
  };

  const handleDiscardDraft = () => {
    setSimulatedMeta(null);
    setActiveTab("all");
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
  };

  const handleCopyDraft = async () => {
    if (!simulatedMeta) return;
    const sections: string[] = [];
    if (editedDescription.trim()) {
      sections.push(`Description:\n${editedDescription.trim()}`);
    }
    const cleanHighlights = editedHighlights
      .map((h) => h.trim())
      .filter(Boolean);
    if (cleanHighlights.length > 0) {
      sections.push(
        `Highlights:\n${cleanHighlights.map((h) => `- ${h}`).join("\n")}`
      );
    }
    if (editedExperiences.trim()) {
      sections.push(`Things to Do:\n${editedExperiences.trim()}`);
    }
    if (editedTips.trim()) {
      sections.push(`Travel Tips:\n${editedTips.trim()}`);
    }
    if (sections.length === 0) return;

    try {
      await navigator.clipboard.writeText(sections.join("\n\n"));
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const hasAnySelectedField =
    (selectedFields.description && Boolean(editedDescription.trim())) ||
    (selectedFields.highlights &&
      editedHighlights.some((h) => Boolean(h.trim()))) ||
    (selectedFields.experiences && Boolean(editedExperiences.trim())) ||
    (selectedFields.tips && Boolean(editedTips.trim()));

  const handleApplyToDemoDestination = () => {
    if (!simulatedMeta || !selectedDestination || !hasAnySelectedField) return;

    const patch: Partial<{
      description: string | null;
      highlights: string[];
      experiences: string | null;
      tips: string | null;
    }> = {};
    const appliedNames: string[] = [];

    if (selectedFields.description && editedDescription.trim()) {
      patch.description = editedDescription.trim();
      appliedNames.push(FIELD_META.description.label);
    }
    if (
      selectedFields.highlights &&
      editedHighlights.some((h) => Boolean(h.trim()))
    ) {
      patch.highlights = editedHighlights.map((h) => h.trim()).filter(Boolean);
      appliedNames.push(FIELD_META.highlights.label);
    }
    if (selectedFields.experiences && editedExperiences.trim()) {
      patch.experiences = editedExperiences.trim();
      appliedNames.push(FIELD_META.experiences.label);
    }
    if (selectedFields.tips && editedTips.trim()) {
      patch.tips = editedTips.trim();
      appliedNames.push(FIELD_META.tips.label);
    }

    updateDestination(selectedDestination.id, patch);
    setApplySuccessMessage(
      `Applied simulated draft fields (${appliedNames.join(", ")}) to "${selectedDestination.name}" in temporary demo state.`
    );
    handleDiscardDraft();
  };

  const hasDescription =
    Boolean(editedDescription) ||
    contentType === "description" ||
    contentType === "all" ||
    contentType === "improve_existing";
  const hasHighlights =
    editedHighlights.length > 0 ||
    contentType === "highlights" ||
    contentType === "all" ||
    contentType === "improve_existing";
  const hasExperiences =
    Boolean(editedExperiences) ||
    contentType === "things_to_do" ||
    contentType === "all" ||
    contentType === "improve_existing";
  const hasTips =
    Boolean(editedTips) ||
    contentType === "tips" ||
    contentType === "all" ||
    contentType === "improve_existing";

  const availableTabs: Array<{ key: ReviewTabKey; label: string }> = [
    { key: "all", label: "All Sections" },
    ...(hasDescription ? [{ key: "description" as const, label: "Description" }] : []),
    ...(hasHighlights ? [{ key: "highlights" as const, label: "Highlights" }] : []),
    ...(hasExperiences ? [{ key: "experiences" as const, label: "Things to Do" }] : []),
    ...(hasTips ? [{ key: "tips" as const, label: "Travel Tips" }] : []),
  ];

  const effectiveTab = availableTabs.some((t) => t.key === activeTab)
    ? activeTab
    : "all";

  return (
    <div className="w-full space-y-6">
      {/* Open Page Heading & Compact Simulated Notice */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h2 className="font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
            AI Content Studio
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
            Select a sample destination, configure editorial preferences, and
            preview simulated travel copy before applying updates locally.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[#e5e2d8] bg-white px-4 py-2.5 text-xs font-medium text-[#14291c] sm:text-sm lg:self-auto">
          <Info className="h-4 w-4 shrink-0 text-[#A27C45]" />
          <span>Simulated output using local templates (no Gemini API calls).</span>
        </div>
      </div>

      {applySuccessMessage && (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 sm:flex-row sm:items-center sm:px-6"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>{applySuccessMessage}</span>
          </div>
          <Link
            href="/demo-admin/destinations"
            className="shrink-0 text-sm font-semibold text-emerald-900 underline"
          >
            View Updated Catalogue
          </Link>
        </div>
      )}

      {/* Spacious 40% / 60% Configuration Layout */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
        {/* Left (~40%): Destination Selection */}
        <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
          <div className="space-y-4">
            <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
              1. Destination Source
            </h3>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={destSearch}
                onChange={(e) => setDestSearch(e.target.value)}
                placeholder="Filter sample destinations..."
                aria-label="Filter sample destinations"
                className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="demo-ai-dest-select"
                className="block text-sm font-medium text-[#14291c]"
              >
                Sample Destination
              </label>
              <select
                id="demo-ai-dest-select"
                value={activeDestId ?? ""}
                onChange={(e) => {
                  setSelectedDestId(Number(e.target.value));
                  handleDiscardDraft();
                  setApplySuccessMessage(null);
                }}
                disabled={filteredDestinations.length === 0}
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {filteredDestinations.length === 0 ? (
                  <option value="">No matching sample destinations</option>
                ) : (
                  filteredDestinations.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.district ? ` · ${item.district}` : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {selectedDestination && (
            <div className="space-y-2 rounded-xl bg-[#F8F7F2] p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-serif text-base font-medium text-[#14291c]">
                  {selectedDestination.name}
                </span>
                <span className="rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-[#A27C45]">
                  {selectedDestination.category}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                {selectedDestination.district || "Kerala"} · Best Time:{" "}
                <span className="font-medium text-[#14291c]">
                  {selectedDestination.bestTime || "Seasonal"}
                </span>
              </p>
              <p className="text-xs text-gray-500">
                Highlights: {selectedDestination.highlights.length} · Travel
                Tips: {selectedDestination.tips ? "Populated" : "Not set"}
              </p>
            </div>
          )}
        </div>

        {/* Right (~60%): Content Preferences */}
        <div className="flex flex-col justify-between space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
          <div className="space-y-5">
            <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
              2. Content Preferences
            </h3>

            {/* Full-width Content Type */}
            <div>
              <label
                htmlFor="demo-ai-type"
                className="block text-sm font-medium text-[#14291c]"
              >
                Content Type
              </label>
              <select
                id="demo-ai-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as AIContentType)}
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {AI_CONTENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-gray-500">
                {
                  AI_CONTENT_TYPE_OPTIONS.find((o) => o.value === contentType)
                    ?.fieldMapping
                }
              </p>
            </div>

            {/* Side-by-Side Tone & Length */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="demo-ai-tone"
                  className="block text-sm font-medium text-[#14291c]"
                >
                  Editorial Tone
                </label>
                <select
                  id="demo-ai-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as AIContentTone)}
                  className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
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
                  htmlFor="demo-ai-length"
                  className="block text-sm font-medium text-[#14291c]"
                >
                  Target Length
                </label>
                <select
                  id="demo-ai-length"
                  value={length}
                  onChange={(e) => setLength(e.target.value as AIContentLength)}
                  className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
                >
                  {AI_LENGTH_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Additional Instructions */}
            <div>
              <label
                htmlFor="demo-ai-notes"
                className="block text-sm font-medium text-[#14291c]"
              >
                Additional Instructions &amp; Spotlight Notes (Optional)
              </label>
              <textarea
                id="demo-ai-notes"
                rows={3}
                value={factualNotes}
                onChange={(e) => setFactualNotes(e.target.value)}
                placeholder="e.g. Emphasise early morning mist viewpoints, guided plantation walks, or eco-certified canoe routes..."
                className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm leading-6 text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#efece4] pt-4">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!selectedDestination || isGenerating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#14291c] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45] disabled:opacity-60 sm:w-auto"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Draft...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Simulated Draft
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width Review & Edit Section */}
      {simulatedMeta && selectedDestination && (
        <section className="space-y-6 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#e5e2d8] pb-5 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-[#14291c] px-3 py-1 text-xs font-semibold text-[#e8c37e]">
                  Simulated Demo Output
                </span>
                <span className="text-xs text-gray-500">
                  {simulatedMeta.modelLabel}
                </span>
              </div>
              <h3 className="mt-2 font-serif text-[22px] text-[#14291c]">
                Review Draft — {simulatedMeta.destinationName}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyDraft}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-4 py-2 text-sm font-medium text-[#14291c] transition-colors hover:border-[#A27C45]"
              >
                {copiedNotice ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Draft
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDiscardDraft}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:border-red-300 hover:text-red-700"
              >
                <RotateCcw className="h-4 w-4" />
                Discard
              </button>
            </div>
          </div>

          {/* Section Filter Tabs */}
          {availableTabs.length > 2 && (
            <div
              role="tablist"
              aria-label="Draft section filter"
              className="flex flex-wrap gap-2"
            >
              {availableTabs.map((tab) => {
                const isSelected = effectiveTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-[#14291c] text-white"
                        : "border border-[#e5e2d8] bg-[#F8F7F2] text-[#14291c] hover:border-[#A27C45]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Organised Full-Width Field Editors */}
          <div className="space-y-6">
            {hasDescription &&
              (effectiveTab === "all" || effectiveTab === "description") && (
                <div className="space-y-3 rounded-2xl border border-[#e5e2d8] bg-[#F8F7F2]/50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 text-base font-medium text-[#14291c]">
                      <input
                        type="checkbox"
                        checked={selectedFields.description}
                        onChange={(e) =>
                          setSelectedFields((prev) => ({
                            ...prev,
                            description: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#14291c]"
                      />
                      Destination Description
                    </label>
                    <span className="text-xs font-medium text-gray-500">
                      Draft: {countWords(editedDescription)} words · Current:{" "}
                      {countWords(selectedDestination.description ?? "")} words
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={editedDescription}
                    onChange={(e) => setEditedDescription(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e2d8] bg-white px-4 py-3 text-sm leading-6 text-[#14291c] outline-none focus:border-[#A27C45]"
                  />
                </div>
              )}

            {hasHighlights &&
              (effectiveTab === "all" || effectiveTab === "highlights") && (
                <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-[#F8F7F2]/50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 text-base font-medium text-[#14291c]">
                      <input
                        type="checkbox"
                        checked={selectedFields.highlights}
                        onChange={(e) =>
                          setSelectedFields((prev) => ({
                            ...prev,
                            highlights: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#14291c]"
                      />
                      Destination Highlights ({editedHighlights.length} items)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditedHighlights((prev) => [...prev, ""])
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Highlight
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {editedHighlights.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) =>
                            setEditedHighlights((prev) =>
                              prev.map((h, i) =>
                                i === idx ? e.target.value : h
                              )
                            )
                          }
                          className="w-full rounded-xl border border-[#e5e2d8] bg-white px-4 py-2.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45]"
                        />
                        <button
                          type="button"
                          aria-label="Remove highlight"
                          onClick={() =>
                            setEditedHighlights((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded-xl border border-[#e5e2d8] bg-white p-2.5 text-gray-500 hover:border-red-300 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {hasExperiences &&
              (effectiveTab === "all" || effectiveTab === "experiences") && (
                <div className="space-y-3 rounded-2xl border border-[#e5e2d8] bg-[#F8F7F2]/50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 text-base font-medium text-[#14291c]">
                      <input
                        type="checkbox"
                        checked={selectedFields.experiences}
                        onChange={(e) =>
                          setSelectedFields((prev) => ({
                            ...prev,
                            experiences: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#14291c]"
                      />
                      Things to Do
                    </label>
                    <span className="text-xs font-medium text-gray-500">
                      {countWords(editedExperiences)} words
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={editedExperiences}
                    onChange={(e) => setEditedExperiences(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e2d8] bg-white px-4 py-3 text-sm leading-6 text-[#14291c] outline-none focus:border-[#A27C45]"
                  />
                </div>
              )}

            {hasTips &&
              (effectiveTab === "all" || effectiveTab === "tips") && (
                <div className="space-y-3 rounded-2xl border border-[#e5e2d8] bg-[#F8F7F2]/50 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 text-base font-medium text-[#14291c]">
                      <input
                        type="checkbox"
                        checked={selectedFields.tips}
                        onChange={(e) =>
                          setSelectedFields((prev) => ({
                            ...prev,
                            tips: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#14291c]"
                      />
                      Travel Tips
                    </label>
                    <span className="text-xs font-medium text-gray-500">
                      {countWords(editedTips)} words
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={editedTips}
                    onChange={(e) => setEditedTips(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e2d8] bg-white px-4 py-3 text-sm leading-6 text-[#14291c] outline-none focus:border-[#A27C45]"
                  />
                </div>
              )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e2d8] pt-5">
            <p className="text-sm text-gray-500">
              Source metadata referenced:{" "}
              <span className="font-mono text-xs text-[#14291c]">
                {simulatedMeta.sourceFieldsUsed.join(", ")}
              </span>
            </p>
            <button
              type="button"
              onClick={handleApplyToDemoDestination}
              disabled={!hasAnySelectedField}
              className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CheckCircle2 className="h-4 w-4" />
              Apply to Demo Destination
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
