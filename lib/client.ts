// Browser-side fetch helper that turns failures into messages a person can act on.
const FRIENDLY: Record<number, string> = {
  413: "That file is too large. Try a smaller photo.",
  422: "We couldn't find any food in that. Try a clearer photo or more detail.",
  500: "Something went wrong on our side. Please try again.",
  502: "The AI couldn't answer just now. Please try again.",
  504: "The AI took too long. Please try again.",
};

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new Error("Can't reach the app. Check that it is still running, then try again.");
  }
  // The session ran out (only possible when a password is set).
  if (response.status === 401 && url !== "/api/login") window.location.assign("/login");
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    // The barcode route explains its own failures better than the generic AI wording.
    if (url.startsWith("/api/barcode")) throw new Error(body?.error ?? "The barcode lookup failed.");
    throw new Error(FRIENDLY[response.status] ?? body?.error ?? "Something went wrong. Please try again.");
  }
  return body as T;
}
