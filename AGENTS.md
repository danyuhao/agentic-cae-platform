# AGENTS.md — 工程运行指南

Agentic CAE 平台的**控制台 Demo**（React 19 + Tailwind v4 + Express 单体）。
架构设计正文见 `design.md`；UI 设计体系见 `docs/UI-Design-System.md`；
数字团队组织与协作模型（名册/门禁/直通/配额）见 `docs/Digital-Workforce-Model.md`；
三视图（Issue/Chat/Inbox）信息架构整改方案见 `docs/IA-Design.md`。

---

## 0. TL;DR — 跑起来看效果

```bash
cd /home/test/cae-platform

# ⚠️ 必须加 --legacy-peer-deps，否则 npm 直接报错退出（原因见 §2 坑 1）
npm install --legacy-peer-deps

npm run dev            # → http://localhost:3000
```

浏览器打开 `http://localhost:3000` 即可，**不配 API Key 也能完整点击全部 15 个视图**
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
npx tsx --test src/utils/*.test.ts     # ✔ 90 passing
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
| `npx tsx --test src/utils/*.test.ts` | 跑 90 条 utils 单测 | 需先解决坑 3 |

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
    home/ tasks/              收件箱、Issues（原 My Issues，对齐 GitHub issue 语义）
    workspace/ module/        工作空间概览、函数、模组详情
    workflow/                 工作流编排画布 + 求解器模板预览弹窗
    agent/ agent-pipeline/    数字员工 Hub（Linear Workbench 整页会话复刻）、Gemini 聊天抽屉（⚠️ agent-pipeline 是死代码，见 §8）
    capacity/ mesh/           容量装箱调度、Sidecar 网格健康
    provision/ registry/      工具供应接入、API 注册中心
    lifecycle/              Review Gate（代码检视 + 排查材料/执行记录；队列已并入 Issues、检查项册已迁 Documents）
    knowledge/ architecture/ artifacts/
  utils/*.ts                  纯函数业务逻辑；每个都有同名 *.test.ts
docs/UI-Design-System.md      UI 规范提炼（色彩/排版/组件规格/债务清单）
docs/Digital-Workforce-Model.md 数字团队组织与协作模型（总纲）
docs/IA-Design.md             三视图（Issue/Chat/Inbox）信息架构整改方案（自 design.md 附录 E 迁出）
design.md                     平台架构设计（C4 L1/L2，非本 Demo 的说明）
```

---

## 6. 界面导航速查

进入后先看这三处：

- **左侧栏（292px = 48px 图标 Rail + 244px 文字面板）**：Rail 顺序按 Linear 实测聚类——avatar → Home → Inbox（独立）→ Agentic Workbench → Review Gate → Ops → ⌘K 全局搜索 → Settings（沉底），高亮跟随 `activeNavId`；**面板为 spotlight 单组视图**（从 `railKey` 派生渲染，无额外状态），**面板标题 = 当前聚类名**（Home/Inbox/Workbench/Reviews/Ops/Settings，12-11 拍板对齐 Linear，不再重复显示 workspace 名；workspace 切换保留在标题左侧 avatar 与 rail avatar 上）：Home 聚类=Issues + 文档 Documents + 个人 Workspace 树（概览/编排/数据/函数/连接；12-11 拍板：「电机多物理场耦合」「气动弹性仿真」两条工作流从数据组挪回工作流编排组——是工作流，不是数据），**Inbox 聚类=唯一 master 列表**（12-11 拍板：两份列表冗余合并，主区不再重复渲染；扁平邮件列表，不分类，label 徽章 + icon 区分类型，来源 `buildInboxFlatList`，与主区详情共享全局 `selectedEntry` 选中态），**Review Gate 聚类=master 列表**（12-16 Linear Review 实测复刻：panel = **标题行右侧 Display options 按钮**（h2 Reviews 右侧 sliders icon，`aria-label="Display options"`/`aria-haspopup="dialog"` 实测复刻；**弹出层左上角对齐触发按钮左下角（top 锚下缘、left 锚左缘），与 Add filter 同款锚点**（12-16 拍板：同排按钮行为一致）；菜单内容截图实测：Grouping=Status/No grouping（可用）、Sub-grouping=No grouping（禁用标注）、Ordering=最近更新/最早创建（带方向 icon，可用，`sortGitPrs` 纯函数）、Closed reviews=Past week/Show drafts/Show snoozed/Badge count=All（mock 无字段常驻禁用标注）、**Display properties 12 枚 chips**（Repository/ID/Author/Reviewers/Opened·Merged·Closed/GitHub team/Labels/Status details/Agent & bot activity/Quick to review/Risk/SLA——8 枚数据支撑可勾选、4 枚禁用标注，默认勾选 Opened·Merged·Closed + Agent & bot activity 对齐截图，勾选属性渲染为 PR 行第二行 chips，`resolveGitPrRowProps` 纯函数））+ **胶囊 segmented pills**「待我检视/我发起的」（`gitPrPanelFilter` 全局态）+ **Add filter 漏斗按钮**（`aria-label="Add filter"` 实测、位置在 Created pill 之后；**弹出层 fixed below 下坠 + 左缘对齐触发按钮**（Linear Add filter 实测锚点，宽 260px，仅覆盖列表右缘窄条带）；14 维过滤器：Status/Author/Reviewers/Has conflicts/Quick to review 5 维数据支撑可用，Merge status/Checks/Size/Passed to me/GitHub team reviewers/Approved by/Approvals/Changes requested by/Decision 9 维常驻禁用标注；激活计数角标 + Clear all；`prQuickFilters` 本地态，`applyGitPrQuickFilters` 纯函数）+ **Open/Merged 可折叠分组头**（「Open 3 ⌄」，按 GitHub PR state 分组 `resolveGitPrState`：pending_review/changes_requested=open、approved=merged，固定顺序空组跳过 `groupGitPrsByState`；Grouping=No grouping 时平铺）+ master 列表——PR icon 随 state 着色（open 绿/merged 紫，`resolveGitPrStateColor`）+ 标题 + 冲突徽章（红色 X）+ 年龄 + **关联 issue chip**（有 id 显徽章、无关联常驻暗淡「No issue ›」）+ **Display properties 第二行 chips**，选中态与主区详情共享全局 `selectedGitPrId`，「待我检视」= 全部 open PR 对接 GitHub open 语义，行渲染统一为 `renderGitPrRow`，主区 320px 队列已删除——Inbox 同款两份列表冗余根除），Workbench 聚类=会话管理列表（Sessions 行 + ✚ New chat，与 AgentHubView 共享全局会话 state），Ops 聚类=容量/主机/网格审计/供应（BaaS 已删除、ADR 已并入 Documents）；⌘K/⌘1-9 跳转时面板自动跟随聚类切换。底部 平台配置 + 账号条常驻。**标题行右侧按钮组**（12-16 拍板：搜索按钮删除——与 Rail ⌘K 重复，Linear 实测只有 Display options + Compose 两枚）：Display options 仅 Reviews 聚类渲染；**Compose = CreateIssueModal 新建任务弹窗**（`layout/CreateIssueModal.tsx`，Linear compose 截图实测复刻：fixed 居中 dialog、顶部 tabs Issue 默认选中（Chat/Code/Set up local agents/⋯ 占位禁用标注）、标题输入 + 描述 textarea、属性 chips 行——Team=部门 3 选、Status=委派派生展示态（委派→In progress/未委派→Backlog）、Priority 4 档、Assignee=委派数字员工（含未委派）、Labels 禁用标注（由任务类型自动生成）、⋯=任务类型 4 类、附件占位、**Create issue split 主按钮**（标题为空禁用，⌄ 菜单「创建后继续新建」）、⌘/Ctrl+Enter 创建、Esc/遮罩关闭；走全局 `createDigitalTask`（MyIssuesView 同款 payload），默认创建后跳 Issues 并选中新任务）。
- **快捷键**：`⌘K`（或 Ctrl+K）开命令面板；`⌘1`–`⌘9` 直达视图（`AppContext.tsx:266-296`）
- **右下角 Bot**：Gemini 助手抽屉，三个能力对应三个后端接口

15 个视图（`App.tsx:35-49`，`inbox` 与 `home` 同义，`service-lifecycle` 与 `agent-gate` 共用）：
`inbox` `my-issues` `documents` `knowledge` `agent-hub` `module-view` `ws-overview` `ws-functions`
`workflows` `service-lifecycle` `registry` `capacity` `hosts` `mesh-security` `provision`

`documents` 为 12-10 新增 Documents 主视图（`DocumentsView.tsx`；12-16 左 rail + 文档首页整改）：
**顶部 pill tabs 已删除**（12-16 拍板：五个异质视图用 pill 伪装平行 tab 违反 Mintlify「tabs = 同一受众平行内容」语义，
且与 Registry/Knowledge/UXKB 内部 tab 同形叠加、层级不可辨——同形异级；经典参考：Stripe Docs 首页 hub + Mintlify Groups）。
现形态 = 经典 docs shell：**左侧 210px rail = 一级导航**（UXKB 分类 rail 同形，概览 + 五分区，各配 icon/描述/计数，
计数全部真实——apis=契约+工具、manuals=工具手册、skills=Agent Skills、uxkb=设计知识条数，arch 画布无计数）；
**概览 = 文档首页 hub**（Stripe Docs 按任务分栏卡片：五张卡片列分区描述 + highlights + 计数徽章 + 进入箭头，
`documentsSubTab` 默认 `'overview'`，⌘4 进门先看全貌）；点 rail/卡片进入分区，
分区内部 tab = 二级导航（Registry 全局/工作流/工具/函数/**检查项册** pill（12-16 自 Review Gate 拆解迁入，检查标准属注册中心语义）、Knowledge 手册/模组/技能文字 tab）。
分区映射：apis=RegistryView / manuals=KnowledgeView manuals / skills=KnowledgeView skills
/ arch=ArchitectureMap（12-11 自 Ops 聚类并入）/ uxkb=UXKnowledgeView（12-11 新增）；
⌘4 直达；`knowledge`/`registry` 仍保留为独立 activeTab 以兼容深链。
分层：types（`DocumentsSubTab`/`DocsHubSection`/`DocsRailItem`/`DocsSectionCounts`）→ data（`docsHubData.ts` 静态文案）
→ utils（`docsHubUtils.ts` `buildDocsRailItems` + 4 条测试）→ view。
**UXKnowledgeView**（`documents/UXKnowledgeView.tsx`，12-11 新增设计知识库；12-14 案例升级一等实体 + Token 速查）：
内容八分类（信息架构 7 条/交互设计 5 条/视觉设计 7 条/设计原则 9 条/方法论 5 条/书单资源 7 条/练习路径 4 条/自查清单 1 条，
来源 `data/uxKbData.ts` + `utils/uxKbUtils.ts` 纯函数），四种访问模式——**按分类**（左 210px 分类 rail + 中间卡片列表
+ 365px 详情 rail）、**按流程**（三流程：改 UI 前自查四步 / 学习路径五步 / 设计顺序 IA→IxD→Visual，步骤时间线串联条目）、
**按案例**（15 个案例一等实体 `UxKbCase`，模板五段式：背景/问题/拍板/验证/复盘，含 12-11 拍板案例 11 个 + 既有实践 3 个 + 12-16 Review Gate 对齐 Linear 拍板 1 个）
与 **Token 速查**（41 个 design token 九分组表格 `UX_KB_TOKENS`：底色/文本/边框/品牌/语义/字号/圆角/布局/数字间距，
色板渲染 + 声明层 `--linear-*` 与组件层事实硬编码并存说明）；
知识↔案例双向互链（条目 `caseRefIds` ↔ 案例 `itemIds`，数据完整性测试保证双向一致），案例详情反链相关知识。

值得手动点一遍的：**工作流编排与调测**（画布 + 节点运行动画 + 模板预览弹窗）、
**门禁看板**（Review Gate 视图顶部**二 tab**（12-16 拍板激进拆解：四 tab 同形异级病灶根除）——代码检视、排查材料（含 ▸ 检查项执行记录并入）；**门禁队列并入 Issues**（state7 过滤 select「G1 待签/G2 待批」，`filterAndSortTasks` 新增可选 `gateFilter` 参数 + 1 条测试，向后兼容）、**检查项册迁入 Documents/apis**（Registry 第五 pill，`apisSubTab` 联合类型扩 `checkitems`）；**顶栏仓绑定 chip 已删**（repo/branch 在详情头与右栏已呈现，chip 是第三次出现，git 设置入口 Workspace 概览/Sidebar/AgentHub 四处可达）；**12-17 页头减重**（单行紧凑：14px 标题 + 计数 + 二 tab + 动作，无说明行）+ **按钮全 ghost 化**（Linear 页面无填充色按钮——同步仓/检视通过/Resolve conflicts 统一 border + bg-white/[0.04] hover，紫色填充清零）；**代码检视 12-16 Linear Review 实测对齐 + 去污五条**（依据用户存档 `linear/review-status.html` 与截图二次骨架对齐）：**PR 详情头 = 细面包屑条**（issue › + PR icon 绿/紫 + 标题 + diff 统计 +/- + 冲突 X + ⋯ 菜单）+ **胶囊 pill tabs 行**（Overview/Diff/契约与驱动——去下划线 tab 形态，右侧 Resolve conflicts CTA + 主按钮「检视通过并合并发布」，常驻 CTA ≤2，退回收进 ⋯ 菜单）；详情 tabs = **3 个胶囊 pill**（去 icon）：概览 Overview（默认，max-w-[820px] 阅读列 = **Linear 骨架**——12-17 样式二次对齐（对照用户截图逐项）：**24px semibold 大标题**（PR icon 移回面包屑条，内容列不放 icon）、**author 行**（蓝色 avatar 圆点 + 作者名 + 分支 base←head + #编号）、提交说明正文段落、**Link issue 边框卡片**（左 = No linked issue 灰字/关联 issue 蓝 link，右 =「+ Link issue」ghost 按钮弹出候选——`resolveLinkedIssueCandidates` 候选池 = 全量 PR linkedIssueLabel 去重不臆造，`setGitPrLinkedIssue` 全局方法含取消关联）、**icon Activity 时间线**（15px semibold 标题 + 顶部分隔线；**16px 裸 icon 无填充圆** + 左侧细竖线串联——`resolveGitPrActivityIcon` 按动作关键词映射 open/gate_pass/gate_fail/push/commit/validate/sync/conflict/changes/comment，未知兜底圆点，mock 全量动作覆盖受测试保护；「Show N events」**作为时间线事件**菱形 icon 灰字非蓝 link、**G1/G2 决策记录作为事件进时间线**）+ **底部评论框**（avatar + 圆角输入框 + 附件 icon + **圆形发送按钮**（空草稿禁用）——Linear 实测同款，`addGitPrComment` 全局方法把评论作为 commented 事件进时间线，⌘Enter 发送，切 PR 清空草稿））/ 代码变更 Diff（**全宽工作列**：文件列表 + 每文件 +/- 统计 + **Reviewed 勾选**（本地态）+ diff hunk 渲染）/ 6-Hook 契约与驱动（max-w-4xl）；**门禁 tab 解散**——门禁按 CI/CD pipeline 归类进右栏；**365px Properties 右栏**（顺序 12-16 拍板按 Linear 标注：Properties → Files changed → 门禁 Pipeline → 排查材料；**12-16 升级为可交互工作面板**——overview 居中 + 右栏高频交互 = 不进 Diff 完成 90% 检视）= **Status**（12-17 Linear 实测样式：PR icon open 绿/merged 紫 + Open/Merged 文字，退回/待签细化在 Pipeline G2 行）/**Reviewers**（可交互指派：点击行弹出候选下拉，`resolveReviewerCandidates` 候选池 = 全量 PR reviewers ∪ author 去重不臆造，`toggleGitPrReviewer` 全局方法走 `toggleReviewer` 纯函数，空态回退 Linear 实测「Not requested」）/Agents/Changes/**Branch**（Branch/Conflicts 合并一行：Conflicts 红字+旗 icon+冲突文件计数**可点定位**——跳 Diff 并滚动到 conflicted 文件锚点，或 Clean；Commit 行删——sha 在 Diff 头部已有，分支名在详情头已有）+ **门禁 Pipeline 区**（G1 需求签字=派生已通过、G2 发布放行=状态派生（pending=待签/changes_requested=已退回/approved=已放行）、静态校验 pass/total 汇总 + ▸ 展开明细、沙箱冒烟状态 + 重跑/冒烟按钮 + 紧凑终端回显；无 lifecycle 的 Inline 算子走 CI fallback 三行）+ **排查材料计数警示行**（平台级事实包跨 PR 汇总，点击进入排查材料 tab，不伪造 per-PR 关联）+ **Files changed 区**（可交互：头部 Reviewed n/N + **细进度条**（与 Diff tab 勾选共享 reviewedFiles 状态，overview 不进 Diff 完成检视）；分类行 = **label + count + ▸ 左组、+/- stats 右对齐**（12-17 Linear 实测顺序），可展开**文件 summary**——文件名+/- 统计+Reviewed 勾选+冲突红旗标记，点击文件跳 Diff 滚动定位；Implementation/Tests/Documentation/Assets 求和与 diffStats 一致，测试守住；**冲突文件 conflicted 字段**——GitPrFile 类型扩展，pr-138 的 docs/contracts/abaqus-fields.md 标注（summary 明示该目录冲突，数据有据），Diff 列表红色标记+锚点 id，`resolveConflictedFiles` 纯函数共享依据）；PR mock 含 baseBranch/author/hasConflicts/reviewers/files/activity 字段，activity 含 G1/G2 决策事件，纯函数 `utils/gitPrUtils.ts`（panel filter/状态分组/文件分类统计/Activity 折叠/事件 icon 映射/检视人 toggle/冲突文件列表/检视人候选池/issue 候选池）+ 10 条测试）、
**Sidecar 网格**（工具健康卡 + sparkline）、**收件箱**（Linear master-detail 邮箱布局：
**侧栏 panel = 唯一 master 列表**（12-11 拍板：两份列表冗余合并，主区不再重复渲染 340px 列表），
扁平邮件列表（不强行分类，label 徽章 + icon 区分类型——决策/告警/报告/线索/PR/验收/平台/消息/动态，
默认按时间排序 `parseTimeLabelMinutes`，filter tabs 保留为过滤手段），来源 `buildInboxFlatList`；
主区 = 详情（master-detail 跟随全局 `selectedEntry` 选中切换，默认选中第一条）；
**详情顶栏 = 邮件标题 + 星标 + 更多按钮**（12-11 拍板：Linear 实测形态，面包屑已删——
「个人研发空间 · Y › Work Queue › 收件箱 Inbox」三级冗余根除，`getTabBreadcrumb` 与 Header 左侧 div 整段删除）；
详情含 Activity 时间线 + 「Show N events」折叠 + 365px Properties 右栏）、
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
