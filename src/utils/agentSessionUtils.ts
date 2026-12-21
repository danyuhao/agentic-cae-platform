import { TaskCategory } from '../types';

// ------------------------------------------------------------------
// Linear Workbench 会话模型（§12.6 复刻）
// 会话 = 多轮消息（user / agent / event），agent 消息可带
// Worked 步骤块与折叠代码块；会话有 working/done 状态。
// ------------------------------------------------------------------

export interface SessionCodeBlock {
  language: string;
  code: string;
}

export interface SessionWorkedBlock {
  seconds: number;
  steps: string[];
}

export type SessionEventKind = 'created' | 'navigated' | 'delivered';

export interface SessionMessage {
  id: string;
  role: 'user' | 'agent' | 'event';
  authorName: string;
  text: string;
  codeBlock?: SessionCodeBlock;
  worked?: SessionWorkedBlock;
  eventKind?: SessionEventKind;
  createdTaskCode?: string;
  createdTaskId?: string;
  /** 直通介入徽章（IA-Design §4：介入消息带类型 + baseVersion 乐观锁） */
  intervention?: SessionInterventionBadge;
  timestampLabel: string;
  fullTimestamp: string;
}

/** 直通介入类型徽章：纠错（correction）/ 改判（override）+ baseVersion */
export interface SessionInterventionBadge {
  kind: 'correction' | 'override';
  baseVersion: string;
}

export interface AgentSession {
  id: string;
  issueCode: string;
  title: string;
  category: string;
  status: 'working' | 'done';
  delegatedTo: string;
  agentId: string;
  ageLabel: string;
  messages: SessionMessage[];
}

// ------------------------------------------------------------------
// 纯函数 helpers
// ------------------------------------------------------------------

/** Linear 实测格式：'Worked for 13 seconds' / 'Worked for 8 minutes'（floor 取整） */
export function formatWorkedLabel(seconds: number): string {
  if (seconds < 60) {
    return `Worked for ${seconds} second${seconds === 1 ? '' : 's'}`;
  }
  const minutes = Math.floor(seconds / 60);
  return `Worked for ${minutes} minute${minutes === 1 ? '' : 's'}`;
}

export function countCodeLines(code: string): number {
  return code.replace(/\n$/, '').split('\n').length;
}

