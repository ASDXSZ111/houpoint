import { hotPlatforms, platforms, type HotItem, type HotPlatform, type HotTrend } from "@/lib/hot-types";

export type { HotItem, HotPlatform } from "@/lib/hot-types";

type RawHotItem = {
  title?: unknown;
  name?: unknown;
  word?: unknown;
  keyword?: unknown;
  url?: unknown;
  link?: unknown;
  uri?: unknown;
  bvid?: unknown;
  aid?: unknown;
  mobilUrl?: unknown;
  mobileUrl?: unknown;
  hot?: unknown;
  heat?: unknown;
  desc?: unknown;
  score?: unknown;
  score_desc?: unknown;
  scoreDesc?: unknown;
  stat?: unknown;
  index?: unknown;
  rank?: unknown;
};

type RawHotResponse = {
  data?: unknown;
  list?: unknown;
  items?: unknown;
  result?: unknown;
};

type SourceEndpoint = {
  name: string;
  platforms?: HotPlatform[];
  buildUrl: (platform: HotPlatform) => string;
};

type PlatformCacheEntry = {
  data: HotItem[];
  cachedAt: number;
  expiresAt: number;
};

type PlatformFetchResult = {
  items: HotItem[];
  failedPlatform?: { platform: HotPlatform; message: string };
  fromCache: boolean;
  cacheTime: string;
};

export type HotApiResult = {
  items: HotItem[];
  failedPlatforms: Array<{ platform: HotPlatform; message: string }>;
  usedFallback: boolean;
  fromCache: boolean;
  cacheTime: string;
};

const requestTimeoutMs = 8000;
const cacheTtlMs = 3 * 60 * 1000;

const hotCache = new Map<HotPlatform, PlatformCacheEntry>();
const previousRanks = new Map<HotPlatform, Map<string, number>>();

const sourcePaths: Record<HotPlatform, { sixty: string; dailyHot: string; vvhan: string }> = {
  baidu: { sixty: "baidu/hot", dailyHot: "baidu", vvhan: "baiduRD" },
  weibo: { sixty: "weibo", dailyHot: "weibo", vvhan: "wbHot" },
  zhihu: { sixty: "zhihu", dailyHot: "zhihu", vvhan: "zhihuHot" },
  bilibili: { sixty: "bili", dailyHot: "bilibili", vvhan: "bili" }
};

const defaultSources: SourceEndpoint[] = [
  {
    name: "B站公开 API",
    platforms: ["bilibili"],
    buildUrl: () => "https://api.bilibili.com/x/web-interface/popular?ps=50&pn=1"
  },
  {
    name: "60s API",
    buildUrl: (platform) => `https://60s.viki.moe/v2/${sourcePaths[platform].sixty}`
  },
  {
    name: "DailyHotApi",
    buildUrl: (platform) => `https://api-hot.imsyy.top/${sourcePaths[platform].dailyHot}`
  },
  {
    name: "韩小韩热榜 API",
    buildUrl: (platform) => `https://api.vvhan.com/api/hotlist?type=${sourcePaths[platform].vvhan}`
  }
];

const fallbackRows: Record<HotPlatform, Array<Omit<HotItem, "platform" | "updateTime" | "trend" | "isFallback">>> = {
  baidu: [
    { rank: 1, title: "百度热搜数据暂时不可用", url: "https://top.baidu.com/board?tab=realtime", heat: "兜底数据" },
    { rank: 2, title: "公开热榜 API 会在网络恢复后自动重试", url: "https://top.baidu.com/board?tab=realtime", heat: "自动恢复" },
    { rank: 3, title: "单个平台失败不会影响其他平台展示", url: "https://top.baidu.com/board?tab=realtime", heat: "局部降级" }
  ],
  weibo: [
    { rank: 1, title: "微博热搜数据暂时不可用", url: "https://s.weibo.com/top/summary", heat: "兜底数据" },
    { rank: 2, title: "请稍后刷新或配置自托管 DailyHotApi", url: "https://s.weibo.com/top/summary", heat: "可配置" },
    { rank: 3, title: "热浪榜仍会保持页面可用", url: "https://s.weibo.com/top/summary", heat: "稳定优先" }
  ],
  zhihu: [
    { rank: 1, title: "知乎热榜数据暂时不可用", url: "https://www.zhihu.com/hot", heat: "兜底数据" },
    { rank: 2, title: "真实数据源恢复后无需改前端", url: "https://www.zhihu.com/hot", heat: "统一接口" },
    { rank: 3, title: "搜索和平台切换仍可正常使用", url: "https://www.zhihu.com/hot", heat: "前端可用" }
  ],
  bilibili: [
    { rank: 1, title: "B站热门数据暂时不可用", url: "https://www.bilibili.com/v/popular/rank/all", heat: "兜底数据" },
    { rank: 2, title: "接口失败不会影响首页渲染", url: "https://www.bilibili.com/v/popular/rank/all", heat: "稳定优先" },
    { rank: 3, title: "Vercel 部署后可继续使用同一套兜底逻辑", url: "https://www.bilibili.com/v/popular/rank/all", heat: "可部署" }
  ]
};

