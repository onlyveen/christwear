"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import type { ProductImage } from "@/data/products";

const MAX_PHOTOS = 8;
const MAX_BYTES = 3.8 * 1024 * 1024; // the server takes 4 MB
const EDGES = [2000, 1600, 1200]; // longest side in px, tried in turn until the file is small enough

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare this photo."))), type, quality),
  );
}

/** Shrink in the browser so phone photos upload fast. PNG/WebP keep their transparency (as PNG); others become JPEG. */
async function shrink(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`Couldn't read “${file.name}”. Use a JPG or PNG photo.`);
  }
  const keepAlpha = file.type === "image/png" || file.type === "image/webp";
  try {
    for (const edge of EDGES) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await toBlob(canvas, keepAlpha ? "image/png" : "image/jpeg", 0.86);
      if (blob.size <= MAX_BYTES) return blob;
    }
  } finally {
    bitmap.close();
  }
  throw new Error(`“${file.name}” is too large even after shrinking.`);
}

async function upload(blob: Blob): Promise<string> {
  const res = await fetch("/api/admin/images", { method: "POST", body: blob, headers: { "Content-Type": blob.type } });
  const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string };
  if (!res.ok || !data.src) throw new Error(data.error ?? "Upload failed. Try again.");
  return data.src;
}

function slotLabel(i: number) {
  if (i === 0) return "Main photo · shop grid";
  if (i === 1) return "Second photo · shows on hover";
  return `Photo ${i + 1}`;
}

export function ImagesEditor({ initial }: { initial: ProductImage[] }) {
  const [photos, setPhotos] = useState<ProductImage[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const list = [...files].slice(0, MAX_PHOTOS - photos.length);
    if (list.length < files.length) setError(`${MAX_PHOTOS} photos at most per design.`);
    for (const [i, file] of list.entries()) {
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const src = await upload(await shrink(file));
        setPhotos((p) => [...p, { src, alt: "" }]);
      } catch (err) {
        setError((err as Error).message);
      }
    }
    setBusy(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const move = (i: number, by: -1 | 1) =>
    setPhotos((p) => {
      const next = [...p];
      [next[i], next[i + by]] = [next[i + by]!, next[i]!];
      return next;
    });

  return (
    <fieldset className="grid content-start gap-3">
      <legend className="label mb-2 text-muted">Photos</legend>
      <input type="hidden" name="images" value={JSON.stringify(photos)} />
      <p className="text-[12px] text-muted">
        The first photo shows in the shop grid, the second on hover. A cut-out tee on a plain or transparent background
        looks best. Changes go live when you press Save.
      </p>

      {photos.length > 0 && (
        <ol className="grid content-start gap-3">
          {photos.map((img, i) => (
            <li key={img.src} className="grid grid-cols-[88px_1fr] gap-3 border border-line bg-white/40 p-3">
              <div className="relative h-[110px] w-[88px] bg-page">
                <Image src={img.src} alt="" fill unoptimized sizes="88px" className="object-contain" />
              </div>
              <div className="grid content-start gap-2">
                <p className="text-[12px] font-semibold">{slotLabel(i)}</p>
                <input
                  className="field py-2 text-[13px]"
                  value={img.alt}
                  maxLength={200}
                  placeholder="Describe it, e.g. Black Grace tee, front"
                  aria-label={`Description for ${slotLabel(i)}`}
                  onChange={(e) =>
                    setPhotos((p) => p.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))
                  }
                />
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                  <button type="button" className="min-h-9 underline underline-offset-4 disabled:opacity-40" disabled={i === 0} onClick={() => move(i, -1)}>
                    Move up
                  </button>
                  <button
                    type="button"
                    className="min-h-9 underline underline-offset-4 disabled:opacity-40"
                    disabled={i === photos.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="min-h-9 text-danger underline underline-offset-4"
                    onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={inputId} className={`btn btn-ghost cursor-pointer ${busy || photos.length >= MAX_PHOTOS ? "pointer-events-none opacity-50" : ""}`}>
          {photos.length === 0 ? "Add photos" : "Add more photos"}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={!!busy || photos.length >= MAX_PHOTOS}
          onChange={(e) => onFiles(e.target.files)}
        />
        <span aria-live="polite" className="text-[12px]">
          {busy && <span className="text-muted">{busy}</span>}
          {error && <span className="text-danger">{error}</span>}
        </span>
      </div>
    </fieldset>
  );
}
