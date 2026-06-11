"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { platforms, type HotItem, type HotTrend } from "@/lib/hot-types";

type ApiResponse = {
  ok: boolean;
  data: HotItem[];
  error?: string;
  meta?: {
    updateTime: string;
    failedPlatforms: Array<{ platform: string; message: string }>;
    usedFallback: boolean;
    fromCache: boolean;
    cacheTime: string;
  };
};

export function HotDashboard() {
  const [activePlatform, setActivePlatform] = useState("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<HotItem[]>([]);
  const [meta, setMeta] = useState<ApiResponse["meta"]>();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadHotItems = useCallback(
    async (signal: AbortSignal) => {
      setIsLoading(true);
      setIsRefreshing(refreshKey > 0);
      setError("");

      try {
        const response = await fetch(`/api/hot?platform=${activePlatform}&t=${Date.now()}`, {
          cache: "no-store",
          signal
        });
        const json = (await response.json()) as ApiResponse;

        if (!response.ok || !json.ok) {
          throw new Error(json.error || "热榜接口请求失败");
        }

        setItems(json.data);
        setMeta(json.meta);
      } catch (loadError) {
        if (signal.aborted) {
          return;
        }

        setItems([]);
        setMeta(undefined);
        setError(loadError instanceof Error ? loadError.message : "热榜接口请求失败");
      } finally {
        if (!signal.aborted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [activePlatform, refreshKey]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadHotItems(controller.signal);
    return () => controller.abort();
  }, [loadHotItems]);

  const filteredItems = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    if (!keyword) {
      return items;
    }

    return items.filter((item) => item.title.toLowerCase().includes(keyword));
  }, [items, query]);

  const groupedItems = useMemo(() => {
    return platforms
      .filter((platform) => platform.id !== "all")
      .map((platform) => ({
        ...platform,
        items: filteredItems.filter((item) => item.platform === platform.id).slice(0, 5)
      }))
      .filter((platform) => platform.items.length > 0);
  }, [filteredItems]);

  const latestUpdate = meta?.updateTime || items[0]?.updateTime;
  const selectedPlatform = platforms.find((item) => item.id === activePlatform) || platforms[0];
  const hasRealData = items.some((item) => !item.isFallback);

  return (
    <main className="min-h-screen bg-[#f5f5f7] text-zinc-950 transition-colors dark:bg-[#0d0d0f] dark:text-zinc-50">
      <nav className="sticky top-0 z-20 border-b border-black/5 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/75">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-md bg-zinc-950 text-sm font-bold text-white dark:bg-white dark:text-zinc-950">
              热
            </div>
            <div>
              <p className="text-base font-semibold tracking-normal">热浪榜</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">中文互联网实时热点排行</p>
            </div>
          </div>
          <a
            href="https://github.com/imsyy/DailyHotApi"
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            数据源
          </a>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <header className="grid gap-5 py-4 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400">公开热榜聚合</p>
            <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-normal sm:text-5xl">
              热浪榜 - 中文互联网实时热点排行
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400 sm:text-base">
              聚合微博、知乎、百度、B站等平台实时热点，服务端按平台缓存 3 分钟，并用内存排名快照标记趋势变化。
            </p>
          </div>

          <section className="grid grid-cols-3 gap-2 rounded-md border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <Metric label="条目" value={String(filteredItems.length)} />
            <Metric label="数据" value={hasRealData ? "真实" : "兜底"} />
            <Metric label="缓存" value={meta?.fromCache ? "命中" : "刷新"} />
          </section>
        </header>

        <section className="mb-5 rounded-md border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto">
              {platforms.map((platform) => (
                <button
                  key={platform.id}
                  type="button"
                  onClick={() => {
                    setActivePlatform(platform.id);
                    setQuery("");
                  }}
                  className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition ${
                    activePlatform === platform.id
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  }`}
                >
                  {platform.shortName}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="sr-only" htmlFor="hot-search">
                搜索热点
              </label>
              <input
                id="hot-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索标题"
                className="h-10 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:focus:border-zinc-500 dark:focus:bg-zinc-900"
              />
              <button
                type="button"
                onClick={() => setRefreshKey((value) => value + 1)}
                disabled={isLoading}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-orange-600 px-4 text-sm font-medium text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isRefreshing ? <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : null}
                {isRefreshing ? "刷新中" : "刷新"}
              </button>
            </div>
          </div>

          <div className="mt-3 grid gap-1 text-xs text-zinc-500 dark:text-zinc-400 sm:grid-cols-3">
            <span>当前：{selectedPlatform.name}</span>
            <span>更新时间：{latestUpdate ? formatTime(latestUpdate) : "等待加载"}</span>
            <span>
              缓存：{meta?.fromCache ? "命中" : "实时刷新"}
              {meta?.cacheTime ? ` · ${formatTime(meta.cacheTime)}` : ""}
            </span>
          </div>
        </section>

        <InfoPanel meta={meta} />
        {meta?.usedFallback ? <WarningBanner failures={meta.failedPlatforms} /> : null}
        {error ? <ErrorState message={error} /> : null}

        <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="rounded-md border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="border-b border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">当前列表</p>
              <h2 className="mt-1 text-xl font-semibold">{query ? `搜索：${query}` : selectedPlatform.name}</h2>
            </div>

            <div className="p-3">
              {isLoading ? <LoadingState /> : null}
              {!isLoading && !error && filteredItems.length === 0 ? <EmptyState hasQuery={query.length > 0} /> : null}
              {!isLoading && !error && filteredItems.length > 0 ? <HotList items={filteredItems} /> : null}
            </div>
          </div>

          <aside className="space-y-5">
            <section className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">全网概览</p>
              <div className="mt-3 space-y-4">
                {isLoading ? <LoadingState compact /> : null}
                {!isLoading && groupedItems.length === 0 ? <EmptyState compact hasQuery={query.length > 0} /> : null}
                {!isLoading
                  ? groupedItems.map((group) => (
                      <div key={group.id}>
                        <div className="mb-2 flex items-center justify-between">
                          <h3 className="text-sm font-semibold">{group.shortName}</h3>
                          <span className="text-xs text-zinc-400">{group.items.length} 条</span>
                        </div>
                        <div className="space-y-2">
                          {group.items.slice(0, 3).map((item) => (
                            <a
                              key={`${item.platform}-${item.rank}-${item.title}`}
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block rounded-md bg-zinc-50 px-3 py-2 text-sm leading-5 transition hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                            >
                              <span className="mr-2 font-semibold text-orange-600 dark:text-orange-400">#{item.rank}</span>
                              {item.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    ))
                  : null}
              </div>
            </section>
          </aside>
        </section>

        <Footer />
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-zinc-50 p-3 text-center dark:bg-zinc-800">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function InfoPanel({ meta }: { meta: ApiResponse["meta"] }) {
  return (
    <section className="mb-5 grid gap-3 rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 md:grid-cols-2">
      <div>
        <p className="font-medium text-zinc-950 dark:text-zinc-50">数据来源说明</p>
        <p className="mt-1 leading-6">
          使用 60s API、B站公开 JSON API、DailyHotApi 兼容源等公开接口。本站只做信息聚合展示，不直接抓取高风险平台页面。
        </p>
      </div>
      <div>
        <p className="font-medium text-zinc-950 dark:text-zinc-50">更新时间/缓存状态</p>
        <p className="mt-1 leading-6">
          服务端按平台缓存 3 分钟。当前请求{meta?.fromCache ? "命中缓存" : "已尝试刷新"}，
          {meta?.cacheTime ? `缓存时间为 ${formatTime(meta.cacheTime)}。` : "等待首次数据返回。"}
        </p>
      </div>
    </section>
  );
}

function HotList({ items }: { items: HotItem[] }) {
  return (
    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {items.map((item) => (
        <a
          key={`${item.platform}-${item.rank}-${item.title}`}
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className={`grid gap-3 rounded-md px-2 py-4 transition hover:bg-zinc-50 dark:hover:bg-zinc-800 sm:grid-cols-[64px_minmax(0,1fr)_128px] ${
            item.rank <= 3 ? "bg-orange-50/70 dark:bg-orange-950/20" : ""
          }`}
        >
          <div
            className={`grid size-11 place-items-center rounded-md text-base font-semibold ${
              item.rank === 1
                ? "bg-orange-600 text-white"
                : item.rank === 2
                  ? "bg-zinc-800 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : item.rank === 3
                    ? "bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-100"
                    : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {item.rank}
          </div>
          <div className="min-w-0">
            <div className="flex items-start gap-2">
              <h3 className="line-clamp-2 flex-1 text-base font-semibold leading-6">{item.title}</h3>
              <TrendBadge trend={item.trend} />
            </div>
            <p className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{platformName(item.platform)}</span>
              <span>{item.source || "未知来源"}</span>
              <span>{formatTime(item.updateTime)}</span>
              {item.isFallback ? <span className="text-orange-600 dark:text-orange-400">兜底</span> : null}
            </p>
          </div>
          <div className="text-left text-sm font-medium text-zinc-600 dark:text-zinc-300 sm:text-right">{item.heat}</div>
        </a>
      ))}
    </div>
  );
}

function TrendBadge({ trend }: { trend: HotTrend }) {
  const trendMap = {
    up: { label: "↑", className: "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300" },
    down: { label: "↓", className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300" },
    same: { label: "—", className: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400" },
    new: { label: "新", className: "bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-100" }
  }[trend];

  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${trendMap.className}`}>
      {trendMap.label}
    </span>
  );
}

function LoadingState({ compact = false }: { compact?: boolean }) {
  return (
    <div className="space-y-3 p-2">
      {(compact ? [1, 2] : [1, 2, 3, 4, 5]).map((item) => (
        <div key={item} className="h-14 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-800" />
      ))}
    </div>
  );
}

function WarningBanner({ failures }: { failures: Array<{ platform: string; message: string }> }) {
  return (
    <div className="mb-5 rounded-md border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-200">
      部分数据源暂时不可用，已展示缓存或兜底数据：
      {failures.map((failure) => `${platformName(failure.platform)}（${failure.message}）`).join("、")}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mb-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
      数据加载暂时异常。你可以稍后刷新；如果第三方接口恢复，页面会自动显示真实数据。错误信息：{message}
    </div>
  );
}

function EmptyState({ compact = false, hasQuery = false }: { compact?: boolean; hasQuery?: boolean }) {
  return (
    <div className="rounded-md border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
      {compact ? "暂无概览数据" : hasQuery ? "没有匹配的热点，换个关键词试试。" : "暂无热榜数据，请稍后刷新。"}
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-8 border-t border-zinc-200 py-6 text-xs leading-6 text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
      <div className="grid gap-3 md:grid-cols-3">
        <p>数据来源：公开热榜 API 与平台公开 JSON 接口，内容版权归原平台和作者所有。</p>
        <p>免责声明：本站仅做公开信息聚合与入口展示，不代表本站立场，不保证第三方数据实时性。</p>
        <p>GitHub/部署说明：仓库地址和线上部署地址可在正式发布后补充。</p>
      </div>
    </footer>
  );
}

function platformName(platform: string) {
  return platforms.find((item) => item.id === platform)?.shortName || platform;
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
