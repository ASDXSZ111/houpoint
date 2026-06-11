# 热浪榜

热浪榜是一个中文互联网实时热点聚合网站。当前版本是可部署到 Vercel 的 MVP，聚合百度热搜、微博热搜、知乎热榜、B站热门，并统一成固定字段供页面展示。

## 已实现功能

- 平台切换：全网、百度、微博、知乎、B站。
- 标题搜索：按关键词过滤当前热榜。
- 手动刷新：重新请求 `/api/hot`。
- 最后更新时间：展示最近一次接口返回时间。
- 服务端缓存：每个平台独立缓存 3 分钟。
- 趋势标记：展示上升、下降、不变、新上榜。
- SEO 基础信息：title、description、OpenGraph、favicon。
- 原始链接跳转：点击标题在新窗口打开来源页面。
- 稳定性：loading、错误提示、空状态、单平台失败兜底。
- 主题切换：支持浅色 / 深色模式，选择保存到浏览器 localStorage，刷新后保持。
- 视觉优化：移动端适配、蓝青色浅色主题、深色模式、前三名视觉强化、页脚免责声明。

## 主题切换

页面右上角提供浅色 / 深色主题切换按钮。主题实现使用 Tailwind class 模式，在 `html` 上切换 `dark` class，并把用户选择保存到 `localStorage` 的 `relangbang-theme` 字段。

- 浅色主题主色：`#22D3EE`，渐变：`#22D3EE -> #38BDF8`。
- 浅色背景：`#F8FEFF`，卡片背景：`#F0FDFF` 和白色半透明层。
- 深色主题：保留原有深色质感，并继续适配按钮、卡片、输入框、状态提示和热榜列表。
- 首次访问：如果用户没有手动选择主题，会跟随系统偏好；手动切换后以本地保存值为准。

## 数据源

项目只使用公开、无需登录、无需付费 Key 的接口，不直接爬取微博、抖音、小红书等页面。

默认按顺序尝试以下公开源：

1. 60s API：`https://60s.viki.moe/v2/{platform}`，其中百度使用 `/v2/baidu/hot`，B站备用使用 `/v2/bili`。
2. B站公开 JSON API：`https://api.bilibili.com/x/web-interface/popular?ps=50&pn=1`。
3. DailyHotApi：`https://api-hot.imsyy.top/{platform}`。
4. 韩小韩热榜 API：`https://api.vvhan.com/api/hotlist?type={type}`。

如果你自托管了 DailyHotApi，可以在 `.env` 或 Vercel 环境变量中配置：

```txt
DAILY_HOT_API_BASE_URL="https://your-daily-hot-api.example.com"
```

统一数据结构：

```ts
{
  platform: string;
  title: string;
  url: string;
  rank: number;
  heat: string;
  updateTime: string;
  trend: "up" | "down" | "same" | "new";
}
```

## 缓存机制

`/api/hot` 在服务端使用内存缓存，不接入数据库。

- 每个平台单独缓存，缓存时间为 3 分钟。
- 缓存结构包含 `data`、`cachedAt`、`expiresAt`。
- 请求 `/api/hot?platform=all` 时，会分别读取各平台缓存；未过期的平台不会重新请求第三方 API。
- API 返回 `meta.fromCache` 和 `meta.cacheTime`，用于前端展示缓存命中状态和缓存时间。
- 如果第三方 API 请求失败，接口优先返回未过期缓存；没有可用缓存时再返回 mock 兜底数据。

### Vercel Serverless 限制

当前缓存是进程内存缓存，适合 MVP 和低成本部署，但在 Vercel Serverless 环境中有这些限制：

- 冷启动后缓存会丢失。
- 多个函数实例之间不共享缓存。
- 空闲实例被回收后趋势记录会重新开始。

这不会影响页面可用性，只会影响缓存命中率和趋势连续性。后续如果需要更稳定的跨实例缓存，可以接入 Vercel KV、Upstash Redis 或其他外部缓存。

## 趋势标记

服务端在内存中记录每个平台上一次请求的排名快照。下一次获取新数据时按标题或链接对比排名，给每条热点标记：

- `up`：排名上升，前端显示 `↑`
- `down`：排名下降，前端显示 `↓`
- `same`：排名不变，前端显示 `—`
- `new`：新上榜，前端显示 `新`

趋势数据是内存态，服务重启后会重新开始记录。

## API

获取全网热榜：

```txt
GET /api/hot
GET /api/hot?platform=all
```

获取单个平台：

```txt
GET /api/hot?platform=baidu
GET /api/hot?platform=weibo
GET /api/hot?platform=zhihu
GET /api/hot?platform=bilibili
```

## 本地运行

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

打开：

```txt
http://localhost:3000
```

检查代码：

```bash
npm run lint
```

生产构建：

```bash
npm run build
```

## Vercel 部署

1. 将项目推送到 GitHub。
2. 在 Vercel 中导入仓库。
3. Framework Preset 选择 Next.js。
4. Install Command 使用默认值 `npm install`。
5. Build Command 使用 `npm run build`。
6. Output Directory 留空，使用 Next.js 默认输出。
7. 如需替换 DailyHotApi 兼容源，在 Environment Variables 添加 `DAILY_HOT_API_BASE_URL`。
8. 点击 Deploy。

项目没有数据库、登录、付费 API 或本地文件写入依赖，适合直接部署到 Vercel。

## 国内访问说明

当前线上域名是 `https://hot-rank.vercel.app`。`vercel.app` 在国内部分网络环境下可能出现访问慢、间歇性打不开、静态资源加载不稳定等情况。这不是项目代码错误，主要与跨境网络、DNS、CDN 节点和运营商线路有关。

部署方案对比：

| 方案 | 适合场景 | 优点 | 限制 |
| --- | --- | --- | --- |
| Vercel | 快速验证、作品展示、海外访问 | 部署最快，自动识别 Next.js，免费额度够 MVP 使用 | 国内访问不稳定，Serverless 内存缓存不连续 |
| Cloudflare Pages | 海外访问、部分国内线路访问 | 全球 CDN 强，静态资源表现好，免费额度友好 | Next.js API 需要适配 Pages Functions/Workers，Node.js 运行时能力有限 |
| 腾讯云/阿里云服务器 | 国内正式运营 | 国内访问稳定，可备案，可自控 Node.js 服务、缓存和反向代理 | 需要购买服务器、配置域名备案、部署和运维成本更高 |

未来迁移到国内服务器前，建议准备：

- 域名和备案：准备国内域名，并完成 ICP 备案。
- 服务器环境：准备 Node.js 20+、npm、PM2 或 systemd。
- 反向代理：使用 Nginx/Caddy 配置 HTTPS、gzip/brotli、缓存头。
- 运行命令：`npm install && npm run build && npm run start`。
- 环境变量：按需配置 `DAILY_HOT_API_BASE_URL`。
- 缓存方案：正式运营建议把内存缓存升级为 Redis，避免进程重启后缓存和趋势丢失。
- 监控日志：记录 API 错误、第三方源失败率、响应耗时。
- 数据源合规：继续优先使用公开 API，不直接爬高风险平台页面。

## 后续计划

- 增加更多公开热榜源，例如抖音、头条、虎扑、36氪。
- 增加平台维度的聚合排序和趋势变化细节。
- 在部署环境观察内存缓存命中率，再评估是否需要外部缓存。
