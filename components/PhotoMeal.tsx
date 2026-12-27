"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Estimate } from "@/lib/types";
import EstimateReview, { type ReviewedItem } from "./EstimateReview";
import { ErrorMessage, primaryButton, secondaryButton, Spinner } from "./Feedback";

const MAX_EDGE = 1600;
// Serverless hosts such as Vercel refuse request bodies over 4.5 MB.
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Shrink large photos to save time and tokens. Formats the browser can't decode go as they are. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff"; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

interface Props {
  target: string;
  onConfirm: (items: ReviewedItem[]) => Promise<boolean>;
}

export default function PhotoMeal({ target, onConfirm }: Props) {
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [broken, setBroken] = useState(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  async function analyze(file: File) {
    request.current?.abort(); // a newer photo replaces any request in flight
    const controller = (request.current = new AbortController());
    setLoading(true);
    setError(null);
    setEstimate(null);
    try {
      const image = await shrink(file);
      if (image.size > MAX_UPLOAD_BYTES) throw new Error("That photo is over 4 MB. Try a smaller one, or a JPEG.");
      const form = new FormData();
      form.append("image", image, "meal");
      const result = await api<Estimate>("/api/estimate/image", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      if (request.current === controller) setEstimate(result);
    } catch (e) {
      if (request.current === controller) setError((e as Error).message);
    }
    if (request.current === controller) setLoading(false);
  }

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;
    setBroken(false);
    setPhoto({ file, url: URL.createObjectURL(file) });
    analyze(file);
  }

  function clear() {
    request.current?.abort();
    request.current = null;
    setPhoto(null);
    setEstimate(null);
    setError(null);
    setLoading(false);
  }

  return (
    <div className="space-y-3">
      <div className={photo ? "hidden" : "flex flex-wrap gap-2"}>
        <button type="button" className={primaryButton} onClick={() => camera.current?.click()}>
          Take photo
        </button>
        <button type="button" className={secondaryButton} onClick={() => library.current?.click()}>
          Upload photo
        </button>
        <input ref={camera} type="file" accept="image/*" capture="environment" onChange={choose} className="hidden" data-testid="camera-input" />
        <input ref={library} type="file" accept="image/*" onChange={choose} className="hidden" data-testid="upload-input" />
      </div>
      {!photo && <p className="text-sm text-stone-500">Snap or upload your meal, and the AI will spot the foods for you. Photos are sent to Google.{" "}
        <a href="/privacy" className="text-red-brand underline">Privacy</a>
      </p>}
      {photo && (
        <figure className="space-y-2">
          {broken ? (
            <p className="rounded-xl bg-stone-100 p-4 text-sm text-stone-600">
              No preview for {photo.file.name}: this browser can't display that format.
            </p>
          ) : (
            // A local object URL: next/image has nothing to optimise here.
            <img src={photo.url} alt="Your meal" onError={() => setBroken(true)} className="max-h-72 w-full rounded-xl bg-stone-100 object-contain" />
          )}
          <figcaption>
            <button type="button" className="text-sm text-red-brand underline" onClick={clear}>
              Choose a different photo
            </button>
          </figcaption>
        </figure>
      )}
      {loading && <Spinner label="Looking at your photo…" />}
      {error && photo && (
        <div className="space-y-2">
          <ErrorMessage>{error}</ErrorMessage>
          <button type="button" className={secondaryButton} onClick={() => analyze(photo.file)}>
            Try again
          </button>
        </div>
      )}
      {estimate && (
        <EstimateReview estimate={estimate} target={target} onConfirm={onConfirm} onDone={clear} onDiscard={clear} />
      )}
    </div>
  );
}