export async function getHotItems(platform = "all"): Promise<HotApiResult> {
  const targets = platform === "all" ? hotPlatforms : [assertPlatform(platform)];
  const results = await Promise.all(targets.map((item) => getPlatformHot(item)));
  const failedPlatforms = results.flatMap((result) => (result.failedPlatform ? [result.failedPlatform] : []));
  const items = rankItems(
    results.flatMap((result) => result.items),
    platform
  );

  return {
    items,
    failedPlatforms,
    usedFallback: items.some((item) => item.isFallback),
    fromCache: results.every((result) => result.fromCache),
    cacheTime: latestCacheTime(results)
  };
}

async function getPlatformHot(platform: HotPlatform): Promise<PlatformFetchResult> {
  const cached = getFreshCache(platform);

  if (cached) {
    return {
      items: cached.data,
      fromCache: true,
      cacheTime: new Date(cached.cachedAt).toISOString()
    };
  }

  try {
    const freshItems = applyTrends(platform, await fetchPlatformHot(platform));
    const entry = setPlatformCache(platform, freshItems);

    return {
      items: entry.data,
      fromCache: false,
      cacheTime: new Date(entry.cachedAt).toISOString()
    };
  } catch (error) {
    const fallbackItems = applyTrends(platform, buildFallbackItems(platform));
    const entry = setPlatformCache(platform, fallbackItems);

    return {
      items: entry.data,
      failedPlatform: {
        platform,
        message: error instanceof Error ? error.message : "数据源请求失败"
      },
      fromCache: false,
      cacheTime: new Date(entry.cachedAt).toISOString()
    };
  }
}

async function fetchPlatformHot(platform: HotPlatform): Promise<HotItem[]> {
  const errors: string[] = [];
  const sources = getSourceEndpoints().filter((item) => !item.platforms || item.platforms.includes(platform));

  for (const source of sources) {
    try {
      const items = await fetchFromSource(platform, source);

      if (items.length > 0) {
        return items;
      }

      errors.push(`${source.name}: 空列表`);
    } catch (error) {
      errors.push(`${source.name}: ${error instanceof Error ? error.message : "请求失败"}`);
    }
  }

  throw new Error(errors.join("；"));
}

async function fetchFromSource(platform: HotPlatform, source: SourceEndpoint): Promise<HotItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(source.buildUrl(platform), {
      headers: {
        accept: "application/json,text/plain,*/*",
        "user-agent": "Mozilla/5.0"
      },
      signal: controller.signal,
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const json = (await response.json()) as RawHotResponse | unknown[];
    return normalizeRows(pickRows(json), platform, source.name);
  } finally {
    clearTimeout(timer);
  }
}

function getSourceEndpoints(): SourceEndpoint[] {
  const customBaseUrl = process.env.DAILY_HOT_API_BASE_URL?.trim();

  if (!customBaseUrl) {
    return defaultSources;
  }

  return [
    {
      name: "自定义 DailyHotApi",
      buildUrl: (platform) => `${customBaseUrl.replace(/\/$/, "")}/${sourcePaths[platform].dailyHot}`
    },
    ...defaultSources
  ];
}

function normalizeRows(rows: RawHotItem[], platform: HotPlatform, source: string): HotItem[] {
  const updateTime = new Date().toISOString();

  return rows
    .slice(0, 50)
    .map((item, index) => {
      const title = toText(item.title ?? item.name ?? item.word ?? item.keyword);
      const url =
        toText(item.url ?? item.link ?? item.uri ?? item.mobileUrl ?? item.mobilUrl) ||
        buildBilibiliUrl(item) ||
        getPlatformHome(platform);

      return {
        platform,
        title,
        url,
        rank: toRank(item.rank ?? item.index, index + 1),
        heat: getHeatText(item),
        updateTime,
        trend: "new" as HotTrend,
        source
      };
    })
    .filter((item) => item.title.length > 0);
}

function buildFallbackItems(platform: HotPlatform): HotItem[] {
  const updateTime = new Date().toISOString();

  return fallbackRows[platform].map((item) => ({
    ...item,
    platform,
    updateTime,
    trend: "new",
    isFallback: true,
    source: "mock"
  }));
}

