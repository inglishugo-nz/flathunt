import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-static";

/**
 * Serve the original v1 index.html as a museum piece. Lives at
 * `/legacy/index.html` so the marketing-page link `View v1` still works
 * even after we replace the root with the Next.js app.
 */
export async function GET() {
  const filePath = path.join(process.cwd(), "legacy", "index.html");
  const html = await readFile(filePath, "utf-8");
  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-museum-piece": "v1.0",
    },
  });
}