/** Linear 时间戳 aria-label 实测格式：'Thu Dec 10, 2026, 11:13:22' */
export function formatFullTimestamp(date: Date): string {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${weekdays[date.getDay()]} ${months[date.getMonth()]} ${date.getDate()}, ` +
    `${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** 构造一条用户消息（本地 echo） */
export function appendUserMessage(text: string): SessionMessage {
  return {
    id: `msg-u-${Date.now().toString(36)}`,
    role: 'user',
    authorName: '余浩',
    text,
    timestampLabel: 'just now',
    fullTimestamp: formatFullTimestamp(new Date())
  };
}

/**
 * 直通校验表（IA-Design §4：@handle 直通按权力映射校验）。
 * Review 只读检视、禁直通派活 → 降级为 Intake 转派；其余成员允许直通。
 */
export interface InterventionRouteCheck {
  allowed: boolean;
  /** 不允许时的降级说明（直通将降级为 Intake 转派） */
  degradeReason?: string;
}

export function validateInterventionRoute(agentId: string): InterventionRouteCheck {
  if (agentId === 'agent-review-gate') {
    return {
      allowed: false,
      degradeReason: 'Review 只查代码质量（只读），直通将降级为 Intake 转派检视请求'
    };
  }
  return { allowed: true };
}

/**
 * 构造带介入徽章的用户消息（IA-Design §4：介入消息带类型徽章 + baseVersion 乐观锁）。
 * 介入类型由内容前缀约定：「纠错：」= correction，「改判：」= override。
 */
export function appendInterventionMessage(
  text: string,
  baseVersion: string
): SessionMessage | null {
  const kind = text.startsWith('纠错：') ? 'correction' : text.startsWith('改判：') ? 'override' : null;
  if (!kind) return null;
  return {
    ...appendUserMessage(text),
    intervention: { kind, baseVersion }
  };
}

/**
 * Branch chat from here：从指定 agent 消息处分叉出新会话
 * （消息复制到该消息为止，标题加「分支 · 」前缀，插入源会话之后）。
 */
export function branchSession(
  sessions: AgentSession[],
  sessionId: string,
  messageId: string
): { sessions: AgentSession[]; branchedId: string | null } {
  const idx = sessions.findIndex(s => s.id === sessionId);
  if (idx === -1) return { sessions, branchedId: null };
  const source = sessions[idx];
  const msgIdx = source.messages.findIndex(m => m.id === messageId);
  if (msgIdx === -1) return { sessions, branchedId: null };

  const branchedId = `${source.id}-br-${Date.now().toString(36)}`;
  const branch: AgentSession = {
    ...source,
    id: branchedId,
    title: `分支 · ${source.title.replace(/^分支 · /, '')}`,
    ageLabel: 'just now',
    messages: source.messages
      .slice(0, msgIdx + 1)
      .map(m => ({ ...m, id: `${m.id}-br` }))
  };
  const next = [...sessions];
  next.splice(idx + 1, 0, branch);
  return { sessions: next, branchedId };
}

// ------------------------------------------------------------------
// 路由与回复（@提及模型，12-10 用户拍板）
// Hub 聊天窗 = 人类员工对平台提需求/实践 idea 的默认入口：
//   ① 文本中 @handle（如 '@test-runner 帮我跑回归'）→ 指定成员
//   ② 无 @ → 默认需求数字员工 Intake 承接（用户不做选择题）
// 不做固化的选择列表——不同 workspace 的角色名册未来可能不同，
// @提及从文本解析，天然兼容任意名册。
// ------------------------------------------------------------------

export interface AgentMentionMatch {
  agentId: string;
  agentName: string;
  handle: string;
}

export interface MentionDraftState {
  /** '@' 在文本中的索引 */
  start: number;
  /** 光标位置（token 末尾） */
  end: number;
  /** '@' 后已输入的 token 文本 */
  query: string;
}

/** 检测光标前是否处于 @ 输入态：'@' 须在行首或空白后，token 只允许 [a-z0-9-] */
export function detectMentionDraft(text: string, caret: number): MentionDraftState | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf('@');
  if (at === -1) return null;
  // '@' 前必须是行首或空白字符（避免把 email 误判为 mention）
  if (at > 0 && !/\s/.test(before[at - 1])) return null;
  const token = before.slice(at + 1);
  if (/^[a-z0-9-]*$/i.test(token)) {
    return { start: at, end: caret, query: token };
  }
  return null;
}

/** mention 补全候选过滤：handle 前缀 / 名称包含（大小写不敏感），空 query 返回全部 */
export function filterMentionCandidates<T extends { name: string; handle: string }>(
  query: string,
  employees: T[]
): T[] {
  if (!query) return employees;
  const q = query.toLowerCase();
  return employees.filter(e => {
    const handleToken = e.handle.replace(/^@/, '').toLowerCase();
    const nameToken = e.name.toLowerCase();
    return (
      handleToken.startsWith(q) ||
      nameToken.includes(q) ||
      nameToken.replace(/-/g, '').includes(q.replace(/-/g, ''))
    );
  });
}

/** 把当前 @ 草稿替换为完整 handle（含尾随空格），返回新文本与光标位置 */
export function insertMentionHandle(
  text: string,
  draft: MentionDraftState,
  handle: string
): { text: string; caret: number } {
  const inserted = `${handle} `;
  return {
    text: text.slice(0, draft.start) + inserted + text.slice(draft.end),
    caret: draft.start + inserted.length
  };
}

/** 从文本解析 @提及，匹配数字员工 handle 或名称（大小写不敏感） */
export function parseAgentMention(
  text: string,
  employees: Array<{ id: string; name: string; handle: string }>
): AgentMentionMatch | null {
  const mentionRe = /@([a-z0-9-]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = mentionRe.exec(text)) !== null) {
    const token = m[1].toLowerCase();
    const hit = employees.find(e => {
      const handleToken = e.handle.replace(/^@/, '').toLowerCase();
      const nameToken = e.name.toLowerCase().replace(/-/g, '');
      return handleToken === token || nameToken === token.replace(/-/g, '');
    });
    if (hit) {
      return { agentId: hit.id, agentName: hit.name, handle: hit.handle };
    }
  }
  return null;
}

