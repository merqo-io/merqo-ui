"use client";

import * as React from "react";
import { ImagePlus, X } from "lucide-react";
import { undoToast, type UndoToastHandle } from "./undo-toast";

import { cn } from "./lib/utils";
import { GROUP, MOTION_STATE } from "./recipes";
import { Spinner } from "./ui/spinner";
import {
  discardPendingImage,
  isPendingImage,
  registerPendingImage,
} from "./pending-image";

/** Wide booth/banner shape vs. the small square avatar/product shape. */
export type ImageUploaderVariant = "banner" | "thumb";

/** What an injected resize step must hand back. */
export interface ImageResizeResult {
  blob: Blob;
  /** File extension, no dot — becomes the uploaded object's suffix. */
  ext: string;
  /** MIME type of `blob`, forwarded to storage as the content type. */
  type: string;
}

/** Everything the injected upload function needs to write one object. */
export interface ImageUploadPayload {
  bucket: string;
  path: string;
  blob: Blob;
  contentType: string;
}

/**
 * The subset of `next/image`'s props this component renders a preview with.
 * A kit passes `next/image` (or its own wrapper, e.g. qkit's `MediaImage`)
 * so the package never has to depend on `next` itself.
 */
export interface ImagePreviewProps {
  src: string;
  alt: string;
  fill?: boolean;
  sizes?: string;
  className?: string;
}

export interface ImageUploaderProps {
  /** Storage bucket name, passed straight through to `onUpload`. */
  bucket: string;
  /** Directory-style prefix for the generated object path. */
  pathPrefix: string;
  /** Current image URL, or null when empty. */
  value: string | null;
  /** Called with the new public URL after an upload, or null when removed. */
  onChange: (url: string | null) => void;
  /**
   * Performs the actual storage write and resolves the final public URL.
   * Injected so this component stays storage-backend-agnostic — it never
   * imports a Supabase (or any other) client.
   */
  onUpload: (payload: ImageUploadPayload) => Promise<string>;
  /**
   * Optional browser-side resize/re-encode step (kits pass their own
   * `resizeToWebp`). When omitted the original file is uploaded as-is.
   */
  resizeImage?: (file: File, maxDim: number) => Promise<ImageResizeResult>;
  /** Source-file size cap in bytes. Default 15 MB. */
  maxBytes?: number;
  /** Default "thumb". */
  variant?: ImageUploaderVariant;
  /** Longest-side target handed to `resizeImage`. Defaults per variant. */
  maxDim?: number;
  /** Preview renderer. Defaults to a plain `<img>`; pass `next/image`. */
  imageComponent?: React.ComponentType<ImagePreviewProps>;
  /** Optional hook for a kit's own toast/notification on failure. */
  onError?: (error: unknown) => void;
  /**
   * Upload on save instead of on pick. The picked image is resized and
   * previewed from a local `blob:` URL, which is what `onChange` receives;
   * nothing reaches storage until the form calls `commitPendingImages` on
   * submit. Use it on any form with a Save button, so a vendor who picks an
   * image and walks away leaves no orphaned object behind. Leave it off where
   * picking is itself the save (a profile icon that saves on change).
   */
  deferUpload?: boolean;
  /** Alt text for the preview of the current image. Default "Uploaded image preview". */
  previewAlt?: string;
  className?: string;
}

// SVG is intentionally excluded — every kit's uploads are real raster
// photos, and seed/brand art is referenced by path rather than uploaded.
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

const DEFAULT_MAX_BYTES = 15 * 1024 * 1024;
// Longest-side target per use: a wide banner vs a small square photo.
const DEFAULT_MAX_DIM: Record<ImageUploaderVariant, number> = {
  banner: 1600,
  thumb: 1000,
};

function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? String(mb) : mb.toFixed(1);
}

const GENERIC_ERROR_MESSAGE = "Upload failed";

/**
 * The inline message is intentionally generic — the raw error (which may be
 * a backend implementation detail, e.g. a Supabase RLS policy message) is
 * never shown to the end user. The original error is still forwarded to
 * `onError` unchanged, so a consuming kit's own logging/telemetry sees the
 * real cause.
 */
function toErrorMessage(_error: unknown): string {
  return GENERIC_ERROR_MESSAGE;
}

