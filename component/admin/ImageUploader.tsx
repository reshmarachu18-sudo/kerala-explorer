"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import { useAuth } from "@clerk/nextjs";
import {
  UploadCloud,
  ImageIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Loader2,
} from "lucide-react";

import {
  DestinationApiError,
  uploadAdminDestinationImage,
  type AdminImageUploadResponse,
} from "@/lib/api/admin";
import {
  resolveDestinationImageSrc,
  validateDestinationImageRef,
} from "@/lib/api/destinations";

const MAX_CLIENT_MB = (() => {
  const raw = Number(process.env.NEXT_PUBLIC_MAX_IMAGE_UPLOAD_MB);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return process.env.NODE_ENV === "production" ? 4 : 10;
})();
const MAX_CLIENT_BYTES = MAX_CLIENT_MB * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateSelectedFile(file: File): string | null {
  if (file.size === 0) {
    return "Selected file is empty.";
  }
  if (file.size > MAX_CLIENT_BYTES) {
    return `File size (${formatBytes(file.size)}) exceeds the ${MAX_CLIENT_MB} MB upload limit.`;
  }
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = ACCEPTED_MIME_TYPES.has(file.type.toLowerCase());
  if (!hasValidMime && !hasValidExt) {
    return "Only JPEG, PNG, and WebP image files are supported.";
  }
  if (file.type && !hasValidMime) {
    return "Unsupported image format. Please choose a JPEG, PNG, or WebP image.";
  }
  return null;
}

interface ImageUploaderProps {
  inputId: string;
  value: string;
  onChange: (nextValue: string) => void;
  onDirty: () => void;
  onUploadingChange?: (uploading: boolean) => void;
  inputClassName: string;
}

