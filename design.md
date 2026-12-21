Agentic CAE 平台架构设计

> **阅读导航**：术语见 `AGENTS.md` §2，核心概念见附录 A，组件设计（含各机制的"备选与理由"）见 `docs/Modules/`，技术栈见 §3.3；可运行参考实现见 [`demo/`](../demo/)（31 条端到端断言，与本文的差异见 `demo/README.md` 简化清单）。

---

## 1. 平台价值与目标
AI Agent 进入主动工作阶段之后，硬件建模工程软件知识，如何被“机器”直接转化成产业应用？

过去这个事情是人干的——开发人员逐台装机、逐端口开防火墙，翻厂商手册、手写面向应用的服务。由此带来两个业界通病：

- **烟囱式服务**，同一套计算软件被业务团队按各自场景反复封装，接入与治理成本随软件数、场景数一起膨胀；
- **潮汐空转**，微服务常驻，业务空闲期大量主机资源空转。

因此，平台的目标分两层：

1. **核心目标：AI 原生工程。** 让 Agent 读得懂计算软件手册、生成得了适配层，计算软件接入与封装不再依赖开发人员手工介入。
2. **清理历史负债。**
   - 拆掉烟囱，让一套计算软件只有一次受治理的接入；
   - 消灭空转，让软件资源按需启用、闲时回收。

### “副作用”展望：前两层落地后的额外收益

① 运维不再逐台装机、逐个开防火墙；
② 多物理场耦合与优化的本地闭环——优化场景常要几千轮、单轮毫秒级的求解，每轮一次跨网络调度，开销就会盖过求解本身，几分钟的优化被拖到几十分钟甚至上小时；执行在宿主本地完成，每轮零网络往返，优化全程保持在分钟级；
③ 补上 Agent 平台短板——编排能力有了，却无法调度长时、多核、受 license 约束的重型仿真计算软件。

现状的完整痛点分析见 [`README.md`](../README.md) 背景，本文自 §2 起展开架构。

---

## 2. L1 系统上下文（C4）

```mermaid
flowchart TD
    User([仿真工程师 / 运维]) -->|"自然语言 / Code "| Platform[Agentic CAE 平台<br>编排 / 调试 / 发布 / Run]
    WebApp([WebApp]) -->|"调用 API"| Platform

    Platform -->|"1. 生成代码"| LLM[(MaaS 大模型服务)]
    Platform -->|"2.1 访问磐石数据"| BaaS[(BaaS<br>DB / S3 / 权限中心)]
    Platform -->|"2.2 导入外部数据"| PLM[(外部 PLM 系统)]
    Platform -->|"3. 申请 license"| Lic[License 服务]
    Platform -->|"4a. 在集群中计算"| Compute
    subgraph Compute ["计算集群"]
        VmHost["HIS 云主机"]
        K8sHost["既有 K8s 集群"]
        HpcHost["HPC 集群"]
    end
    Platform -->|"4b. 提交仿真作业"| Provider[外部仿真系统]
    Platform -->|"SSO 单点登录 / 续约"| IdP[IDaaS]
    Provider -.->|"认证工号"| IdP
    PLM -.->|"认证工号"| IdP
    BaaS -.->|"认证工号"| IdP
    VmHost -.->|"穿防火墙获取 license"|Lic
```

### 2.1 用户

| 角色           | 主要动作（均经平台内置编排控制台）           |
| ------------ | --------------------------- |
| 仿真工程师    | 编写多物理场工作流模板、调试、送审           |
| 运维        | 计算软件接入、API 开发与评审 |

### 2.2 外部系统

| 外部系统          | 交互                                        |
| ------------- | ----------------------------------------- |
| WebApp        | 提交仿真、跟踪进度、对比结果 |
| 磐石 BaaS       | 数据 / 文档 / 权限的权威存储    |
| 既有 K8s 集群   | 存在一台主机里面有多个容器沙盒的情况   |
| HPC 集群         | 同构计算节点 + 队列整批调度；区别于分布式集群（异构 · 弹性 · 容器编排）|
| PDP | 授权判定的**逻辑角色** = PEP 内嵌的评估函数（无独立部署组件；权限的配置与存储在 BaaS） |
| PLM     | 历史版本化设计模型,材料信息,仿真数据                             |
| IDaaS | 企业员工统一身份中心                    |

## 3. C4 L2 架构视图

> 组件级 L3 设计收在 `docs/Modules/` 各册（一组件一目录；机制的取舍见各册「备选与理由」节）；需求 story 收在 `docs/Specs/`。本文只落 L1 / L2。

```mermaid
flowchart TB
    subgraph Users ["用户"]
        User([仿真工程师])
        Ops([运维])
        WebApp([WebApp])
    end

    subgraph Platform ["平台"]
        subgraph Exp ["体验层"]
            UI[控制台]
            BFF[控制台后端]
            Agent[Agent 服务]
            UI --> BFF --> Agent
            BFF -->|调 API| Gw
        end
        subgraph Ctrl ["控制层"]
            Gw[API 网关]
            Reg[(能力目录)]
            Approval[审批门]
            Wf[工作流引擎<br>模板执行]
            Sched["资源调配<br>选机 · 扩机 · 移机"]
        end
        subgraph Data ["数据层"]
            Queue[(作业队列)]
            Dep[(BaaS<br>DB / S3 / PDP)]
        end
    end

    subgraph Run ["执行层 · daemon 池（只出不进）"]
        Daemon[宿主 daemon]
        Shim[微服务与函数<br>按需激活]
        Daemon -->|拉起 / 回收| Shim
    end

    Supply[供应流水线]
    HostMgmt[(云主机与镜像)]
    Lic[License]
    Supply -->|交付镜像| HostMgmt

    Solver[求解器]

    User --> UI
    Ops --> |维护|Platform
    Ops --> Supply
    WebApp --> Gw
    Agent -->|产生提案| Approval
    Approval -->|"批准 · 注册"| Reg
    Agent -->|查手册| Reg
    Gw -->|调用工作流| Wf
    Gw -->|调用原子服务| Wf
    Gw -->|查目录| Reg
    Wf -->|读契约| Reg
    Wf -->|实例状态| Dep
    Wf -->|获取执行机| Sched
    Wf -->|投递作业| Queue

    Daemon -->|"拉作业 · 收指令"| Queue
    Daemon -->|"登记 · 心跳"| Sched
    Daemon -->|写产物| Dep
    Daemon -->|租 license| Lic
    Sched -->|"开停机 · 调规格"| HostMgmt
    Shim -->|调用| Solver
```

安全与可靠性架构设计：

- 生产请求不经体验层，入口是控制层 API 网关——管理面与数据面分离，控制台不在生产关键路径上；
- 读路径免审，写路径（登记、发布、变更）必过评审门——变更受控；
- 体验层的一切试运行（提案冒烟、沙箱、调试）跑在**隔离的调试资源域**——爆炸半径控制，未评审的提案不碰生产资源，顺带不与生产争用队列、配额与 license 池；
- 边缘本地评估，运行时不到权限中心回查——fail-closed 下若每次判定都同步回查，权限中心一抖，全部宿主作业跟着停摆；判定又在每次活动调用的热路径上，毫秒级求解 × 几千轮时每轮 +10ms 即盖过求解本身。claims 冻结进令牌、鉴权逻辑版本化下发，把判定与中心可用性解耦；代价是声明变更要等 TTL，高敏场景仍可回查（权限模型见 §5）。

单一职责架构设计（高内聚——防止系统自己长出复杂度）：

