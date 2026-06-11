export type HotPlatform = "weibo" | "zhihu" | "baidu" | "bilibili";

export type HotTrend = "up" | "down" | "same" | "new";

export type HotItem = {
  platform: HotPlatform;
  title: string;
  url: string;
  rank: number;
  heat: string;
  updateTime: string;
  trend: HotTrend;
  isFallback?: boolean;
  source?: string;
};

export type PlatformOption = {
  id: "all" | HotPlatform;
  name: string;
  shortName: string;
};

export const hotPlatforms: HotPlatform[] = ["baidu", "weibo", "zhihu", "bilibili"];

export const platforms: PlatformOption[] = [
  { id: "all", name: "全网热榜", shortName: "全网" },
  { id: "baidu", name: "百度热搜", shortName: "百度" },
  { id: "weibo", name: "微博热搜", shortName: "微博" },
  { id: "zhihu", name: "知乎热榜", shortName: "知乎" },
  { id: "bilibili", name: "B站热门", shortName: "B站" }
];