export function categoryForAgent(agentId: string): TaskCategory {
  switch (agentId) {
    case 'agent-workflow-arch':
      return 'workflow_edit';
    case 'agent-test-runner':
      return 'simulation_run';
    case 'agent-delivery':
      return 'infra_ops';
    default:
      return 'service_edit';
  }
}

/** 解析最终路由：@提及优先，否则默认需求数字员工 Intake */
export function resolveAgentRoute(
  prompt: string,
  employees: Array<{ id: string; name: string; handle: string }>
): {
  agentId: string;
  agentName: string;
  category: TaskCategory;
  mentioned: boolean;
} {
  const mention = parseAgentMention(prompt, employees);
  if (mention) {
    return {
      agentId: mention.agentId,
      agentName: mention.agentName,
      category: categoryForAgent(mention.agentId),
      mentioned: true
    };
  }
  return {
    agentId: 'agent-intake',
    agentName: 'Intake-Agent',
    category: 'service_edit',
    mentioned: false
  };
}

export function buildAgentReplyText(params: {
  agentName: string;
  workspaceName: string;
  gitRepo: string;
  dbSchema: string;
  taskCode: string;
  prompt: string;
}): string {
  const { agentName, workspaceName, gitRepo, dbSchema, taskCode, prompt } = params;
  if (agentName === 'Intake-Agent') {
    return `已建档需求分析任务 ${taskCode}。正在检索工作空间「${workspaceName}」的历史算例与工具手册上下文，先补全验收口径并给出拆分建议；你确认后我会移交开发数字员工开工。`;
  }
  if (agentName === 'Workflow-Agent') {
    return `已建立任务 ${taskCode}。正在基于当前空间数据库 schema (${dbSchema}) 校验输入模组与边界参数，生成多物理场耦合 DAG 拓扑并推送至「工作流编排与调测」画布。`;
  }
  if (agentName === 'Test-Agent') {
    return `已派发验证任务 ${taskCode}：「${prompt}」。先在业务仓补齐自动化测试用例，再通过算力 API 发起冒烟/回归校验（调度器代码由人类维护），收敛趋势与验证报告将实时同步到 My Issues。`;
  }
  if (agentName === 'Review-Agent') {
    return `已登记检视任务 ${taskCode}。正在拉取业务仓 (${gitRepo}) 的 PR Diff 做静态检视与 6-Hook 契约合规检查，门禁意见将出具在 Reviews——合并与发布由人类裁决。`;
  }
  if (agentName === 'Delivery-Agent') {
    return `已建立交付任务 ${taskCode}。正在校验产物与空间数据库 schema (${dbSchema}) 的一致性，登记到注册中心业务区并封印血缘归档；平台服务生命周期由人类主导。`;
  }
  // 默认：Shim-Agent（微服务开发）
  return `已接收指令并建档为 ${taskCode}。正在连接工作空间「${workspaceName}」关联业务仓 (${gitRepo})，按工具手册生成 6-Hook 契约并向业务仓提交 PR，稍后可在 Reviews 中检视 Diff。`;
}

// ------------------------------------------------------------------
// 初始 mock 会话（§12.6：复刻 Linear Workbench CUT-8 会话范式，
// 归属按 SDLC 名册落到 Shim/Test-Agent）
// ------------------------------------------------------------------

