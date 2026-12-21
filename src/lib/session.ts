import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { sessions, customers, adminUsers, staffUsers } from "@/db/schema";

const SESSION_COOKIE = "session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const RENEW_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 15; // renew if <15d left

export type UserType = "customer" | "admin" | "staff";

export type SessionUser =
  | { type: "customer"; id: string; name: string; email: string; pointsBalance: number }
  | { type: "admin"; id: string; name: string; email: string }
  | { type: "staff"; id: string; name: string; role: "manager" | "driver" };

function toHex(bytes: ArrayBuffer) {
  return Array.from(new Uint8Array(bytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashToken(token: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );
  return toHex(digest);
}

function generateToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toHex(bytes.buffer);
}

export async function createSession(userId: string, userType: UserType) {
  const db = await getDb();
  const token = generateToken();
  const sessionId = await hashToken(token);
  const expiresAt = Date.now() + SESSION_DURATION_MS;

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    userType,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });

  return token;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    const sessionId = await hashToken(token);
    await db.delete(sessions).where(eq(sessions.id, sessionId));
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const sessionId = await hashToken(token);
  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (!session) return null;

  if (session.expiresAt < Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
    return null;
  }

  // Sliding expiration.
  if (session.expiresAt - Date.now() < RENEW_THRESHOLD_MS) {
    const newExpiresAt = Date.now() + SESSION_DURATION_MS;
    await db
      .update(sessions)
      .set({ expiresAt: newExpiresAt })
      .where(eq(sessions.id, sessionId));
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      expires: new Date(newExpiresAt),
    });
  }

  if (session.userType === "admin") {
    const [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, session.userId))
      .limit(1);
    if (!admin) return null;
    return { type: "admin", id: admin.id, name: admin.name, email: admin.email };
  }

  if (session.userType === "staff") {
    const [staff] = await db
      .select()
      .from(staffUsers)
      .where(eq(staffUsers.id, session.userId))
      .limit(1);
    // Deactivated staff lose access immediately, even with a live session.
    if (!staff || !staff.active) return null;
    return {
      type: "staff",
      id: staff.id,
      name: staff.name,
      role: staff.role === "manager" ? "manager" : "driver",
    };
  }

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, session.userId))
    .limit(1);
  if (!customer) return null;
  return {
    type: "customer",
    id: customer.id,
    name: customer.name,
    email: customer.email,
    pointsBalance: customer.pointsBalance,
  };
}

export async function requireAdmin(): Promise<Extract<SessionUser, { type: "admin" }>> {
  const user = await getSessionUser();
  if (!user || user.type !== "admin") {
    throw new AuthError("Admin access required");
  }
  return user;
}

export async function requireCustomer(): Promise<Extract<SessionUser, { type: "customer" }>> {
  const user = await getSessionUser();
  if (!user || user.type !== "customer") {
    throw new AuthError("Sign in required");
  }
  return user;
}

export type StaffAccess = { id: string; name: string; role: "manager" | "driver" };

// Anyone allowed into the staff area: a staff login (manager or driver) or the
// owner's existing admin login (treated as a manager).
export async function requireStaff(): Promise<StaffAccess> {
  const user = await getSessionUser();
  if (user?.type === "staff") return { id: user.id, name: user.name, role: user.role };
  if (user?.type === "admin") return { id: user.id, name: user.name, role: "manager" };
  throw new AuthError("Staff sign-in required");
}

export async function requireStaffManager(): Promise<StaffAccess> {
  const staff = await requireStaff();
  if (staff.role !== "manager") throw new AuthError("Manager access required");
  return staff;
}

export class AuthError extends Error {}
