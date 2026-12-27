import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { parseDescription, parseEstimate, sniffImageType } from "../lib/estimate.ts";
import { estimateNutrition } from "../lib/gemini.ts";
import { isCrossSite } from "../lib/http.ts";

const item = { name: "Rice", portion: "1 cup", calories: 205, protein: 4.3, carbs: 45, fat: 0.4 };
const answer = (items: unknown[]) => JSON.stringify({ items, confidence: "medium", notes: "" });

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.GEMINI_API_KEY;
});

function fakeGemini(response: Response) {
  process.env.GEMINI_API_KEY = "test-key";
  globalThis.fetch = async () => response;
}
const reply = (text: string) => Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
const estimate = () => estimateNutrition([{ text: "rice" }]);
const status = async () => {
  const result = await estimate();
  return result.ok ? 200 : result.status;
};

test("descriptions are trimmed and length checked", () => {
  assert.deepEqual(parseDescription({ description: " eggs " }), { ok: true, description: "eggs" });
  for (const bad of [null, {}, { description: "  " }, { description: 5 }, { description: "x".repeat(501) }]) {
    assert.equal(parseDescription(bad).ok, false);
  }
});

test("image type comes from the file's bytes", () => {
  assert.equal(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffImageType(Buffer.from("\x89PNG\r\n", "latin1")), "image/png");
  assert.equal(sniffImageType(Buffer.from("RIFF0000WEBP")), "image/webp");
  assert.equal(sniffImageType(Buffer.from("0000ftypheic")), "image/heic");
  assert.equal(sniffImageType(Buffer.from("<svg></svg>")), null);
});

test("totals are computed from the items, and bad model output is refused", () => {
  assert.deepEqual(parseEstimate(answer([item, item]))?.total, { calories: 410, protein: 8.6, carbs: 90, fat: 0.8 });
  assert.equal(parseEstimate("not json"), null);
  assert.equal(parseEstimate("null"), null);
  assert.equal(parseEstimate(answer([{ ...item, calories: -1 }])), null);
  assert.equal(parseEstimate(answer([{ ...item, fat: "3" }])), null);
});

test("Gemini outcomes map to HTTP statuses", async () => {
  assert.equal(await status(), 500); // no key
  fakeGemini(reply(answer([item])));
  assert.equal(await status(), 200);
  fakeGemini(reply(answer([])));
  assert.equal(await status(), 422);
  fakeGemini(reply(""));
  assert.equal(await status(), 502);
  const log = console.error;
  console.error = () => {};
  fakeGemini(new Response("quota", { status: 429 }));
  assert.equal(await status(), 429);
  fakeGemini(new Response("nope", { status: 400 }));
  assert.equal(await status(), 502);
  console.error = log;
});

test("a busy model is retried once", async () => {
  process.env.GEMINI_API_KEY = "test-key";
  const replies = [new Response("busy", { status: 503 }), reply(answer([item]))];
  globalThis.fetch = async () => replies.shift()!;
  assert.equal(await status(), 200);
  assert.equal(replies.length, 0);
});

test("only same-origin browsers and non-browser clients are allowed", () => {
  const from = (site?: string) =>
    isCrossSite(new Request("http://localhost", { headers: site ? { "sec-fetch-site": site } : {} }));
  assert.deepEqual([from(), from("same-origin"), from("cross-site"), from("same-site")], [false, false, true, true]);
});
