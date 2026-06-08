import { NextResponse } from "next/server";

export function GET() {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://flatwhitehunt.com";
  const body = `User-agent: *
Allow: /
Disallow: /desk
Disallow: /auth
Disallow: /api
Sitemap: ${site}/sitemap.xml
`;
  return new NextResponse(body, {
    headers: { "content-type": "text/plain" },
  });
}
