# Agentic CAE 控制台 · UI 设计体系提炼

> 来源：对 `src/` 31 个 `.tsx`（约 18.4k 行）+ `src/index.css` + `index.html` 的逐文件样式统计与取证。
> 结论定位：这是一套**手工打磨的 Linear 风格暗色高密度控制台**语言，视觉原则高度自洽，但**没有 token 层**——所有规格以 arbitrary value 硬编码在类名里。

---

## 1. 设计定位与五条核心原则

对标产品：**Linear**（`src/index.css` 的注释原文即为证据：`Linear-style ultra-thin scrollbar`、`Linear buttons & surfaces — crisp, matte, zero neon halo`）。

| # | 原则 | 落地写法 | 强度 |
|---|---|---|---|
| P1 | **Hairline over shadow**（用 1px 细线分层，不用投影堆叠） | `border border-white/[0.06]` 227 次；`shadow-2xl` 仅 11 次，且**全部**是 `fixed` 浮层 | 全站一致 |
| P2 | **Unboxed density**（数据区用栅格线代替嵌套卡片） | `border-y + divide-x/divide-y`；源码注释自称 `Unboxed` / `zero nested boxes` / `Strict hairline` | 一致 |
| P3 | **Mono for data, sans for prose**（数字/ID/URI 一律等宽） | `font-mono` **374 次** + `tabular-nums` **70 次** | 一致 |
| P4 | **克制动效**（无 scale / 无 translate / 无霓虹辉光） | `hover:scale`、`active:` 变体各 **0 次**；唯一曲线 `140ms cubic-bezier(0.16,1,0.3,1)` | 一致 |
| P5 | **快捷键优先于鼠标** | `⌘K` 面板、`⌘1–⌘8` 直达视图（`AppContext.tsx:266-295`）、SQL 编辑器 `⌘/Ctrl+Enter`（`DatabaseConsole.tsx:664-668`） | 已成体系 |

目标终端：**桌面优先，≥1280px 控制台**。侧栏 `w-[244px] shrink-0` 在小屏不折叠，无移动端抽屉、无容器查询。

---

## 2. 色彩（Color）

### 2.1 已定义但未生效的 token 层

`src/index.css:3-24` 定义了 17 个 CSS 变量——**这是唯一的设计语言源头**：

```css
/* 背景层级 */  --linear-bg/sidebar: #13131c   --linear-surface: #13131c
               --linear-panel: #191a23         --linear-card: #191a23
               --linear-card-hover: #1e2025
/* 文字层级 */  --linear-text-primary: #e5e5ee   secondary: #e5e5ee
               muted: #9a9aa2                   dim: #5e636e
/* 品牌 */      --linear-accent: #5e6ad2         --linear-accent-hover: #6c77de
/* 叠加 */      --linear-tint: white/.03  --active: /.08  --border: /.06  --border-hover: /.11
```

> ⚠️ **根因级问题**：`grep -rn "var(--linear" src` → **0 命中**。组件层从未消费这些变量，全部改写死 hex。任何色彩收敛都必须先补 token 层，否则改不动。

### 2.2 实际生效的中性色板（2026-12-10 对齐 Linear LCH 实测后迁移）

> ⚠️ **重要更正**：早先记录的「侧栏实测色 `#08090a`」是截图取样误差。Linear 真实主题变量（`<html>` 注入的 CSS var，CIE LCH 换算 sRGB，D50→D65 Bradford 适配）为：`--bg-color = lch(6.221% 6.568 282.863)` → **`#13131c`**（页面**与侧栏同底**，无两档分层）、`--bg-base-color = lch(9.471% …)` → **`#191a23`**（浮层/卡片/composer）、`--bg-border-color = lch(14.271% 7.768 …)` → **`#22242f`**、icon/muted `lch(63.788% 4.284 …)` → **`#9a9aa2`**。Linear 底色的关键特征是**带蓝紫相的中性灰**（hue 282.863），我们原 `#121316` 是无色相中性灰——这是"配色体系不一样"观感的根因。另实测：`--sidebar-width: 303px`、`--navigation-rail-width: 48px`。2026-12-10 已全站迁移（196 处页底 / 85 处浮层 / 373 处 muted）。

| 角色 | 值 | 频次 | 典型用法 |
|---|---|---|---|
| 主文本 | `#e5e5ee` | **444** | 标题、正文、列表标题、active 导航 |
| 弱文本 | `#9a9aa2` | **373** | 全站高频：图标、元数据、idle 导航（Linear 实测 `lch(63.788% 4.284 282.863)`） |
| 最弱 | `#5e636e` | 161 | 分组标题、`placeholder`、计数 |
| 页底（含侧栏） | `#13131c` | 196 | 全站统一，**侧栏与内容同底**（Linear `--bg-color`） |
| 浮层/卡片/composer | `#191a23` | 85 | 弹窗、卡片底、composer、表头（Linear `--bg-base-color`） |

层级逻辑（自下而上）：`#13131c`（app shell，侧栏=内容）→ `#191a23`（一切浮起表面）→ hairline `white/[0.06]`。原"浮层更亮 / 控件更暗"两套并行方向已收敛为 Linear 的双层结构。

### 2.3 品牌色与状态色

- **Accent 唯一值 `#5e6ad2`**（149 次）：`border-[#5e6ad2]` 65（选中态）、`focus:border` 48、`bg` 26、`text` 11。hover 档 `#6c77de` 只存在于 `.linear-btn-primary:hover`。
- **状态色**：成功 `#27a66b`(124) · 警告 `#e59325`(46) · 危险 `#eb5757`(19) · 信息 = accent。

状态徽章**三件套三明治**（全站标准写法，`WorkspaceActionModal.tsx:208-209`、`ProvisionView.tsx:226`）：

```
成功  bg-[#27a66b]/10 border-[#27a66b]/25 text-[#27a66b]
警告  bg-[#e59325]/10 border-[#e59325]/25 text-[#e59325]
危险  bg-[#eb5757]/10 border-[#eb5757]/25 text-[#e57373]
```

状态点：`w-1.5 h-1.5 rounded-full bg-<c>`（21 处）。
纯状态文本色映射集中在：`MyIssuesView.tsx:45-51`（优先级 urgent/high/medium/low）、`HomeWorkstation.tsx:80-89`、`ServiceLifecycleManager.tsx:81-97`（PR 评审态）。

### 2.4 白/黑透明度——事实上的第二套色板（且更规范）

```
border-white/  [0.06]227  [0.08]106  [0.05]19  [0.07]17  [0.12]11  [0.1]7  [0.15]6  [0.16]3
bg-white/      [0.05]43   [0.03]38   [0.04]35  [0.06]28  [0.08]26  [0.1]24 [0.02]14
text-white/    共 498 次（/45 108、/40 70、/80 48、/90 44、/50 33、/60 32…）
divide-white/  [0.05]25   [0.06]18   [0.04]12
遮罩           bg-black/60|65|70|75（9 个模态各用一档）
```

两套文本系统按文件分派：
- **hex 系**：`Sidebar` / `RegistryView` / `ApiPivotView` / `ProvisionView` / `HomeWorkstation` / `MyIssuesView` → `text-[#8a8f98]`
- **white-alpha 系**：`DatabaseConsole`(96) / `WorkflowStudio`(82) / `ArchitectureMap`(49) / `GeminiAgentAssistant`(40) → `text-white/50`

可一一映射，建议统一取 white-alpha（自动跟随底色）：

| hex | ≈ white-alpha |
|---|---|
| `#e5e5ee` | `white/90` |
| `#8a8f98` | `white/50` |
| `#5e636e` | `white/35` |

### 2.5 色值漂移（待收敛）

| 语义 | 现存变体 |
|---|---|
| accent 浅档 | `#8b95e8`(35) `#7c87e6`(16) `#9ca6f7` `#98a2f2` `#8e97f0` `#b0b8f4` `#8e98f5` `#6a76de` → **8 个** |
| 危险红 | `#eb5757`(19) `#e57373`(16) `#e5484d`(4) → **3 个** |
| 警告橙 | `#e59325`(46) `#d98a22` `#eab354` |
| 成功绿 | `#27a66b`(124) `#46c289` |
| 主文本 | ~~`#f7f8f8` `#f4f5f7` `#f0f1f4`~~ → **已收敛为 `#e5e5ee` 单档**（2026-12-09，对齐 Linear 实测，见 §12） |
| 近黑背景 | `#0e0f11 #0d0e11 #131417 #15161a #16171b #121316 #101114 #111216 #101115 #08090a #07080a #090a0d #181a22 #1a1c24 #1b1d24 #191a20 #1a1b20` → **17 个** |

Tailwind 命名色（`slate/cyan/emerald/rose/amber`）**只存在于死代码**：`AgentReviewPipeline.tsx`（247 行，0 处 import）与 `toolHealthUtils.ts:26-56`（仅测试引用，且带 `shadow-[0_0_8px_rgba(52,211,153,.8)]` 霓虹辉光，与 P4 相悖）。唯一活代码例外：`ArtifactViewerModal.tsx:79` 云图色标渐变。→ **规范：命名调色板禁止新增，属遗存。**

---

## 3. 排版（Typography）

### 3.1 字族（含一个已知缺陷）