const GAUSSIAN_DEMO_CODE = `import numpy as np

W = H = 96
OPACITY = 0.9

def gaussian(center, scale):
    """手工定义一个 3D 高斯：中心 + 三轴尺度。"""
    return {"center": np.array(center), "scale": np.array(scale)}

def to_camera(gaussian, camera):
    """把中心与协方差变换到相机坐标系。"""
    center_cam = camera["R"] @ (gaussian["center"] - camera["pos"])
    cov_cam = camera["R"] @ np.diag(gaussian["scale"] ** 2) @ camera["R"].T
    return center_cam, cov_cam

def project_2d(center_cam, cov_cam, camera):
    """用中心处透视投影的雅可比矩阵得到屏幕协方差。"""
    J = perspective_jacobian(center_cam, camera)
    return J @ cov_cam @ J.T  # Σ₂ᴅ = J @ Σ_cam @ J.T

def splat(gaussian, color, camera, img):
    center_cam, cov_cam = to_camera(gaussian, camera)
    cov2d = project_2d(center_cam, cov_cam, camera)
    weight = gaussian_weight_grid(cov2d, center_cam[:2], W, H)
    alpha = OPACITY * weight
    img[:] = alpha[..., None] * color + (1 - alpha[..., None]) * img

def render(gaussians, colors, camera):
    """约定相机前方 z > 0，按中心深度从远到近逐层合成。"""
    depths = [to_camera(g, camera)[0][2] for g in gaussians]
    order = np.argsort(depths)[::-1]
    img = np.zeros((H, W, 3))
    for i in order:
        splat(gaussians[i], colors[i], camera, img)
    return img, np.array(depths)

left, left_z, left_rgb = render(gaussians, colors, camera_left)
right, right_z, right_rgb = render(gaussians, colors, camera_right)

assert left_z[0] < left_z[1] and right_z[0] > right_z[1], "深度顺序没有反转"
assert left_rgb[mid].r > left_rgb[mid].b, "左视角的重叠区应该偏红"
assert right_rgb[mid].r < right_rgb[mid].b, "右视角的重叠区应该偏蓝"

save_ppm("left.ppm", left)
save_ppm("right.ppm", right)
print("验收通过：左视角重叠区偏红，右视角重叠区偏蓝。")`;

const SHIM_CONTRACT_CODE = `from shim_contract import HookRegistry, SolverSpec

spec = SolverSpec.from_manual("OpenFOAM v2312", section="thermo-boundary")
registry = HookRegistry(spec)

@registry.hook("parse_input")
def parse_input(case_dir: str) -> dict:
    """Hook 1：解析算例输入，输出统一边界描述。"""
    ...

@registry.hook("mesh_validate")
def mesh_validate(mesh_path: str) -> list[str]:
    """Hook 2：沙箱内校验网格拓扑与质量。"""
    ...

@registry.hook("boundary_map")
def boundary_map(boundaries: dict) -> dict:
    """Hook 3：手册边界条件 → 求解器 patch 映射。"""
    ...

@registry.hook("solve_invoke")
def solve_invoke(target: str, args: list[str]) -> int:
    """Hook 4：容器内拉起求解器进程。"""
    ...

@registry.hook("residual_watch")
def residual_watch(log_path: str) -> dict:
    """Hook 5：残差曲线采样与收敛判定。"""
    ...

@registry.hook("artifact_emit")
def artifact_emit(results_dir: str) -> dict:
    """Hook 6：产物登记到磐石 BaaS。"""
    ...`;

