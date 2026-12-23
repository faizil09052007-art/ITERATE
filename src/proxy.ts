import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { serverEnv } from "@/lib/server/env";
import { logSecurityEvent } from "@/lib/server/security-log";

const MUTATING_METHODS = new Set(["POST", "PATCH", "DELETE"]);

function getExpectedOrigin(): string {
  try {
    return new URL(serverEnv.appUrl).origin;
  } catch {
    return "http://localhost:3000";
  }
}

export function proxy(request: NextRequest) {
  const requestId =
    request.headers.get("x-request-id")?.slice(0, 80) ??
    crypto.randomUUID();
  const method = request.method.toUpperCase();
  const path = request.nextUrl.pathname;
  const origin = request.headers.get("origin");
  const secFetchSite = request.headers.get("sec-fetch-site");

  if (
    MUTATING_METHODS.has(method) &&
    (!origin ||
      origin !== getExpectedOrigin() ||
      secFetchSite === "cross-site")
  ) {
    logSecurityEvent("origin_rejected", {
      requestId,
      method,
      path,
      originPresent: Boolean(origin),
      secFetchSite,
    });
    return NextResponse.json(
      {
        ok: false,
        code: "ORIGIN_REJECTED",
        error: "Request origin rejected.",
      },
      {
        status: 403,
        headers: { "x-request-id": requestId },
      }
    );
  }

  logSecurityEvent("api_request", {
    requestId,
    method,
    path,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);
  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