- 期望：`Inter`（`index.css:26`）+ 全局 `letter-spacing: -0.011em` + `font-feature-settings: "cv02","cv03","cv04","cv11"`。
- ⚠️ **Inter 从未被加载**：`index.html` 无 `<link>`、无 `@font-face`、无 Google Fonts；且 `index.html:11-13` 的内联 `<style>` 又给 `body` 声明了一份**不含 Inter** 的系统栈，与 `@layer base` 冲突。实际渲染 = 系统字体。
- ~~⚠️ `index.html:38` 的 body 底色与 `index.css:24` 不一致（首屏闪色）~~ → **已修复**（2026-12-09）：`index.css` body 底色由 `#0d0e10` 统一为 `#08090a`，与 `index.html` 及 Linear 侧栏实测色一致。
- 等宽：依赖 Tailwind v4 默认 `ui-monospace/SFMono/...`。

### 3.2 字号阶梯（实测频次）

```
arbitrary: 11px(306) 13px(111) 15px(70) 16px(9) 24px(3) 9px(4) 22px(3) 18px(1)   ← 2026-12-09 对齐后
named:     text-xs(190，v4=12px) text-base(5) text-xl(1)
对齐前：  12px(303) 11px(243) 13px(111) 14px(49) 10px(49) 15px(9) 16px(9) 9px(4) 22px(3) 20px(2) 18px(1) + text-sm(8)
```

> ⚠️ `text-xs` 在 v4 = **12px**，与 `text-[12px]` 同值不同名，按文件分派互不通用（`DatabaseConsole` 35:0 全用 `text-xs`；`ServiceLifecycleManager` 0:33 全用 `text-[12px]`）。

**阶梯定义**（2026-12-09 对齐 Linear 实测阶梯 `micro 11 / mini 12 / small 13 / regular 15` 后）：

| 字号 | 用途 |
|---|---|
| 9px | 仅 `kbd` / 语言徽标 / 工作空间短码 |
| **11px**（Linear `micro`） | mono 微标签、折叠箭头 `▾`、元数据、分组标题、计数、徽章 |
| **12px**（Linear `mini`，含 `text-xs`） | 正文列表、表格、控件文字（主力） |
| **13px**（Linear `small`） | 次级标题、Tab、密度行、弹窗体、紧凑条标题 |
| **15px**（Linear `regular`，原 14px 并轨） | 卡片标题、侧栏导航行、列表标题、详情正文 |
| 16px | 页面 H1（紧凑版） |
| 18–22px | 页面 H1（宽松版） |
| **24px**（Linear issue title 实测） | 详情页大标题（`MyIssuesView` / `HomeWorkstation` / `RegistryView`） |

### 3.3 字重与微调（高度收敛，可直接固化为规范）

- `font-medium` **380** 次为唯一强调字重；`font-normal` 14；`font-semibold` 9、`font-bold` 7（**全在死代码**）。实际只有 regular / medium 两级。
- `tabular-nums` **70** 次：所有数字列（ID、耗时、百分比、行数）必带——最稳定的一条约定。
- `leading-relaxed` 62（描述段落统一）；`leading-snug` 4、`leading-tight` 1。
- `tracking-tight` **21**：规则一致——**所有 H1 一律 `font-medium + tracking-tight`**。
- 密度三件套（必写规范）：`truncate` 106 · `whitespace-nowrap` 110 · flex 容器必带 `min-w-0`(71)、滚动容器必带 `min-h-0`(18)。
- 中英混排标题用 `·` 分隔，固定写法：`<span className="text-white/20" aria-hidden="true">·</span>`。
- ⚠️ 全局负字距 `-0.011em` 对中文是收紧的，`lang="zh-CN"` 下需复核正文观感。

---

## 4. 间距、尺寸与圆角

### 4.1 两级间距

- **页面级 gutter**：`px-8`（35 处，标准）> `px-6`；上下 `py-9/10/12`，章节 `space-y-9|10`。
- **阅读窄列**：`max-w-[920px]`(2) / `[960px]` / `[980px]`(2) / `[1040px]` / `700px`(对话) `mx-auto px-8 lg:px-14`。
- **控件级**：`gap-2`(138) `gap-1.5`(118) `gap-3`(102) `gap-4`(63) `gap-1`(62) `gap-2.5`(49)；`px-3`(142) `py-1.5`(115) `p-3`(100) `px-2`(78) `py-2`(77)。

### 4.2 尺寸刻度

| 尺寸 | 含义 |
|---|---|
| `h-8` / 32px | 侧栏导航行（`Sidebar.tsx:166`） |
| `h-11` / 44px | 顶栏、面包屑条 |
| `min-h-[44] [46] [48]` | ⚠️ 三值混用的可点击行高，应收敛到 44 或 48 |
| `w-[244px]` | 侧栏固定宽 |
| `w-[236px] / [248px]` | popover 宽 |
| `w-[300~320px]` / `w-60` | 右栏 / 检查器栏 |
| `w-[54%] / w-[46%]` | 分栏（`CapacityScheduler.tsx:272,362`） |

**三档按钮内距**：标准 `px-3.5 py-1.5`；紧凑 `px-2.5 py-1`；纯图标 `p-1.5 rounded-md`。

### 4.3 圆角（去重后仅 5 档有效）

| 用途 | px | 类名（频次） |
|---|---|---|
| chip / 内嵌按钮 | 4 | 裸 `rounded`（67）≡ `rounded-[4px]` |
| 内嵌分段按钮 | 5 | `rounded-[5px]`（15）⚠️ 噪声值 |
| **控件标准** | **6** | `rounded-[6px]`(146) ≡ `rounded-md`(64) = **210 次同一值** |
| 卡片 | 8 | `rounded-lg`(52) ≡ `rounded-[8px]`(15)；`rounded-[7px]`(5) ⚠️ |
| 弹窗 / 容器 | 12 | `rounded-xl`(22) ≡ `rounded-[12px]`(1) |
| 胶囊 | full | `rounded-full`(73) |

> ⚠️ **v4 陷阱**：Tailwind v4 重命名了圆角标度，裸 `rounded` 现编译为 4px；同时 arbitrary 与 named 两套写法等价并存（`rounded-[6px]` ≡ `rounded-md`）。规范应定义 `--radius-sm/md/lg/xl` 并禁用 arbitrary。

### 4.4 边框与分隔线的四种语义

1. **区块间**：`border-b border-white/[0.06]`（几乎所有 header 底边）
2. **列表行**：`divide-y divide-white/[0.05]` + 外层 `border-y border-white/[0.06]`——**内弱 0.05 / 外强 0.06 是刻意层级**
3. **表格行**：`divide-y divide-white/[0.04]`（比列表更弱）
4. **竖分隔**：`divide-x divide-white/[0.06]` 或手写 `<div className="h-3 w-px bg-white/[0.08] mx-1" />`

浮层边框更亮：`[0.08]` → `[0.1]` → `[0.12]`；强调边 `border-[#5e6ad2]`（选中卡片、focus 输入）。
选中指示条：`absolute inset-y-0 left-0 w-0.5 bg-[#5e6ad2]`。
✅ 全项目 190+ 处 `border` 都显式带颜色（v4 默认边框色是 `currentColor`，无漏网写法）。

### 4.5 负边距出血行（项目签名写法，必须写入规范）

```
px-2 -mx-2 rounded-[6px] hover:bg-white/[0.035]
```
共 **28 处**。让 hover 底色比文字外扩 8px，同时文本仍与列严格对齐。新人不知此规会把 hover 块写成缩进错位。

---

## 5. 效果（Elevation / Blur / Gradient / Scrollbar）

- **阴影**：`shadow-2xl` 11 次，全为模态浮层。**卡片不投影**，层级靠"背景亮度 + 1px 线"表达。唯一 inset 手法：`.linear-btn-primary` 的 `inset 0 1px 0 rgba(255,255,255,.18)` 顶缘高光。
- **最规格浮层阴影**（`CommandPalette.tsx:402`）：`shadow-[0_20px_50px_rgba(0,0,0,.8),0_0_0_1px_rgba(255,255,255,.06)]`（投影 + 1px 亮描边）。
- **遮罩**：9 处统一 `fixed inset-0 z-50 bg-black/60~75 backdrop-blur-*`。⚠️ `backdrop-blur-sm`(8px,6 次) 与 `backdrop-blur-xs`(4px,3 次) 混用，同类遮罩模糊度不一。
- **渐变：UI chrome 禁用装饰性渐变**，全项目仅 5 处且 4 处服务数据可视化：画布点阵纹理 `bg-[radial-gradient(rgba(255,255,255,.035)_1px,transparent_1px)] [background-size:22px_22px]`（`WorkflowStudio.tsx:263`）、云图伪彩（`ArtifactViewerModal.tsx:52-58`）、色标条。面板染色一律用半透明底（`bg-[#101114]/60`）而非渐变。
- **`.linear-card-sheen`**（顶缘 1px 高光线）定义于 `index.css:55-68`，全站仅 1 次使用（`ShimMicroserviceViewer.tsx:995`）——保留但视为可选。
- **滚动条**：`index.css:36-52`，5px 宽、thumb `rgba(255,255,255,.08)`→hover `.16`、track 透明、胶囊圆角。⚠️ 仅 WebKit 生效，未写 `scrollbar-width/scrollbar-color`，Firefox 回退粗滚动条。

---

## 6. 组件规格清单

### 6.1 按钮 —— 三个共享类是真正的组件层（覆盖 19 个文件 / 78 次）