export function createInitialSessions(): AgentSession[] {
  return [
    {
      id: 'session-gaussian',
      issueCode: 'CAE-208',
      title: 'NumPy 高斯透视投影与深度合成实验',
      category: '3D 高斯泼溅研究方向',
      status: 'working',
      delegatedTo: 'Shim-Agent',
      agentId: 'agent-shim-builder',
      ageLabel: '3h',
      messages: [
        {
          id: 'ga-m1',
          role: 'user',
          authorName: '余浩',
          text: '用 NumPy 渲染几个手工定义的高斯，从圆形斑点做到椭圆投影和深度合成。第一个验收目标：两个不同颜色的高斯互相重叠，转动相机后，前后遮挡随视角正确变化。我需要把它当成独立的小实验，不等光线追踪的反射和抗锯齿做完。能解释「画面为什么长这样」之后，再去研究「这些高斯是怎么学出来的」。',
          timestampLabel: '11:11',
          fullTimestamp: 'Thu Dec 10, 2026, 11:11:03'
        },
        {
          id: 'ga-m2',
          role: 'agent',
          authorName: 'Shim-Agent',
          text: '我会把第一版做成独立的 NumPy 脚本：手写两个 3D 高斯，输出两张对照图，不依赖光线追踪、反射或抗锯齿。验收不只是「两个斑点重叠」，而是相机转到另一侧后，重叠区从偏红变成偏蓝。\n\n先画圆形斑点。在像素网格上用 `np.exp` 计算高斯权重，令 `alpha = opacity * weight`。先看清楚为什么中心最实、边缘逐渐透明。\n\n再做椭圆投影。给每个 3D 高斯三个不同的轴向尺度。把中心和协方差变换到相机坐标，再用透视投影在中心处的雅可比矩阵得到屏幕协方差 `Σ₂ᴅ = J @ Σ_cam @ J.T`。用 `Σ₂ᴅ` 的逆计算像素权重；它的特征向量决定椭圆朝向，特征值决定长短轴。\n\n最后做深度合成。约定相机前方为 `z > 0`，每帧重新按中心的相机空间 z 从远到近排序，再逐层做 `rgb = alpha * color + (1 - alpha) * rgb`。前层会削弱后层的贡献，所以交换顺序就会改变重叠区的颜色，而不是得到同一块紫色。\n\n验收场景：把红、蓝中心放在 `(-0.25, 0, 0)` `(0.25, 0, 0)`，相机分别放在 `(-3, 0, 4)` `(3, 0, 4)`，都看向原点。让斑点宽到两张图都有明显重叠。脚本除了存图，再断言两帧的深度顺序相反，并在各自投影中心的中点取样：第一帧红通道大于蓝通道，第二帧反过来。\n\n这里验证的是按高斯中心深度排序的近似，不是两个 3D 高斯互相穿插时逐像素精确的遮挡。先把椭圆形状和重叠颜色都解释清楚，再研究中心、尺度、旋转、颜色和不透明度是怎么学出来的。',
          timestampLabel: '11:12',
          fullTimestamp: 'Thu Dec 10, 2026, 11:12:40'
        },
        {
          id: 'ga-m3',
          role: 'user',
          authorName: '余浩',
          text: '好的, 我赞同这么做',
          timestampLabel: '11:12',
          fullTimestamp: 'Thu Dec 10, 2026, 11:12:58'
        },
        {
          id: 'ga-m4',
          role: 'agent',
          authorName: 'Shim-Agent',
          text: '把下面保存为 `gaussian_demo.py`，用 `python gaussian_demo.py` 运行。只依赖 NumPy，会输出一张圆形斑点图和两张相机对照图（PPM 格式）。两张对照图在重叠区的颜色没有按预期反转时，脚本会报错。\n\n看图时可以做一个对照：临时去掉深度排序，固定按蓝到红的顺序画。椭圆仍会随视角变化，但左视角的颜色断言会失败，因为蓝色始终最后绘制。这样就能把投影决定斑点形状、深度顺序决定谁盖住谁分开验证。\n\n我没有在这里运行脚本；它把验收写成了可在本地执行的断言。',
          worked: {
            seconds: 13,
            steps: [
              '读取 issue 与评论，确认验收口径',
              '调研代码库结构，确定独立脚本形态',
              '生成 gaussian_demo.py（圆形斑点 → 椭圆投影 → 深度合成）',
              '把验收写成可本地执行的断言'
            ]
          },
          codeBlock: { language: 'Python', code: GAUSSIAN_DEMO_CODE },
          timestampLabel: '11:13',
          fullTimestamp: 'Thu Dec 10, 2026, 11:13:22'
        },
        {
          id: 'ga-m5',
          role: 'agent',
          authorName: 'Shim-Agent',
          text: '我可以开工了。按门禁流程，需要关联一个现有 issue 或开放 PR 才能进入检视。你想用哪个，还是让我为这个独立实验新建一个 issue？',
          timestampLabel: '11:14',
          fullTimestamp: 'Thu Dec 10, 2026, 11:14:05'
        },
        {
          id: 'ga-m6',
          role: 'user',
          authorName: '余浩',
          text: '新建一个 issue 吧',
          timestampLabel: '11:14',
          fullTimestamp: 'Thu Dec 10, 2026, 11:14:21'
        },
        {
          id: 'ga-m7',
          role: 'event',
          authorName: 'Shim-Agent',
          eventKind: 'created',
          text: '已创建 issue「实现独立的 NumPy 高斯投影与深度合成实验」并交给 Shim-Agent',
          timestampLabel: '11:14',
          fullTimestamp: 'Thu Dec 10, 2026, 11:14:33'
        },
        {
          id: 'ga-m8',
          role: 'agent',
          authorName: 'Shim-Agent',
          text: 'Got it — I\'ll read CAE-208 and its comments, then research the codebase and post an implementation plan to the ticket.',
          timestampLabel: '11:15',
          fullTimestamp: 'Thu Dec 10, 2026, 11:15:02'
        },
        {
          id: 'ga-m9',
          role: 'event',
          authorName: 'Shim-Agent',
          eventKind: 'navigated',
          text: 'Navigated to CAE-208 实现独立的 NumPy 高斯投影与深度合成实验',
          timestampLabel: '11:15',
          fullTimestamp: 'Thu Dec 10, 2026, 11:15:10'
        }
      ]
    },
    {
      id: 'session-shim',
      issueCode: 'CAE-104',
      title: '自动同步 OpenFOAM v2312 6-Hook 驱动契约 PR',
      category: '求解器微服务',
      status: 'done',
      delegatedTo: 'Shim-Agent',
      agentId: 'agent-shim-builder',
      ageLabel: '2d',
      messages: [
        {
          id: 'sh-m1',
          role: 'user',
          authorName: '余浩',
          text: '读取 OpenFOAM v2312 热边界手册，在当前代码仓生成 6-Hook 微服务契约 PR 并跑通沙箱校验。',
          timestampLabel: '周一',
          fullTimestamp: 'Mon Dec 8, 2026, 14:02:11'
        },
        {
          id: 'sh-m2',
          role: 'agent',
          authorName: 'Shim-Agent',
          text: '已按手册热边界章节生成 6-Hook 契约骨架，六个 Hook 均已挂上 `shim_contract.HookRegistry`，沙箱校验通过。PR #142 已推送至 Reviews 待检视。\n\n契约本体如下，每个 Hook 的输入输出与手册章节一一对应：',
          worked: {
            seconds: 480,
            steps: [
              '解析手册热边界条件章节',
              '生成 6-Hook 契约与类型桩',
              '打开 PR #142（+312 -18）',
              '沙箱校验通过'
            ]
          },
          codeBlock: { language: 'Python', code: SHIM_CONTRACT_CODE },
          createdTaskCode: 'CAE-104',
          timestampLabel: '周一',
          fullTimestamp: 'Mon Dec 8, 2026, 14:10:36'
        },
        {
          id: 'sh-m3',
          role: 'event',
          authorName: 'Shim-Agent',
          eventKind: 'delivered',
          text: 'PR #142 已创建并推送至 Reviews 待检视',
          timestampLabel: '周一',
          fullTimestamp: 'Mon Dec 8, 2026, 14:10:58'
        }
      ]
    },
    {
      id: 'session-runner',
      issueCode: 'CAE-207',
      title: '800V 电机电池包温升收敛巡检',
      category: '算力调度',
      status: 'working',
      delegatedTo: 'Test-Agent',
      agentId: 'agent-test-runner',
      ageLabel: '18m',
      messages: [
        {
          id: 'ru-m1',
          role: 'user',
          authorName: '余浩',
          text: '巡检 800V 电池包网格划分后的历史收敛指标与算力调度水线，汇总峰值温升、残差收敛趋势与算力瓶颈。',
          timestampLabel: '17:52',
          fullTimestamp: 'Thu Dec 10, 2026, 17:52:20'
        },
        {
          id: 'ru-m2',
          role: 'agent',
          authorName: 'Test-Agent',
          text: '已派发验证巡检：已在业务仓补齐收敛基线测试用例，并通过算力 API 拉取最近 30 个算例的残差日志做趋势拟合。峰值温升矩阵会在下一条消息以表格同步。',
          worked: {
            seconds: 3,
            steps: ['对齐 Host Profile 资源水线', '拉取残差日志（30 个算例）']
          },
          timestampLabel: '17:52',
          fullTimestamp: 'Thu Dec 10, 2026, 17:52:44'
        }
      ]
    }
  ];
}
