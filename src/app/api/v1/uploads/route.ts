import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { json, requirePermission } from "@/lib/platform-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: number[][] }> = {
  "image/jpeg": { ext: "jpg", magic: [[0xff, 0xd8, 0xff]] },
  "image/png": { ext: "png", magic: [[0x89, 0x50, 0x4e, 0x47]] },
  "image/webp": { ext: "webp", magic: [[0x52, 0x49, 0x46, 0x46]] }
};

/** Stores a validated portfolio image on disk. Client URLs and types are not trusted. */
export async function POST(request: Request) {
  const scope = requirePermission(request, "portfolio.create");
  if (scope.response) return scope.response;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "فایلی انتخاب نشده است." }, 400);
    if (file.size > MAX_BYTES) return json({ error: "حجم تصویر باید کمتر از ۳ مگابایت باشد." }, 413);
    const type = TYPES[file.type];
    if (!type) return json({ error: "فقط تصویر JPG، PNG یا WebP مجاز است." }, 415);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const signatureOk = type.magic.some((signature) => signature.every((value, index) => bytes[index] === value));
    if (!signatureOk) return json({ error: "محتوای فایل با نوع تصویر هم‌خوانی ندارد." }, 415);

    const dir = join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    const name = `${crypto.randomUUID()}.${type.ext}`;
    await writeFile(join(dir, name), bytes);
    return json({ url: `/uploads/${name}` }, 201);
  } catch (error) {
    console.error("upload failed", error);
    return json({ error: "بارگذاری تصویر انجام نشد." }, 500);
  }
}