export default function ImageUploader({
  inputId,
  value,
  onChange,
  onDirty,
  onUploadingChange,
  inputClassName,
}: ImageUploaderProps) {
  const { getToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploadMeta, setUploadMeta] = useState<AdminImageUploadResponse | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const setNewLocalPreview = (file: File | null) => {
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  const startUpload = async (file: File) => {
    if (uploadInFlightRef.current) return;

    const clientErr = validateSelectedFile(file);
    if (clientErr) {
      setUploadError(clientErr);
      setUploadSuccess(null);
      setPendingFile(null);
      setNewLocalPreview(null);
      return;
    }

    uploadInFlightRef.current = true;
    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadSuccess(null);
    setUploadMeta(null);
    setPreviewFailed(false);
    setPendingFile(file);
    setNewLocalPreview(file);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = await getToken();
      const result = await uploadAdminDestinationImage(file, {
        token,
        signal: controller.signal,
        onProgress: (pct) => setUploadProgress(pct),
      });

      onChange(result.imageRef);
      onDirty();
      setUploadMeta(result);
      setUploadSuccess(
        `Uploaded & optimised (${result.width} × ${result.height} · WEBP · ${formatBytes(result.sizeBytes)})`
      );
      setPendingFile(null);
      setNewLocalPreview(null);
    } catch (err) {
      if (err instanceof DestinationApiError && err.status === 401) {
        setUploadError(
          "Your authentication session expired. Please refresh or sign in again."
        );
      } else {
        setUploadError(
          err instanceof Error
            ? err.message
            : "Image upload failed. Please try again."
        );
      }
    } finally {
      uploadInFlightRef.current = false;
      abortRef.current = null;
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || uploadInFlightRef.current) return;
    void startUpload(file);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isUploading && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploadInFlightRef.current) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void startUpload(file);
    }
  };

  const openFileDialog = () => {
    if (isUploading) return;
    fileInputRef.current?.click();
  };

  const handleDropzoneKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFileDialog();
    }
  };

  const handleClearSelection = () => {
    if (isUploading) return;
    setPendingFile(null);
    setNewLocalPreview(null);
    setUploadMeta(null);
    setUploadError(null);
    setUploadSuccess(null);
    setPreviewFailed(false);
    if (value.trim()) {
      onChange("");
      onDirty();
    }
  };

  const handleRetry = () => {
    if (!pendingFile || isUploading) return;
    void startUpload(pendingFile);
  };

  const trimmedValue = value.trim();
  const hasValidValue =
    trimmedValue.length > 0 && !validateDestinationImageRef(trimmedValue);
  const previewSrc =
    localPreviewUrl ||
    (hasValidValue ? resolveDestinationImageSrc(trimmedValue) : null);

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleFileInputChange}
        disabled={isUploading}
        className="sr-only"
        aria-label="Choose destination image file"
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_240px] lg:items-stretch">
        {/* Dropzone */}
        <div
          role="button"
          tabIndex={isUploading ? -1 : 0}
          aria-disabled={isUploading}
          aria-label="Upload destination image via browse or drag and drop"
          onClick={openFileDialog}
          onKeyDown={handleDropzoneKeyDown}
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex flex-col justify-between rounded-2xl border-2 border-dashed p-5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#A27C45]/40 ${
            isUploading
              ? "cursor-wait border-[#A27C45] bg-[#F8F7F2]"
              : isDragging
                ? "cursor-copy border-[#A27C45] bg-[#e8c37e]/15"
                : "cursor-pointer border-[#d8d3c4] bg-[#F8F7F2]/60 hover:border-[#A27C45] hover:bg-[#F8F7F2]"
          }`}
        >
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left sm:gap-4">
            <div className="mb-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14291c] text-[#e8c37e] sm:mb-0">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <UploadCloud className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#14291c]">
                {isUploading
                  ? "Uploading and optimising image..."
                  : trimmedValue
                    ? "Replace destination image"
                    : "Drag and drop a destination image"}
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-600">
                Supports JPEG, PNG, and WebP up to {MAX_CLIENT_MB} MB. Automatically
                orientated, resized (max 1920 px), and converted to WebP.
              </p>

              {pendingFile && (
                <p className="mt-2 truncate text-xs font-medium text-[#14291c]">
                  Selected: {pendingFile.name} ({formatBytes(pendingFile.size)}
                  {pendingFile.type ? ` · ${pendingFile.type}` : ""})
                </p>
              )}
            </div>
          </div>

          {isUploading && (
            <div className="mt-4 space-y-1.5" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between text-[11px] font-medium text-[#14291c]">
                <span>
                  {uploadProgress !== null && uploadProgress < 100
                    ? "Uploading to server..."
                    : "Optimising WebP on backend..."}
                </span>
                <span>{uploadProgress ?? 100}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#e5e2d8]">
                <div
                  className="h-full rounded-full bg-[#14291c] transition-all duration-200"
                  style={{ width: `${uploadProgress ?? 100}%` }}
                />
              </div>
            </div>
          )}

          <div
            className="mt-4 flex flex-wrap items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={isUploading}
              onClick={openFileDialog}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#14291c] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {trimmedValue ? "Replace Image" : "Browse Files"}
            </button>

            {pendingFile && uploadError && !isUploading && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A27C45] bg-white px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:bg-[#F8F7F2]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Upload
              </button>
            )}

            {(trimmedValue || pendingFile) && !isUploading && (
              <button
                type="button"
                onClick={handleClearSelection}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Image
              </button>
            )}
          </div>
        </div>

        {/* Live Image Preview */}
        <div className="relative flex min-h-[160px] items-center justify-center overflow-hidden rounded-2xl border border-[#e5e2d8] bg-[#F8F7F2]">
          {previewSrc && !previewFailed ? (
            <Image
              src={previewSrc}
              alt="Destination image preview"
              fill
              unoptimized={
                previewSrc.startsWith("http") || previewSrc.startsWith("blob:")
              }
              sizes="(max-width: 1024px) 100vw, 240px"
              onError={() => setPreviewFailed(true)}
              className="object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1.5 px-4 text-center text-gray-400">
              <ImageIcon className="h-6 w-6" />
              <span className="text-xs">
                {previewFailed ? "Preview unavailable" : "No image selected"}
              </span>
            </div>
          )}

          {uploadMeta && !localPreviewUrl && (
            <div className="absolute bottom-2 left-2 right-2 rounded-lg bg-[#14291c]/85 px-2.5 py-1 text-[10px] font-medium text-[#e8c37e] backdrop-blur-sm">
              {uploadMeta.width} × {uploadMeta.height} · WEBP ·{" "}
              {formatBytes(uploadMeta.sizeBytes)}
            </div>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {uploadSuccess && !uploadError && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#14291c]/20 bg-[#14291c]/5 px-4 py-3 text-xs text-[#14291c]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#14291c]" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {/* Preserved manual image reference input for /destinations/* paths & valid URLs */}
      <div>
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[1.5px] text-[#14291c]/70"
        >
          Image Reference (Uploaded Media Path, Public Asset, or URL)
        </label>
        <input
          id={inputId}
          type="text"
          value={value}
          disabled={isUploading}
          onChange={(e) => {
            onChange(e.target.value);
            setPreviewFailed(false);
            setUploadSuccess(null);
            setUploadError(null);
            setUploadMeta(null);
            onDirty();
          }}
          placeholder="/media/destinations/... or /destinations/wayanad.jpg"
          className={`${inputClassName} font-mono text-xs disabled:cursor-not-allowed disabled:bg-gray-100`}
        />
      </div>
    </div>
  );
}
