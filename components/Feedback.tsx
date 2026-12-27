export function Spinner({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-3 py-3 text-sm text-stone-600">
      <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-stone-300 border-t-sky-brand" />
      {label}
    </p>
  );
}

export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
      {children}
    </p>
  );
}

export const primaryButton =
  "rounded-lg bg-red-brand px-4 py-1.5 font-heading text-[19px] font-bold text-white hover:brightness-90 disabled:opacity-50";
export const secondaryButton =
  "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100 disabled:opacity-40";
