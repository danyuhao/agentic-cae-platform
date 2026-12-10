# AGENTS.md — 工程运行指南

Agentic CAE 平台的**控制台 Demo**（React 19 + Tailwind v4 + Express 单体）。
架构设计正文见 `design.md`；UI 设计体系见 `docs/UI-Design-System.md`。

---

## 0. TL;DR — 跑起来看效果

```bash
cd /home/test/cae-platform

# ⚠️ 必须加 --legacy-peer-deps，否则 npm 直接报错退出（原因见 §2 坑 1）
npm install --legacy-peer-deps

npm run dev            # → http://localhost:3000
```

浏览器打开 `http://localhost:3000` 即可，**不配 API Key 也能完整点击全部 17 个视图**
（AI 相关功能会走内置的本地假回答，见 §4）。

想换个端口：`PORT=8080 npm run dev`

---

## 1. 项目是什么

一个 CAE（工程仿真）平台的演示型全栈应用：前端 React SPA + 后端 Express，
**同一个进程同时提供 API 与静态资源**，没有前后端分离。

| 层 | 实现 |
|---|---|
| 前端 | React 19 + Tailwind CSS v4（无组件库）+ lucide-react 图标，`src/` |
| 后端 | `server.ts`（Express，629 行）：3 个 AI 接口 + Vite 中间件挂载 |
| 数据 | **全部是内存 mock**（`src/data/mockData.ts`），无数据库、无持久化，刷新即重置 |
| AI | `@google/genai` 调 Gemini；无 Key 时自动降级为本地模板回答 |

> 注意：`design.md` §3.3 描述的生产技术栈（Temporal / Go Sidecar / BaaS / shadcn / React Flow）
> **本仓库均未实现**，这里只是体验层 Demo。

---

## 2. 环境要求与已知坑

**Node ≥ 20**（实测 v24.22.2 通过）。包管理：仓库里 `bun.lock` 是 0 字节空文件，
实际用 **npm**；没有 lockfile 提交（`package-lock.json` 由 `npm install` 生成，未被 gitignore，注意别误提交）。

### 坑 1：`npm install` 会失败 —— 必须 `--legacy-peer-deps`

```
npm error Found: esbuild@0.25.12
npm error Could not resolve dependency:
npm error   peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.3.5
```

`vite@8` 要求 esbuild ≥0.27，而 `devDependencies` 把 esbuild 钉在 `^0.25.0`（`tsx` 自带 0.28 满足 vite，但根依赖冲突）。
装完之后 `npm ls vite` 仍会提示一行 `invalid`，**这是无害噪音，实际运行正常**。

### 坑 2：`localhost:3000` 可能被本机其他服务抢占

默认端口 `3000` 是常见端口（Grafana、PostgREST、各类本地服务都爱用）。
**本机已实测**：3000 上跑着 `PostgREST 14.5`，浏览器打开会看到它的 OpenAPI JSON——
那不是本项目的界面。判断方法：

```bash
curl -s http://127.0.0.1:3000/ | head -c 200   # 返回 JSON = 被占；返回 HTML = 是本项目
ss -ltnp | grep :3000                            # 看占用的进程
```

处置：换一个端口跑本项目即可，例如 `PORT=3111 npm run dev`，然后访问
`http://localhost:3111`。本项目不会自己报"端口被占"的错——它会启动失败或报错退出，
所以若 `npm run dev` 能起来却打不开页面，优先怀疑是连到了别人的 3000。

### 坑 3：单元测试不能用 `node --test` 直接跑

```bash
node --test src/utils/*.test.ts        # ✖ ERR_MODULE_NOT_FOUND
npx tsx --test src/utils/*.test.ts     # ✔ 22 passing
```

测试文件用 `import ... from '../data/mockData'`（省略 `.ts` 后缀），原生 Node 类型剥离解析不了，必须经 tsx。
`package.json` 里**没有** `test` 脚本，也没有装 vitest/jest——用的是 Node 内置 `node:test`。

---

## 3. 常用命令

| 命令 | 作用 | 备注 |
|---|---|---|
| `npm run dev` | 开发模式：`tsx server.ts` → Express 内嵌 Vite dev server（middleware 模式） | 端口默认 3000，HMR 开启 |
| `npm run build` | Vite 产物输出到 `dist/`（~843 KB / gzip 223 KB） | 有 chunk >500KB 警告，可忽略 |
| `npm start` | 同 `dev`（都是 `tsx server.ts`） | 生产模式需自己带 `NODE_ENV=production` |
| `npm run lint` | `tsc --noEmit` 类型检查 | ✅ 当前**零报错**，改完务必跑一遍 |
| `npm run clean` | 删 `dist/` 与 `server.js` | |
| `npx tsx --test src/utils/*.test.ts` | 跑 22 条 utils 单测 | 需先解决坑 3 |

**生产模式预览**（读 `dist/`，走 SPA fallback）：

```bash
npm run build
NODE_ENV=production npm run dev      # → 同 3000 端口，服务 dist/
```

**其他开关**（env 变量）：