```css
.linear-btn-primary    /* index.css:71  */ #5e6ad2 白字 + inset 高光 + hover #6c77de
.linear-btn-secondary  /* index.css:83  */ white/.04 + 1px white/.08 + #c8cad0
.linear-btn-ghost      /* index.css:96  */ 透明 + white/.58
```
固定附加类：`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap`。
危险/确认按钮用状态色三明治：`bg-[#27a66b]/15 border-[#27a66b]/30 text-[#27a66b] hover:bg-[#27a66b]/20`。
"查看全部 →"链接型：`text-[12px] text-[#8a8f98] hover:text-[#e5e5ee] flex items-center gap-1 transition-colors` + `<ArrowRight className="w-3 h-3"/>`。
禁用：`disabled:opacity-50 disabled:cursor-not-allowed`。
✅ **每个按钮都显式带 `cursor-pointer`（303 次）**——v4 不再给 `<button>` 隐式 pointer，这条必须写进规范。
⚠️ 仍有 19 处直接手写 `bg-[#5e6ad2]` 主按钮，应迁回 `.linear-btn-primary`。

### 6.2 导航行 —— 全站最规范的单一模式

`Sidebar.tsx:139-202` 的 `renderNavRow()` 是事实上的"官方规格"：

```
h-8 · px-2（缩进项 pl-6）· rounded-[6px] · gap-2.5 · justify-between
icon  w-4 h-4 strokeWidth={1.5}
label text-[14px] font-normal  → active 时 font-medium text-[#e5e5ee]
idle  text-[#8a8f98] hover:bg-white/[0.035] hover:text-[#e5e5ee]
active bg-white/[0.08] text-[#e5e5ee]（严格单按钮高亮，仅由 activeNavId 驱动）
trailing 计数 text-[12px] font-mono tabular-nums text-[#8a8f98] | 状态点 w-1.5 h-1.5
transition-colors duration-100 + focus:outline-none focus-visible:ring-1 ring-white/25
```
分组标题：`px-2 py-1 text-[12px] font-medium text-[#5e636e]`；可折叠箭头用字符 `▾` + `transition-transform -rotate-90`。
⚠️ 选中只靠底色，**`aria-current` 全站 0 次**。

### 6.3 列表行（流式，无卡片）

```
容器: divide-y divide-white/[0.05] border-y border-white/[0.06]
行:   w-full min-h-[48px] px-2 -mx-2 py-2.5 rounded-[6px]
      hover:bg-white/[0.035] flex items-center justify-between gap-4 group
```
行内三段式：编号列 `w-16 shrink-0 font-mono text-[12px] text-[#5e636e]` → 图标 `w-[15px] h-[15px] strokeWidth={1.6}` → 标题 `text-[14px] text-[#e5e5ee] group-hover:text-[#e5e5ee] truncate` + 副标题 `text-[12px] text-[#8a8f98]` → 右侧 mono 元数据 + hover 显现动作词。
同一模板复用于 `MyIssuesView.tsx:782`、`ModuleWorkspace.tsx:192`、`AgentHubView.tsx:443`、`ServiceLifecycleManager.tsx:183`。

### 6.4 表格（仅 7 个真 `<table>`，规格一致，`DatabaseConsole.tsx:337-343`）

```
table  w-full text-left text-xs border-collapse
thead  bg-[#131417] text-white/45 font-mono sticky top-0 border-b border-white/[0.06]
th     p-3 font-medium whitespace-nowrap（操作列 text-right）
tbody  divide-y divide-white/[0.04] font-mono tabular-nums
tr     hover:bg-white/[0.035] cursor-pointer transition-colors（选中 bg-white/[0.05]）
```
更多数据视图用 `grid grid-cols-12` 伪表格（表头 `text-[11px] font-medium text-[#8a8f98]`，行 `px-2 py-3.5 text-[12px]`）。

### 6.5 Tab —— 三种，语义分层

1. **下划线主 Tab**（页面级，11 个文件）：容器 `px-8 pt-4 border-b border-white/[0.06]` + `role="tablist"` + `flex gap-6 text-[13px]`；tab `pb-2.5 border-b-2 -mb-px flex items-center gap-1.5`；active `border-[#5e6ad2] text-[#e5e5ee] font-medium`，idle `border-transparent text-[#8a8f98]`。
   - **列表页两行式变体**（2026-12-09，`MyIssuesView` / `HomeWorkstation` 头部，依据 Linear my-issues 截图实测）：列表页 sub-tabs 用**胶囊 pill**（`px-3 py-1 rounded-full text-[13px]`，active `bg-white/[0.075] text-[#e5e5ee] font-medium`，idle 仅文字 hover 变亮无底），**独立一行**置于标题行下方；头部结构为 Row1（标题左 + 主按钮右）+ Row2（pills 左 + filter 控件右），`px-6 pt-3 pb-3 border-b space-y-3`，**全宽无 max-w**。
2. **分段控件**（视图切换，10 处）：轨道 `flex p-0.5 bg-[#0e0f11] border border-white/[0.06] rounded-md`；段 `px-2.5 py-1 rounded-[5px]`；active `bg-white/[0.09~0.1] text-white font-medium`。
3. **胶囊筛选 Pill**：`px-3 py-1 rounded-full border`；active `bg-white/[0.08] border-white/[0.12] font-medium`。

✅ `role="tablist"` 8 / `role="tab"` 15 / `aria-selected` 15，且每个 tablist 都有中文 `aria-label`——**Tab 是全站 a11y 最好的部分**。

### 6.6 徽标 / 头像

- 计数徽标（主流）：无边框纯文本 `text-[11px] font-mono tabular-nums text-[#5e636e]`。
- 状态徽章：`text-[11px] font-mono` + §2.3 三明治。
- 微标签：`text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] border border-<c>/20`。
- 头像/角色圈：`w-6|7 h-6|7 rounded-full text-[10px] font-medium` + 单色底。⚠️ 混入了 3 个体系外色 `#3b82f6 / #2482c5`（+ accent）。

### 6.7 模态框（9 个，结构同构 —— 但应抽成 `<Modal>`）

```
遮罩  fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4
壳    bg-[#16171b] border border-white/[0.1] rounded-xl shadow-2xl
      w-full max-w-4xl（表单 max-w-lg/2xl）+ h-[88~90vh] 或 max-h-[70vh] + flex flex-col overflow-hidden
头    px-5 py-3.5 border-b border-white/[0.06] justify-between
      标题 text-[14px] font-medium text-white + 副标题 text-xs text-white/45 mt-0.5
关闭  p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/[0.05] + <X w-4 h-4> + aria-label
体    flex-1 overflow-y-auto p-4~5 space-y-3.5~5
脚    px-5 py-3 bg-[#131417] border-t border-white/[0.06]
```
⚠️ 缺陷：壳底色 4 种；`role="dialog" + aria-modal` **只有 1/9**（`WorkspaceActionModal.tsx:162-163`）；无焦点陷阱（仅 Escape 监听）；2 处用字符 `✕` 代替 lucide `<X>`。

### 6.8 表单 —— 现状最散的一类（4 套输入框写法并存）

```
A 型 bg-[#08090a] border-white/[0.08] rounded-[6px] px-3 py-2 text-[#e5e5ee]
   placeholder-[#5e636e] focus:outline-none focus:border-[#5e6ad2]        (~30 次，最新)
B 型 bg-[#0e0f11] rounded-md px-3 py-1.5 text-white focus:border-[#5e6ad2]/70
C 型 bg-[#15161a] rounded-[6px] text-[12px]
D 型（内联搜索）bg-transparent hover:bg-white/[0.035] focus:bg-white/[0.04]
```
- 搜索框：相对容器 + 绝对图标 `Search w-3.5 h-3.5 text-white/35 left-2.5` + `pl-8`。
- label 三种写法：`block text-white/60 mb-1`(9) / `text-[11px] text-white/45`(4) / `text-[11px] text-[#8a8f98]`(4)；`htmlFor` 42 次。
- `<select>` 15 处，`<option>` **必须**显式 `bg-[#16171b]`（原生下拉在暗色下会变白），另一批写 `bg-[#15161a]`。
- 校验反馈：状态色三明治 banner（表单内联或页顶）。
- 数值输入：右对齐 mono + 单位分离 `<span className="text-[12px] font-mono text-[#8a8f98] w-12">`。
- ⚠️ **88 处 `focus:outline-none`，仅 2 处有 `focus-visible:ring`（都在 Sidebar）** → 最大可达性缺口。

### 6.9 浮层菜单 / Popover

```
role="menu" w-[236~248px] z-30|50 bg-[#15161a] border-white/[0.1] rounded-[8px] shadow-2xl py-1.5 text-[13px]
项  w-full px-3 py-1.5 text-left hover:bg-white/[0.05] text-[#e5e5ee] hover:text-[#e5e5ee]
分组  <div className="border-t border-white/[0.06] my-1" />
定位  getBoundingClientRect + inline style（Sidebar.tsx:826 的 fixed 二级菜单）
```

### 6.10 空状态 / 加载

- **空状态一律纯文本、无插画无图标**：`py-* text-center text-[13px] text-[#5e636e]`。⚠️ 垂直 padding 有 5 档（py-4/6/12/16）不统一。
- **项目无骨架屏**（`Skeleton` / pulse 占位 0 处）。加载反馈只有：`animate-spin` 7 处（`RefreshCw`；节点运行指示 `w-2.5 h-2.5 rounded-full border-2 border-[#e59325] border-t-transparent animate-spin`）+ `animate-pulse` 3 处（2 处在死代码）。

### 6.11 专有复合模式

