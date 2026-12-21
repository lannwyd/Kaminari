import { NextResponse } from "next/server";
import { getReleaseSnapshot } from "@/lib/releases";

export const revalidate = 300;

export async function GET() {
  const snapshot = await getReleaseSnapshot();
  return NextResponse.json(snapshot, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
