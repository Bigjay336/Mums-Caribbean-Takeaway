import { NextRequest, NextResponse } from "next/server";
import { getBucket } from "@/db/client";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const bucket = await getBucket();
  const object = await bucket.get(key.join("/"));
  if (!object) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