/**
 * `crypto.randomUUID` is only defined in secure contexts; the fallback keeps
 * uploads working on HTTP previews using cryptographically random bytes.
 */
function randomId(): string {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === "function") {
    return webCrypto.randomUUID();
  }
  const bytes = webCrypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Maps an already-validated MIME type to its canonical extension. Deriving
 * the extension from `file.type` (rather than the untrusted filename) means
 * a file with no extension (e.g. "screenshot") still gets a valid path, and
 * a mismatched/malicious filename (e.g. "payload.php" reported as
 * `image/jpeg`) can't smuggle an unexpected extension into storage.
 */
const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Used when no `resizeImage` is injected: upload the original untouched. */
function passthroughResize(file: File): ImageResizeResult {
  const ext = EXT_BY_MIME[file.type] ?? "jpg";
  return { blob: file, ext, type: file.type || "application/octet-stream" };
}

/**
 * Default preview renderer. A kit that has configured its `next.config.ts`
 * `images.remotePatterns` for its storage host should pass `next/image` (or
 * its own wrapper) as `imageComponent` instead — see the package README.
 * `fill`/`sizes` are accepted and ignored here; this <img> just fills the
 * already-sized, relatively-positioned container.
 */
function DefaultPreviewImage({ src, alt, className }: ImagePreviewProps) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("size-full", className)}
    />
  );
}

function trimSlashes(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === "/") start += 1;
  while (end > start && value[end - 1] === "/") end -= 1;
  return value.slice(start, end);
}

function UploadTrigger({
  buttonRef,
  variant,
  uploading,
  box,
  onPick,
}: {
  buttonRef: React.Ref<HTMLButtonElement>;
  variant: ImageUploaderVariant;
  uploading: boolean;
  box: string;
  onPick: () => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onPick}
      disabled={uploading}
      // Stable accessible name: the visible label flips to "…"/"Optimizing…"
      // while an upload is in flight, which would otherwise leave the button
      // with a meaningless accessible name exactly when it's busy.
      aria-label={variant === "banner" ? "Add a booth banner" : "Add photo"}
      aria-busy={uploading}
      className={cn(
        GROUP,
        "border-border bg-muted/40 text-muted-foreground hover:border-primary/50 hover:text-foreground active:border-primary/50 active:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex flex-col items-center justify-center border-dashed outline-none transition-colors focus-visible:ring-[3px] disabled:opacity-60",
        variant === "thumb" ? "gap-1" : "gap-1.5",
        box,
      )}
    >
      {uploading ? (
        <Spinner role={undefined} aria-label={undefined}
          aria-hidden="true"
          className={variant === "thumb" ? "size-4" : "size-6"}
        />
      ) : (
        <ImagePlus className={variant === "thumb" ? "size-4" : "size-6"} />
      )}
      {variant === "banner" ? (
        <>
          <span className="text-sm font-medium">
            {uploading ? "Optimizing…" : "Add a booth banner"}
          </span>
          <span className="text-xs">
            JPEG, PNG, or WebP, optimized on upload
          </span>
          <span className="text-xs">
            Best at a 3:1 wide ratio (e.g. 1200×400)
          </span>
        </>
      ) : (
        <>
          <span className="px-1 text-center text-xs leading-tight font-medium">
            {uploading ? "…" : "Add photo"}
          </span>
          {!uploading && (
            <span className="text-muted-foreground/80 px-1 text-center text-xs leading-tight">
              {"JPG · PNG · WebP"}
            </span>
          )}
        </>
      )}
    </button>
  );
}

/**
 * An image the vendor just removed. A deferred `blob:` preview stays
 * registered as pending until `settled`, so Undo can restore a value that
 * `commitPendingImages` still uploads.
 */
interface RemovedImage {
  value: string;
  toast: UndoToastHandle | null;
  settled: boolean;
}

/**
 * Ends an undo window exactly once: the pending image is dropped and, when
 * the toast is still open, it is dismissed so a late Undo cannot fire.
 */
function settleRemoved(
  entry: RemovedImage,
  slot: React.RefObject<RemovedImage | null>,
  dismiss: boolean,
) {
  if (entry.settled) return;
  entry.settled = true;
  if (slot.current === entry) slot.current = null;
  if (dismiss) entry.toast?.dismiss();
  discardPendingImage(entry.value);
}

