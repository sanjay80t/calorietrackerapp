"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/estimate";
import type { Estimate } from "@/lib/types";
import EstimateReview, { type ReviewedItem } from "./EstimateReview";
import { ErrorMessage, primaryButton, Spinner } from "./Feedback";

interface Props {
  target: string;
  onConfirm: (items: ReviewedItem[]) => Promise<boolean>;
}

export default function DescribeMeal({ target, onConfirm }: Props) {
  const [text, setText] = useState("");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function lookUp(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setEstimate(null);
    try {
      setEstimate(
        await api<Estimate>("/api/estimate/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description: text }),
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }

  return (
    <div className="space-y-3">
      <form onSubmit={lookUp} className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEstimate(null); // results no longer match the text
          }}
          maxLength={MAX_DESCRIPTION_LENGTH}
          rows={3}
          disabled={loading}
          aria-label="Describe what you ate"
          placeholder="e.g. grilled chicken with rice and salad"
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2 outline-none focus:border-navy focus:ring-2 focus:ring-sky-brand"
        />
        <p className="text-xs text-stone-500">
          Include amounts if you know them, like “2 rotis and a cup of dal”. Your text is sent to Google.{" "}
          <a href="/privacy" className="text-red-brand underline">Privacy</a>
        </p>
        <button type="submit" className={`${primaryButton} w-full`} disabled={loading || !text.trim()}>
          Look up nutrition
        </button>
      </form>
      {loading && <Spinner label="Asking the AI…" />}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {estimate && (
        <EstimateReview
          estimate={estimate}
          target={target}
          onConfirm={onConfirm}
          onDone={() => {
            setEstimate(null);
            setText("");
          }}
          onDiscard={() => setEstimate(null)}
        />
      )}
    </div>
  );
}
