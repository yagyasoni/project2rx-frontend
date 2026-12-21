// Serves the site's logos and favicons at fixed URLs (/brand/l1.png, …).
// Pages always link to the same URL; this route decides which file to send:
// the Christmas one from public/christmas/ while the season is on
// (see lib/seasonal-brand.ts), otherwise the regular one from public/.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  isChristmasSeason,
  secondsUntilNextSwitch,
} from "@/lib/seasonal-brand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const root = process.cwd();

// Paths are spelled out in full so the build bundles exactly these files.
const ASSETS: Record<
  string,
  { type: string; regular: string; christmas: string }
> = {
  // mark on a black tile (sidebar, loader, agreements)
  "l.png": {
    type: "image/png",
    regular: join(root, "public/l.png"),
    christmas: join(root, "public/christmas/l.png"),
  },
  // mark + wordmark, white (navbar, footer, maintenance)
  "l1.png": {
    type: "image/png",
    regular: join(root, "public/l1.png"),
    christmas: join(root, "public/christmas/l1.png"),
  },
  "icon.png": {
    type: "image/png",
    regular: join(root, "public/icon.png"),
    christmas: join(root, "public/christmas/icon.png"),
  },
  "apple-icon.png": {
    type: "image/png",
    regular: join(root, "public/apple-icon.png"),
    christmas: join(root, "public/christmas/apple-icon.png"),
  },
  "favicon.ico": {
    type: "image/x-icon",
    regular: join(root, "public/favicon.ico"),
    christmas: join(root, "public/christmas/favicon.ico"),
  },
};

const ONE_DAY = 60 * 60 * 24;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ asset: string }> },
) {
  const { asset } = await params;
  const entry = Object.hasOwn(ASSETS, asset) ? ASSETS[asset] : undefined;
  if (!entry) return new Response("Not found", { status: 404 });

  const file = await readFile(
    isChristmasSeason() ? entry.christmas : entry.regular,
  );

  // Never let a browser or CDN keep a file past the next switch.
  const maxAge = Math.min(ONE_DAY, secondsUntilNextSwitch() ?? ONE_DAY);

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": entry.type,
      "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}`,
    },
  });
}
