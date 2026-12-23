import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { getLiveVersions } from "@/lib/server/live-sync";

export async function GET() {
  try {
    const versions = await getLiveVersions(false);
    return NextResponse.json(
      { ok: true, data: { versions } },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