- 网关无作业级动态路由表——单次作业的选机归资源调配，网关只做服务级路由（常驻直调见 §6.2），保持无状态：可外迁、可横扩，请求也不必绕一圈；
- 编排创作不在引擎——引擎只消费冻结定义，外部编排与体验层创作同权提交；防止引擎演变为低代码平台。

图上各容器的一句话职责（内部机制打开见 §4）：

| 容器 | 一句话职责 |
|---|---|
| API 网关 | 生产入口，PEP 本地鉴权，无作业级动态路由表（仅服务级路由） |
| 能力目录 + 审批门 | 契约的注册地与两级视图（计算软件 / 微服务）；写路径必过评审门 |
| 工作流引擎 | 流程实例的权威推进：到点把活动打成作业请求，不问机器 |
| 资源调配 | 作业请求 → 具体主机（选机）；主机池台数与档位（扩缩） |
| 作业队列 | 作业与任务的投递通道，含每主机专属队列 |
| BaaS | 数据、文档、权限的唯一事实来源 |
| 宿主 daemon 池 | 出向拉作业、按需激活微服务、代办计算软件一切 I/O（零入向） |

### 3.1 "数字员工"工作流

AI 原生工程的主线：**把计算软件封装成微服务，把微服务编排成工作流，把工作流与微服务装进 App**。

![生产流程](images/design-ai-native.svg)

**计算软件契约：Agent 的第一份知识，经评审后冻结。** 供应方提供的多模态文档，半结构化后登记入册；第三方计算软件已提供 AI 友好文档的，直接引用。

```mermaid
flowchart LR
    A[厂商 web 手册<br>已分层分级] --> E
    B[PDF] --> D
    C[图片 / 视频] --> D
    D[平台转换<br>非结构化转半结构化] --> E[半结构化手册]
    E --> F[评审门 人审]
    F --> G[快照冻结<br>写入计算软件契约 docs]
```

```yaml
# tool.yaml（最小例子）
tool: thermal-solver-x
version: 3.2.1
docs: https://vendor.example.com/thermal-solver-x/manual   # 手册链接
owner: team:thermal
```

#### 3.1.1 微服务

**本节边界**：微服务还可承载定时任务后端、云函数、BFF 等，本节只讲软件微服务——代理计算软件执行的那一类。

微服务只是**适配 shim，不承载二进制**：跑在哪由契约的 `runtime` 声明（`cloud_host` 云主机含裸金属 / `on_prem_host` 本地主机 / `external` 外部系统），镜像化只覆盖可容器化子集。

每个计算软件的微服务，对外暴露同一套生命周期接口，Agent 编排无差别；Function / 轻量后端的执行接口按形态精简（见 §6.2）：
```
prepare  → 编排输入：校验参数、由模组 / 参数生成计算软件输入文件
run      → 提交作业（本地 / 容器 / 外部平台）
status   → 进度跟踪：解析执行日志得到百分比 / 迭代数
control  → cancel / pause / resume / checkpoint
collect  → 结果收集：归一化输出为 Artifact
```

五个动词只有 `run` 必须提供，其余按需实现。

微服务被消费的方式两种：**被工作流编排**（见 §3.1.2）；**被 App 直调**（退化形态），引擎代为实例化单活动即席实例（`POST /tools/<tool>/invoke`），其他逻辑全复用。

按计算强度归并为三档：

| 类型       | 适用场景         | 运行时              |
| -------- | ------------- | ---------------- |
| 内联算子     | 纯数据变换与耦合胶水   | 跑在 Worker 内，无独立服务 |
| 轻量微服务    | 自定义脚本       | 独立微服务           |
| 求解器微服务   | 密集计算、长时仿真   | 云主机 / 外部 HPC     |

特别地，求解器档的长作业需要维护异步状态机 `submitted → running → collecting → done|failed`。

生命周期接口的参数语义由计算软件手册提供：Agent 读冻结的手册生成微服务契约，典型示例 `capabilities/<tool>.yaml`：

```yaml
software: thermal-solver-x      # 计算软件名称
version: 3.2.1
domain: thermal                 # 所属领域
tier: solver                    # 微服务档位
tool: thermal-tool              # 对外工具名（服务发现用）
runtime: cloud_host             # 执行后端：cloud_host | on_prem_host | external

os: windows                     # 主机类后端必填（license 绑主机）
inputs:
  - { name: geometry,      type: artifact }
  - { name: conductivity,  type: float }
outputs:
  - { name: temp_field,    type: artifact }
resources: { cpu: 16, mem: 64Gi, license: solver-x-token, gpu: false }
progress: { parser: regex, pattern: "Iteration\\s+(\\d+)/(\\d+)" }
lifecycle: { prepare: /v1/prepare, run: /v1/run, status: /v1/status,
             control: /v1/control, collect: /v1/collect }
```

主机类后端（`cloud_host` / `on_prem_host`）由 host agent 自动注册；供应与容量编排见附录 B。

#### 3.1.2 工作流

| 耦合类型      | 举例       | 工作流形态      |
| --------- | -------- | ---------- |
| 单向 / 顺序   | 热 → 结构   | 链式 DAG     |
| 迭代 / 双向   | 流固耦合 FSI | 带收敛判据的循环节点 |
| 并行 + 数据交换 | 电磁-热-结构  | 多子图加同步点    |

循环节点带收敛判据，不是普通 DAG 节点——执行引擎因此不选 Airflow / Argo 这类以无环 DAG 为一等模型的，直接用 Temporal（选型理由见 [`Modules/workflow-engine`](Modules/workflow-engine/) §5）。

要点：Artifact 版本化并带 Lineage；模组是一等公民，工作流即作用在模组上的算子；断点续算按档位处理（铁律 5，分档机制见 [`Modules/workflow-engine`](Modules/workflow-engine/) §4）。

工作流的**编辑事实来源是文本 DSL**（`workflows/<wf>.yaml`）：Agent 与作者读微服务契约编排出 DSL 提案，校验过评审门后注册并发布——发布即冻结输入输出契约，成为稳定 API（一条龙 API，不是 BFF），编译为 Temporal 工作流执行。DSL 先定 JSON Schema 再写实现，须能表达上表三种耦合形态；编排控制台双模——文本与画布 round-trip 同一份 DSL，坐标等视图状态不进契约；平台外部（WebApp / 第三方编排器）同权，自带编排、产出合规定义即可提交引擎（边界见 [`Modules/workflow-engine`](Modules/workflow-engine/) §3）。

工作流引擎的内部结构（权威协调 / 执行运行时 / 状态存储的分层，以及"编排一律在引擎外"的边界）打开见 §4.1。

### 3.2 运行时 vs 开发态

![运行时开发态看图说话](images/design-dev-runtime.svg)

平台同时服务三类调用方，诉求彼此冲突：

| 接入方 | 核心痛点 | 架构设计思路 |
|---|---|---|
| 外部 App 开发者 | **目录冲突**：拿到未完成版本或重名计算软件 | **视图分离与版本固化**——对外目录与开发态解耦，仅开放经评审冻结的版本；命名空间隔离 + 版本锁定，多方开发与存量应用互不冲突 |
| 外部 App 开发者 | **重试成本高**：Agent 重试引发重复重算 | **计算幂等与结果复用**——按输入指纹识别重复请求：进行中的合并等待，已完成的直接复用；长作业按铁律 5 checkpoint，重试续算不从头计算 |
| 内部微服务开发者 | **调试扰动线上**：改代码影响正式用户调用 | **流量与状态双隔离**——请求染色区分调试与正式流量，调试路由至沙箱资源域；存储读写重定向隔离前缀，不污染生产状态 |
| 内部微服务开发者 | **调试周期长**：每次改代码都要等全量求解 | **链路验证与核心计算解耦**——开发期历史样本回放、冒烟用例快速验证接口与流程，全量计算收敛到评审门前 |
| 线上正式用户 | **稳定性受波及**：双端并发开发影响线上体验 | **生产基线保护**——无染色请求 100% 路由已冻结基线实例与生产存储路径，入口层保证开发态变更不波及线上主链路 |