| 模式 | 规格 | 文件 |
|---|---|---|
| 代码查看器 | `bg-[#0e0f11] font-mono text-xs leading-relaxed select-text`；行 `px-2 py-0.5 rounded`；高亮行 `bg-[#5e6ad2]/[0.1] border-l-2 border-[#5e6ad2]`；行号 `w-10 text-right text-white/25 text-[11px] tabular-nums select-none`；着色：指令 `text-[#8e97f0]`、key `text-white/95`、注释 `text-white/35` | `SolverTemplatePreviewModal.tsx:849-899`（**另一套实现在 `ShimMicroserviceViewer.tsx:1225-1265`，须合并**） |
| 终端面板 | `bg-[#07080a] border-white/[0.08] rounded-lg p-3 font-mono text-[11px] h-36 overflow-y-auto`；按前缀着色：`>> HTTP`→`#8b95e8`、`<< 200 OK`→`#27a66b`、`[OS]`→`#e59325` | `ShimMicroserviceViewer.tsx:1160-1180` |
| SQL 控制台 | 三段式：`bg-[#121316]` 头（含 `⌘ + Enter`）/ `bg-[#0e0f11]` textarea `rows=5 font-mono resize-none` / `bg-[#121316]` 状态条 | `DatabaseConsole.tsx:638-686` |
| 聊天气泡 | `rounded-xl p-3.5 text-xs leading-relaxed max-w-[85%] border`；user `bg-[#191b22] border-[#5e6ad2]/50`；assistant `bg-[#16171b] border-white/[0.06]`；头像 user `bg-[#5e6ad2]` / agent `bg-white/[0.08]` | `GeminiAgentAssistant.tsx:433-439` |
| 进度条 | 轨 `w-full h-1 bg-white/[0.06] rounded-full overflow-hidden` + 条 `h-full transition-all duration-[350ms] bg-[#5e6ad2]`（完成 `#27a66b`，超阈 `#e5484d`），宽度 `style={{width:'N%'}}` | 8 处完全一致 |
| Diff | `+` 行 `text-[#27a66b] bg-[#27a66b]/[0.07] block px-2 -mx-2`；`-` 行同构用 `#e57373`；`@@` 行 `text-[#7c87e6]` | `ServiceLifecycleManager.tsx:368-381` |
| 血缘/流水线链 | `flex items-center justify-between p-3 bg-[#0e0f11] rounded-lg border-white/[0.05] text-xs font-mono overflow-x-auto gap-3` + 节点 `p-2 bg-[#16171b] rounded border-white/[0.06]` | `ArtifactViewerModal.tsx:95-100` |
| 图表 | 全手写 SVG（全项目仅 4 个 `<svg>`）：`RealTimeResourceChart` viewBox 520×148 + `linearGradient` + `fontSize 9.5/10.5` + `strokeWidth 1.2/1.3`；sparkline 用 flex 柱 `flex items-end gap-1 h-4` + 阈值色 `<50 #27a66b / <150 #e59325 / else #eb5757` | — |
| Tooltip | **无自研组件**，仅 28 处原生 `title="…"` + 21 处 `group-hover:` 显隐 | — |

### 6.12 命令面板（唯一的顶对齐居中浮层）

`items-start pt-24 px-4` + `max-w-xl bg-[#0f1013] rounded-xl max-h-[70vh]` + 自定义深阴影；三段式：搜索 / 结果 / 键位脚注（`.linear-kbd`）；高亮行整行变**实心 `bg-[#5e6ad2]`**（全站唯一实心 accent 行）。快捷键 ↑↓ Enter Esc（`CommandPalette.tsx:378-390`）。

---

## 7. 动效

| 项 | 现状 |
|---|---|
| 唯一权威曲线 | `140ms cubic-bezier(0.16, 1, 0.3, 1)` —— **只在 `.linear-btn-*` 三处**（`index.css:75,87,99`） |
| 类名侧 | `transition-colors` 194 次、`transition-all` 13、`transition-transform` 5（全为 chevron 旋转） |
| 时长 | 显式 `duration-[350ms]` 9（对齐 Linear `--speed-slowTransition`）、`duration-100` 3（quick `.1s`）→ **其余全走 v4 默认 150ms**（≈Linear `--speed-highlightFadeOut .15s`） |
| 缓动 | `ease-*` 类名 **0 次** → 除按钮外没有任何自定义曲线 |
| 循环动画 | `animate-spin` = 请求/运行中；`animate-pulse` = 告警/待审。无 `animate-ping`、**无自定义 `@keyframes`** |
| ⚠️ 死类 | `CommandPalette.tsx:397` 的 `animate-in fade-in duration-100` 来自未安装的 `tailwindcss-animate`（`index.css` 无 `@plugin`/`@theme`/`@utility`）→ **该淡入是 no-op**，面板实际瞬时出现 |
| ⚠️ 死依赖 | `package.json:19` 的 `motion@12.23.24` 在 `src` 中 **0 次 import** |
| hover 底色 | **已收敛**（2026-12-09）：列表/导航行统一 `white/[0.035]` 81 处（= Linear 实测 hover 值）；强交互层保留 `[0.05]`24 `[0.06]`7 `[0.08]`7 `[0.09]`2 → **三档：行 0.035 / 常 0.05 / 强 0.08** |
| hover 文本 | `text-[#8a8f98] → hover:text-[#e5e5ee]`（或 `group-hover:`）——全站一致，最可靠约定 |
| 微交互 | `hover:scale` / `active:` 各 0 次——刻意克制，符合"crisp, matte" |

---

## 8. 布局骨架

```
App.tsx:29-33
├─ div  flex h-screen w-screen overflow-hidden bg-[#08090a] text-[#e5e5ee]
│   ├─ Sidebar            w-[244px] bg-[#08090a] px-3 py-2.5 shrink-0（双 mode：main / settings）
│   └─ div flex-1 p-2 pl-0            ← 8px 外槽，左侧不留
│       └─ div rounded-xl bg-[#121316] border border-white/[0.06]   ← 内容卡片
│           ├─ Header     h-11 border-b border-white/[0.06] px-5
│           └─ main       flex-1 flex flex-col overflow-hidden relative
│                           17 个视图条件互斥渲染（19 个 activeTab 值：inbox/home 同义，
│                           service-lifecycle/agent-gate 共用同一视图；documents=Documents 主视图）
└─ 全局浮层（挂在根之外）：ArtifactViewerModal · GeminiAgentAssistant · CommandPalette · WorkspaceActionModal
```

**内容区三种母版**：
1. **满幅分栏（工具型）**：header `px-8 pt-4 border-b` + `flex-1 flex overflow-hidden`，右栏 `w-[300~320px] border-l bg-[#101114]`。
2. **居中窄列（阅读型）**：`max-w-[920~1040px] mx-auto px-8 lg:px-14 py-10 space-y-10`。
3. **栅格型**：`grid grid-cols-1 md:grid-cols-2|3 gap-3`、`lg:grid-cols-12 gap-12`、`grid-cols-4 divide-x`（遥测条）。

**滚动契约（全项目一致，值得写规范）**：外层 `flex-1 min-h-0 flex flex-col overflow-hidden` → 头部 `shrink-0` → 正文 `flex-1 overflow-y-auto` → 尾条 `border-t ... shrink-0`。

**响应式**：断点用量 `lg` 61 / `md` 37 / `sm` 22 / `xl` 2 / `2xl` 0。策略是 `flex flex-col lg:flex-row` + 按断点砍信息（`hidden md:inline` / `hidden lg:inline`）。无 `@media`、无容器查询、无移动抽屉。

---

## 9. 图标规范

- **来源单一**：100% `lucide-react@0.546`，28 文件、约 99 个不同图标、276 个实例。无 iconfont、无 sprite。仅 4 处手写 `<svg>`（图表 + 装饰环）。
- **尺寸五档**：`w-3 h-3`(57) 行内箭头 / 按钮内小图标；**`w-3.5 h-3.5`(157) = 默认尺寸**；`w-4 h-4`(66) 导航行 / 关闭 / 区块标题；`w-[15px]`(9) ⚠️ 离群值；`w-5~w-8` 头像与图标底板。
- **⚠️ strokeWidth 是刺眼的不一致点**：显式声明仅 23 处，即约 92% 图标用默认 **2**；手工调细的取值 `1.6`(15) / `1.5`(5) / `1.75`(3)，且**同为 14–15px 状态图标时四个文件用了三种粗细**。规范应统一为一档。
- **语义映射清晰**：`Sparkles`=AI 动作 · `Play/Pause/RotateCcw`=运行控制 · `ArrowRight`=跳转 · `CheckCircle2`=成功 · `AlertTriangle/ShieldAlert`=告警 · `X`=关闭 · `ChevronRight/Down`=层级 · `ExternalLink`=跨视图 · `Terminal/Code2`=代码视图 · `Boxes/Layers/GitBranch`=结构 · `Database/HardDrive`=数据 · `Radio/Server/Cpu`=运行时。
- **图标底板规格**（唯一图标容器）：`p-1.5 rounded-md bg-white/[0.04] border border-white/[0.08] text-[#5e6ad2]` + `w-4 h-4`。
- **hover 联动固定写法**：`text-[#8a8f98] group-hover:text-[#e5e5ee] transition-colors`。
- 正确范式：装饰性 SVG 用 `stroke="currentColor"` + `aria-hidden="true"`（`AgentHubView.tsx:296-303`）。
- ⚠️ 残留字符图标：`✕`(2) `●`(2) `›`(1，面包屑，与 `Header` 用的 `<ChevronRight/>` 冲突) → **禁止用字符代替图标**。
- `kbd` 应统一为 `.linear-kbd`（`index.css:107`：10px mono / white-.45 / radius 4px / white-.05 底 / `.07` 边框），现有 3 套写法并存。

