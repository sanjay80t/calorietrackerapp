import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy · Caloried by Clouducate" };

const SECTIONS = [
  ["What is stored", "Your food log, goals, settings and your own foods are kept in this app's database. There are no analytics or advertising trackers."],
  ["Descriptions and photos", "When you use Describe or Photo, your text or picture is sent to Google's Gemini API to estimate nutrition. On Google's free tier it may be used to improve Google's products. The app does not keep your photo."],
  ["Barcodes", "When you look up a barcode, only the number is sent to Open Food Facts, a public product database."],
  ["Signing in", "If a password is set, one cookie keeps you signed in for 30 days. It is used for nothing else."],
  ["Deleting your data", "Remove entries and your own foods in the app. To erase everything, delete the database."],
];

export default function Privacy() {
  return (
    <main className="mx-auto max-w-xl space-y-5 px-4 py-10">
      <a href="/" className="text-sm text-red-brand underline">
        Back to your log
      </a>
      <h1 className="text-2xl font-extrabold">How your data is used</h1>
      {SECTIONS.map(([title, text]) => (
        <section key={title}>
          <h2 className="font-bold">{title}</h2>
          <p className="text-sm text-stone-700">{text}</p>
        </section>
      ))}
    </main>
  );
}
