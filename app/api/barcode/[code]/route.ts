import { isBarcode, parseProduct } from "@/lib/barcode";
import { forbidden, isCrossSite } from "@/lib/http";
import { limit } from "@/lib/limits";

const reject = (status: number, error: string) => Response.json({ error }, { status });

/** Looks the code up in Open Food Facts. Only the barcode is sent. */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (isCrossSite(request)) return forbidden();
  const { code } = await params;
  if (!isBarcode(code)) return reject(400, "A barcode is 8 to 14 digits");
  const limited = await limit("barcode");
  if (limited) return limited;

  const fields = "product_name,brands,serving_size,nutriments";
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`, {
      headers: { "User-Agent": "Caloried/0.1" },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) return reject(404, "No product found for that barcode");
    if (!response.ok) return reject(502, "The barcode service is unavailable");
    const item = parseProduct(await response.json());
    return item ? Response.json({ item }) : reject(404, "That product has no nutrition information");
  } catch (error) {
    console.error("Barcode lookup failed:", error);
    return reject(502, "The barcode service is unavailable");
  }
}
