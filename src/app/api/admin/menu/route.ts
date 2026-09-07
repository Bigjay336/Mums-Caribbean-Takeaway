import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";
import { getFullMenuForAdmin } from "@/db/queries";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireAdmin();
    const categories = await getFullMenuForAdmin();
    return NextResponse.json({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}