研发落地原则：平台只维护一套运行时底座，通过“请求上下文染色 + S3 路径/缓存统一承载”，实现生产零扰动、目录零冲突、调试与重试零冗余计算。

---

### 3.3 技术栈

| 层 | 模块 | 组件 | 语言 |
|---|---|---|---|
| 体验层 | 控制台前端（三工作区 IA） | React + shadcn/ui；画布 React Flow / X6 | TypeScript |
| 体验层 | 编排 BFF | Node.js | TypeScript |
| 体验层 | Agent 服务 | LangGraph（意图理解与提案生成；执行归 Temporal） | Python |
| 控制层 | API 网关 PEP | Traefik / Caddy（内嵌授权评估，见 [`Modules/auth`](Modules/auth/)） | — |
| 控制层 | 工作流引擎（权威协调） | Temporal server | — |
| 控制层 | 作业队列（引擎投递通道） | Redis | — |
| 控制层 | 域服务：能力目录 / 审批 / 配额与 License / 容量管理 / 资源调配 | 薄自建 | Python |
| 控制层 | 流中继（运行事件 → SSE 推送） | 薄自建 | Go |
| 执行层 | Sidecar 宿主 daemon（Worker + 宿主监管 host agent + 出站代理） | 自研 | Go |
| 执行层 | 工作流执行块（Temporal worker + 内联算子） | Temporal worker SDK | Python |
| 执行层 | 微服务（脚手架内含 shim） | 自研 | Python |

---

## 4. 关键 C4/L3 组件设计指导

### 4.1 控制面：工作流引擎与资源调度

引擎管"**何时跑**"，调度管"**落在哪台机、池子该多大**"——控制面只产出决定，不碰执行（执行面见 §4.2）。

**工作流引擎**：durable 协调与活动调度，内部按三个维度拆解放置：

| 部分    | 放哪                        | 职责                                            |
| ----- | ------------------------- | --------------------------------------------- |
| 权威协调  | 控制层                       | 流程解析（含 DAG 段）、实例状态权威、跨服务调度、定时器                |
| 执行运行时 | Temporal worker 加 Sidecar | durable 执行：活动与算子、循环与收敛判据、定时器、重试与补偿、checkpoint |
| 状态存储  | 数据基础设施层                       | 实例状态与历史，单一事实来源                                |

原则是**执行可下沉、权威不复制**：复制权威调度会状态分叉；执行块是注入宿主的本地运行时，只承接任务，不持有权威状态。license 池、配额、审批、跨租户调度在中心做才不会被绕过。

**编排边界**：引擎只消费冻结定义——外部编排器与体验层创作同权提交，防止引擎演变为低代码平台（范围蔓延，详见 [`Modules/workflow-engine`](Modules/workflow-engine/) §3）。业务强相关的临时逻辑（function）不在 §3 单独立域，内化在工作流节点，随执行块调度与计量。迭代耦合需要引擎原生支持循环（带收敛判据的循环节点），这是不选 Airflow / Argo 的根因（选型理由见 [`Modules/workflow-engine`](Modules/workflow-engine/) §5）。长任务断点续算按档位处理：求解器支持则必须 checkpoint，不支持则用可恢复的重启续算（铁律 5，分档机制见 [`Modules/workflow-engine`](Modules/workflow-engine/) §4）。

**资源调度**：只看资源、不管作业——调度器不理解求解器，只做资源维度的匹配与记账。引擎沿 DAG 推进，把就绪活动打成**作业请求**（`tool@version` + 资源 + license 需求 + 租户 / 隔离标注），进五段准入（下图）；投中即进该主机专属队列 `tq:host:<id>`，daemon worker 出向拉取执行，进度与结果回写引擎。

```mermaid
flowchart LR
    Job["作业请求<br>tool@version + 资源 + license"] --> F0["运行策略<br>exclusive 主机锁 / concurrent 资源预留"]
    F0 --> F1["过滤：已装该软件 + ready"]
    F1 --> F2["资源账本：CPU / 内存 / GPU / 磁盘"]
    F2 --> F3["license 账本：token 余量"]
    F3 --> F4["冲突检查：同机作业 / 端口 / 目录"]
    F4 --> Place["选机：最合适的主机"]
    Place --> Run["投递专属队列 tq:host:id"]
```

资源与 license 一起记账：并发能力 = min（token 余量，剩余资源）；`runtime: exclusive` 的计算软件独占整机、一机一作业，资源账本不做叠加扣减。

**四种结果**：

| 情况 | 发生什么 |
|---|---|
| 装得下，有空闲机 | 秒级准入，直接执行 |
| 装得下，都在跑 | 队列等位；排队量信号驱动加机 |
| 无 ready 主机装这计算软件 | `ENOSPACE`；装不下信号驱动按画像加机（分钟级） |
| license 租不到 | 拒绝 / 排队；刚性约束，扩缩无解 |

**保活与热偏好**：shim 跑完不立即回收，闲置超保活窗口（分钟级，可调）再回收，下一个同计算软件作业复用热机。闭环：daemon 上报保活中的 shim 清单（「热」与 ready / 资源占用同类），best-fit 在同租户候选内软偏好热机——排在冲突检查之后，A 租户的热 shim 不服务 B 租户。

**负载信号与弹性扩缩**：信号两项——引擎上报的排队作业量、选机侧上报的装不下次数，到量即动、不做预测；决策 = 信号 × 约束（配额 / license 余量 / 成本上限）。扩缩两维度：**台数**（克隆新主机）× **规格档位**（停机变配，保 EBS / 固定 ENI / EIP，先排空、重检 license）。闲时缩容到零，代价是分钟级冷启动，自动可逆。

### 4.2 执行面：Sidecar 运行时

本组件初始动机是消灭烟囱式微服务(场景 × 计算软件)开发(矩阵化治理——领域(力热声光电) × 计算软件)。当前业界最前沿的微服务治理方法是去中心化的服务网格：网格节点之间点对点服务直通。调研的结论有两点。其一，工作流的权威协调无法去中心化：流程状态、调度与授权裁决必须集中（见 §4.1），去中心化网格治理不了编排本身。其二，微服务的「副作用」可以统一收敛：I/O、鉴权、密钥、license、产物、审计本就不属于业务逻辑，恰是可下沉到宿主统一代办的部分。两者结合，得到一个统一的「副作用中心」——随宿主部署的 daemon 进程，提供横切面，业务零侵入、治理不可绕过。由此得到的不是点对点直通的网格，而是枢纽式拓扑：宿主全出向，节点间服务调用经平台中转，无 A 到 B 的直通。「sidecar」一词由此保留：沿用车斗意象，但不再是网格中每服务一个的数据面代理，而是每台执行宿主一个的合一常驻进程。

![Sidecar 运行时设计理念](images/design-sidecar.svg)

架构"副作用"收益预测:

1. 防火墙友好：宿主零入向。软件执行机不暴露入向端口，无需单独开防火墙。私网、NAT 之后、动态 IP 皆可纳管。

