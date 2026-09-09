import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-static";

/**
 * Own /favicon.ico explicitly so browsers that ignore <link rel="icon">
 * cannot keep serving a cached Vercel starter ICO.
 */
export async function GET() {
  const file = path.join(process.cwd(), "public", "tf-icon-v5.ico");
  const body = await readFile(file);
  return new Response(body, {
    headers: {
      "Content-Type": "image/x-icon",
      "Cache-Control": "no-store, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