function settleOpenRemoval(slot: React.RefObject<RemovedImage | null>) {
  if (slot.current) settleRemoved(slot.current, slot, true);
}

function useOwnedPreviews(
  value: string | null,
  removed: React.RefObject<RemovedImage | null>,
) {
  const owned = React.useRef(new Set<string>());
  const mounted = React.useRef(false);
  React.useEffect(() => {
    mounted.current = true;
    const previews = owned.current;
    return () => {
      mounted.current = false;
      // StrictMode immediately reconnects effects; only real departures release previews.
      queueMicrotask(() => {
        if (mounted.current) return;
        previews.forEach(discardPendingImage);
        previews.clear();
        settleOpenRemoval(removed);
      });
    };
  }, [removed]);
  React.useEffect(() => {
    for (const preview of owned.current) {
      if (preview === value) continue;
      discardPendingImage(preview);
      owned.current.delete(preview);
    }
  }, [value]);
  return { owned, mounted };
}

export function ImageUploader({
  bucket,
  pathPrefix,
  value,
  onChange,
  onUpload,
  resizeImage,
  maxBytes = DEFAULT_MAX_BYTES,
  variant = "thumb",
  maxDim,
  imageComponent,
  previewAlt = "Uploaded image preview",
  onError,
  deferUpload = false,
  className,
}: ImageUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const removed = React.useRef<RemovedImage | null>(null);
  const { owned, mounted } = useOwnedPreviews(value, removed);
  const [uploading, setUploading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const focusTriggerOnEmpty = React.useRef(false);
  // Undo outlives the render that created it, so it must call the latest handler.
  const onChangeRef = React.useRef(onChange);
  const valueRef = React.useRef(value);
  React.useEffect(() => {
    onChangeRef.current = onChange;
    valueRef.current = value;
  });

  // The remove button unmounts with the image, which would drop focus to the body.
  React.useEffect(() => {
    const entry = removed.current;
    if (entry && value) {
      // The parent set a value while Undo was open; restoring would overwrite it.
      if (value === entry.value) {
        entry.settled = true;
        removed.current = null;
        entry.toast?.dismiss();
        if (isPendingImage(value)) owned.current.add(value);
      } else {
        settleOpenRemoval(removed);
      }
    }
    if (!focusTriggerOnEmpty.current) return;
    focusTriggerOnEmpty.current = false;
    if (!value) triggerRef.current?.focus();
  }, [value, owned]);

  function removeImage(current: string) {
    settleOpenRemoval(removed);
    const entry: RemovedImage = { value: current, toast: null, settled: false };
    removed.current = entry;
    // Keep a deferred preview alive; the owned-previews sweep would discard it.
    owned.current.delete(current);
    setErrorMessage(null);
    focusTriggerOnEmpty.current = true;
    // Ordered before onChange because the owned-previews sweep may run in the
    // render it triggers; a throwing consumer must leave no half-open removal.
    try {
      onChange(null);
    } catch (error) {
      entry.settled = true;
      removed.current = null;
      focusTriggerOnEmpty.current = false;
      if (isPendingImage(current)) owned.current.add(current);
      throw error;
    }
    entry.toast = undoToast({
      message: "Image removed",
      onUndo: () => undoRemove(entry),
      onSettle: () => settleRemoved(entry, removed, false),
    });
  }

  function undoRemove(entry: RemovedImage) {
    if (entry.settled || !mounted.current) return;
    if (valueRef.current) {
      settleRemoved(entry, removed, false);
      return;
    }
    entry.settled = true;
    if (removed.current === entry) removed.current = null;
    if (isPendingImage(entry.value)) owned.current.add(entry.value);
    onChangeRef.current(entry.value);
  }

  const [previousValue, setPreviousValue] = React.useState(value);
  // Reset stale errors before children render the replacement image.
  if (value !== previousValue) {
    setPreviousValue(value);
    setErrorMessage(null);
  }

  const effectiveMaxDim = maxDim ?? DEFAULT_MAX_DIM[variant];
  const box = variant === "thumb" ? "size-20 shrink-0" : "h-40 w-full";
  const PreviewImage = imageComponent ?? DefaultPreviewImage;
  const previewSizes =
    variant === "thumb" ? "5rem" : "(max-width: 640px) 100vw, 28rem";
  // Trim accidental leading/trailing slashes (e.g. a consumer interpolating
  // `${vendorId}/`) so the generated path never doubles up ("a//b.jpg").
  const normalizedPathPrefix = trimSlashes(pathPrefix);

  function fail(message: string, error: unknown) {
    setErrorMessage(message);
    onError?.(error);
  }

  async function handleFile(file: File) {
    if (!ACCEPTED.includes(file.type)) {
      fail(
        "Use a JPEG, PNG, or WebP image",
        new Error("Use a JPEG, PNG, or WebP image"),
      );
      return;
    }
    if (file.size > maxBytes) {
      const message = `Image must be ${formatMegabytes(maxBytes)} MB or smaller`;
      fail(message, new Error(message));
      return;
    }

    setUploading(true);
    setErrorMessage(null);
    // try/finally is load-bearing: four of the five per-kit copies this
    // replaces left `uploading` stuck at true forever when the resize or
    // upload step threw, permanently disabling the trigger button.
    let uploadedUrl: string | null = null;
    try {
      const { blob, ext, type } = resizeImage
        ? await resizeImage(file, effectiveMaxDim)
        : passthroughResize(file);
      // `resizeImage` is injected and not guaranteed to honour the size cap
      // itself — e.g. stockkit's real resize step falls back to returning
      // the original file unmodified if resize/encode fails, which could
      // silently exceed the bucket's server-side limit. Re-check the blob
      // that's actually about to be uploaded, not just the source file.
      if (blob.size > maxBytes) {
        const message = `Image must be ${formatMegabytes(maxBytes)} MB or smaller`;
        fail(message, new Error(message));
        return;
      }
      const upload = () =>
        onUpload({
          bucket,
          path: `${normalizedPathPrefix}/${randomId()}.${ext}`,
          blob,
          contentType: type,
        });
      if (deferUpload) {
        if (!mounted.current) return;
        uploadedUrl = registerPendingImage(blob, upload);
        owned.current.add(uploadedUrl);
      } else {
        uploadedUrl = await upload();
      }
    } catch (error) {
      fail(toErrorMessage(error), error);
      return;
    } finally {
      setUploading(false);
    }
    // Deliberately outside the try/catch: if the upload succeeded but the
    // consumer's own onChange throws, that's the consumer's bug, not an
    // upload failure — letting it propagate avoids silently orphaning the
    // just-written storage object behind a misleading "failed" message.
    settleOpenRemoval(removed);
    discardPendingImage(value);
    onChange(uploadedUrl);
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        variant === "thumb" ? "shrink-0" : "w-full",
        className,
      )}
    >
      {value ? (
        <div
          className={cn(
            "border-border bg-muted relative overflow-hidden rounded-xl border",
            box,
          )}
        >
          <div
            data-slot="image-preview"
            className={cn(
              "absolute inset-0 transition-opacity starting:opacity-0",
              MOTION_STATE,
              "motion-reduce:duration-1",
            )}
          >
            <PreviewImage
              src={value}
              alt={previewAlt}
              fill
              sizes={previewSizes}
              className="object-cover"
            />
          </div>
          <button
            type="button"
            onClick={() => removeImage(value)}
            className="bg-background/90 text-foreground hover:bg-background absolute top-1.5 right-1.5 pointer-coarse:top-2 pointer-coarse:right-2 inline-flex size-7 items-center justify-center rounded-full shadow-sm backdrop-blur pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:content-['']"
            aria-label="Remove image"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <UploadTrigger
          buttonRef={triggerRef}
          variant={variant}
          uploading={uploading}
          box={box}
          onPick={() => inputRef.current?.click()}
        />
      )}

      {/* Deliberately a sibling of the trigger, not a child: an <input> is
          interactive content and is invalid inside a <button>, and the
          programmatic .click() would otherwise re-enter the button's own
          onClick as the event bubbles back up. */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
          // Clear so re-picking the same file still fires a change event.
          event.target.value = "";
        }}
      />

      {errorMessage ? (
        <p className="text-destructive text-xs" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