---

## 10. 无障碍现状

**已做**：`aria-label` 74 · `aria-selected` 15 · `role="tab/tablist"` 23 · `role="menu/menuitem/menuitemradio"` 11 · `aria-expanded` 7 · `aria-hidden` 20 · `htmlFor` 42 · `type="button"` 190。

**缺口（按严重度）**：
1. `focus:outline-none` 88 处 vs `focus-visible:ring` **2 处** → 键盘用户几乎无焦点可见性。
2. 9 个模态只有 1 个有 `role="dialog"/aria-modal`；**无焦点陷阱**。
3. `sr-only` **0 次**（状态点、装饰线、`·` 分隔符无文本替代）。
4. `aria-current` 0 次（导航选中纯靠颜色）。
5. 对比度：`#5e636e` on `#121316` ≈ **3.3:1**，`text-white/35~40` 更低 → 只可用于装饰/元数据，不可承载正文。

---

## 11. 与架构文档的偏差

`design.md §3.3` 规划体验层为 **React + shadcn/ui + React Flow/X6**，但当前实现：

| 规划 | 实际 |
|---|---|
| shadcn/ui | **无组件库**——手写 Tailwind 原子类 + 自定义 `.linear-*` 工具类（无 `components/ui/`、无 `components.json`、无 `class-variance-authority`） |
| React Flow / X6 画布 | 工作流画布为**手写 flex/SVG**（`WorkflowStudio.tsx`），非图编辑库 |
| Tailwind（隐含 v3 语义） | **Tailwind v4.3.3**，无 `tailwind.config.js`，靠 `@import "tailwindcss"` + `@layer base` |

若沿用 shadcn/ui，本规范应改写成它的 token 命名（`background/foreground/muted/primary/accent/border/ring`）与 `cva` 变体；若继续自研，则把 §13 第 1 条做完即可。

---

## 12. Linear 实测对照（2026-12-09 · issue 详情页 outerHTML dump）

### 12.1 样本与方法

- **样本**（`linear/` 目录，截至 2026-12-09）：
  - `inbox.html`（CUT-6 issue 详情页，657KB / 2989 元素）+ 同页完整保存的 793KB 全量 stylex CSS（`*_files/style-Fc7Z-RnK_AqEB.css`）——**CSS 解码器**，至今 hash 未变仍可解码新样本。
  - `inbox-detail .html`（**CUT-5 三栏全展开**，840KB）：通知列表 + issue 详情 + **Devin agent session 面板**（用户气泡 / Worked 步骤 / 620px 数据表格 / Reply 编辑器），outerHTML dump 本身仅带 26KB loading CSS，类解码依赖上述旧 CSS 文件。
  - `my-issues.html`（517KB）、`issue-detail.html`（632KB）：已分析（头像体系/列表行规格，见 §12.3）。
  - `workspace-overview.html`（14KB，**纯 CSR 空壳**，curl 抓取仅证明 SPA 无 SSR 内容）+ **`style-CfYwAGon.css`（794KB，新版解码器）**：12-10 Linear 重新部署后的全量 stylex CSS，diff 结论见 §12.4。
- **解析能力**：stylex 原子类约 95% 可在 CSS 中解码出真实声明（注意分组选择器写法 `.sx-a,.sx-b{…}`）；主题变量 11 个以 LCH 注入在 `<html>` 元素上；outerHTML 是更优采集方式（单文件、无 `_files/` 目录、含运行时主题变量）。
- **总结论**：本项目骨架与 Linear 同源（侧栏 244px、内容卡片 8px 外槽 + 12px 圆角 + 1px hairline、accent 同族靛蓝），以下仅列有动作的差值。

### 12.2 token 对照（✅=已对齐并生效，◻=记录在案暂缓）