2. 两类仿真场景理论上可以做到时间友好：
    - 多物理场耦合仿真时，如果一台机器能装下所有计算软件，那么场与场之间的数据耦合就不需要经过S3中转
    - 第二如果求解器本身是毫秒级的, 在外置优化算法时, 收敛判定可以下放到同一台机器上,避免网络间时延

    代价：段内不再逐节点持久化——此类工作流需整体包装成单个 Activity，段内进度与重试由 worker 自担（进度可凭段起点与求解器 checkpoint 重建，见 §4.1）。

3. 支持退化为常驻后端服务: 并非所有负载都适合随活动激活 / 回收, 比如流程处理节点.这里只需做一个服务激活不回收的策略可以配置就行。

4. **DFX：安全与易维护。** 相对现实的替代方案是进程内共享库（SDK 随业务进程加载，即二进制隔离），对比如下：

    | 维度    | 服务内共享库      | Sidecar    |
    | ----- | -------------- | ---------- |
    | 不可绕过  | 位于进程内，可能漏写或被跳过 | 在网络层强制     |
    | 多语言   | L 种语言需要 L 份库   | 一份实现通吃     |
    | 配置与运维 | 各自升级，容易漂移      | 同构、集中、统一审计 |

    代价是 Sidecar 进入了关键路径，降级方案见 §5。


关键设计约束:

1. **三合一 daemon：Worker、宿主监管（host agent）、(微服务)出站代理。** Worker拉取用户作业；host agent 监管本地进程/资源，上报。出站代理内置权限最后一道闸门，与进程内中间件 SDK 对接——即使未来计算软件内嵌 Agent，越权访问的爆炸半径也仅限这一台主机（闸门机制见 §5）。

2. **双心跳：主机心跳与作业心跳是两个通道、两个节奏，不得复用。** 主机心跳（宿主监管 → 容量管理，15–30s ）一机一条、可缓冲、最新覆盖——存活与资源水位不需要逐条可靠送达，接收侧合并去重只留最新。作业心跳（Worker → 引擎，3–5s ）**不可缓冲**——响应里捎着取消标志，缓冲会让停止键变钝。失联检测因此分层：作业心跳超时（约 60s）先判作业失败 → 重试 / 换机；主机心跳 TTL 过期（60–90s）判主机失联 → 容量视图标记重建。两通道若复用：快节奏被缓冲语义拖钝，慢节奏被作业流量淹没。

3. **下行控制通道：宿主零入向之后，用户启停、权限中心熔断、排空、策略下发等下行需求一律搭心跳回程：
    | 载体 | 帧节奏 | 适合的消息 |
    |---|---|---|
    | 作业心跳响应 | 3–5s | 快控制：启停、熔断 |
    | 主机心跳响应 | 15–30s | 慢控制：策略、名单、配置（幂等、最新覆盖） |

    通道全断的兜底即失联分层本身——控制通道与心跳通道同生命周期，无新增组件。双工长连接（WS / gRPC streaming 一类）作为反模式：非必要不使用。

4. **中间件是进程内 SDK，非独立进程。** 微服务内嵌 SDK 访问外部资源（BaaS / 外部系统）, 但由于SDK自身无法保证「不可绕过」, 因此，令牌、审计、重试、配额检查等在SDK内只是注入相关策略，真实 I/O 发往三合一daemon（操作系统级的隔离）的出站代理，由它统一发出（连接池、凭据托管、egress 白名单）。

## 5. 权限模型

凭据粒度决定能否追溯责任人，责任边界决定泄露后的影响范围——权限模型由此倒推：

| 凭据类型 | 身份信息 | 审计追溯粒度 | 泄露影响范围 |
| :--- | :--- | :--- | :--- |
| **代办令牌（用户身份）** | 操作人 · 代理关系 · 最小权限范围 | 精确到人与作业 | 分钟级过期，限单次任务 |
| **服务身份（SPIFFE / mTLS）** | 调用方微服务实例 | 精确到服务 | 持续至证书撤销或轮换 |
| **共享密钥（Static Secret）** | 持有者共用同一身份 | 无法区分个人 | 全量资源暴露 |

选型遵循降级原则：**优先用户令牌，其次服务身份，最后共享密钥**（底层用 mTLS 建可信通道，上层用令牌标明"代表谁"）。出站流量据此分为两类出口：

* **用户身份出口**——目标系统认用户身份并自行裁决（如 BaaS、企业内部平台；跨平台时由平台代用户向 IdP 换发目标令牌）。**由宿主外壳代作业持代办令牌直达**，出站代理仅做白名单放行与审计，不改凭据。
* **平台凭据出口**——目标系统不认用户身份（如 DB、OBS、消息队列、认 Service Key 的外部系统）。**一律由 Sidecar 代填托管凭据，业务代码与软件进程零接触密钥**；共享密钥兜底时必须托管并绑定任务上下文审计。定时轮询任务同走此出口。

> *注：服务间 mTLS 作为默认传输底座不单独入图，下图基于 W3C PROV-O 溯源模型，聚焦上层令牌流转与裁决边界。*

