import { NextRequest, NextResponse } from "next/server";
import { getBucket } from "@/db/client";
import { requireAdmin } from "@/lib/session";
import { handleApiError, jsonError } from "@/lib/api";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8MB

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return jsonError("No file uploaded", 400);
    if (!ALLOWED_TYPES.has(file.type)) return jsonError("Unsupported file type", 400);
    if (file.size > MAX_BYTES) return jsonError("File too large (max 8MB)", 400);

    const ext = file.type.split("/")[1];
    const key = `menu/${crypto.randomUUID()}.${ext}`;

    const bucket = await getBucket();
    await bucket.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type },
    });

    return NextResponse.json({ url: `/api/images/${key}` });
  } catch (err) {
    return handleApiError(err);
  }
}
