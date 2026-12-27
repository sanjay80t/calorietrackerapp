import { formatDate, shiftDate } from "@/lib/dates";

interface Props {
  date: string | null;
  today: string | null;
  onChange: (date: string) => void;
  onSettings: () => void;
}

const arrow =
  "grid size-10 place-items-center rounded-full border border-stone-200 text-2xl leading-none text-navy hover:bg-navy/5 disabled:opacity-30 disabled:hover:bg-transparent";

export default function Header({ date, today, onChange, onSettings }: Props) {
  const isToday = date === today;
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-navy font-heading text-xl font-bold text-sky-brand">
            C
          </span>
          <div>
            <h1 className="text-xl leading-tight font-extrabold">Caloried</h1>
            <p className="text-xs text-stone-500">by Clouducate</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSettings}
          className="rounded-full border border-stone-200 px-3 py-2 text-sm font-semibold text-navy hover:bg-navy/5 sm:order-last"
        >
          Settings
        </button>
        {date && today && (
          <nav aria-label="Choose day" className="flex w-full items-center justify-center gap-1 sm:ml-auto sm:w-auto">
            {!isToday && (
              <button className="order-last ml-2 text-sm whitespace-nowrap text-red-brand underline sm:order-first sm:mr-2 sm:ml-0" onClick={() => onChange(today)}>
                Back to today
              </button>
            )}
            <button className={arrow} onClick={() => onChange(shiftDate(date, -1))} aria-label="Previous day">
              ‹
            </button>
            <p className="min-w-40 text-center leading-tight">
              <span className="block font-heading text-sm font-bold text-navy">{isToday ? "Today" : "Past day"}</span>
              <span className="block text-xs text-stone-600">{formatDate(date)}</span>
            </p>
            <button className={arrow} onClick={() => onChange(shiftDate(date, 1))} disabled={date >= today} aria-label="Next day">
              ›
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