```mermaid
flowchart LR
    classDef agent fill:#e3f2fd,stroke:#1565c0,stroke-width:2px,color:#0d47a1
    classDef activity fill:#fff3e0,stroke:#ef6c00,stroke-width:2px,color:#e65100
    classDef entity fill:#e8f5e9,stroke:#2e7d32,stroke-width:1.5px,color:#1b5e20
    classDef plan fill:#f3e5f5,stroke:#6a1b9a,stroke-width:1.5px,color:#4a148c

    %% 0. 责任主体与委托链
    AgentUser{{"用户 / App"}}:::agent
    AgentGateway{{"平台网关"}}:::agent
    AgentWorkflow{{"工作流引擎"}}:::agent
    AgentMicroservice{{"微服务（宿主外壳）"}}:::agent
    AgentSdk{{"微服务 SDK"}}:::agent
    AgentSidecar{{"出站代理（Sidecar）"}}:::agent
    AgentExternal{{"license / 外部系统"}}:::agent
    AgentBaas{{"BaaS 入口"}}:::agent
    AgentDb{{"企业 DB"}}:::agent

    AgentWorkflow -- "代表行事" --> AgentUser
    AgentMicroservice -- "代表行事" --> AgentWorkflow
    AgentSdk -- "代表行事" --> AgentMicroservice

    %% 1. 公共主干：鉴权与换发代办令牌
    EntitySessionToken(["会话令牌 · 小时级"]):::entity
    PlanGateway[("平台访问规则")]:::plan
    ActGateway["1. 网关鉴权与上下文封装"]:::activity
    EntityContext(["授权上下文 · 收窄"]):::entity
    ActMint["2. 代用户换发令牌"]:::activity
    EntityDelegatedToken(["代办令牌 · 分钟级"]):::entity

    EntitySessionToken -- "归属于" --> AgentUser
    ActGateway -- "由…执行" --> AgentGateway
    ActGateway -- "使用" --> EntitySessionToken
    ActGateway -- "使用" --> PlanGateway
    EntityContext -- "生成自" --> ActGateway
    EntityContext -- "派生自" --> EntitySessionToken

    ActMint -- "由…执行" --> AgentWorkflow
    ActMint -- "使用" --> EntityContext
    EntityDelegatedToken -- "生成自" --> ActMint
    EntityDelegatedToken -- "派生自" --> EntityContext

    %% 上泳道：纯软件进程 -> 网络层拦截 -> license / 外部系统（无云端令牌）
    EntityWorkDir(["隔离工作目录"]):::entity
    ActSpawn["3a. 隔离拉起软件进程"]:::activity
    EntityToolProcess(["纯软件进程 · Abaqus/COMSOL"]):::entity
    EntityExternalCred(["托管凭据 / 任务审计上下文"]):::entity
    ActEgressExternal["4a. 网络层拦截与记账"]:::activity
    EntityExternalReq(["外部 / license 请求"]):::entity
    ActExternal["6. 配额租还 / 外部处理"]:::activity
    EntityExternalRes(["配额回执 / 外部响应"]):::entity

    ActSpawn -- "由…执行" --> AgentMicroservice
    ActSpawn -- "使用（不传令牌）" --> EntityWorkDir
    EntityToolProcess -- "生成自" --> ActSpawn

    ActEgressExternal -- "由…执行" --> AgentSidecar
    EntityToolProcess -. "OS 原始出网（SDK 无感）" .-> ActEgressExternal
    ActEgressExternal -- "使用" --> EntityExternalCred
    EntityExternalReq -- "生成自" --> ActEgressExternal

    ActExternal -- "由…执行" --> AgentExternal
    ActExternal -- "使用" --> EntityExternalReq
    EntityExternalRes -- "生成自" --> ActExternal

    %% 下泳道：宿主 SDK -> 云端与数据请求 -> BaaS 与 DB 裁决
    ActAssemble["3b. 宿主组装数据请求"]:::activity
    EntityCloudReq(["云端出站报文 · 含代办令牌"]):::entity

    ActAssemble -- "由…执行" --> AgentSdk
    ActAssemble -- "使用（令牌不出宿主）" --> EntityDelegatedToken
    EntityCloudReq -- "生成自" --> ActAssemble
    EntityCloudReq -- "派生自" --> EntityDelegatedToken

    %% 下泳道分支 A：用户身份出口 -> BaaS 裁决
    ActPass["4b. 白名单与透传放行"]:::activity
    EntityOboReq(["OBO 请求 · 令牌原样"]):::entity
    CollectionBaas[("BaaS 权限元组")]:::plan
    ActBaas["5a. BaaS 实时关系裁决"]:::activity
    EntityBaasData(["BaaS 业务数据"]):::entity

    ActPass -- "由…执行" --> AgentSidecar
    ActPass -- "使用" --> EntityCloudReq
    EntityOboReq -- "生成自" --> ActPass
    EntityOboReq -- "派生自" --> EntityCloudReq

    ActBaas -- "由…执行" --> AgentBaas
    ActBaas -- "使用" --> EntityOboReq
    ActBaas -- "使用" --> CollectionBaas
    EntityBaasData -- "生成自" --> ActBaas

    %% 下泳道分支 B：平台凭据出口 -> DB 行级裁决
    EntityDbCred(["托管 DB 凭据"]):::entity
    ActEgressDb["4c. 白名单与 DB 凭据代填"]:::activity
    EntityDbReq(["DB 请求 · 代填凭据+用户上下文"]):::entity
    PlanDb[("DB 行级规则")]:::plan
    ActDb["5b. DB 行级裁决"]:::activity
    EntityDbData(["行级过滤后数据"]):::entity

    ActEgressDb -- "由…执行" --> AgentSidecar
    ActEgressDb -- "使用" --> EntityCloudReq
    ActEgressDb -- "使用" --> EntityDbCred
    EntityDbReq -- "生成自" --> ActEgressDb
    EntityDbReq -- "派生自" --> EntityCloudReq

    ActDb -- "由…执行" --> AgentDb
    ActDb -- "使用" --> EntityDbReq
    ActDb -- "使用" --> PlanDb
    EntityDbData -- "生成自" --> ActDb
```

**读图约定**（基于 W3C PROV-O 溯源模型）：

* **图形元素**：六边形 = 责任主体（Agent）；矩形 = 处理动作（Activity）；圆角框 = 数据与凭据（Entity）；圆柱 = 静态规则与权限元组集合（Plan / Collection）。
* **连线语义**：实线为标准溯源关系（`代表行事`、`由…执行`、`使用`、`生成自`、`派生自`）；虚线为进程物理出网注记。

**设计边界**（细节见 `Modules/auth`）：

* **软件进程令牌零注入**：代办令牌仅驻留宿主（微服务 / SDK）内存，不落盘、不进子进程环境；签名冻结、私钥不出控制面。商业求解器常加载用户子程序（如 UMAT），零注入可彻底杜绝恶意代码读取令牌；所有 BaaS / DB 访问均由宿主代发（`3b`），进程自身出网（license 租还）由 Sidecar 拦截记账。
* **license 非权限裁决**：租还只判"余量够不够"，非"允不允许"。余量秒级波动不进令牌，故动作 `6` 无规则输入，不属裁决点。
* **默认拒绝（Fail-Closed）**：BaaS 或 DB 不可达时由资源端直接拒绝，无集中式权限校验单点；在跑作业凭已签发令牌与续期窗口自然收敛，可用性与安全性由此统一。
* **租户 = 组织，App 不是租户**：租户是 BaaS 权限域的归属主体——执行残留的信任边界（热偏好分桶 §4.1、软亲和边界 §6.3）与配额 / 熔断的归集单位；组织归属作为属性声明（ABAC）随 claims 冻结下发（机制见 [`Modules/auth`](Modules/auth/)），是作业请求「租户 / 隔离标注」（§4.1）的唯一来源。App 只是治理与账单归集标签，不参与安全域划分。

## 6. Function

Function 是面向单一业务职责的**最小可独立托管计算单元**，而非局限于代码里的纯内存函数或只算单一表达式的片段。此前它内化在工作流节点中随执行块调度与计量（见 §4.1）；本章将其升格为一等公民，通过微服务脚手架独立发布，并与轻量「后端」采用同一套承载机制——当配置为常驻热实例并将状态显式外置到数据面时，同样可承担轻量业务接口、聚合适配或工具服务。

### 6.1 为什么纳管与核心收益

* **核心前提（Agent 代码默认不可信）**：AI 辅助生成或快速迭代的函数缺乏充分人工审校，信任只来自过门（铁律 4），隔离与审计默认全套生效。
* **治理收口（防失控与重复造轮子）**：统一鉴权、代办令牌、出站代理与池化配额，避免函数各自管密钥、抢占求解器资源或沦为无人维护的“影子服务”。

| 维度 | 平台承担 | 开发者负责 |
| --- | --- | --- |
| **安全与审计** | 入口 PEP、代办令牌、出站代理白名单与凭据代填、全链路审计 | 不硬编码/接触长期密钥 |
| **运行与扩缩** | 沙箱隔离、热池预热与回收、按 QPS/延迟或亲和调度、SSE 流中继 | 保持函数无状态，状态显式放数据面 |
| **变更与契约** | 隔离试运行域、评审门冻结发布、统一治理挂钩 | 定义输入/输出 Schema 与核心业务逻辑 |

### 6.2 契约分层与双执行形态

共用**同一契约元模型与治理链**，但**执行接口按形态分化**，不强行让短平快函数凑求解器的重型阶段动词（`prepare / run / status / control / collect`）：

* **求解器微服务**：长时作业与文件流转，保留完整阶段化与启停/续算/回收控制接口。
* **Function / 轻量后端**：精简为统一 `invoke`（同步响应或 SSE 流）+ 超时/取消，免去无意义的 `prepare` 与 `collect` 样板代码。

