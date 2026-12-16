import { NextResponse } from "next/server";

import { getResumeUrl, isAcceptedCountryVisitor } from "@/src/resume";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const url = isAcceptedCountryVisitor(request.headers) ? getResumeUrl() : null;
  return NextResponse.json(
    { url },
    { headers: { "Cache-Control": "no-store" } },
  );
}