| token | Linear 实测 | 本项目原值 | 状态 |
|---|---|---|---|
| 侧栏/顶层底 | `lch(6.221% 6.568 282.863)` ≈ `#08090a` | `#0d0e10`（41 处） | ✅ 全部替换为 `#08090a`，同时消除首屏闪色（§3.1） |
| 内容底 | `lch(9.471% …)` ≈ `#121213` | `#121316` | ✅ 视觉等价，不动 |
| 文本主色 | `#e5e5ee`（出现 21 次） | `#f7f8f8` / `#d0d6e0` 两级 | ✅ 并轨为 `#e5e5ee` 单档（442 处） |
| hover 底色 | `rgba(255,255,255,0.035)` | 0.02/0.025/0.03/0.04/0.045 混用（78 处） | ✅ 统一 `white/[0.035]`；强交互保留 0.05–0.09 档 |
| selected 底色 | `rgba(255,255,255,0.075)` | `white/[0.08]`（26 处） | ✅ 改为 `white/[0.075]` |
| accent | `#636fd7`（运行时）/ `#5e68d0`（CSS） | `#5e6ad2` | ✅ 同族，不动 |
| 圆角 | **6px、8px 为主力**（9/8 次），控件 4px | `rounded-[6px]/[8px]` | ✅ 一致 |
| 动效 | quick `.1s` / regular `.25s` / slow `.35s` / fade-out `.15s` | 75/100/300/500ms 混用 | ✅ 收敛为 `duration-100`(quick) 与 `duration-[350ms]`(slow)；150ms 默认档≈fade-out `.15s`；`.25s` regular 档暂无使用场景，◻ 待用 |
| 滚动条 | overlay（`--scrollbar-width: 0px`）+ thumb `lch(40.55% …)` | 5px webkit thumb `white/.08` | ◻ 偏差保留（overlay 是 macOS 行为，跨平台优先可见性） |
| 字号阶梯 | micro 11 / mini 12 / small 13 / **regular 15** / large 18 | 11/12/13/**14** | ✅ **已对齐**（2026-12-09）：正文/列表标题 14→15px（60 处，含 `text-sm` 8）、微标签 10→11px（52 处）、body 基准 `font-size:.9375rem`；12px（`text-xs`）与 13px 本就在 Linear 阶梯内，不动 |
| 字重 | normal = **450**（Inter Variable 可变字重） | 400 | ◻ 需先自托管 Inter Variable（§13-12），否则无效 |
| mono 字族 | **Berkeley Mono** 优先 | ui-monospace 系统栈 | ◻ 同上，字体未加载 |
| 焦点环 | `--focus-ring-width` + 负 outline-offset | ring 仅 2 处 | ◻ §10 债务 |
| Agent 工具栏 | 高 28px | 无对应物 | ◻ 无动作 |

### 12.3 组件规格实测（Issue 详情页 CUT-6）

| 部位 | Linear 实测 | 本项目落地 |
|---|---|---|
| Issue 大标题 | **24px（1.5rem）/ 600** / `letter-spacing:-0.00625rem` / `line-height:calc(1+1/3)` / `font-variation-settings:"opsz" 32` + `calt` + `text-wrap:pretty` | ✅ 详情大标题已从 20px 提到 **24px**（`MyIssuesView`/`HomeWorkstation`/`RegistryView` 各 1 处）；字重保留 500——无可变字体时中文 600 过重，待字体加载后升 600 |
| 主栏区块标题（Activity） | **15px（.9375rem）/ 600** / line-height 23px | ✅ `HomeWorkstation` 详情已用 `text-[15px] font-semibold` |
| 右栏区块标题（Properties/Labels/Related） | **13px / 500** / muted 色 / `padding:0 8px`，区块间 hairline `divide` 分隔 | ✅ `HomeWorkstation` 详情右栏按此实现 |
| Properties 右栏宽 | **365px** 固定 | ✅ `HomeWorkstation` 详情 `lg:w-[365px]`；⚠️ `MyIssuesView` 仍为 300px，待统一 |
| Activity 时间线条目 | actor 圆点（agent 靛蓝 / human 灰 / system 绿）+ `姓名 动作 · 相对时间` 单段式 | ✅ 沿用 `MyIssuesView` 同款，已迁入收件箱详情 |
| 琐碎事件折叠 | `Show N events: changed status, added links…` 单行摘要，点击展开为 `Hide N events` | ✅ 已实现（折叠规则：system 事件或无 detail 的 moved/changed/added/linked/assigned/updated/started/finished 动词） |
| 评论输入框 | `Leave a reply…` 占位符色 `var(--sx-1eapsa9)`（muted） | ✅ 已实现（Enter 追加到本地 mock 时间线，刷新即重置） |
| 状态图标无障碍 | 视觉图标 + `clip-path:inset(50%)` 的 sr-only 文本 | ◻ 未做（本项目 `sr-only` 0 次，§10 债务） |
| 侧栏宽 | 255px（用户手动调整值；启动配置默认 244px） | ✅ 本项目取默认档 244px |
| 列表页头部 | **两行式**：Row1 = 13px/500 标题（左）+ 主按钮如 New issue（右贴缘）；Row2 = 胶囊 pill tabs（左）+ filter/display 图标控件（右）；全宽 `px-6`，无副标题段落 | ✅ `MyIssuesView`（Row1 = My Issues + 分发新任务；Row2 = 5 状态 pills + search/时间/委派筛选）与 `HomeWorkstation`（Row1 = Inbox + 空间名；Row2 = 3 pills）已按此重构 |
| 内容区宽度 | **铺满不居中**：列表区无 max-w，行内左组（编号+状态+标题）贴左缘、右组（status/头像/日期）贴右缘，justify-between 贯穿全宽；外有 ~10px 槽 + 12px 圆角卡片 | ✅ 两列表页已去 `max-w-[980px]/[960px] mx-auto`，改 `px-6` 全宽；行 justify-between 原本就有，铺满后右组贴右缘生效。⚠️ 圆角卡片外槽未做（涉及 App 骨架全局改动，待评估）；详情页 `max-w-[780px]` 保留——Linear 详情页确实是限宽排版 |
| 列表行 | 紧凑行（≈36–40px），行间**无 divide 线**，行间 ~2px 间隙，hover 整行 `white/[0.035]` | ✅ 行 `min-h-[40px] py-2`（撤回此前的 52px 加高）；`MyIssuesView` 去 `divide-y border-y` 改 `space-y-0.5`，收件箱两列表同此 |
| 页面单一职责 | Linear inbox = **纯通知流**，页面内不堆叠运营态信息（水位/容量等归各自主视图） | ✅ 收件箱底部双格「API 运行态水位 + 算力底座」常驻条已删除（2026-12-09）：数据归 Registry / Capacity 视图，跳转入口侧栏已有；页面只剩「两行头部 + 纯列表」。⚠️ `inbox.summary` mock 数据保留未删，若后续无消费者可一并清理 |
| 通知形态 | 每条通知 = **actor 头像 + 动作 + 消息摘要 + 相对时间**（`Devin finished: 收到：我会用 N… · 3min`）；**master-detail 布局**：左侧常驻通知列表栏（截图比例实测 ≈340px：侧栏 255 + 通知栏 ~340 + 中栏 ~690 + 右栏 ~670），右侧详情跟随选中切换，默认选中第一条 | ✅ 收件箱已重构为 master-detail：左栏 `w-[340px]` 常驻通知栏（紧凑两行通知行：标题+时间 / icon+摘要，选中 `bg-white/[0.075]`），右栏 `renderDetailPane`（code+title 顶栏+CTA / Activity / 引用块 / Properties 365px）；useEffect 保证选中项始终在 filter 结果内。通知行类型图标：message=头像、PR=GitPullRequest、task=Clock、动态=tone icon |
| Session 面板（CUT-5 样本新增） | 「Worked for N seconds/minutes」可展开步骤按钮：`margin-inline:-8px + padding-inline:8px` + `border-radius:4px` + `gap:3px`，13px tabular-nums muted，带 `aria-expanded`；「Today 18:17」时间分隔条：居中 12px/500/muted `py-2`；消息气泡为 ProseMirror readonly editor（rich text，内嵌 620px 表格，col 宽 128/94/94/79/225px） | ✅ bleed 出血（-8px + px-2）与我们列表行 `-mx-2 px-2`、Show N events 折叠行**完全一致**，规格验证。◻ 「耗时+可展开」步骤形态与时间分隔条未做，列为会话详情的可选增强；气泡我们保持 plain text 引用块，够用 |
| 头像体系（my-issues / issue-detail 样本新增） | **尺寸刻度**：14px（详情 inline 提及）/ **18px**（列表行）/ 20px / 24px（workspace）；圆形 `border-radius:50%`，img `object-fit:cover` + `pointer-events:none`；**initial 字母头像**：容器 `--x-backgroundColor` LCH 分配色（实测：余浩=`lch(55% 60 250)` 紫蓝≈accent、workspace=`lch(70% 60 50)` 橙）+ `color:#fff` + **字号≈容器×0.5**（14→8px、18→9px、24→11px）+ SVG text 居中（`x=50% y=50% text-anchor=middle dominant-baseline=central dy=-0.1`）；`aria-label`=用户名，`<a>` 链 `/profiles/<id>`；**双人叠层**：`mask:radial-gradient(104% 72.5% at 175%, #0000 98.5%, #000 100%)` 咬边 + `margin-left:-4.5px` + hover `filter:brightness(1.32)` + `transition:filter .15s`；workspace 例外为 8px 圆角方形 | ✅ 收件箱消息行头像已对齐：20px→**18px**、human 灰底→**`#5e6ad2` 实底白字 9px**（Linear 给余浩分配的就是 accent 族紫蓝）、agent Bot icon 随尺寸缩至 `w-2.5`、补 `aria-label`。◻ 双人叠层（mask 咬边）与 profile 链接未做——我们 mock 无用户页，记录备用 |

### 12.4 采集工作流（后续页面参考）

需要对照其他 Linear 页面时：DevTools 控制台执行 `copy(document.documentElement.outerHTML)`，存为单文件（英文文件名，如 `my-issues.html`）放入 `linear/`。CSS 解码器复用现有 `style-Fc7Z-RnK_AqEB.css`；若文件 hash 变化（Linear 重新部署）则重新完整保存一次页面以获取新 CSS。

### 12.5 Linear 重构实测（2026-12-10 · overview.html 500KB outerHTML + 新 CSS diff）

**① 信息架构（IA）重构 —— 导航层级变化**（对比 §12.1 旧样本 inbox.html 的 nav）：

| 旧（12-09） | 新（12-10） | 备注 |
|---|---|---|
| — | **Home → `/workspace/overview`** | workspace overview 晋升为首页 |
| Inbox | Inbox | 不变 |
| — | **Workbench → `/agent`** | agent 页面更名 Workbench（恰好与我们 `HomeWorkstation` 命名同族） |
| Reviews `/reviews` | **Reviews → `/reviews/created`** | 独立评审版块 |
| My Issues `/my-issues/assigned` | **Issues → `/issues/assigned`** | 更名 + 换路由 |
| Documents / Projects / Views / Automations | 同（保持） | |

**② 侧栏新能力**（aria-label 实测）：导航项**可拖拽排序**（键盘操作：Space 抓起 → ↑↓ 移动 → Space 放下 / Esc 取消）、**「Resize navigation」拖拽调宽**、**「Minimize to the rail」折叠成窄图标栏**、「Add to workspace home」钉页面到首页、「Copy workspace URL」、「Open Linear Agent」、「Show more links」、「Sidebar options」、「Help and changelog」、「Join a team」。侧栏宽度本样本未直接暴露（走 CSS var + resize），沿用 CUT-5 实测 255px。

**③ Overview 页面内容规格**（新 Home 形态）：

- 页头：大标题「One place to plan, build, and ship」+「cut-cut-cut Overview」+ 右上「Add」「Agent」按钮
- **文档卡片**：`width:200px`、`border-radius:16px`（比我们内容卡片 12px 更大的特性卡）、渐变底（`linear-gradient` overlay + `--sx-1ubxoo9` 底色 + `--sx-1o1lnwn` hairline border）、`padding-top:48px` + `padding-inline:14px`；内部自上而下：14px icon（圆角方砖底）→ 标题 13px（`.8125rem`，`max-width:120px` 截断）→ **micro「Last updated 2mo ago」11px muted**（`margin-top:5px`）；卡片间 gap 4px
- **Import 卡片**：`max-width:440px`，文案「Linear Agent brings over your documents from the tools you already use」+ 主按钮「Import with Agent」（sparkles icon）+ 次按钮「Create document」
- 「Loading…」为 app 启动壳残留元素（非内容组件），忽略

**④ CSS diff 交叉验证**：新增 peek/滚动渐隐类**未在本页使用**（应属于 Workbench/agent peek 面板，下次抓 `/agent` 验证）；删除的 rotate/blur 装饰类确属旧收件箱零态插画。design token 零变化结论维持。

**⑤ 对我们项目的映射（12-10 已按用户截图拍板实施，聚类三次重排定稿）**：侧栏按 Linear 实测**双层形态**重建——最外层 **48px 图标 Rail** + 内层 244px 文字面板（spotlight 单组视图，从 `railKey` 派生渲染，无额外状态），hairline `border-r` 分隔，总宽 292px。**Rail 顺序（Linear 实测聚类，用户三次拍板）**：avatar → **Home** → **Inbox**（独立栏目，与 Home 分离）→ **Agentic Workbench** → **Review Gate** → **Ops** → divider → **全局搜索**(⌘K) → Settings（沉底）；badge 蓝点挂 Inbox（PR+提案+DENY+in_review）、Review Gate（pending PR）、Ops（DENY 审计）。**聚类内容映射**：Home 聚类 = 我的任务 Issues(个人) + 文档 Documents(个人工作依赖) + 个人 Workspace 树（概览/编排/数据/函数/连接，Linear Home panel 同构）；Inbox / Review Gate 各为单项聚类；**Workbench 聚类 = 会话管理列表**（12-10 四次拍板，对齐 Linear Workbench 实测语义——Workbench 不是一个"栏目页"，panel 直接渲染 Sessions 列表：组头 `Sessions (N)` + ✚ New chat + 每行 状态点(working=#5e6ad2 pulse / done=#27a66b) + 标题 + issueCode·delegatedTo·ageLabel，选中行 `bg-white/[0.075]`）；Ops 保持 6 项资源组。⌘K/⌘1-9 跳转时面板自动跟随聚类切换。**Documents 单项直达（三次拍板）**：侧栏不再展开 apis/docs-manuals/docs-skills 子组，APIs / 工具手册 / 模组规范由**主视图顶部 tab item** 承载——新增 `DocumentsView`（activeTab='documents'，⌘4），segmented pills 同款 composer Chat|Code tabs；APIs 语义 = API 注册中心（RegistryView 自带 静态契约/工作流/工具/函数 子 tab），手册/规范 = KnowledgeView 对应分栏；`documentsSubTab` 进 AppContext，Header 面包屑随子 tab 联动。原「视图 Views」组与底部「更多 More」浮层整组废除（`opsMoreRect`/`toggleOpsMore`/浮层 JSX 全删）；旧 nav id（apis/docs-manuals/docs-skills）全仓清零，引用点（⌘4、命令面板、ServiceLifecycleManager 发布按钮、RegistryView pill）统一指向 'documents'。Rail 与 settings 形态共存（settings 时 Settings 图标高亮）。文档卡片规格（200px/16px/渐变/micro 时间戳）可作为候选增强；侧栏 resize/rail 排序为 Linear 重度功能，Demo 记录不实现。

### 12.6 Workbench 会话页实测（2026-12-10 · agent.html 791KB · CUT-8 Devin 会话）

**页面骨架**：**`/agent` = agent 首页（composer + examples 草稿态），`/agent-session/<slug>-<id>` = 独立会话路由**——进入 Workbench 落在 agent 首页，**不预选任何会话**（2026-12-10 修正：我们此前默认选中首个会话，已改为 draft 落点）；会话页无 sessions 常驻 rail（样本中无会话列表 href），我们保留 rail 仅作演示导航便利。页头 = issue 标题（CUT-8 双语）+ 分类标签（「3D 高斯泼溅研究方向」）+ **「Agent is working」shimmer 状态** + 「, delegated to Devin」+ 「Mark as done」按钮；正文 = 多轮对话（8 AI message + 4 User message）；底部 = Reply composer + **agent 路由 chip 直接在 composer 上**（14px avatar + 名称 + ChevronDown，实测两处 `aria-label="Devin"`）+ 「Attach images, files, or videos」+ 「New chat」+「Display options」。**配色实测更正**：Linear 底色 `--bg-color = lch(6.221% 6.568 282.863)` ≈ **`#13131c`**（页面=侧栏同底，带蓝紫相），base `lch(9.471% …)` ≈ **`#191a23`**，border `lch(14.271% 7.768 …)` ≈ **`#22242f`**，icon/muted `lch(63.788% 4.284 …)` ≈ **`#9a9aa2`**；`--sidebar-width: 303px`、`--navigation-rail-width: 48px`。早先「侧栏 `#08090a`」结论为截图取样误差，已全站迁移（详见 §2.2）。

**关键规格**：

| 部位 | 实测 |
|---|---|
| 会话列宽 | `max-width:821px` 居中（≈我们详情 780px，同族）；`--agent-page-details-width` 变量支撑右侧 details 面板（本样本 = 0 收起态），`margin-inline-start:min(var(--agent-page-details-width), max(0, 100%-821px))` 自适应让位 |
| **「Agent is working」shimmer** | 文字上扫过渐变 mask：`mask-image:linear-gradient(to right, rgb(0 0 0 / calc(1 - var(--sx-1bo1iae))), black 16px) …` + `mask-composite:intersect`，动画 = 两个 CSS 变量 keyframes 链（`sx-tlz5di-B`:`--sx-1bo1iae 0→1`、`sx-in3xcn-B`:`--sx-1u5zm8x 1→0`）——CSS 变量驱动的 shimmer 文字 |
| 消息气泡 | User/AI bubble `max-width:75%/85%`；timestamp aria-label 用完整格式「Thu Dec 10, 2026, 11:13:22」 |
| **逐消息操作行**（hover 显现，`data-workbench-row-action`） | AI 消息 = Copy message + Reply + **Branch chat from here**（对话分叉！）；User 消息 = Copy + **Edit message** |
| Worked 步骤块 | 与收件箱实测一致（13px tabular-nums muted + aria-expanded），复用验证 ✅ |
| 代码块 | 折叠态显示语言标签「Python」+「Expand (69 lines)」+ 行号，默认收起只露片段 |
| 会话内容范式 | 用户中文任务原文（含数学公式 `Σ₂ᴅ = J @ Σ_cam @ J.T` 行内 code）→ agent 确认计划 → 用户「好的， 我赞同这么做」→ Worked 块 → 代码交付 + 验收断言说明；**「通过devin交付」动作按钮**、agent 反问澄清（「你想用哪个 issue，还是新建一个？」）、「我已创建…并交给 Devin」事件、「Navigated to CUT-8…」导航事件 |

**peek 类验证结论**：9 个新增 peek/渐隐类在 overview 与 agent 两页**均为 0 次使用**——属于尚未抓到的其他 surface（推测 New chat 弹层或移动端 sheet），待后续样本验证，降级为「记录在案」。

**对我们 Agent Hub 的映射**：**已全部落地（2026-12-10 复刻，同日按用户截图二次校准）**——✅ 整页会话视图（会话管理列表由侧栏 Workbench 聚类 panel 承载 + 821px 居中会话列 + 底部 composer；landing 落在 draft 草稿态不预选会话，对应 Linear `/agent` 首页 vs `/agent-session/<slug>-<id>` 双路由；sessions/activeSessionId 提升进 AppContext，Sidebar panel 与 AgentHubView 共享同一份会话 state）；✅ shimmer「Agent is working」（`index.css` `.agent-shimmer`：mask 渐变 + `@property --shine` 变量动画，含 `prefers-reduced-motion` 降级）；✅ 逐消息 hover 操作行（Copy 真实剪贴板 / Edit 内联编辑 / Reply 聚焦 composer / **Branch chat from here** 分叉新会话并插入全局 sessions 列表）；✅ 会话内嵌折叠代码块（语言标签 + `Expand (N lines)` + 行号 gutter）与 Worked 步骤块（`-mx-2 px-2` bleed + `aria-expanded` + tabular-nums）；✅ 「Mark as done」页头按钮（working/done 切换，shimmer 随状态启停）。新增 Display options（事件消息显隐，挂在 session composer 右下）。

**Composer 结构（用户截图校准，12-10）**：① **Chat | Code 模式 tabs 在 composer 正上方**（segmented，chat 选中态 `bg-white/[0.1]`；Code 模式固定路由 Shim-Agent）；② chips 行三连：**No environment ⌄ + agent 路由 ⌄ + Project ⌄**——env chip（draft=「No environment」/ session=「Sandbox-2」）、agent chip 即路由选择（draft 可点开菜单，session 只读显示绑定 agent）、Project chip 映射当前工作空间 shortCode；③ 右下 mic（Dictate message，装饰）+ Attach + Display options + 发送；④「Set up Linear Code」pill ≈ 我们的「Connect Git provider」pill（已在）；⑤ 左侧为 48px 图标 rail + session 树形 flyout（实测 `--navigation-rail-width: 48px`），我们保留 300px 常驻 rail 属演示便利取舍。数据层：`src/utils/agentSessionUtils.ts`（取代原 agentThreadUtils），含 CUT-8 高斯实验复刻会话 + Shim-Agent/Test-Agent 两个 CAE 会话。

**数字员工名册设计（12-10 定稿，用户拍板）**：名册按 **SDLC 交付维度** 固定 6 人——需求 Intake-Agent（澄清反问/建 issue，无代码写权限）、开发 Shim-Agent（微服务/函数）+ Workflow-Agent（工作流）、测试 Test-Agent（**业务仓可写测试用例/验证脚本**，算力 API 仅消费调用）、检视 Review-Agent（只写评审意见，合并永远是人）、交付 Delivery-Agent（登记产物到注册中心业务区、封印血缘）。**权限边界**：数字员工写权限仅限**业务仓 `cae/business-apps`**（微服务/函数/服务/工作流=消费平台的代码）；**平台核心仓 `cae/platform-core`**（Sidecar 网格/调度器=核心代码）人类主导维护，agent 只读消费 API。git modal 内嵌双仓声明块；路由为 `resolveAgentRoute`（@提及解析 + 默认 Intake）。

**入口模型（12-10 二次拍板）**：Hub 聊天窗 = **人类员工对平台提需求/实践 idea 的默认入口**（对应 Linear Workbench 承载"打开网页的人的视角"；与其他开发者的人际沟通走企业微信，不在这里）。**默认由需求数字员工 Intake 承接一切，不做选择列表**——不同 workspace 未来角色名册可能不同，固化列表不兼容。需要指定成员时在输入框 `@handle`（如 `@test-runner 帮我跑回归`），`parseAgentMention` 从文本解析（handle 或名称、大小写不敏感）；composer 上的 agent chip 变为**被动指示器**，实时显示解析结果（提及命中时带 `via @` 标记）。**@ 内联补全（12-10 已落地）**：输入 `@` 即弹出轻量 listbox popover（锚定 composer 上方，272px，非选择列表的 mention 标准 UX）——`detectMentionDraft` 检测光标输入态（'@' 须在行首或空白后，token 仅 `[a-z0-9-]`，email 不误判）、`filterMentionCandidates` 按 handle 前缀/名称过滤、`insertMentionHandle` 插入完整 handle 并复位光标；↑↓ 循环导航、Enter/Tab 选中、Esc 关闭，选中后 chip 指示器同步显示 `via @`。Code 模式 tab 无 @ 时默认 Shim-Agent。

**2026-12-10 更新：新版解码器已就位。** Linear 前端于 12-10 重新部署（hash `Fc7Z-RnK_AqEB` → `CfYwAGon`），新 CSS 已通过登录态 curl（`Cookie` 头取自 Firefox「Copy as cURL」，见 §12.4 备注）直接下载到 `linear/style-CfYwAGon.css`，**此后所有新 outerHTML dump 用新文件解码**。新旧 CSS diff 结论：sx 类 9002→9003，**0 个声明变化**（design token 与全部既有规格冻结，旧解码器对旧类仍有效）；18 个新类 / 17 个删除类：

- **新增**（指向一处「peek 面板 + 滚动渐隐」形态）：peek 动效 `@keyframes sx-1ghj1ji-B` = `translateY(calc(var(--sx-th54ae) - 78px)) scale(.833333)`（背景内容缩小至 5/6，iOS 式 peek）、`sx-1y66su6-B` = `translateY(16px)` 下滑；`sx-ondrwv` 上下 mask 渐隐 + `--sx-rrxabh/--sx-153y98q` 动画变量（滚动渐隐条）；`left:66px` / `padding-left:64px` 缩进布局。
- **删除**（旧收件箱零态装饰卡片）：`rotate:1deg/2deg/7deg` + `filter:blur(.25px)` + 精调 `width/right/top/left` —— 趣味装饰插画整体移除。

**备注（curl 抓取登录态页面）**：Linear 是纯 CSR SPA，`curl document URL` 只能拿到 14KB 空壳 HTML（内容走客户端渲染）——所以 **outerHTML dump 仍是采集页面内容的唯一可行方式**，curl 仅用于抓 CSS/静态资源。Cookie 获取：Firefox DevTools → Network → 右键请求 → Copy as cURL（`document.cookie` 读不到 HttpOnly 鉴权 cookie，无效）。Cookie = 完整会话凭证，勿外泄。

---

## 13. 债务清单与收敛路线（按性价比排序）

### P0 — 建立 token 层（不改这个，后面全部改不动）
1. 把 `index.css` 的 17 个 `--linear-*` 迁到 v4 的 `@theme` 块，改名 `--color-ink-*/--color-surface-*/--color-accent`，并**开始真正消费**（当前 0 次引用）。
2. 色彩收敛：17 个背景微差 → 5 档；8 个浅靛蓝 → 2 档（`accent-fg` 文本 / `accent-line` 描边）；3 红 3 橙 2 绿 → 各 1；~~`#f7f8f8/#f4f5f7/#f0f1f4/#d0d6e0` → 1~~ ✅（2026-12-09 已并轨为 `#e5e5ee`）。
3. 文本系统二选一（建议 white-alpha），字号系统二选一（建议 arbitrary，因阶梯含 11/13 覆盖不到命名档）。

