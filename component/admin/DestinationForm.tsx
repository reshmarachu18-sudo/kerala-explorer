"use client";

import { useEffect, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Save,
  MapPin,
  Loader2,
} from "lucide-react";

import ImageUploader from "@/component/admin/ImageUploader";

const LazyLocationPicker = dynamic(
  () => import("@/component/admin/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[260px] items-center justify-center rounded-xl border border-[#e5e2d8] bg-[#F8F7F2] text-xs text-gray-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#A27C45]" />
        Loading location map...
      </div>
    ),
  }
);
import {
  DestinationApiError,
  createAdminDestination,
  updateAdminDestination,
  type AdminDestinationPayload,
} from "@/lib/api/admin";
import {
  validateDestinationImageRef,
  type Destination,
} from "@/lib/api/destinations";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NEW_CATEGORY_OPTION = "__new_category__";

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150)
    .replace(/-+$/g, "");
}

interface DestinationFormProps {
  mode: "create" | "edit";
  initialData?: Destination;
  existingCategories: string[];
}

export default function DestinationForm({
  mode,
  initialData,
  existingCategories,
}: DestinationFormProps) {
  const router = useRouter();
  const { getToken } = useAuth();

  const initialCat = initialData?.category ?? "";
  const categoryInList = existingCategories.some(
    (c) => c.toLowerCase() === initialCat.toLowerCase()
  );

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [unlockSlugEdit, setUnlockSlugEdit] = useState(false);

  const [district, setDistrict] = useState(initialData?.district ?? "");
  const [selectedCategoryOption, setSelectedCategoryOption] = useState(
    initialCat
      ? categoryInList
        ? existingCategories.find(
            (c) => c.toLowerCase() === initialCat.toLowerCase()
          ) ?? initialCat
        : NEW_CATEGORY_OPTION
      : existingCategories[0] ?? NEW_CATEGORY_OPTION
  );
  const [customCategory, setCustomCategory] = useState(
    initialCat && !categoryInList ? initialCat : ""
  );

  const [image, setImage] = useState(initialData?.image ?? "");
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [latitudeInput, setLatitudeInput] = useState(
    initialData?.latitude !== null && initialData?.latitude !== undefined
      ? String(initialData.latitude)
      : ""
  );
  const [longitudeInput, setLongitudeInput] = useState(
    initialData?.longitude !== null && initialData?.longitude !== undefined
      ? String(initialData.longitude)
      : ""
  );
  const [cardDescription, setCardDescription] = useState(
    initialData?.cardDescription ?? ""
  );

  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [introduction, setIntroduction] = useState(
    initialData?.introduction ?? ""
  );
  const [experiences, setExperiences] = useState(
    initialData?.experiences ?? ""
  );
  const [bestTime, setBestTime] = useState(initialData?.bestTime ?? "");
  const [duration, setDuration] = useState(initialData?.duration ?? "");
  const [gettingThere, setGettingThere] = useState(
    initialData?.gettingThere ?? ""
  );
  const [stay, setStay] = useState(initialData?.stay ?? "");
  const [tips, setTips] = useState(initialData?.tips ?? "");

  const [highlights, setHighlights] = useState<string[]>(
    initialData?.highlights && initialData.highlights.length > 0
      ? initialData.highlights
      : [""]
  );
  const [itinerary, setItinerary] = useState<string[]>(
    initialData?.itinerary && initialData.itinerary.length > 0
      ? initialData.itinerary
      : [""]
  );

  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isDirty || isSubmitting) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, isSubmitting]);

  const effectiveCategory =
    selectedCategoryOption === NEW_CATEGORY_OPTION
      ? customCategory.trim()
      : selectedCategoryOption.trim();

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
    if (successMessage) setSuccessMessage(null);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    markDirty();
    if (mode === "create" && !slugTouched) {
      setSlug(slugifyName(value));
    }
  };

  const moveListItem = (
    list: string[],
    setter: (next: string[]) => void,
    index: number,
    direction: -1 | 1
  ) => {
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setter(copy);
    markDirty();
  };

  const validateClientForm = (): string[] => {
    const errors: string[] = [];
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.push("Destination name is required.");
    } else if (trimmedName.length > 150) {
      errors.push("Destination name must be at most 150 characters.");
    }

    if (!effectiveCategory) {
      errors.push("Category is required.");
    } else if (effectiveCategory.length > 100) {
      errors.push("Category must be at most 100 characters.");
    }

    const trimmedSlug = slug.trim().toLowerCase();
    if (trimmedSlug) {
      if (trimmedSlug.length > 150) {
        errors.push("Slug must be at most 150 characters.");
      } else if (!SLUG_REGEX.test(trimmedSlug)) {
        errors.push(
          "Slug must use lowercase letters, numbers, and single hyphens only."
        );
      }
    }

    if (district.trim().length > 100) {
      errors.push("District must be at most 100 characters.");
    }

    const imgErr = validateDestinationImageRef(image);
    if (imgErr) errors.push(imgErr);

    const latStr = latitudeInput.trim();
    const lonStr = longitudeInput.trim();
    if ((latStr.length > 0) !== (lonStr.length > 0)) {
      errors.push(
        "Both latitude and longitude must be provided together, or leave both empty."
      );
    } else if (latStr && lonStr) {
      const latNum = Number(latStr);
      const lonNum = Number(lonStr);
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        errors.push("Latitude must be a valid number between -90 and 90.");
      }
      if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
        errors.push("Longitude must be a valid number between -180 and 180.");
      }
    }

    if (bestTime.trim().length > 150) {
      errors.push("Best time to visit must be at most 150 characters.");
    }
    if (duration.trim().length > 100) {
      errors.push("Recommended duration must be at most 100 characters.");
    }

    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || isImageUploading) return;

    setSubmitError(null);
    setSuccessMessage(null);

    const clientErrors = validateClientForm();
    if (clientErrors.length > 0) {
      setValidationErrors(clientErrors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setValidationErrors([]);

    const latTrimmed = latitudeInput.trim();
    const lonTrimmed = longitudeInput.trim();
    const parsedLat =
      latTrimmed && lonTrimmed ? Number(Number(latTrimmed).toFixed(6)) : null;
    const parsedLon =
      latTrimmed && lonTrimmed ? Number(Number(lonTrimmed).toFixed(6)) : null;

    const payload: AdminDestinationPayload = {
      name: name.trim(),
      slug:
        mode === "edit" && !unlockSlugEdit
          ? initialData?.slug
          : slug.trim().toLowerCase() || undefined,
      district: district.trim() || null,
      category: effectiveCategory,
      latitude: parsedLat,
      longitude: parsedLon,
      image: image.trim() || null,
      cardDescription: cardDescription.trim() || null,
      description: description.trim() || null,
      introduction: introduction.trim() || null,
      highlights: highlights.map((h) => h.trim()).filter(Boolean),
      experiences: experiences.trim() || null,
      bestTime: bestTime.trim() || null,
      duration: duration.trim() || null,
      gettingThere: gettingThere.trim() || null,
      stay: stay.trim() || null,
      itinerary: itinerary.map((i) => i.trim()).filter(Boolean),
      tips: tips.trim() || null,
      expectedVersion:
        mode === "edit" ? (initialData?.versionToken ?? undefined) : undefined,
    };

    setIsSubmitting(true);
    try {
      const token = await getToken();
      if (mode === "create") {
        const created = await createAdminDestination(payload, { token });
        setIsDirty(false);
        setSuccessMessage(`Created "${created.name}" successfully.`);
        router.push("/admin/destinations");
      } else if (initialData) {
        const updated = await updateAdminDestination(initialData.id, payload, {
          token,
        });
        setIsDirty(false);
        setSuccessMessage(`Saved changes to "${updated.name}".`);
        router.push("/admin/destinations");
      }
    } catch (err) {
      if (err instanceof DestinationApiError && err.status === 401) {
        setSubmitError(
          "Your authentication session expired. Please refresh or sign in again."
        );
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Unable to save destination. Please verify your entries."
        );
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (
      isDirty &&
      !window.confirm("You have unsaved changes. Leave without saving?")
    ) {
      return;
    }
    router.push("/admin/destinations");
  };

  const inputClass =
    "w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/50 px-4 py-2.5 text-sm text-[#14291c] outline-none transition-colors focus:border-[#A27C45] focus:bg-white";
  const labelClass =
    "mb-1.5 block text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c]/80";

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/destinations"
            onClick={(e) => {
              if (
                isDirty &&
                !window.confirm(
                  "You have unsaved changes. Leave without saving?"
                )
              ) {
                e.preventDefault();
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A27C45] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Destinations
          </Link>
          <h2 className="mt-2 font-serif text-3xl text-[#14291c]">
            {mode === "create"
              ? "Add New Destination"
              : `Edit ${initialData?.name || "Destination"}`}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={isSubmitting || isImageUploading}
            onClick={handleCancel}
            className="rounded-full border border-[#e5e2d8] bg-white px-5 py-2.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isImageUploading}
            className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isImageUploading
              ? "Uploading Image..."
              : isSubmitting
                ? "Saving..."
                : mode === "create"
                  ? "Create Destination"
                  : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Validation & Server Banners */}
      {validationErrors.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">
          <p className="font-semibold">Please correct the following fields:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
            {validationErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {submitError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900">
          {submitError}
        </div>
      )}

      {successMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900">
          {successMessage}
        </div>
      )}

      {/* Section 1: Basic Information */}
      <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-8">
        <h3 className="mb-6 border-b border-[#efece4] pb-3 font-serif text-xl text-[#14291c]">
          1. Basic Information
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="dest-name" className={labelClass}>
              Destination Name *
            </label>
            <input
              id="dest-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Munnar"
              className={inputClass}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="dest-slug" className="text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c]/80">
                URL Slug
              </label>
              {mode === "edit" && (
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#A27C45]">
                  <input
                    type="checkbox"
                    checked={unlockSlugEdit}
                    onChange={(e) => setUnlockSlugEdit(e.target.checked)}
                    className="accent-[#14291c]"
                  />
                  Change slug
                </label>
              )}
            </div>
            <input
              id="dest-slug"
              type="text"
              value={slug}
              disabled={mode === "edit" && !unlockSlugEdit}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
                markDirty();
              }}
              placeholder="auto-generated-from-name"
              className={`${inputClass} font-mono disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500`}
            />
            <p className="mt-1 text-[11px] text-gray-500">
              {mode === "edit"
                ? "Preserved by default to keep public URLs and saved guides working."
                : "Auto-suggested from name; lowercase letters, numbers, and hyphens."}
            </p>
          </div>

          <div>
            <label htmlFor="dest-district" className={labelClass}>
              District (Optional)
            </label>
            <input
              id="dest-district"
              type="text"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                markDirty();
              }}
              placeholder="e.g. Idukki"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dest-category" className={labelClass}>
              Category *
            </label>
            <select
              id="dest-category"
              value={selectedCategoryOption}
              onChange={(e) => {
                setSelectedCategoryOption(e.target.value);
                markDirty();
              }}
              className={inputClass}
            >
              {existingCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value={NEW_CATEGORY_OPTION}>+ Add new category...</option>
            </select>

            {selectedCategoryOption === NEW_CATEGORY_OPTION && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => {
                  setCustomCategory(e.target.value);
                  markDirty();
                }}
                placeholder="Enter new category name"
                aria-label="New category name"
                className={`${inputClass} mt-2.5`}
              />
            )}
          </div>

          <div className="sm:col-span-2">
            <p className={labelClass}>Destination Image</p>
            <ImageUploader
              inputId="dest-image"
              value={image}
              onChange={setImage}
              onDirty={markDirty}
              onUploadingChange={setIsImageUploading}
              inputClassName={inputClass}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="dest-card-desc" className={labelClass}>
              Short Card Description
            </label>
            <textarea
              id="dest-card-desc"
              rows={2}
              value={cardDescription}
              onChange={(e) => {
                setCardDescription(e.target.value);
                markDirty();
              }}
              placeholder="Concise summary displayed on destination listing cards."
              className={inputClass}
            />
          </div>

          {/* Optional Location Coordinates + Interactive Picker */}
          <div className="sm:col-span-2 rounded-2xl border border-[#efece4] bg-[#F8F7F2]/50 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#A27C45]" />
                <span className="text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c]/80">
                  Location Coordinates (Optional)
                </span>
              </div>

              {(latitudeInput.trim() || longitudeInput.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setLatitudeInput("");
                    setLongitudeInput("");
                    markDirty();
                  }}
                  className="rounded-full border border-[#e5e2d8] bg-white px-3 py-1 text-[11px] font-medium text-gray-600 hover:border-red-300 hover:text-red-700"
                >
                  Clear Coordinates
                </button>
              )}
            </div>

            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dest-latitude" className={labelClass}>
                  Latitude (-90 to 90)
                </label>
                <input
                  id="dest-latitude"
                  type="number"
                  step="0.000001"
                  min={-90}
                  max={90}
                  value={latitudeInput}
                  onChange={(e) => {
                    setLatitudeInput(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. 10.086996"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>

              <div>
                <label htmlFor="dest-longitude" className={labelClass}>
                  Longitude (-180 to 180)
                </label>
                <input
                  id="dest-longitude"
                  type="number"
                  step="0.000001"
                  min={-180}
                  max={180}
                  value={longitudeInput}
                  onChange={(e) => {
                    setLongitudeInput(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g. 77.060091"
                  className={`${inputClass} font-mono text-xs`}
                />
              </div>
            </div>

            <LazyLocationPicker
              latitude={
                latitudeInput.trim() && Number.isFinite(Number(latitudeInput))
                  ? Number(latitudeInput)
                  : null
              }
              longitude={
                longitudeInput.trim() && Number.isFinite(Number(longitudeInput))
                  ? Number(longitudeInput)
                  : null
              }
              onSelectLocation={(lat, lon) => {
                setLatitudeInput(String(lat));
                setLongitudeInput(String(lon));
                markDirty();
              }}
            />

            <p className="mt-2 text-[11px] text-gray-500">
              Click on the map or drag the marker to set verified coordinates, or
              leave both fields empty if coordinates are unverified.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Travel Guide Content */}
      <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-8">
        <h3 className="mb-6 border-b border-[#efece4] pb-3 font-serif text-xl text-[#14291c]">
          2. Travel Guide Content
        </h3>

        <div className="space-y-5">
          <div>
            <label htmlFor="dest-description" className={labelClass}>
              Guide Subtitle / Description
            </label>
            <textarea
              id="dest-description"
              rows={2}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dest-intro" className={labelClass}>
              Introduction
            </label>
            <textarea
              id="dest-intro"
              rows={4}
              value={introduction}
              onChange={(e) => {
                setIntroduction(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dest-experiences" className={labelClass}>
              Experiences (Things to Do)
            </label>
            <textarea
              id="dest-experiences"
              rows={3}
              value={experiences}
              onChange={(e) => {
                setExperiences(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="dest-best-time" className={labelClass}>
                Best Time to Visit
              </label>
              <input
                id="dest-best-time"
                type="text"
                value={bestTime}
                onChange={(e) => {
                  setBestTime(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. October to April"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="dest-duration" className={labelClass}>
                Recommended Duration
              </label>
              <input
                id="dest-duration"
                type="text"
                value={duration}
                onChange={(e) => {
                  setDuration(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. 2–3 days"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="dest-getting-there" className={labelClass}>
              Getting There
            </label>
            <textarea
              id="dest-getting-there"
              rows={3}
              value={gettingThere}
              onChange={(e) => {
                setGettingThere(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dest-stay" className={labelClass}>
              Where to Stay
            </label>
            <textarea
              id="dest-stay"
              rows={3}
              value={stay}
              onChange={(e) => {
                setStay(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="dest-tips" className={labelClass}>
              Essential Travel Tips
            </label>
            <textarea
              id="dest-tips"
              rows={3}
              value={tips}
              onChange={(e) => {
                setTips(e.target.value);
                markDirty();
              }}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Section 3: Highlights */}
      <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-[#efece4] pb-3">
          <div>
            <h3 className="font-serif text-xl text-[#14291c]">3. Highlights</h3>
            <p className="text-xs text-gray-500">
              Key attractions ordered for the Places Worth Exploring section.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHighlights((prev) => [...prev, ""]);
              markDirty();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14291c]/20 px-4 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Highlight
          </button>
        </div>

        <div className="space-y-3">
          {highlights.map((item, idx) => (
            <div
              key={`hl-${idx}`}
              className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
            >
              <span className="w-6 shrink-0 text-center font-serif text-sm text-[#A27C45]">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...highlights];
                  next[idx] = e.target.value;
                  setHighlights(next);
                  markDirty();
                }}
                placeholder="e.g. Eravikulam National Park"
                aria-label={`Highlight ${idx + 1}`}
                className={`${inputClass} min-w-0 flex-1`}
              />
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveListItem(highlights, setHighlights, idx, -1)}
                  aria-label="Move highlight up"
                  className="rounded-lg border border-[#e5e2d8] p-2 text-gray-600 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === highlights.length - 1}
                  onClick={() => moveListItem(highlights, setHighlights, idx, 1)}
                  aria-label="Move highlight down"
                  className="rounded-lg border border-[#e5e2d8] p-2 text-gray-600 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHighlights((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]
                    );
                    markDirty();
                  }}
                  aria-label="Remove highlight"
                  className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Itinerary */}
      <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-center justify-between border-b border-[#efece4] pb-3">
          <div>
            <h3 className="font-serif text-xl text-[#14291c]">
              4. Suggested Itinerary
            </h3>
            <p className="text-xs text-gray-500">
              Sequential itinerary steps displayed in the travel guide.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setItinerary((prev) => [...prev, ""]);
              markDirty();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14291c]/20 px-4 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Step
          </button>
        </div>

        <div className="space-y-3">
          {itinerary.map((step, idx) => (
            <div
              key={`it-${idx}`}
              className="flex flex-wrap items-start gap-2 sm:flex-nowrap"
            >
              <span className="mt-2.5 w-6 shrink-0 text-center font-serif text-sm text-[#A27C45]">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <textarea
                rows={2}
                value={step}
                onChange={(e) => {
                  const next = [...itinerary];
                  next[idx] = e.target.value;
                  setItinerary(next);
                  markDirty();
                }}
                placeholder="e.g. Day 1: Arrive and explore scenic tea estates."
                aria-label={`Itinerary step ${idx + 1}`}
                className={`${inputClass} min-w-0 flex-1`}
              />
              <div className="flex shrink-0 items-center gap-1.5 sm:mt-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveListItem(itinerary, setItinerary, idx, -1)}
                  aria-label="Move itinerary step up"
                  className="rounded-lg border border-[#e5e2d8] p-2 text-gray-600 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === itinerary.length - 1}
                  onClick={() => moveListItem(itinerary, setItinerary, idx, 1)}
                  aria-label="Move itinerary step down"
                  className="rounded-lg border border-[#e5e2d8] p-2 text-gray-600 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItinerary((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]
                    );
                    markDirty();
                  }}
                  aria-label="Remove itinerary step"
                  className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Actions */}
      <div className="flex flex-col-reverse items-stretch gap-3 pb-6 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          disabled={isSubmitting || isImageUploading}
          onClick={handleCancel}
          className="rounded-full border border-[#e5e2d8] bg-white px-6 py-3 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || isImageUploading}
          className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-8 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {isImageUploading
            ? "Uploading Image..."
            : isSubmitting
              ? "Saving..."
              : mode === "create"
                ? "Create Destination"
                : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