| 变量 | 作用 |
|---|---|
| `PORT` | 监听端口，默认 `3000`（绑定 `0.0.0.0`） |
| `NODE_ENV=production` | 切到静态服务 `dist/`；否则走 Vite middleware |
| `DISABLE_HMR=true` | 关闭热更新并**停用文件监听**省 CPU（AI Studio agent 编辑时用的，`vite.config.ts:15-17` 明确要求别改）。日常开发别设，否则改代码不刷新 |
| `GEMINI_API_KEY` | AI 能力开关，见 §4 |

---

## 4. 配置 API Key（可选）

`server.ts:7` 用的是 `dotenv.config()` → **只读 `.env`，不是 `.env.local`**。

```bash
cp .env.example .env
# 编辑 .env：
#   GEMINI_API_KEY=你的密钥
#   APP_URL=http://localhost:3000
```

不配会怎样：`server.ts:21` 跳过 SDK 初始化，三个 AI 接口返回
`{"status":"fallback", "notice":"API Key not detected; generated via high-fidelity CAE Domain Knowledge Engine."}`
——内容是高保真硬编码 CAE 回复，**界面演示效果完整，只是不会真的调模型**。

已实测（无 Key）：
```bash
curl -X POST http://localhost:3000/api/gemini/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"帮我生成 OpenFOAM 的 shim 驱动"}]}'
```

---

## 5. 目录结构

```
server.ts                     Express 入口：3 个 API + Vite/静态托管（唯一后端文件）
index.html                    SPA 壳；内含一段抑制 Vite HMR WebSocket 报错的脚本
vite.config.ts                @tailwindcss/vite + react 插件；alias '@' → 项目根
src/
  main.tsx                    createRoot 挂载（4 行）
  App.tsx                     布局骨架 + 15 个视图的 activeTab 条件渲染
  index.css                   ⚠️ 唯一样式源：17 个 --linear-* 变量 + .linear-btn-* 等自定义类
  context/AppContext.tsx      全局状态（1847 行）：所有 mock 数据、切换逻辑、⌘K/⌘1-8 快捷键
  data/mockData.ts            初始 mock 数据（无网络请求）
  types/index.ts              全部 TS 类型
  components/
    layout/                   Sidebar（双形态）· Header · CommandPalette · WorkspaceActionModal
    home/ tasks/              收件箱、我的任务
    workspace/ module/        工作空间概览、函数、模组详情
    workflow/                 工作流编排画布 + 求解器模板预览弹窗
    agent/ agent-pipeline/    数字员工 Hub（Linear Workbench 整页会话复刻）、Gemini 聊天抽屉（⚠️ agent-pipeline 是死代码，见 §8）
    capacity/ mesh/           容量装箱调度、Sidecar 网格健康
    provision/ registry/      工具供应接入、API 注册中心
    database/ lifecycle/      BaaS SQL 控制台、微服务生命周期与代码检视
    knowledge/ architecture/ artifacts/
  utils/*.ts                  纯函数业务逻辑；每个都有同名 *.test.ts
docs/UI-Design-System.md      UI 规范提炼（色彩/排版/组件规格/债务清单）
design.md                     平台架构设计（C4 L1/L2，非本 Demo 的说明）
```

---

## 6. 界面导航速查

进入后先看这三处：

- **左侧栏（292px = 48px 图标 Rail + 244px 文字面板）**：Rail 顺序按 Linear 实测聚类——avatar → Home → Inbox（独立）→ Agentic Workbench → Review Gate → Ops → ⌘K 全局搜索 → Settings（沉底），高亮跟随 `activeNavId`；**面板为 spotlight 单组视图**（从 `railKey` 派生渲染，无额外状态）：Home 聚类=我的任务 + 文档 Documents + 个人 Workspace 树（概览/编排/数据/函数/连接），Inbox/Review Gate 各为单项聚类，Workbench 聚类=会话管理列表（Sessions 行 + ✚ New chat，与 AgentHubView 共享全局会话 state），Ops 聚类=容量/主机/网格审计/供应/BaaS/ADR；⌘K/⌘1-9 跳转时面板自动跟随聚类切换。底部 平台配置 + 账号条常驻。
- **快捷键**：`⌘K`（或 Ctrl+K）开命令面板；`⌘1`–`⌘9` 直达视图（`AppContext.tsx:266-296`）
- **右下角 Bot**：Gemini 助手抽屉，三个能力对应三个后端接口

17 个视图（`App.tsx:35-51`，`inbox` 与 `home` 同义，`service-lifecycle` 与 `agent-gate` 共用）：
`inbox` `my-issues` `documents` `knowledge` `agent-hub` `module-view` `ws-overview` `ws-functions`
`architecture` `workflows` `service-lifecycle` `database` `registry` `capacity` `hosts` `mesh-security` `provision`

`documents` 为 12-10 新增 Documents 主视图（`DocumentsView.tsx`）：侧栏单项直达，顶部 tab item
切换 APIs（=RegistryView）/ 工具手册（=KnowledgeView manuals）/ 模组规范（=KnowledgeView skills），
⌘4 直达；`knowledge`/`registry` 仍保留为独立 activeTab 以兼容深链。