### P1 — 抽公共组件
4. `<Modal>`（统一壳底色、`backdrop-blur-sm`、`bg-black/70`、`role="dialog" aria-modal`、焦点陷阱、统一 `<X>` 关闭钮）。
5. `<Input>` / `<Select>`（合并 4 套写法 + 统一 `focus-visible:ring-1 ring-[#5e6ad2]/60`）。
6. `<CodeBlock>`（合并 `SolverTemplatePreviewModal` 与 `ShimMicroserviceViewer` 两套实现）。
7. `<StatusBadge>` + `src/theme/status.ts` 单一状态映射表（取代散落在 5 个文件的映射）。
8. `<Tabs>` / `<Segmented>` / `<Row>`（负边距出血行）/ `<EmptyState>`。

### P2 — 清死代码与修配置
9. 删除 `AgentReviewPipeline.tsx`（247 行、0 引用，是命名调色板 + 霓虹辉光的唯一来源）。
10. 让 `toolHealthUtils.getHealthColorIndicators`（仅测试引用）改为 hex 版并真正接入 `ToolGridHealthCard.tsx:95-113`，或删掉。
11. 移除未使用的 `motion` 依赖；删除 `CommandPalette` 的死类 `animate-in fade-in duration-100`，或补 `@plugin "tailwindcss-animate"`。
12. ~~修 `index.html`：删内联 `<style>` 的 body 规则、底色统一~~ ✅ 底色已统一（2026-12-09，`index.css` body → `#08090a`）。**仍欠**：要么自托管 Inter `@font-face`，要么删掉 Inter 声明改回系统栈（不加载字体则 §12.2 的 `font-weight:450` 也无法生效）。
13. 修非法值 `py-0.2`（`ShimMicroserviceViewer.tsx:1004,1195`）→ `py-0.5`。
14. 圆角定 `--radius-sm/md/lg/xl` 并禁用 arbitrary；行高 `44/46/48` 取一；图标 `strokeWidth` 取一；hover 底色取三档。
15. 补 Firefox 滚动条（`scrollbar-width: thin; scrollbar-color:`）与 `sr-only` 文本、`aria-current`。

