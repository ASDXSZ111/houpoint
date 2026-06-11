import { NextResponse } from "next/server";
import { getHotItems } from "@/lib/hot-sources";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const platform = searchParams.get("platform") || "all";

  try {
    const result = await getHotItems(platform);

    return NextResponse.json({
      ok: true,
      data: result.items,
      meta: {
        updateTime: new Date().toISOString(),
        failedPlatforms: result.failedPlatforms,
        usedFallback: result.usedFallback,
        fromCache: result.fromCache,
        cacheTime: result.cacheTime
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "获取热榜失败";

    return NextResponse.json(
      {
        ok: false,
        error: message,
        data: [],
        meta: {
          updateTime: new Date().toISOString(),
          failedPlatforms: [],
          usedFallback: false,
          fromCache: false,
          cacheTime: new Date().toISOString()
        }
      },
      { status: 400 }
    );
  }
}
