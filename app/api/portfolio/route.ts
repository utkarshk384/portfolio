import { NextResponse } from "next/server";

import { data } from "@/src/data";

export function GET() {
  return NextResponse.json(data);
}