---

## 附录：可直接引用的最小 token 草案（v4 `@theme`）

```css
@theme {
  /* 表面：5 档（现 17 档） */
  --color-shell:   #08090a;  /* app 最外层 / 侧栏 */
  --color-surface: #121316;  /* 内容面板 */
  --color-panel:   #15161a;  /* 浮层、弹窗壳、表头 */
  --color-well:    #0e0f11;  /* 控件内凹底：input / 分段轨道 / 代码区 */
  --color-hover:   rgba(255,255,255,0.05);

  /* 文本：3 档（2026-12-09 起主/次两级并轨，对齐 Linear 实测） */
  --color-fg:        rgba(255,255,255,0.90);  /* ≈#e5e5ee */
  --color-fg-muted:  rgba(255,255,255,0.50);  /* ≈#8a8f98 */
  --color-fg-faint:  rgba(255,255,255,0.35);  /* ≈#5e636e，仅限非正文 */

  /* 品牌与状态：各 1 档 + 三明治半透明 */
  --color-accent:      #5e6ad2;  --color-accent-hover: #6c77de;
  --color-accent-fg:   #8b95e8;
  --color-success: #27a66b;  --color-warning: #e59325;  --color-danger: #eb5757;

  /* 线：hairline 三档 */
  --color-line:      rgba(255,255,255,0.06);  /* 区块边界 */
  --color-line-soft: rgba(255,255,255,0.04);  /* 表格行 */
  --color-line-strong: rgba(255,255,255,0.10);/* 浮层 */

  /* 圆角 & 动效 */
  --radius-sm: 4px;  --radius-md: 6px;  --radius-lg: 8px;  --radius-xl: 12px;
  --ease-linear-like: cubic-bezier(0.16, 1, 0.3, 1);
  --duration-interaction: 140ms;
}
```

### 12.7 Devin Session 页实测（2026-12-10 · Devin.html 494KB · 用户 Firefox Ctrl+S 渲染后 DOM）

**获取方式**：curl/Playwright 均被 Linear/Devin 服务端防护拦截（旧 cookie 失效 + 可能的 IP/指纹绑定）；**Firefox「网页，完整」保存的 HTML 序列化的是渲染后 DOM**，是可行采集路径（标题 `[CUT-5] 实现纯 Python…- Devin` 证明完整）。

**实测结构**：

| 区域 | DOM 证据 | 数值/规格 |
|---|---|---|
| 图标 Rail | `nav[aria-label="Services"][data-slot="service-rail"]` | **width: 52px**（Linear 48px，我们 48px） |
| Sessions 面板 | `--sidebar-width: 18.75rem` | **= 300px**；组件族 sidebar-menu-button / sidebar-group / scroll-area / sidebar-fade-top|bottom |
| 会话列表行 | 以 **`[CUT-x] issue 标题`命名** + 时间戳（1 hour ago）+ 状态徽标（Review plan / Unblock CUT-5） | **session = issue 的执行现场，命名直接绑定** |
| Agent 消息 | `aria-label="Devin message"` | 与 hover 操作行 `aria-label="Message actions"` 配套（与我们复刻同构） |
| Worked 步骤块 | `Worked for <span class="normal-nums">5m 2s</span>` + 右侧 `h-[18px]` 时间戳 chip（absolute right-0 top-0） | tabular-nums |
| PR 面板 | `Pull requests` 标题 + `group/prrow` 行（`hover:bg-tint-secondary`）+ diff 统计（+508 绿 −13 红） | 环境面板与会话并排 |
| 终端 | `ubuntu@devin:~$`（SVG ASCII art）+ Computer/Changes/Progress/Files tabs | |
| Composer | textarea + Normal/New tab/Alt 快捷键提示 | |
| 底部导航 | All / Sessions / Bots / Apps / Actions + "Start session with a prompt…" + Search sessions | **站内邮件 = sessions 列表本身**，无独立 inbox 层 |
| 主题 | localStorage `devin-webapp-theme`（light/dark）+ body class | |

**为什么 Devin 比 Linear 清晰**（用户观察验证）：Linear = issue（抽象工件）+ session（挂靠）+ inbox（汇总）三层投影，同一事件写三处；Devin = **session 是唯一中心**——会话列表行直接以 `[CUT-x] issue 标题` 命名（绑定关系一眼可见）、无抽象 issue 评论流、PR/终端/文件环境面板与会话并排。需求源头只是 session 的标签，对话全在 session 里。

**对我们产品的映射**：直接支撑 12-10 拍板的「issue = 有效 GitHub issue」——Workbench 会话应以 `cae/business-apps#104 · 标题` 命名（Devin 的 `[CUT-x]` 风格），原始需求一屏可见；Worked 块 / hover Message actions / tabular-nums 时间戳与我们已复刻的元素实测一致。
