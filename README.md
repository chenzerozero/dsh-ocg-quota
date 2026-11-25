# dsh-ocg-quota

[English](README.en.md)

一个 [DeepSeek Harness](https://github.com/deepseek-ai/DeepSeek-Harness) 插件：在 Web 页面里放一个可拖拽的余量浮窗，显示 Opencode Go 提供方（或其他兼容提供方）的滚动 / 每周 / 每月剩余额度。

## 功能

- 三个窗口一行一个：滚动窗口（5 小时）、每周额度（7 天）、每月额度。
- 每月额度额外显示三项推算数据：
  - **日均**：本月已用百分比 ÷ 已过去时间；
  - **按现速到重置 X%**：按当前速率把已用量线性外推到重置日，即「到重置时预计会用掉多少百分比」。**这个值不封顶，可以超过 100%**，用来直接判断是否会超额度；
  - **预计耗尽**：按当前速率推算的耗尽时刻，若晚于重置时间则标注「重置后」。
- 顶部下拉切换提供方；只有存在多个可选提供方时才显示。
- **按需刷新**：挂载时取一次，之后只在点「刷新」或切换提供方时重新请求，没有轮询。
- 可拖拽、可收起成小胶囊；选择记在浏览器 `localStorage`。
- 中英文界面（`locale/`），跟随 DSH 的 locale 切换。

## 安装

方式一 —— 本地目录安装：DSH Web GUI → **插件** → **添加插件**，选择本仓库目录。

方式二 —— 作为 profile 依赖安装：把本包加入 profile 的依赖（例如 `pnpm add dsh-ocg-quota`），然后在插件页面启用 `ocg-quota` 这一行。

包本身是一个 DSH bundle：`cordis.patch.yml` 插入名为 `ocg-quota` 的插件行；Host 半场是 `lib/host.js`（包的 `"."` 导出），Web 半场是 `lib/client.js`（`"./client"` 导出）。不需要构建步骤。

## 前置条件

- DSH 的 Web 客户端（浮窗是纯客户端插件）。
- 在 **设置 → 模型** 里配好对应提供方的 API Key。内置预设使用凭据引用名 `OPENCODE_API_KEY`；用量接口为 `<baseURL>/v1/usage`。
- 自定义提供方只有在 settings 里声明了 `baseURL`，且其地址匹配 `opencode.ai/zen/go` 时，才会被识别为有余量接口。

## 隐私与安全

- API Key 只在 Host 侧通过 DSH credentials 服务解析，仅用于出站请求的 `Authorization` 头；任何响应体都不会包含密钥或凭据内容。
- `/api/ocg-quota/providers` 只返回提供方 id、凭据引用名（环境变量名，不是密钥）、接口地址与是否已配置的状态。
- 客户端拿到的只有用量 JSON 本身（`percent` / `resetsAt` 等）。

## Host 路由

| 路由 | 说明 |
| --- | --- |
| `GET /api/ocg-quota/health` | 存活探测 |
| `GET /api/ocg-quota/providers` | 可选择的提供方列表及配置状态 |
| `GET /api/ocg-quota/usage?provider=<id>` | 代理单个提供方的用量接口；省略参数则自动选择 |

## 说明与限制

- 「按现速到重置」和「预计耗尽」都基于「当前速率保持不变」这一假设，仅供估算。
- 窗口起点是从 `resetsAt` 反推的：滚动按 5 小时、每周按 7 天、每月按自然月回退一个月。
- 浮窗默认停在对会话消息区的左上角（标题栏下方），布局变化会重新跟随；手动拖拽后位置固定到刷新页面为止。

## 开发

源码是手写文件，没有编译步骤：`lib/client.js` 通过 `window.__ModuleLoader__.load` 原样加载，使用 `createElement` 而非 JSX。

```
node --check lib/client.js
node --check lib/host.js
```

## License

[MIT](LICENSE)
