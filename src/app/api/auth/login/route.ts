import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { customers } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { jsonError, handleApiError } from "@/lib/api";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const db = await getDb();

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, body.email))
      .limit(1);

    if (!customer || !(await verifyPassword(body.password, customer.passwordHash))) {
      return jsonError("Invalid email or password", 401);
    }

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
