"use client";

import { useState } from "react";
import { ErrorMessage, primaryButton } from "@/components/Feedback";
import { api } from "@/lib/client";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      window.location.assign("/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-5 px-4">
      <div>
        <h1 className="text-3xl font-extrabold">Caloried</h1>
        <p className="text-sm text-stone-500">by Clouducate</p>
      </div>
      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-stone-200 p-5">
        <label className="block text-sm font-semibold text-navy">
          Password
          <input
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 block h-11 w-full rounded-xl border border-stone-300 px-3 font-normal text-stone-900"
          />
        </label>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <button type="submit" className={`${primaryButton} w-full`} disabled={busy}>
          Sign in
        </button>
      </form>
    </main>
  );
}