function applyTrends(platform: HotPlatform, items: HotItem[]): HotItem[] {
  const lastRanks = previousRanks.get(platform) ?? new Map<string, number>();
  const nextRanks = new Map<string, number>();

  const trendedItems = items.map((item) => {
    const key = trendKey(item);
    const previousRank = lastRanks.get(key);
    const trend = getTrend(item.rank, previousRank);
    nextRanks.set(key, item.rank);

    return {
      ...item,
      trend
    };
  });

  previousRanks.set(platform, nextRanks);
  return trendedItems;
}

function getTrend(rank: number, previousRank: number | undefined): HotTrend {
  if (!previousRank) {
    return "new";
  }

  if (rank < previousRank) {
    return "up";
  }

  if (rank > previousRank) {
    return "down";
  }

  return "same";
}

function getFreshCache(platform: HotPlatform): PlatformCacheEntry | null {
  const entry = hotCache.get(platform);

  if (!entry || entry.expiresAt <= Date.now()) {
    return null;
  }

  return entry;
}

function setPlatformCache(platform: HotPlatform, data: HotItem[]): PlatformCacheEntry {
  const cachedAt = Date.now();
  const entry = {
    data,
    cachedAt,
    expiresAt: cachedAt + cacheTtlMs
  };

  hotCache.set(platform, entry);
  return entry;
}

function rankItems(items: HotItem[], platform: string): HotItem[] {
  const sorted = [...items].sort((a, b) => a.rank - b.rank);

  if (platform !== "all") {
    return sorted;
  }

  return sorted.map((item, index) => ({
    ...item,
    rank: index + 1
  }));
}

function latestCacheTime(results: PlatformFetchResult[]): string {
  const times = results.map((result) => Date.parse(result.cacheTime)).filter(Number.isFinite);

  if (times.length === 0) {
    return new Date().toISOString();
  }

  return new Date(Math.max(...times)).toISOString();
}

function pickRows(json: RawHotResponse | unknown[]): RawHotItem[] {
  if (Array.isArray(json)) {
    return json as RawHotItem[];
  }

  const candidates = [json.data, json.list, json.items, json.result];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as RawHotItem[];
    }

    if (isRecord(candidate)) {
      for (const key of ["list", "items", "data", "result"]) {
        if (Array.isArray(candidate[key])) {
          return candidate[key] as RawHotItem[];
        }
      }
    }
  }

  return [];
}

function getHeatText(item: RawHotItem): string {
  const directHeat = toText(item.hot ?? item.heat ?? item.score_desc ?? item.scoreDesc ?? item.score);

  if (directHeat) {
    return directHeat;
  }

  if (isRecord(item.stat)) {
    const view = toText(item.stat.view);
    const like = toText(item.stat.like);

    if (view && like) {
      return `${formatCount(view)}播放 · ${formatCount(like)}赞`;
    }

    if (view) {
      return `${formatCount(view)}播放`;
    }
  }

  return "热度未知";
}

function buildBilibiliUrl(item: RawHotItem): string {
  const bvid = toText(item.bvid);

  if (bvid) {
    return `https://www.bilibili.com/video/${bvid}`;
  }

  const aid = toText(item.aid);

  if (aid) {
    return `https://www.bilibili.com/video/av${aid}`;
  }

  return "";
}

function assertPlatform(value: string): HotPlatform {
  if (hotPlatforms.includes(value as HotPlatform)) {
    return value as HotPlatform;
  }

  throw new Error(`不支持的平台：${value}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toRank(value: unknown, fallback: number): number {
  const numberValue = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numberValue) && numberValue > 0 ? numberValue : fallback;
}

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  return "";
}

function formatCount(value: string): string {
  const count = Number(value);

  if (!Number.isFinite(count)) {
    return value;
  }

  if (count >= 10000) {
    return `${(count / 10000).toFixed(count >= 100000 ? 0 : 1)}万`;
  }

  return String(count);
}

function trendKey(item: HotItem): string {
  return item.url && item.url !== getPlatformHome(item.platform) ? item.url : item.title;
}

function getPlatformHome(platform: HotPlatform): string {
  return {
    baidu: "https://top.baidu.com/board?tab=realtime",
    weibo: "https://s.weibo.com/top/summary",
    zhihu: "https://www.zhihu.com/hot",
    bilibili: "https://www.bilibili.com/v/popular/rank/all"
  }[platform];
}

export function getPlatformName(platform: string): string {
  return platforms.find((item) => item.id === platform)?.shortName || platform;
}