```mermaid
flowchart LR
    subgraph Task["任务型 (keepalive: activity)"]
        A1["App / 工作流"] --> A2["引擎实例化单活动"]
        A2 --> A3["Durable 状态机<br/>重试 / Checkpoint / 审计"]
    end

    subgraph Req["请求型 (keepalive: resident)"]
        R1["App / 调用方"] --> R2["网关 PEP 鉴权<br/>服务级路由"]
        R2 --> R3["常驻热实例池<br/>绕过引擎写放大"]
    end

    A3 --> G["统一治理出口<br/>daemon 出站代理 + 数据面"]
    R3 --> G

```

| 对比项 | 任务型（`keepalive: activity`） | 请求型（`keepalive: resident`） |
| --- | --- | --- |
| **入口与引擎** | 走工作流编排（§3.1.2）或 `POST /tools/<tool>/invoke`，经引擎实例化 | 网关 PEP 鉴权后直连热实例（仅服务级负载发现，不介入单机装箱） |
| **状态与持久化** | 全程 durable 状态机托管（重试、checkpoint 铁律 5、进度回写） | 绕过"引擎持久化写放大"；业务状态显式外置（BaaS / DB / S3 经出口代理） |
| **网络与扩缩** | 沿既有宿主/引擎通道运行 | 独立 Host Class（**快启直调池**）、固定子网、安全组白名单 + 双向 mTLS；按 QPS/延迟独立扩缩 |
| **典型场景** | 分钟级以上批处理、后处理、报表、长时 Agent 循环 | 快启直调、轻量后端、低延迟交互 |

### 6.3 闪现调度：三段分工与两条路径

闪现（亲和调度）按“意图发起 → 调配拍板 → 宿主落地”三段协作，消除跨节点/跨网络往返：

```mermaid
sequenceDiagram
    autonumber
    participant Caller as 意图发起方<br/>(工作流引擎 / 闭环调用 / 网关)
    participant Sched as 资源调配 / 亲和调度器
    participant Host as 目标宿主 agent / daemon

    Caller->>Sched: 声明亲和偏好 + 上下文 (仅提诉求，不越权选机)
    Sched->>Sched: 评估策略 + 宿主水位 (CPU/内存/scratch/锁) + 热池
    alt 满足亲和约束
        Sched->>Host: 下发落位指令
    else 资源紧张 / 不满足
        Sched->>Host: 触发降级 (同域 / 快启热池 / 排队退避)
    end
    Host-->>Caller: 拉起沙箱或复用热实例 + 挂载 scratch + 接入治理链

```
- **闪现到求解器宿主（本地耦合 / 高频优化）**：同机可装下或需毫秒级单轮迭代时，落求解器宿主，通过本地 `scratch`（宿主本地暂存目录）或同机共享状态交换场数据与收敛判据；段内状态自理，收敛或阶段落盘时回写对象存储与血缘。
- **闪现到工作流邻近节点（数据胶水）**：多场串联或汇聚时，就近承接格式转换、插值映射、残差汇总与分支判定，减少数据绕行。
- **软亲和部署（同组调用）**：同 App（或会话）内高频互调的一组 Function，可声明细粒度亲和键（如 `colocate_group` 或 `session_context`），在同租户与同安全域内争取同机就近运行；切勿把仅管治理与账单的归属标签（`app` / `domain`）当亲和键，以免将不同 QPS 量级的函数绑成同一扩缩单元（扩容连坐、缩容互拖）。亲和仅为软性调度优化而非同进程语义保证，调度满载时可降级拆散，调用方须保证幂等。
- **防死锁与机内护栏**：亲和性一律采用**软偏好 + 显式降级**（目标宿主满载或不可用时自动回退同域/热池或标准网络调用），不因凑同机而卡死或报错；同机共置与闪现均受宿主 CPU、内存与磁盘配额约束，不突破隔离边界。

### 6.4 流式输出（SSE）

默认走**事件中继**，存量或强交互用**直通式**兜底：

```mermaid
flowchart LR
    Fn["函数 (含 Activity)"] -->|"事件信封 {run_id, seq, kind, payload}"| Proxy["出站代理 (审计)"]
    Proxy --> MQ["消息总线 (MQ)"]
    MQ --> Relay["平台边缘 流中继"]
    Relay -->|"SSE + 断线按 seq 回放"| App["客户端 / App"]
    Relay -.->|"全断超宽限期 -> 引擎心跳通道下达"| Fn

```

* **事件中继（默认）**：
    * **解耦**：连接与作业生命周期分离，支持按 `seq` 回放重连、一 run 多端扇出，慢客户端不拖垮函数。
    * **中断传导**：全部订阅端断开并超过重连宽限窗口（如 5–10s）后，流中继触发引擎取消，经作业心跳响应通道下发（不可缓冲，见 §4.2 约束 2），中止函数内 Agent 循环。
    * **背压**：按订阅端有界缓冲，溢出即断开该端并标缺口，重连后凭 `seq` 续接。
* **直通式（兜底）**：常驻直调进程直接返回 `text/event-stream`，网关透传；客户端断开即关上游并取消请求，单实例并发流受 host agent 限额约束。

### 6.5 能力边界、规格参考与契约增量

* **不强行纳管边界**：快启直调热路径以“热实例 + 连接池复用 + 轻量读写”为前提，稳态承接**百至数千 QPS、几十毫秒级**受治理请求；`10⁴+ QPS` 或 `p99 < 10 ms` 的极端高 QPS / 超低延迟读服务仍走标准在线服务或缓存层。

| 类别 | 常见规格量级 | 典型架构特征 |
| --- | --- | --- |
| 常规业务读服务 | 几百 ~ 数千 QPS；`p99` 约 50–200 ms | 标准微服务 + 数据库/缓存，完整鉴权与业务校验 |
| 高 QPS 读服务 | `10⁴ ~ 10⁵` QPS 量级；`p99` 约 10–50 ms | 无状态水平扩容、连接池复用、读缓存（Redis/本地缓存）、精简中间件 |
| 超低延迟读服务 | `p99 < 5–10 ms`（热点内存/缓存路径甚至 `< 1–2 ms`） | 少跳数、避免跨网络串行 I/O、内存/缓存命中、旁路重治理链 |
| 极端高 QPS / 边缘吞吐 | `10⁵+` QPS（甚至百万级事件/包） | 网关/边缘直挡、批量聚合/异步落盘、去中心化或极薄无状态层 |

* **契约新增字段与隔离红线**：
    * `keepalive: activity | resident`（默认 `activity`）
    * `min_replicas`（`resident` 时必填）
    * **隔离红线**：`resident` 模式下默认强制 `vm`（microVM）或受限 `container`，**禁止**在无硬件级隔离的 `process` 形态下直接暴露常驻直调端口。

## 附录 A. 核心概念

全文共用的概念定义集中在这里，正文首次出现时可直接引用本附录。

