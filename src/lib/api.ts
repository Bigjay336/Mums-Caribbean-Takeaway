import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "./session";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return jsonError(err.issues[0]?.message ?? "Invalid input", 400);
  }
  if (err instanceof AuthError) {
    return jsonError(err.message, 401);
  }
  if (err instanceof Error) {
    return jsonError(err.message, 400);
  }
  return jsonError("Unexpected error", 500);
}
