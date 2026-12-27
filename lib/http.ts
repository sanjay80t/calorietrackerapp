/** Block other websites from writing data or spending API quota through a visitor's browser. */
export function isCrossSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  return site !== null && site !== "same-origin" && site !== "none";
}

export const forbidden = () =>
  Response.json({ error: "Cross-site requests are not allowed" }, { status: 403 });
