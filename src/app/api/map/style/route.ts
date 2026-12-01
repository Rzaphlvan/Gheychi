export const runtime = "nodejs";

/**
 * MapLibre style proxy for the LAN map server (map.sahab.site).
 * Rewrites every URL through THIS server's origin so any device
 * (phone on LAN via 172.16.20.74, USB tunnel, emulator) can load the map.
 *
 * GET /api/map/style?name=positron|dark-matter|streets|basic
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name") || "streets";
  // Use the request's own host so rewritten URLs work from any device
  const host = req.headers.get("host") || "localhost:3100";
  const base = `http://${host}/api/map`;

  const upstream = await fetch(`http://map.sahab.site/styles/${name}/style.json`, { cache: "no-store" });
  if (!upstream.ok) return new Response("style not found", { status: 404 });

  const style = await upstream.json();

  if (style.glyphs) style.glyphs = `${base}/fonts/{fontstack}/{range}.pbf`;
  if (style.sprite) style.sprite = `${base}/sprite`;

  for (const src of Object.values(style.sources ?? {}) as Array<{ tiles?: string[] }>) {
    if (Array.isArray(src.tiles)) {
      src.tiles = src.tiles.map(
        (t) => `${base}/tiles/` + t.replace(/^https?:\/\/tiles\.sahab\.site\/data\/country\//, "")
      );
    }
  }

  return Response.json(style, {
    headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
  });
}
