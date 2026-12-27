"use client";

import { useRef, useState } from "react";
import { api } from "@/lib/client";
import type { Estimate, EstimatedItem } from "@/lib/types";
import EstimateReview, { type ReviewedItem } from "./EstimateReview";
import { ErrorMessage, primaryButton, secondaryButton, Spinner } from "./Feedback";

/** The browser's own reader where it has one, otherwise the ZXing library. */
async function readBarcode(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const Native = (window as { BarcodeDetector?: any }).BarcodeDetector;
    if (Native) {
      const found = await new Native({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] })
        .detect(await createImageBitmap(file))
        .catch(() => []);
      if (found[0]) return found[0].rawValue;
    }
    const { BrowserMultiFormatReader } = await import("@zxing/browser");
    return (await new BrowserMultiFormatReader().decodeFromImageUrl(url)).getText();
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface Props {
  target: string;
  onConfirm: (items: ReviewedItem[]) => Promise<boolean>;
}

export default function BarcodeMeal({ target, onConfirm }: Props) {
  const [code, setCode] = useState("");
  const [item, setItem] = useState<EstimatedItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  async function lookUp(value: string) {
    setLoading(true);
    setError(null);
    setItem(null);
    try {
      setItem((await api<{ item: EstimatedItem }>(`/api/barcode/${value}`)).item);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }

  async function scan(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLoading(true);
    setError(null);
    setItem(null);
    const found = await readBarcode(file);
    setLoading(false);
    if (!found) return setError("We couldn't read a barcode in that photo. Try a closer, sharper one, or type the number.");
    setCode(found);
    await lookUp(found);
  }

  const estimate: Estimate | null = item && { items: [item], total: item, confidence: "high", notes: "Check it against the label." };

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookUp(code);
        }}
        className="flex gap-2"
      >
        <input
          inputMode="numeric"
          pattern="\d{8,14}"
          title="8 to 14 digits"
          required
          value={code}
          onChange={(e) => {
            setCode(e.target.value.trim());
            setItem(null);
          }}
          aria-label="Barcode number"
          placeholder="Barcode number"
          className="h-10 min-w-0 flex-1 rounded-xl border border-stone-300 px-3 outline-none focus:border-navy focus:ring-2 focus:ring-sky-brand"
        />
        <button type="submit" className={primaryButton} disabled={loading}>
          Find
        </button>
      </form>
      <button type="button" className={secondaryButton} disabled={loading} onClick={() => picker.current?.click()}>
        Scan from a photo
      </button>
      <input ref={picker} type="file" accept="image/*" capture="environment" onChange={scan} className="hidden" data-testid="barcode-input" />
      <p className="text-xs text-stone-500">
        Product data comes from Open Food Facts, a public database. Only the barcode number is sent.
      </p>
      {loading && <Spinner label="Looking up the product…" />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {estimate && (
        <EstimateReview
          key={code}
          estimate={estimate}
          target={target}
          source="From Open Food Facts."
          onConfirm={onConfirm}
          onDone={() => {
            setItem(null);
            setCode("");
          }}
          onDiscard={() => setItem(null)}
        />
      )}
    </div>
  );
}
