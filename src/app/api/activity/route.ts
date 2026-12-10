import { NextResponse } from "next/server";
import { getActivity } from "@/lib/activity";

// Public: latest verified purchases only, with no personal data.
export async function GET() {
  return NextResponse.json(await getActivity(), { headers: { "Cache-Control": "no-store" } });
}
