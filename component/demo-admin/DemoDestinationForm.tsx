"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";

import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import {
  resolveDestinationImageSrc,
  validateDestinationImageRef,
  type Destination,
} from "@/lib/api/destinations";
import { DEMO_IMAGE_PRESETS, KERALA_DISTRICTS } from "@/lib/demoAdminData";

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

export default function DemoDestinationForm({
  mode,
  initialData,
}: {
  mode: "create" | "edit";
  initialData?: Destination;
}) {
  const router = useRouter();
  const { destinations, categories, addDestination, updateDestination } =
    useDemoAdmin();

  const existingCategories = categories.map((c) => c.category);
  const initialCat = initialData?.category ?? "";
  const categoryInList = existingCategories.some(
    (c) => c.toLowerCase() === initialCat.toLowerCase()
  );

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");

  const [district, setDistrict] = useState(initialData?.district ?? "");
  const [selectedCategoryOption, setSelectedCategoryOption] = useState(
    initialCat
      ? categoryInList
        ? existingCategories.find(
            (c) => c.toLowerCase() === initialCat.toLowerCase()
          ) ?? initialCat
        : NEW_CATEGORY_OPTION
      : existingCategories[0] ?? "Hill Stations"
  );
  const [customCategory, setCustomCategory] = useState(
    initialCat && !categoryInList ? initialCat : ""
  );

  const [image, setImage] = useState(initialData?.image ?? "/munnar2.jpg");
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

  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (mode === "create" && !slugTouched) {
      setSlug(slugifyName(value));
    }
  };

  const resolvedCategory =
    selectedCategoryOption === NEW_CATEGORY_OPTION
      ? customCategory.trim()
      : selectedCategoryOption.trim();

  const validateAndSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];

    const cleanedName = name.trim();
    if (!cleanedName) {
      errors.push("Destination Name is required.");
    }

    const cleanedSlug = (slug || slugifyName(cleanedName)).trim().toLowerCase();
    if (!cleanedSlug || !SLUG_REGEX.test(cleanedSlug)) {
      errors.push(
        "Slug must contain only lowercase letters, numbers, and single hyphens."
      );
    } else {
      const conflict = destinations.some(
        (d) =>
          d.slug.toLowerCase() === cleanedSlug &&
          (mode === "create" || d.id !== initialData?.id)
      );
      if (conflict) {
        errors.push(`A sample destination with slug "${cleanedSlug}" already exists.`);
      }
    }

    if (!resolvedCategory) {
      errors.push("Category is required.");
    }

    const imageError = validateDestinationImageRef(image);
    if (imageError) {
      errors.push(imageError);
    }

    const latRaw = latitudeInput.trim();
    const lngRaw = longitudeInput.trim();
    let parsedLat: number | null = null;
    let parsedLng: number | null = null;

    if ((latRaw && !lngRaw) || (!latRaw && lngRaw)) {
      errors.push(
        "Provide both latitude and longitude together, or leave both blank."
      );
    } else if (latRaw && lngRaw) {
      parsedLat = Number(latRaw);
      parsedLng = Number(lngRaw);
      if (
        !Number.isFinite(parsedLat) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        !Number.isFinite(parsedLng) ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        errors.push(
          "Coordinates must be valid numeric latitude (-90..90) and longitude (-180..180)."
        );
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);

    const payload = {
      name: cleanedName,
      slug: cleanedSlug,
      district: district.trim() || null,
      category: resolvedCategory,
      latitude: parsedLat,
      longitude: parsedLng,
      image: image.trim() || "/munnar2.jpg",
      cardDescription: cardDescription.trim() || null,
      description: description.trim() || null,
      introduction: introduction.trim() || null,
      highlights: highlights.map((item) => item.trim()).filter(Boolean),
      experiences: experiences.trim() || null,
      bestTime: bestTime.trim() || null,
      duration: duration.trim() || null,
      gettingThere: gettingThere.trim() || null,
      stay: stay.trim() || null,
      itinerary: itinerary.map((item) => item.trim()).filter(Boolean),
      tips: tips.trim() || null,
    };

    if (mode === "create") {
      addDestination(payload);
    } else if (initialData) {
      updateDestination(initialData.id, payload);
    }

    router.push("/demo-admin/destinations");
  };

  const previewImgSrc = resolveDestinationImageSrc(image);

  const inputClass =
    "mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-4 py-2.5 text-sm text-[#14291c] outline-none transition-colors focus:border-[#A27C45] focus:bg-white";
  const labelClass = "block text-sm font-medium text-[#14291c]";

  return (
    <form onSubmit={validateAndSubmit} className="w-full space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/demo-admin/destinations"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A27C45] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sample Destinations
          </Link>
          <h2 className="mt-2 font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
            {mode === "create"
              ? "Add Sample Destination"
              : `Edit ${initialData?.name ?? "Destination"}`}
          </h2>
          <p className="mt-1.5 text-sm text-gray-600 sm:text-base">
            Changes apply immediately inside your temporary demo workspace.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#14291c] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
        >
          <Save className="h-4 w-4" />
          {mode === "create" ? "Add to Demo Catalogue" : "Save Demo Changes"}
        </button>
      </div>

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900"
        >
          <p className="font-semibold">Please resolve the following fields:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {validationErrors.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Core Metadata */}
      <section className="space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
        <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
          1. Identity &amp; Classification
        </h3>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="demo-dest-name" className={labelClass}>
              Destination Name *
            </label>
            <input
              id="demo-dest-name"
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Silent Valley Canopy"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="demo-dest-slug" className={labelClass}>
              URL Slug *
            </label>
            <input
              id="demo-dest-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="silent-valley-canopy"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="demo-dest-district" className={labelClass}>
              District
            </label>
            <select
              id="demo-dest-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={inputClass}
            >
              <option value="">Select Kerala District</option>
              {KERALA_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="demo-dest-category" className={labelClass}>
              Category *
            </label>
            <select
              id="demo-dest-category"
              value={selectedCategoryOption}
              onChange={(e) => setSelectedCategoryOption(e.target.value)}
              className={inputClass}
            >
              {Array.from(
                new Set([
                  ...existingCategories,
                  "Hill Stations",
                  "Backwaters",
                  "Beaches",
                  "Wildlife",
                  "Heritage",
                  "Waterfalls",
                ])
              ).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value={NEW_CATEGORY_OPTION}>+ Create Custom Category</option>
            </select>

            {selectedCategoryOption === NEW_CATEGORY_OPTION && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter custom category..."
                className={inputClass}
              />
            )}
          </div>
        </div>
      </section>

      {/* Media & Coordinates */}
      <section className="space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
        <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
          2. Cover Media &amp; Coordinates
        </h3>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div>
              <label htmlFor="demo-dest-image-preset" className={labelClass}>
                Quick Gallery Preset (Safe Public Assets)
              </label>
              <select
                id="demo-dest-image-preset"
                value={
                  DEMO_IMAGE_PRESETS.some((p) => p.path === image) ? image : ""
                }
                onChange={(e) => {
                  if (e.target.value) setImage(e.target.value);
                }}
                className={inputClass}
              >
                <option value="">Choose a curated Kerala cover image...</option>
                {DEMO_IMAGE_PRESETS.map((preset) => (
                  <option key={preset.path} value={preset.path}>
                    {preset.label} ({preset.path})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="demo-dest-image-path" className={labelClass}>
                Image Path or Public HTTPS URL
              </label>
              <input
                id="demo-dest-image-path"
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="/destinations/wayanad.jpg or https://..."
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-gray-500">
                Validated against local path traversal and disallowed{" "}
                <code>file://</code> URLs.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="demo-dest-lat" className={labelClass}>
                  Latitude (Optional)
                </label>
                <input
                  id="demo-dest-lat"
                  type="text"
                  value={latitudeInput}
                  onChange={(e) => setLatitudeInput(e.target.value)}
                  placeholder="10.0889"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="demo-dest-lng" className={labelClass}>
                  Longitude (Optional)
                </label>
                <input
                  id="demo-dest-lng"
                  type="text"
                  value={longitudeInput}
                  onChange={(e) => setLongitudeInput(e.target.value)}
                  placeholder="77.0595"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className={labelClass}>Cover Preview</p>
            <div className="relative mt-1.5 h-56 w-full overflow-hidden rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]">
              <Image
                src={previewImgSrc}
                alt={name || "Sample cover"}
                fill
                unoptimized={previewImgSrc.startsWith("http")}
                sizes="480px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Copy */}
      <section className="space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
        <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
          3. Travel Editorial &amp; Logistics
        </h3>

        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <label htmlFor="demo-dest-card-desc" className={labelClass}>
              Card Summary
            </label>
            <textarea
              id="demo-dest-card-desc"
              rows={2}
              value={cardDescription}
              onChange={(e) => setCardDescription(e.target.value)}
              placeholder="Concise summary displayed on destination cards..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="demo-dest-intro" className={labelClass}>
              Editorial Introduction
            </label>
            <textarea
              id="demo-dest-intro"
              rows={2}
              value={introduction}
              onChange={(e) => setIntroduction(e.target.value)}
              placeholder="Short introductory tagline for destination header..."
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="demo-dest-description" className={labelClass}>
            Full Description
          </label>
          <textarea
            id="demo-dest-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed destination overview..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="demo-dest-experiences" className={labelClass}>
            Things to Do / Experiences
          </label>
          <textarea
            id="demo-dest-experiences"
            rows={3}
            value={experiences}
            onChange={(e) => setExperiences(e.target.value)}
            placeholder="Activities, trails, and cultural experiences..."
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="demo-dest-besttime" className={labelClass}>
              Best Time
            </label>
            <input
              id="demo-dest-besttime"
              type="text"
              value={bestTime}
              onChange={(e) => setBestTime(e.target.value)}
              placeholder="October to March"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="demo-dest-duration" className={labelClass}>
              Suggested Duration
            </label>
            <input
              id="demo-dest-duration"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="2 Days"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="demo-dest-gettingthere" className={labelClass}>
              Getting There
            </label>
            <input
              id="demo-dest-gettingthere"
              type="text"
              value={gettingThere}
              onChange={(e) => setGettingThere(e.target.value)}
              placeholder="Nearest airport / station..."
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="demo-dest-stay" className={labelClass}>
              Stay Options
            </label>
            <input
              id="demo-dest-stay"
              type="text"
              value={stay}
              onChange={(e) => setStay(e.target.value)}
              placeholder="Eco lodges, homestays..."
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-6 pt-2 lg:grid-cols-2">
          {/* Dynamic Highlights */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className={labelClass}>Highlights</span>
              <button
                type="button"
                onClick={() => setHighlights((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1 rounded-full border border-[#e5e2d8] px-3.5 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Highlight
              </button>
            </div>
            {highlights.map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={val}
                  onChange={(e) =>
                    setHighlights((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder={`Highlight ${idx + 1}`}
                  className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-4 py-2.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
                />
                <button
                  type="button"
                  aria-label="Remove highlight"
                  onClick={() =>
                    setHighlights((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]
                    )
                  }
                  className="rounded-xl border border-[#e5e2d8] p-2.5 text-gray-500 hover:border-red-300 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Dynamic Itinerary */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className={labelClass}>Itinerary Steps</span>
              <button
                type="button"
                onClick={() => setItinerary((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1 rounded-full border border-[#e5e2d8] px-3.5 py-1.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Step
              </button>
            </div>
            {itinerary.map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={val}
                  onChange={(e) =>
                    setItinerary((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  placeholder={`Day ${idx + 1}: ...`}
                  className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-4 py-2.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
                />
                <button
                  type="button"
                  aria-label="Remove itinerary step"
                  onClick={() =>
                    setItinerary((prev) =>
                      prev.length > 1 ? prev.filter((_, i) => i !== idx) : [""]
                    )
                  }
                  className="rounded-xl border border-[#e5e2d8] p-2.5 text-gray-500 hover:border-red-300 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="demo-dest-tips" className={labelClass}>
            Travel Tips
          </label>
          <textarea
            id="demo-dest-tips"
            rows={2}
            value={tips}
            onChange={(e) => setTips(e.target.value)}
            placeholder="Packing, seasonal advisories, and local etiquette..."
            className={inputClass}
          />
        </div>
      </section>

      <div className="flex items-center justify-end gap-3 pb-4">
        <Link
          href="/demo-admin/destinations"
          className="rounded-full border border-[#e5e2d8] bg-white px-5 py-2.5 text-sm font-medium text-[#14291c] hover:border-[#A27C45]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
        >
          <Save className="h-4 w-4" />
          {mode === "create" ? "Add to Demo Catalogue" : "Save Demo Changes"}
        </button>
      </div>
    </form>
  );
}
