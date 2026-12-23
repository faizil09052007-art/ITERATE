import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { DatabaseNotConfiguredError } from "@/lib/server/d1";
import { logSecurityEvent } from "@/lib/server/security-log";

export function okJson<T>(
  data: T,
  status = 200,
  headers?: Record<string, string>
) {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

export function errorJson(
  message: string,
  status = 400,
  code = "BAD_REQUEST",
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    { ok: false, code, error: message, ...extra },
    { status }
  );
}

export function handleApiError(err: unknown) {
  unstable_rethrow(err);
  if (err instanceof DatabaseNotConfiguredError) {
    return errorJson(err.message, 503, "DB_NOT_CONFIGURED");
  }
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return errorJson(
      firstIssue?.message ?? "Invalid request payload.",
      400,
      "VALIDATION_ERROR",
      { issues: err.issues }
    );
  }
  logSecurityEvent("api_error", {
    errorName: err instanceof Error ? err.name : "UnknownError",
    errorCode:
      err && typeof err === "object" && "code" in err
        ? String(err.code)
        : undefined,
  });
  return errorJson("Internal server error.", 500, "INTERNAL_ERROR");
}
