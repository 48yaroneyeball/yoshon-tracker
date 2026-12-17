import { NextResponse } from "next/server";
import { getNews } from "@/lib/news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const force = new URL(request.url).searchParams.get("refresh") === "1";
  const payload = await getNews(force);
  return NextResponse.json(payload);
}
