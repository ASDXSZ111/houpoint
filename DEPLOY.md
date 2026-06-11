# 上线部署清单

这份清单用于把“热浪榜”发布到 GitHub，并导入 Vercel 部署。

## 1. 提交到 GitHub

如果当前目录还不是 Git 仓库，先初始化：

```bash
git init
git add .
git commit -m "feat: prepare relangbang for vercel deployment"
```

在 GitHub 创建一个空仓库后，绑定远程仓库并推送：

```bash
git branch -M main
git remote add origin https://github.com/<your-name>/<your-repo>.git
git push -u origin main
```

如果已经是 Git 仓库，只需要：

```bash
git add .
git commit -m "feat: prepare relangbang for vercel deployment"
git push
```

## 2. 在 Vercel 导入项目

1. 打开 Vercel Dashboard。
2. 点击 Add New Project。
3. 选择刚刚推送的 GitHub 仓库。
4. Framework Preset 选择 Next.js。
5. 保持默认构建配置。
6. 点击 Deploy。

## 3. Vercel 默认构建配置

推荐保持默认：

```txt
Install Command: npm install
Build Command: npm run build
Output Directory: 留空
Development Command: npm run dev
```

如果你自托管了 DailyHotApi 兼容服务，可以在 Vercel 的 Environment Variables 添加：

```txt
DAILY_HOT_API_BASE_URL=https://your-daily-hot-api.example.com
```

不配置该变量也可以部署，项目会使用内置公开数据源。

## 4. 部署后测试

部署完成后，依次访问：

```txt
https://<your-vercel-domain>/
https://<your-vercel-domain>/api/hot?platform=all
https://<your-vercel-domain>/api/hot?platform=weibo
```

检查点：

- 首页能打开。
- 热榜列表有数据。
- 平台切换可用。
- 搜索框可过滤标题。
- 刷新按钮有反馈。
- API 返回 `ok: true`。
- API 返回 `meta.fromCache` 和 `meta.cacheTime`。

## 5. 常见部署问题

### 第三方热榜 API 偶发失败

现象：部分平台显示兜底数据，或 `meta.failedPlatforms` 有内容。

处理：

- 这是公开 API 的正常波动。
- 页面不会崩溃，会优先使用缓存，其次使用 mock 兜底。
- 如果需要更稳定，可以自托管 DailyHotApi，并配置 `DAILY_HOT_API_BASE_URL`。

### Vercel 上缓存不连续

现象：缓存命中率不稳定，趋势标记偶尔重新从 `new` 开始。

原因：

- 当前缓存是 Serverless 函数内存缓存。
- 冷启动、实例回收、多实例调度都会让内存缓存重置。

处理：

- MVP 阶段可以接受。
- 如果需要跨实例稳定缓存，后续接入 Vercel KV、Upstash Redis 或其他外部缓存。

### 构建失败

先在本地运行：

```bash
npm install
npm run lint
npm run build
```

如果本地通过但 Vercel 失败：

- 确认 Vercel 使用 Node.js 20 或更高版本。
- 确认没有上传 `.env.local`、`.next`、`node_modules`。
- 删除 Vercel 项目的 Build Cache 后重新部署。

### API 返回慢

原因通常是第三方公开接口响应慢。

处理：

- 等待缓存命中。
- 缩短平台数量。
- 自托管数据源。
- 后续接入外部缓存。
