import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { customers } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { jsonError, handleApiError } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8).max(200),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const db = await getDb();

    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.email, body.email))
      .limit(1);
    if (existing) return jsonError("An account with that email already exists", 409);

    const passwordHash = await hashPassword(body.password);
    const [customer] = await db
      .insert(customers)
      .values({
        name: body.name,
        email: body.email,
        phone: body.phone,
        passwordHash,
      })
      .returning();

    await createSession(customer.id, "customer");

    return NextResponse.json({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      pointsBalance: customer.pointsBalance,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