| 概念                     | 说明                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| 模组 Module              | 仿真对象：几何 + 网格 + 材料 + 边界 + 工况，也是授权的天然边界                                                                        |
| 能力 Capability          | 面向使用者的能力类目；实现形态四种：**工具**（计算软件 × 微服务）/ **后端**（业务逻辑 × 微服务）/ **function**（业务函数 × 微服务）/ **工作流**（编排） |
| 工具 Tool                | 对外发布、可被调用的能力 API（平台对外产品单元）；单能力形态即计算软件的微服务（+ 契约 + 目录登记），另有工作流形态                                                                   |
| 计算软件 Software        | 承载能力的商业或自研软件，如 Maxwell、Fluent、Abaqus、脚本引擎；以计算为内核的二进制或库                                                              |
| 微服务                   | 微服务脚手架装入内容后的成品，构成工具的手段，不直接对外                                                                                    |
| 微服务脚手架               | 一切微服务的共同空壳：进程外壳 + 内嵌中间件 SDK + 统一生命周期接口；装计算软件 → 软件微服务，装 function → function 微服务，装业务逻辑 → 后端微服务；shim 为其内部按 runtime 适配执行后端的部件 |
| shim（适配垫片）           | 微服务脚手架内按 runtime 适配执行后端的部件                                                                                            |
| 微服务档位                 | 内联算子 / 轻量微服务 / 求解器微服务，共用同一份微服务契约                                                                               |
| 常驻直调                   | 函数 / 微服务的消费形态之一：`keepalive: resident`，网关 PEP 直路热实例、不经引擎实例化，治理链不变（见 §6.2） |
| 快启直调池                 | 常驻直调的独立 Host Class：托管 VPC 内、入向仅网关白名单 + mTLS、出站治理由 daemon 出站代理照装（见 §6.2） |
| 流中继                     | 平台边缘薄组件：订阅消息总线的运行事件向 App 推 SSE，断线回放 / 多端扇出 / 订阅端全断开即触发引擎取消（见 §6.4） |
| 闪现调度                   | 函数的亲和落位调度机制：意图方声明亲和偏好 → 资源调配评估拍板 → 宿主落地（软偏好 + 显式降级防死锁）；执行面复用内联算子 / 同机段 / 热实例既有语义（见 §6.3） |
| 租户 Tenant                | 组织（BaaS 权限域的归属主体）：执行残留的信任边界与配额 / 熔断归集单位；组织归属作为属性声明（ABAC）随 claims 冻结下发，是作业请求「租户 / 隔离标注」的唯一来源（见 §5）；App 是治理 / 账单归集标签，不是租户 |
| 执行后端                   | 计算软件二进制的运行处：`cloud_host`（云主机含裸金属）/ `on_prem_host`（本地主机）/ `external`（外部系统：私有 HPC 集群、兄弟分布式服务），由微服务契约 `runtime` 声明 |
| 主机 Host                | 承载一个或多个计算软件的常驻执行机（EC2 / Windows）；安装基线（画像）不可变、资源规格档位可由平台经云 API 换档，按主机计量                                                  |
| Host Profile（主机画像）     | OS + 已装计算软件（software@version）+ license 绑定 + 端口与目录 + install / runtime 策略 + 隔离形态（**安装基线**，不含资源规格）。Host Class 指相同画像的主机组（附录 B）；资源规格见「规格档位」 |
| 规格档位 Host Tier         | 主机的 CPU / 内存 / GPU 规格档：平台经云 API 停机变配（保留 EBS 与固定 ENI / 弹性 IP），换档先排空、过冒烟与 license 重检；packing 资源账本按实时档位记账（见 [`Modules/capacity`](Modules/capacity/)） |
| 黄金镜像 Golden Image（AMI） | 一次构建的标准机模板，包含 OS、依赖、计算软件、License 客户端与 host agent，主机由它克隆而来；版本化管理，不烤入密钥与绑定                             |
| 供应配方 Supply Recipe     | 运维侧的版本化安装配方，含 installer、静默参数、依赖、后检与 license 步骤；不进运行时，也不进契约                                         |
| BaaS                   | Backend as a Service                                                        |
| Sidecar                | 挂在微服务与 Worker 旁的组合式运行时（宿主 daemon，三角色：Worker / host agent / 出站代理），构成见 §4.2                                                              |
| 出站代理                 | 宿主 daemon 三角色之一：宿主的唯一出网口，统一做 egress 白名单、凭据托管代填、任务审计上下文记账；由现成轻量网关（Traefik/Caddy）+ 自研策略执行部分构成；只验真 / 注入 / 托管，**不裁决**（见 §5） |
| Artifact / Lineage     | 产物与产物血缘：模组 + 参数 + 软件版本 → 结果的派生链                                                                                        |
| PDP                    | Policy Decision Point                                                                            |
| 磐石                     | 内部数据与算力底座的代号                                                                                                    |
| HIS                    | 云厂商商标                                                                                      |
| MaaS                   | Model as a Service                                                                             |
| IDaaS（IdP）             | Identity as a Service                                                                  |
| PLM                    | Product Lifecycle Management                                                                   |
| HPC                    | High Performance Computing                                   |

## 附录 B. 供应流水线

供应回答"计算软件怎么装上机器、机器怎么进池"；它与容量管理的分工是：**镜像、安装与 license 绑定的供应在外部，登记、管控与弹性伸缩的容量编排在平台**（正式架构图见 [`docs/supply-pipeline.md`](supply-pipeline.md)）。

工程化链路：供应配方 → 黄金镜像（AMI）→ Launch Template → 平台容量管理调云 API 启停与扩缩 → 主机池 → 首启绑定 → host agent 注册。

要点：

- 黄金镜像、安装与 license 绑定在外部，平台不安装也不绑 license；平台负责维护主机池与 `ready / drift`，并按负载信号、配额与 license 余量调云 API 启停扩缩（扩缩机制见 §4.1）。
- 主机状态机 `ready / drift / unavailable` 由容量管理自持、不进口录（调度从容量管理读就绪视图）：daemon 持续上报登记、心跳与漂移，漂移即重建。
- 黄金镜像按 Host Profile 构建，推荐基础镜像加软件层的做法，避免巨型镜像、避免升级粒度变粗；镜像不烤入密钥、license 绑定与业务数据，版本化且可回滚。
- host agent 负责注册、心跳与收敛；安装与升级走审批门，平台只做记录与审计；平台不持有主机 root 凭据。
- License：License Server 型可中央化与弹性伸缩；node-locked 型依靠固定 ENI / 弹性 IP 加首启绑定或 re-host；无法自动化时由人工兜底。平台只做池化、余量校验与排队。

**主机画像（Host Profile）**：一台主机"装了什么"的清单 = OS + 已装计算软件（software@version）+ license 源 + 端口与目录 + install / runtime 策略 + 隔离形态——即**安装基线**，绑定 AMI、不可变；资源规格（CPU / 内存 / GPU）不随画像，拆为**规格档位**、可由平台换档（见 [`Modules/capacity`](Modules/capacity/)）。Host Class 是相同安装基线的主机组，档位是组内主机的可变属性。**供应配方**则是运维侧版本化的安装说明书（安装包、静默参数、依赖、装后检查、license 绑定步骤）：配方是"源"，画像是它在平台的运行时表达；配方不进运行时、不进契约。

一台主机可以装多个计算软件，关键是把**安装共存与运行并发分开看**：

| 维度   | 取值                             | 依据                              |
| ---- | ------------------------------ | ------------------------------- |
| 安装共存 | `shared` / `exclusive`         | 依赖冲突、租户隔离、license 绑定            |
| 运行并发 | `concurrent` / `exclusive`     | CPU、内存、GPU、IO、license token、稳定性 |
| 隔离形态 | `process` / `container` / `vm` | 可容器化程度（展开见附录 C）                          |

重型计算软件在依赖不冲突时也可以同机安装，运行时默认 `exclusive`（一次一个作业）；只有在依赖冲突、多租户或 node-locked 时才设为 `install: exclusive`；可以容器化的则用 requests / limits 允许 `concurrent`。`install: shared` 只表示可以安装在同一台机器上，不代表可以并发运行。

**端到端：首版镜像 → 计算软件登记 → 微服务发布 → 扩缩**：

