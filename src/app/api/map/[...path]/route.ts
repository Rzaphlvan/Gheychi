export const runtime = "nodejs";

/**
 * Binary proxy for map resources of the LAN map server:
 *   /api/map/tiles/{z}/{x}/{y}.pbf          -> http://tiles.sahab.site/data/country/...
 *   /api/map/fonts/{fontstack}/{range}.pbf  -> http://map.sahab.site/fonts/...
 *   /api/map/sprite(.json|.png)             -> http://map.sahab.site/styles/streets/...
 */
export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const p = params.path ?? [];
  let url = "";

  if (p[0] === "tiles") {
    url = `http://tiles.sahab.site/data/country/${p.slice(1).join("/")}`;
  } else if (p[0] === "fonts") {
    url = `http://map.sahab.site/fonts/${p.slice(1).join("/")}`;
  } else if (p[0]?.startsWith("sprite")) {
    url = `http://map.sahab.site/styles/streets/${p[0]}`;
  } else {
    return new Response("not found", { status: 404 });
  }

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return new Response("upstream " + res.status, { status: res.status });
    const buf = Buffer.from(await res.arrayBuffer());
    return new Response(buf, {
      headers: {
        "content-type": res.headers.get("content-type") || "application/octet-stream",
        "access-control-allow-origin": "*",
        "cache-control": "no-store",
      },
    });
  } catch {
    return new Response("map server unreachable", { status: 502 });
  }
}
