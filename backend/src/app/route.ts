import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Indica que a API está no ar.
 */
export function GET() {
  return NextResponse.json({ ok: true, service: "financas-api" });
}