```mermaid
sequenceDiagram
    participant Ops as 运维
    participant Cloud as EC2 / Image Builder / AMI
    participant Daemon as 宿主 daemon
    participant Catalog as 能力目录
    participant Dev as 内部开发者
    participant Agent as 平台 Agent
    participant Review as 审批门
    participant Cap as 容量管理
    participant Wf as 工作流引擎 / 调度
    participant Svc as 微服务 / 求解器

    Note over Ops,Svc: ① 供应：首版镜像（可手工，之后沉淀为配方）
    Ops->>Cloud: 模板机安装计算软件 / 配防火墙 / 绑 license / 装 host agent
    Ops->>Cloud: 制作并版本化黄金镜像（AMI v1）

    Note over Ops,Catalog: ② 计算软件登记（软件视图）
    Ops->>Catalog: 登记计算软件契约（docs URI + 内部登记）
    Ops->>Cloud: 从 AMI 启动主机（主机池）
    Cloud->>Daemon: 启动主机 · 注入宿主 daemon
    Daemon->>Catalog: 注册主机 / 软件版本 / license / ready
    Catalog-->>Dev: 软件视图出现「计算软件：手册」

    Note over Dev,Review: ③ 微服务发布（微服务视图）
    Dev->>Agent: 为该计算软件发布微服务（+ 业务诉求）
    Agent->>Catalog: 读取计算软件契约 / 多模态手册
    Agent->>Review: 提案：微服务契约 + API + 测试集 + 桩
    Review->>Review: 校验（测试集 / 桩 / schema）+ 评审
    Review->>Catalog: 发布微服务（冻结契约）
    Catalog-->>Dev: 微服务视图出现该微服务

    Note over Dev,Svc: ④ 弹性扩缩 + 调度
    Dev->>Wf: 提交运行 / 工作流
    Wf->>Cap: 负载信号（排队量 / 装不下）
    Cap->>Cloud: 调云 API 从 AMI 扩缩主机（台数 × 档位，受 license 约束）
    Cloud->>Daemon: 新主机启动 · 注入 daemon
    Daemon->>Cap: 注册 / ready / drift
    Wf->>Svc: 按选机结果投递专属队列，daemon 出向拉取到 ready 主机
    Svc->>Svc: prepare / run / status / collect
    Svc-->>Catalog: 状态 / Artifact / Lineage
```

需要分清两件事：能力目录的两个视图——软件视图（计算软件加手册）与微服务视图（微服务契约）；主机就绪状态归容量管理自持、不进口录。计算软件登记不等于微服务发布。

**按需起机与激活**：部署或运行时发现没有 `ready` 主机，容量管理调云 API 从黄金镜像起机、注入 daemon、注册就绪后照常选机（对应 L2 图「容量管理 → 云主机与镜像 → 主机池」这条链）。装计算软件实例有两种方式，推荐 A：

| 方式        | 怎么装                               | 特点      |
| --------- | --------------------------------- | ------- |
| A. 黄金镜像预装 | 计算软件随 AMI 装好，起机即装完                  | 快且一致，推荐 |
| B. 按需安装   | 基础镜像起机后，host agent 按供应配方装计算软件实例，需审批 | 灵活，首次慢  |


## 附录 C. 隔离形态：process / container / vm

Host Profile 的「隔离形态」字段声明微服务（shim）进程与宿主 daemon 之间的隔离边界。它与主机类型（云主机 / 裸金属）正交：任何主机均可按计算软件声明选择任一形态。三种形态共享同一骨架——shim 出网唯一路径为 daemon 出站代理（§4.2 约束 4）——差异在隔离边界的覆盖范围与残余风险。

| 形态          | 隔离机制                                                       | 防护范围                          | 残余风险                              |
| ----------- | ---------------------------------------------------------- | ----------------------------- | --------------------------------- |
| `process`   | OS 进程隔离原语：shim 运行于独立网络命名空间与 cgroup（Windows 为 Job Object） | 进程间越界与资源耗尽；命名空间外无网络可达路径      | 同机 root / 管理员可穿透命名空间，归端点安全管控（§5） |
| `container` | 容器运行时：网络、文件系统、进程、设备视图全隔离，与宿主共享内核                    | 在 process 之上增加文件系统与设备隔离 | 与宿主共享内核，内核漏洞可成突破面                 |
| `vm`        | 硬件虚拟化：独占虚拟机，内核独立；microVM（Firecracker / Kata）为同档更轻实现  | 内核级隔离，独立 Guest OS             | 边界只剩 hypervisor 本身                 |

选型依据是计算软件的可容器化程度与租户隔离要求：默认可容器化的计算软件用 `container`；无法容器化的商业软件（GUI、license 绑定机器标识）按资源效率选 `process`（同机多软件）或按隔离强度选 `vm`（独占主机）；不可信代码与强多租户场景固定 `vm`。

## 附录 D. 数字团队模型落地映射

> 总纲见 `docs/Digital-Workforce-Model.md`（名册 5 职 / 门禁 / 直通 / 配额）。本附录是信息架构层的施工清单，随实现演进。

### D.1 名册 ↔ 实现

总纲名册 5 职：`Intake`（默认入口；从外部渠道挖掘需求；连续失败时产出排查材料）、`Dev`（开发）、`Test`（测试）、`Review`（代码质量检查，只输出扫描结果，不替人做通过与否的判断）、`Delivery`（CICD）。现有 mock 6 人名册收敛为 5 职：shim/workflow 两实例合并入 Dev 职（领域分工属实例池化细节，落地时保留两 handle 或合一均可）。

### D.2 视图映射

| 视图                     | 模型角色                                          |
| ---------------------- | --------------------------------------------- |
| 数字员工 Hub（Workbench）    | 对话与执行现场；Intake 默认承接；@mention 直通按权力映射校验     |
| My Issues              | 需求线（真实代码仓 issue，`cae/business-apps#N`），七态状态机；评论流与仓侧双向同步（仓未提供服务则先 mock） |
| Inbox · 决策点            | 四件只有人能做的事：G1 待签 / G2 待批 / 终止 / 解除阻塞（核心任务）  |
| Review Gate → **门禁看板** | G1/G2 队列（◇）+ 检查项执行记录（▸）+ 检查项册 tab + 连续失败的排查材料 |
| ServiceLifecycle（代码检视） | G2 批准现场：发布包 · 版本 · 回滚方案                       |
| Documents              | 规格/手册/API 文档                                  |
| Ops                    | 容量/配额监控（80% 预警）、度量三项面板                        |

### D.3 数据实体

```
DigitalTask    + github{repo,number,url,state}（追溯链） · 七态 · 配额 · 轮次计数 · 分级（轻量/核心）
AgentSession   + issueRef · 配额用量（workedSeconds/token） · 冻结态
CheckItem      id · 触发条件 · 判定方式 · 违反时的动作 · 来源
三类记录       需求单（澄清/变更，挂已有需求线）/ 缺陷单 / 介入记录（含 baseVersion）；候选材料不是记录，是 Inbox 需求线索条目（转化才生成 Issue）
消息类型       介入消息带类型徽章（纠错/改判），agent 响应消息引用该记录
```

## 附录 E. 视图整改：Inbox / Chat / Issue（IA 施工方案）

> 已迁移至独立文档 `docs/IA-Design.md`（信息架构设计：三层定位 / 数据模型 / 直通校验 / Inbox 五分类 / 单据生成路径 / 施工顺序 / 待拍板点），本节仅保留指针，不再维护内容。