值得手动点一遍的：**工作流编排与调测**（画布 + 节点运行动画 + 模板预览弹窗）、
**元数据与磐石 BaaS SQL**（可敲 SQL 的终端面板）、**代码检视**（diff 视图 + Agent 评审门）、
**Sidecar 网格**（工具健康卡 + sparkline）、**收件箱**（Linear master-detail 邮箱布局：
左 340px 常驻通知栏（用户消息/待裁决/动态，选中高亮）+ 右侧详情跟随选中切换，
默认选中第一条；详情含 Activity 时间线 + 「Show N events」折叠 + 365px Properties 右栏）、
**数字员工 Hub**（Linear Workbench 整页会话复刻：会话管理列表在侧栏 Workbench 聚类 panel（Sessions 行 + New chat），
主视图 821px 居中会话列；sessions/activeSessionId 全局共享；
「Agent is working」shimmer 扫光状态、逐消息 hover Copy/Edit/Reply/Branch 操作行、
折叠代码块（Expand N lines + 行号）+ Worked 步骤块、Mark as done；New chat 草稿态保留示例卡；
名册为 SDLC 固定 6 人（需求 Intake / 开发 Shim+Workflow / 测试 Test / 检视 Review / 交付 Delivery），
写权限仅限业务仓 `cae/business-apps`，平台核心仓 `cae/platform-core` 人主导只读；
默认由需求 Intake 承接，@handle 提及指定成员（含轻量内联补全），无选择列表）。

---

## 7. 后端接口清单

`server.ts` 共 3 个接口，均 `POST`，均接受 `{messages|...}` JSON，返回 `{reply, model, status}`：

| 路径 | 行号 | 用途 |
|---|---|---|
| `/api/gemini/chat` | 43 | 多轮对话（CAE 架构师系统提示词） |
| `/api/agent/generate-shim` | 123 | 为 CLI 求解器生成 6-Hook Python 适配驱动 |
| `/api/agent/generate-workflow` | 177 | 自然语言 → Temporal Workflow + DAG 节点 |

---

## 8. 修改约定

- **样式**：不要新增硬编码 hex。`src/index.css` 已有 `--linear-*` 变量但组件层**一处都没用**（全项目写死色值），
  改动请复用现有类名 `linear-btn-primary / secondary / ghost`、`linear-kbd`，或先补 `@theme` 再引用。
  完整规范与待收敛清单见 `docs/UI-Design-System.md` §13；**Linear 实测 token 对照（色/hover/动效/字号）见同文档 §12**。
- **Tailwind v4**：无 `tailwind.config.js`，自定义靠 `@layer base` + 原生 CSS；
  注意 v4 语义已变（裸 `rounded` = 4px、`text-xs` = 12px、border 默认色 = `currentColor`、`<button>` 不再隐式 `cursor-pointer`）。
- **状态**：全局状态集中在 `AppContext.tsx`（含 mock 数据增删改），组件里不要自建重复 state。
- **业务逻辑**：能抽成纯函数的放进 `src/utils/*.ts` 并配同名测试，这是本项目已有的分层习惯。
- **死代码别碰也别抄**：`src/components/agent-pipeline/AgentReviewPipeline.tsx`（247 行，**0 处 import**）
  是全项目唯一残留霓虹配色 + Tailwind 命名色的地方，新代码不要参考它；
  `toolHealthUtils.ts:26-56` 的 `getHealthColorIndicators` 仅被测试引用，实际渲染走 `ToolGridHealthCard.tsx:95-113`。
- **两个已知失效点**（改 UI 前要知道，否则以为动画没生效）：
  `package.json` 的 `motion` 依赖 **0 次 import**；`CommandPalette.tsx:397` 的
  `animate-in fade-in duration-100` 依赖未安装的 `tailwindcss-animate`，是 no-op。
- **字体**：`index.css` 声明 Inter 但 `index.html` 无任何加载途径 → 实际渲染是系统字体
  （底色：`index.css` body 与 `index.html` 统一为 `#13131c`——Linear `--bg-color` LCH 实测换算值，侧栏与内容同底；详见 `docs/UI-Design-System.md` §2.2 更正）。

---

## 9. 排障

| 现象 | 处置 |
|---|---|
| `npm install` ERESOLVE | 加 `--legacy-peer-deps`（§2 坑 1） |
| 3000 端口被占 | `PORT=3001 npm run dev` |
| `npm ls` 报 `esbuild ... invalid` | 无害，忽略 |
| 改了代码页面不更新 | 检查是否设了 `DISABLE_HMR=true`（会连文件监听一起关） |
| `node --test` 报模块找不到 | 换 `npx tsx --test`（§2 坑 3） |
| 控制台报 WebSocket / HMR 错误 | 沙箱环境的已知噪音，`index.html:20-36` 已做静默处理 |
| AI 回复总是 `status: fallback` | `.env` 没建 / Key 没生效（注意只读 `.env`），重启进程才加载 |
| 刷新后数据回到初始态 | 正常——mock 全在内存，无持久化 |
