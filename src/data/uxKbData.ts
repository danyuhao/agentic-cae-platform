import { UxKbItem, UxKbFlow, UxKbCase, UxKbToken } from '../types';

/**
 * UI/UX 设计知识库 mock 数据（12-11 新增，Documents 第五 tab「设计知识库」）。
 * 内容来源：本轮 UI 整改实践中提炼的方法论 + 经典设计书目/定律。
 * caseRefIds 关联 UX_KB_CASES 案例实体（一等实体，双向互链，12-14 升级）。
 */

export const UX_KB_ITEMS: UxKbItem[] = [
  // ===== 信息架构（IA）=====
  {
    id: 'ux-ia-01',
    category: 'ia',
    title: '冗余检测：信息出现两次即 bug',
    summary: '同一份数据渲染两遍，就是架构问题，不是样式问题。',
    body: [
      '检查任何界面时，第一条就问：这个信息在别处出现过吗？出现过两次，就有一份是多余的。',
      '冗余的危害不只是难看：两份数据会漂移（改了 A 忘改 B），两处入口会抢选中态（点了左边右边不亮）。',
      '解法：单一数据源 + 全局选中态。一份数据，两处引用，选中态共享。'
    ],
    tags: ['冗余', '单一数据源', '选中态'],
    caseRefIds: ['case-inbox-dup-list', 'case-breadcrumb', 'case-panel-title'],
    relatedIds: ['ux-ia-04', 'ux-method-02']
  },
  {
    id: 'ux-ia-02',
    category: 'ia',
    title: 'MECE 分类：一个东西只能有一个归属',
    summary: '归类错位是架构问题。先修架构，样式自然顺。',
    body: [
      'MECE = 互斥且穷尽（Mutually Exclusive, Collectively Exhaustive）：分类之间不重叠，合起来覆盖全部。',
      '一个元素挂错了分类，用户会找不到它（去正确的地方找，没有），也会误解它（在错误的地方看到，以为它是另一类东西）。',
      '检查方法：逐元素问「它是什么」，再看它挂的分类名称。工作流不是数据，数据组里就不该出现工作流。'
    ],
    tags: ['分类', 'MECE', '归属'],
    caseRefIds: ['case-wf-misclass'],
    relatedIds: ['ux-ia-03', 'ux-checklist-01']
  },
  {
    id: 'ux-ia-03',
    category: 'ia',
    title: '命名用用户词汇，不用实现词汇',
    summary: '用户从别的工具带来的词汇，直接复用。',
    body: [
      '「My Issues」是实现视角（这是我的任务列表），「Issues」是领域词汇（GitHub issue）。用户的心智模型来自他们已经在用的工具，不是你的实现。',
      '工具型产品的命名贴领域：Issues（GitHub）、Runs（Temporal）、Jobs（K8s）。用户一眼认出来，不用翻译。',
      '检查方法：这个名字在用户常去的别的产品里存在吗？存在就抄，不存在就想清楚为什么自己造词。'
    ],
    tags: ['命名', '领域词汇', '心智模型'],
    caseRefIds: ['case-issues-rename'],
    source: 'Jakob 定律的推论',
    relatedIds: ['ux-principle-01', 'ux-ia-02']
  },
  {
    id: 'ux-ia-04',
    category: 'ia',
    title: '指针 vs 容器：列表装指针，详情装内容',
    summary: '通知列表是「去哪处理」的指针，不是处理场所本身。',
    body: [
      'Inbox 类视图的本质是路由：每条通知回答两个问题——什么事（标题/摘要）、去哪处理（指针目标）。',
      '处理动作必须落在真实工作区（Issues 里签字、Reviews 里检视、Chat 里沟通），不要在 Inbox 里就地处理，否则同一动作出现两个入口，又回到冗余问题。',
      'master-detail 是这个品类的标准骨架：列表 = 指针集合，详情 = 指针目标的内容呈现。'
    ],
    tags: ['指针', 'master-detail', '路由'],
    caseRefIds: ['case-flat-inbox'],
    relatedIds: ['ux-ia-01', 'ux-ixd-02']
  },
  {
    id: 'ux-ia-05',
    category: 'ia',
    title: '不强行分类：用户没要求的分类是噪音',
    summary: '类型用徽章区分就够了，别切分组。',
    body: [
      '设计者喜欢分类，因为分类显得"有组织"。但用户扫列表时，分组标题是额外的视觉噪音，每组的小标题都打断扫描。',
      '正确做法：一个扁平列表 + 每条右侧的类型徽章（label）+ 左侧类型 icon。用户要过滤时用 filter tab，不要默认分组展示。',
      '判断标准：用户会按类找东西吗？邮箱里没有人按"发件人部门"找邮件。不会按类找，就别分类。'
    ],
    tags: ['扁平列表', '徽章', 'filter'],
    caseRefIds: ['case-flat-inbox'],
    relatedIds: ['ux-principle-04', 'ux-ia-06']
  },
  {
    id: 'ux-ia-06',
    category: 'ia',
    title: '默认排序必须有语义',
    summary: '默认态是最高频态，它的排序就是产品的观点。',
    body: [
      '时间倒序是最通用的默认：新的在前，用户打开就看到最新变化。',
      '排序键要可解析：时间标签（3min / 1h / 1d ago / HH:MM）要转成可比较的数值（parseTimeLabelMinutes），不能拿字符串排序。',
      '无时间语义的条目（"待命"之类）排到末尾，不要混在中间破坏单调性。'
    ],
    tags: ['排序', '默认态', '时间倒序'],
    caseRefIds: ['case-time-sort'],
    relatedIds: ['ux-ia-05']
  },
  {
    id: 'ux-ia-07',
    category: 'ia',
    title: '状态进右栏，事件进时间线',
    summary: '状态类信息放右栏扫描列，决策类事件放主区时间线——两种信息形态各归其位。',
    body: [
      'Linear Review 的右栏（旁白）：Status/Reviewers/Changes/Files changed 全是"当前状态快照"；主区 Activity 全是"发生过的事件"。这个分工是详情页干净的结构性来源。',
      '12-16 拍板落地：门禁（G1/G2/静态校验/沙箱冒烟）按 CI/CD pipeline 归类进右栏（状态行），G1/G2 决策记录进 Activity（事件）。决策是"某时刻某人做了什么"，天然是事件不是状态；放错位置就会长出假 tab 和重复徽章。',
      '判断方法：问"这条信息回答的是『现在怎么样』还是『发生过什么』"——前者进右栏，后者进时间线。排查材料这类跨 PR 汇总信息，右栏只放计数警示行，点击回到它的平台级 tab，不伪造 per-PR 关联。'
    ],
    tags: ['右栏', '时间线', 'IA 分工'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-ia-02', 'ux-visual-07']
  },

  // ===== 交互设计（IxD）=====
  {
    id: 'ux-ixd-01',
    category: 'ixd',
    title: '心智模型三要素（Norman）',
    summary: '设计模型、用户模型、系统表象，三者不一致就是"难用"。',
    body: [
      '设计模型：你想让产品怎么工作。用户模型：用户以为产品怎么工作（来自他用过的其他产品）。系统表象：界面实际呈现的样子。',
      '难用 = 系统表象没能让用户模型逼近设计模型。解决方向有两个：改系统表象去贴用户模型（便宜），或教育用户改模型（贵）。',
      '工具型产品优先贴用户模型：用户从 GitHub/Linear/邮箱带来的预期，直接满足，不要教育。'
    ],
    tags: ['心智模型', 'Norman'],
    source: '《The Design of Everyday Things》（设计心理学）',
    relatedIds: ['ux-principle-01', 'ux-ia-03']
  },
  {
    id: 'ux-ixd-02',
    category: 'ixd',
    title: '状态可见性：loading / empty / error / selected',
    summary: '四态缺一不可，默认选中避免空态。',
    body: [
      'master-detail 的详情区：什么都不选时显示什么？"请选择"提示是下策，默认选中第一条是上策——打开即有内容。',
      '选中态必须全局唯一且可见：两份列表抢一个选中态是灾难（见冗余检测）。',
      '加载、空、错误三态各自要有设计，不是事后补丁。空态给出"为什么是空 + 怎么办"，错误态给出"发生了什么 + 怎么恢复"。'
    ],
    tags: ['状态', '选中态', '空态'],
    caseRefIds: ['case-default-select'],
    relatedIds: ['ux-ia-01', 'ux-ia-04']
  },
  {
    id: 'ux-ixd-03',
    category: 'ixd',
    title: '操作成本：点击深度与行内操作',
    summary: '能行内完成的，不要跳转；能直达的，不要逐级点。',
    body: [
      '点击深度：每多一级跳转，用户多一次认知定位（"我现在在哪"）。⌘K / ⌘1-9 直达是把深度压到 1。',
      '行内操作：列表项上直接给高频动作（线索的「转化」按钮），不要强迫用户进详情再操作。',
      '衡量方法：数一下完成一个任务要几次点击/几次页面切换，超过 3 次就要想能不能压缩。'
    ],
    tags: ['点击深度', '行内操作', '快捷键'],
    caseRefIds: ['case-flat-inbox'],
    source: 'Fitts 定律的推论',
    relatedIds: ['ux-principle-03', 'ux-method-04']
  },
  {
    id: 'ux-ixd-04',
    category: 'ixd',
    title: '渐进披露：不一次全展示',
    summary: '默认给摘要，按需展开细节。',
    body: [
      'Activity 时间线默认只显示关键事件，次要事件折叠为「Show N events」——用户 90% 的情况不想看系统流水账。',
      '渐进披露不是藏信息，是按频率分层：高频信息默认呈现，低频信息一步可达。',
      '判断标准：这条信息 90% 的用户在 90% 的场景需要吗？不需要就折叠，但保证一步能展开。'
    ],
    tags: ['渐进披露', '折叠', '分层'],
    caseRefIds: ['case-progressive-disclosure'],
    relatedIds: ['ux-ixd-02']
  },
  {
    id: 'ux-ixd-05',
    category: 'ixd',
    title: '同排按钮，同种锚点：弹出层行为一致性',
    summary: '同排同级按钮的弹出层必须用同一锚点规则，单个按钮的局部最优不如整排一致。',
    body: [
      '12-16 拍板案例：Reviews 标题行的 Display options 与 pills 行的 Add filter 都曾锚点摇摆——右侧 flyout、按钮上缘、按钮右缘各试过一次，用户连续三次指出"没有对齐"。最终拍板：弹出层左上角 = 触发按钮左下角（top 锚下缘、left 锚左缘），两个按钮统一。',
      '一致性比局部最优重要：Display options 单独看"右侧 flyout 不遮挡列表"更优，但与 Add filter 不一致时，用户要记两种规则。Nielsen 一致性（同一模式同一交互）优先于单点效率。',
      '锚点三要素一次想清楚：top 锚上缘还是下缘、left 锚左缘还是右缘、是否遮挡同排按钮与列表。三要素写下来再动手，凭感觉改三次不如先拿实测截图。',
      '多级菜单形态取舍结论（本仓库拍板）：一级内联展开优先——多选友好、状态同屏可读；Linear 的二级飞出适合桌面专家工具但有"对角线陷阱"；drill-down 是高度失控时的备选，不跟风飞出。'
    ],
    tags: ['弹出层', '锚点', '一致性'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-ixd-03', 'ux-principle-07']
  },

  // ===== 视觉设计（Visual）=====
  {
    id: 'ux-visual-01',
    category: 'visual',
    title: '透明度层级 > 发明新颜色',
    summary: '文本层级用透明度阶梯，这是"高级感"的真正来源。',
    body: [
      'Linear 的文本三级：#e5e5ee（主）/ #9a9aa2（次）/ #5e636e（弱）——同一色相，不同透明度。',
      '错误做法：每个层级发明一个新颜色，结果界面像调色盘。正确做法：定一个基准色，用透明度分层。',
      '同理，icon、徽章、背景都遵守同一透明度阶梯（hover 态 bg-white/[0.035]，选中态 bg-white/[0.075]）。'
    ],
    tags: ['透明度', '层级', '颜色'],
    caseRefIds: ['case-visual-tokens'],
    source: '《Refactoring UI》',
    relatedIds: ['ux-visual-02', 'ux-resource-01']
  },
  {
    id: 'ux-visual-02',
    category: 'visual',
    title: '一致性：一个模式一种样式',
    summary: '同一类元素，只许一种渲染器。',
    body: [
      '侧栏所有导航行共用一个 renderNavRow 渲染器：14px 字号、h-8 行高、#9a9aa2 弱色、hover 同态。任何地方想改样式，改渲染器一处。',
      '不一致是"脏乱感"的来源：两个列表行高差 2px、圆角一个 4px 一个 6px，用户说不出哪不对，但觉得不高级。',
      'token 化（--linear-* 变量）保证颜色一致，组件化（统一渲染器）保证形态一致。'
    ],
    tags: ['一致性', 'token', '渲染器'],
    caseRefIds: ['case-rendernavrow'],
    relatedIds: ['ux-principle-07', 'ux-visual-01']
  },
  {
    id: 'ux-visual-03',
    category: 'visual',
    title: '密度：工具型产品密而不挤',
    summary: '密度是特性不是缺陷，留白用在分隔不在空旷。',
    body: [
      '工程师要一眼看全。大留白是消费级审美，工具级是密度审美——但"密"不等于"挤"。',
      '密而不挤的关键：分隔用留白和发丝线（hairline border-white/[0.06]），不用卡片堆阴影；行高固定（h-8），信息密度均匀。',
      '字号阶梯服务密度：13px 主文本、12px 次级、11px 弱信息/时间戳，小字号靠字重和透明度保可读。'
    ],
    tags: ['密度', '留白', '工具型'],
    caseRefIds: ['case-visual-tokens'],
    relatedIds: ['ux-visual-01']
  },
  {
    id: 'ux-visual-04',
    category: 'visual',
    title: '色彩语义化：颜色 = 类型，不是装饰',
    summary: '每种颜色都要回答"它表示什么"。',
    body: [
      '徽章色是类型语义：决策=琥珀、告警/报告=红、线索/PR=靛蓝、验收=绿。用户学会一次，全平台通用。',
      '颜色不一致即语义崩塌：同一个"告警"，这里红那里橙，用户就要重新学习。',
      '装饰性用色（为了好看而上色）一律砍掉，颜色预算留给语义。'
    ],
    tags: ['色彩语义', '徽章'],
    caseRefIds: ['case-flat-inbox'],
    relatedIds: ['ux-ia-05', 'ux-principle-04']
  },
  {
    id: 'ux-visual-05',
    category: 'visual',
    title: '裸文字徽章：填充色只给可交互元素',
    summary: '信息徽章用裸文字（彩色字 + 可选 icon），底色只给按钮与警示条。',
    body: [
      'Linear 实测规则：diff 统计 +173,238 −819,628、Status=Open、Conflicts 全部是裸文字（绿/红字），全页只有按钮（Resolve conflicts、Agent）和 warning banner（too large）带底色。',
      '对照我们的病灶：Review Gate 详情头部一行挂了仓徽章、冲突徽章、issue chip 三个填充胶囊——视觉噪音主要来自"给信息元素穿底色"。',
      '判断方法：数一屏里带底色但不可点击的元素，大于 0 即违规。信息降级为裸文字，底色配额留给 CTA 和警示。'
    ],
    tags: ['徽章', '填充色', 'Linear 实测'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-visual-04', 'ux-visual-02']
  },
  {
    id: 'ux-visual-06',
    category: 'visual',
    title: '留白分隔 > 分隔线',
    summary: '分隔的第一手段是留白，线只在留白不够时兜底。',
    body: [
      'Linear 的 Activity 时间线没有一条 divider：竖线 + 行距就是全部分隔，界面靠呼吸感分组。',
      '我们的病灶：Activity 行 border-b、文件列表 divide-y、Properties 段间加线——每加一条线界面就碎一分，"碎"的累积就是"不干净"。',
      '列表分隔三档优先级：留白 > 分组头 > 线。能用行距解决的绝不用线，能用分组头解决的绝不用每行线。'
    ],
    tags: ['留白', '分隔线', '密度'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-visual-03', 'ux-principle-06']
  },
  {
    id: 'ux-visual-07',
    category: 'visual',
    title: '版式跟随内容类型：阅读列 vs 工作列',
    summary: '阅读型内容给限宽列，工作型内容给全宽——版式规则按 tab 分，不全局一刀切。',
    body: [
      'Linear Review：Overview（summary/Activity/评论）限宽居中，Diff 全宽左对齐。这不是不一致，是规则层的一致——阅读内容行长约 80 字以内才可读，代码行长度不可控，限宽会逼出横向滚动。',
      '12-16 拍板落地：概览 max-w-[820px]，Diff 全宽，契约保持 max-w-4xl。一致性是"同一规则推导出的结果"，不是所有视图用同一个列宽。',
      '判断方法：先问"这个视图的内容是给人读的还是给人操作的"——散文/时间线/评论=阅读列，代码/表格/画布=工作列，再谈对齐与居中。'
    ],
    tags: ['版式', '列宽', '阅读列'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-visual-03', 'ux-ia-07']
  },

  // ===== 设计原则（Principle）=====
  {
    id: 'ux-principle-01',
    category: 'principle',
    title: 'Jakob 定律：用户期望你像他们会用的产品',
    summary: '用户的心智模型在别的产品里形成，别教育，直接满足。',
    body: [
      '用户的时间 99% 花在别的产品上（GitHub、Linear、Gmail）。他们打开你的产品时，带着那些产品的预期。',
      '对齐成熟产品的形态是最便宜的设计：inbox 像邮箱、issue 像 GitHub issue、会话像 ChatGPT/Linear Workbench。',
      '标杆实测法就是 Jakob 定律的执行：找到用户预期的来源产品，像素级对照。'
    ],
    tags: ['Jakob', '心智模型', '标杆'],
    caseRefIds: ['case-linear-benchmark', 'case-panel-title'],
    source: 'Laws of UX · lawsofux.com',
    relatedIds: ['ux-method-01', 'ux-ia-03', 'ux-ixd-01']
  },
  {
    id: 'ux-principle-02',
    category: 'principle',
    title: 'Hick 定律：选项越多决策越慢',
    summary: '减选项比优化选项更有效。',
    body: [
      '决策时间随选项数对数增长。五个分类速览行，用户要先理解五类再选——砍掉分类，直接给列表，决策消失。',
      '应用：导航项超过 7 个就聚类（我们 rail 只有 6 个）；行动按钮超过 3 个就收进「更多」。',
      '注意：减选项是把复杂度转移给系统（见 Tesler），不是把复杂度删掉。'
    ],
    tags: ['Hick', '选项', '决策'],
    caseRefIds: ['case-flat-inbox'],
    source: 'Laws of UX',
    relatedIds: ['ux-ia-05', 'ux-principle-05']
  },
  {
    id: 'ux-principle-03',
    category: 'principle',
    title: 'Fitts 定律：目标越大越近越好点',
    summary: '高频操作放大、放近。',
    body: [
      '触达时间 = f(距离, 目标大小)。高频动作：大点击面 + 近位置（行内按钮 > 详情页按钮）。',
      '整行可点（w-full 的 nav row）优于只点文字；行内「转化」按钮优于跳详情操作。',
      '快捷键是 Fitts 的极限形态：距离为 0（手不离键盘）。'
    ],
    tags: ['Fitts', '点击面', '行内'],
    caseRefIds: ['case-flat-inbox'],
    source: 'Laws of UX',
    relatedIds: ['ux-ixd-03']
  },
  {
    id: 'ux-principle-04',
    category: 'principle',
    title: '识别优于记忆',
    summary: '让人认出来，别让人记住。',
    body: [
      '识别的认知成本远低于回忆。类型用徽章 + icon 呈现（看一眼就懂），比让用户记住"哪种颜色是哪个分类"（要记忆）好得多。',
      '血缘信息同理：gh#N 徽标直接印在任务上，不要用户去另一个系统查关联。',
      '专业人员工具里这条是最高准则：状态、类型、血缘、配额都要"看一眼就懂"。'
    ],
    tags: ['识别', '记忆', '徽章'],
    caseRefIds: ['case-issues-view'],
    source: 'Nielsen 10 启发式原则第 6 条',
    relatedIds: ['ux-ia-05', 'ux-visual-04']
  },
  {
    id: 'ux-principle-05',
    category: 'principle',
    title: 'Tesler 守恒：复杂度不会消失，只会转移',
    summary: '简化 UI = 把复杂度留给系统，不是删掉复杂度。',
    body: [
      '每个系统有固有复杂度。UI 越简单，系统背后要处理的越多（扁平列表背后，是系统要维护统一排序和类型推断）。',
      '这条定律警告两种错误：① 为了 UI 简单把复杂度推给用户（让用户自己分类、自己排序）；② 为了开发省事把复杂度留在 UI（五分类速览就是让用户承担分类成本）。',
      '正确姿势：复杂度转移到纯函数 + 数据层（buildInboxFlatList 统一组装），UI 保持扁平。'
    ],
    tags: ['Tesler', '复杂度', '转移'],
    caseRefIds: ['case-flat-inbox'],
    source: 'Laws of UX',
    relatedIds: ['ux-principle-02', 'ux-method-04']
  },
  {
    id: 'ux-principle-06',
    category: 'principle',
    title: 'Gestalt 邻近/相似：视觉分组 = 语义分组',
    summary: '用户把视觉上挨在一起的东西理解为一类。',
    body: [
      '邻近性：间距是分组语言。同组内间距小（space-y-0.5），组间间距大——用户自动理解为分组，不需要组标题。',
      '相似性：长相一样的元素被理解为一类。nav row 统一渲染器（一致形态）让用户一眼认出"这些都是导航行"。',
      '滥用分组标题是违背 Gestalt：视觉上已经分组了，再写标题是双重编码，噪音。'
    ],
    tags: ['Gestalt', '分组', '间距'],
    caseRefIds: ['case-flat-inbox'],
    source: 'Laws of UX',
    relatedIds: ['ux-visual-02', 'ux-ia-01']
  },
  {
    id: 'ux-principle-07',
    category: 'principle',
    title: 'Nielsen 一致性：同一模式同一交互',
    summary: '一样的行为出现在所有一样的地方。',
    body: [
      '内部一致性：平台内同样的元素同样的行为（所有 nav row 整行可点、hover 同态、选中高亮同规则）。',
      '外部一致性：和平台外的惯例一致（⌘K 命令面板是行业惯例、inbox 是邮箱惯例）。',
      '不一致的代价：用户每遇到一处例外，就要单独学习一次。一致性是把学习成本摊到零。'
    ],
    tags: ['一致性', 'Nielsen'],
    caseRefIds: ['case-rendernavrow'],
    source: 'Nielsen 10 启发式原则第 4 条',
    relatedIds: ['ux-visual-02', 'ux-principle-01']
  },
  {
    id: 'ux-principle-08',
    category: 'principle',
    title: '一屏一焦点：密度两级化',
    summary: '一屏只允许一个大焦点，其余全部小字弱色；CTA 常驻不超过两个。',
    body: [
      'Linear 详情页的唯一焦点是超大标题，其余全部 12-13px 弱色：次要信息压进 30px 面包屑条（No issue › / PR icon / 标题 / diff / ☆ / ⋯ 全在一条），详情区再从大标题重新开始。',
      'CTA 配额：全页常驻按钮只有两个（Resolve conflicts、Agent），其余动作收进 ⋯。常驻按钮每多一个，所有按钮的点击率都稀释一分。',
      '密度均匀偏高 = 没有焦点：头部"标题行 + 状态行 + 按钮行"三层叠放、每行都中等密度，用户视线没有落点。两级化 = 一个超大 + 其余全小。'
    ],
    tags: ['焦点', '密度', 'CTA 克制'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-principle-02', 'ux-visual-03']
  },
  {
    id: 'ux-principle-09',
    category: 'principle',
    title: '语义色配额：一屏 ≤4 色',
    summary: '每屏彩色语义点配额四个，新增颜色前必须回答"现有四色为什么不能表达"。',
    body: [
      'Linear Review 页一屏只有四个语义色：绿（Open/+）、红（Conflicts/−）、蓝（avatar/link）、琥珀（warning），其余全是灰阶。',
      '颜色是稀缺资源不是免费资源：多一个彩色语义点，所有颜色的辨识度都贬值一分——四色时用户能建立"颜色=类型"的条件反射，八色时只剩"很热闹"。',
      '新加颜色的审查顺序：先问现有四色能不能表达（能→不加）；再问是不是语义还是装饰（装饰→砍）；最后才分配新语义并全局一致。'
    ],
    tags: ['色彩配额', '语义色', '克制'],
    caseRefIds: ['case-review-linear-polish'],
    relatedIds: ['ux-visual-04', 'ux-visual-01']
  },

  // ===== 方法论（Method）=====
  {
    id: 'ux-method-01',
    category: 'method',
    title: '标杆实测法：像素级对照成熟产品',
    summary: '别发明轮子。成熟产品的每个细节背后都有原因。',
    body: [
      '选一个你认可的标杆（Linear / GitHub / Figma），打开真实界面，逐项对照：它的列表结构 vs 你的、标题层级 vs 你的、导航模型 vs 你的。',
      '看到不一致不要急着抄——先问"它为什么这样"。想通了再抄，想不通的抄了会水土不服。',
      '这是最快的方法：成熟产品已经替你做了一万次用户测试。'
    ],
    tags: ['标杆', '实测', '临摹'],
    caseRefIds: ['case-linear-benchmark'],
    relatedIds: ['ux-principle-01', 'ux-practice-01']
  },
  {
    id: 'ux-method-02',
    category: 'method',
    title: '自查四问：改任何 UI 前过一遍',
    summary: '冗余吗？归类对吗？命名是用户词汇吗？删了会错过什么吗？',
    body: [
      '① 这个信息在别处出现过吗？（重复 = bug）',
      '② 这个元素在正确的分类下吗？（错位 = 架构问题）',
      '③ 这个命名是用户的词汇还是实现的词汇？',
      '④ 用户没有它会错过什么吗？（不会 = 删掉）',
      '四问全部通过才动手改样式。顺序不能反——先架构后视觉。'
    ],
    tags: ['自查', '四问', 'checklist'],
    caseRefIds: ['case-inbox-dup-list', 'case-wf-misclass', 'case-issues-rename', 'case-flat-inbox'],
    relatedIds: ['ux-checklist-01', 'ux-ia-01', 'ux-ia-02', 'ux-ia-03']
  },
  {
    id: 'ux-method-03',
    category: 'method',
    title: 'dogfooding：自己当用户',
    summary: '用自己做的产品处理真实工作，是最快的可用性测试。',
    body: [
      '每天用自己的产品干真实工作，所有"难用"会自己冒出来——你自己就是最好的测试用户。',
      '注意盲区：自己是开发者，心智模型已被实现污染。dogfooding 发现的是"用着别扭"，发现不了"第一次用看不懂"（那要新用户测试）。',
      '配合对比复盘：改前截图 vs 改后截图，问"哪个信息变少了、哪个认知步骤变少了"。'
    ],
    tags: ['dogfooding', '自测'],
    relatedIds: ['ux-practice-04', 'ux-practice-03']
  },
  {
    id: 'ux-method-04',
    category: 'method',
    title: '小步迭代 + 可验证基线',
    summary: '每次只改一件事，立即验证。',
    body: [
      '大改一次出三个问题，你分不清是哪个改动引起的。每次只改一件事，验证基线绿了再改下一件。',
      '基线 = lint（tsc 零报错）+ 单测（npx tsx --test 全过）+ curl（页面 200）。改完必跑。',
      '复杂度转移到纯函数的好处在此：纯函数可单测（buildInboxFlatList 有测试），UI 改动不破坏逻辑。'
    ],
    tags: ['迭代', '验证', '基线'],
    relatedIds: ['ux-principle-05', 'ux-ixd-03']
  },
  {
    id: 'ux-method-05',
    category: 'method',
    title: '设计顺序：IA → IxD → Visual',
    summary: '先架构、再交互、最后视觉。反过来做必返工。',
    body: [
      '信息架构错了，视觉再好也是漂亮的废物；交互错了，视觉会跟着返工。',
      '顺序：① 删冗余、修归类、定命名（IA）→ ② 定状态、操作路径、披露层级（IxD）→ ③ 调层级、一致性、密度（Visual）。',
      '大多数人一上来调颜色——方向就错了。视觉是最后一步，也最容易。'
    ],
    tags: ['顺序', 'IA', 'Visual'],
    caseRefIds: ['case-inbox-dup-list', 'case-wf-misclass', 'case-issues-rename', 'case-flat-inbox'],
    relatedIds: ['ux-method-02', 'ux-ia-01', 'ux-ixd-02', 'ux-visual-01']
  },

  // ===== 书单资源（Resource）=====
  {
    id: 'ux-resource-01',
    category: 'resource',
    title: '《Refactoring UI》— 工程师做 UI 的第一本书',
    summary: '没有玄学，全是可操作技巧。',
    body: [
      'Adam Wathan & Steve Schoger 著。Tailwind CSS 作者写的 UI 改造指南。',
      '"用透明度做层级""密度是工具型产品的特性""不要发明新颜色"等核心技巧均出自此书。',
      '适合人群：会写代码但没受过设计训练的工程师——就是我们。'
    ],
    tags: ['书', '工程师', '入门首选'],
    source: 'Adam Wathan & Steve Schoger',
    relatedIds: ['ux-visual-01', 'ux-visual-03']
  },
  {
    id: 'ux-resource-02',
    category: 'resource',
    title: '《Don\'t Make Me Think》（点石成金）',
    summary: '可用性圣经，一下午读完。',
    body: [
      'Steve Krug 著。核心一句话：别让用户思考。',
      '每个让用户停下来想"这是什么意思"的元素，都是可用性债务。',
      '薄，案例驱动，读完直接能用。'
    ],
    tags: ['书', '可用性'],
    source: 'Steve Krug',
    relatedIds: ['ux-ixd-01']
  },
  {
    id: 'ux-resource-03',
    category: 'resource',
    title: '《The Design of Everyday Things》（设计心理学）',
    summary: '心智模型、affordance 的源头。',
    body: [
      'Don Norman 著。设计心理学的奠基之作。',
      '心智模型三要素（设计模型/用户模型/系统表象）、示能（affordance）、意符（signifier）等核心概念的出处。',
      '偏理论但影响深远，读完会改变你看所有产品的方式。'
    ],
    tags: ['书', '理论', '心智模型'],
    source: 'Don Norman',
    relatedIds: ['ux-ixd-01']
  },
  {
    id: 'ux-resource-04',
    category: 'resource',
    title: 'Laws of UX（lawsofux.com）',
    summary: 'UX 定律免费网站，每条一页，工程师友好。',
    body: [
      'Jon Yablonski 整理。Hick、Fitts、Jakob、Tesler、Gestalt 等定律各一页：定义 + 出处 + 应用建议。',
      '适合当字典用：遇到设计决策时查相关定律，作为拍板依据。',
      '本知识库「设计原则」分类的七条即来源于此。'
    ],
    tags: ['网站', '定律', '免费'],
    source: 'lawsofux.com',
    relatedIds: ['ux-principle-01', 'ux-principle-05']
  },
  {
    id: 'ux-resource-05',
    category: 'resource',
    title: 'Nielsen Norman Group（nngroup.com）',
    summary: '10 条启发式原则的出处，免费研究文章库。',
    body: [
      'Nielsen 的 10 条可用性启发式原则（系统状态可见、一致性、错误预防、识别优于记忆等）是行业评估标准。',
      '网站常年更新实证研究文章，证据驱动而非观点驱动。',
      '拿 checklist 逐项给你的界面打分 = 启发式评估，成本最低的可用性测试。'
    ],
    tags: ['网站', '启发式', '评估'],
    source: 'nngroup.com',
    relatedIds: ['ux-principle-07', 'ux-principle-04']
  },
  {
    id: 'ux-resource-06',
    category: 'resource',
    title: '大厂公开 Design System',
    summary: '看成熟团队怎么写组件规范。',
    body: [
      'Material Design（Google）、Apple HIG、Atlassian Design System——全公开。',
      '重点看它们怎么写规范：token 命名、组件状态表、do/don\'t 对照图。docs/UI-Design-System.md 就是照这个格式做的。',
      'Design System 是一致性的工业化答案。'
    ],
    tags: ['design system', '规范'],
    relatedIds: ['ux-visual-02', 'ux-principle-07']
  },
  {
    id: 'ux-resource-07',
    category: 'resource',
    title: '《About Face》— 交互设计大全',
    summary: '偏桌面复杂工具，正是 CAE 平台这类产品。',
    body: [
      'Alan Cooper 著。交互设计领域的体系化著作。',
      '目标导向设计：先确定用户目标，再设计行为。工具型产品的设计方法论主流。',
      '厚，当手册用比当书读更合适。'
    ],
    tags: ['书', '交互', '工具型'],
    source: 'Alan Cooper',
    relatedIds: ['ux-ixd-01', 'ux-ixd-03']
  },

  // ===== 练习路径（Practice）=====
  {
    id: 'ux-practice-01',
    category: 'practice',
    title: '临摹：像素级复刻一个视图',
    summary: '复刻成熟产品的某个视图，是最快的肌肉训练。',
    body: [
      '选一个认可的产品的某个视图（如 Linear inbox），像素级复刻它。',
      '复刻过程中你会被迫回答每个细节（为什么 340px、为什么这个透明度）——这些问题就是学习本身。',
      '本周的 Inbox 整改就是一次临摹实践。'
    ],
    tags: ['临摹', '练习'],
    caseRefIds: ['case-linear-benchmark', 'case-detail-topbar'],
    relatedIds: ['ux-method-01']
  },
  {
    id: 'ux-practice-02',
    category: 'practice',
    title: '拆解：每周一个页面的信息架构',
    summary: '写出它的列表结构、层级、导航模型。',
    body: [
      '每周拿一个产品的一个页面，不写代码，只写架构：它的列表是什么结构？层级怎么分？导航模型是 master-detail 还是 hub-spoke？',
      '拆解产出一页笔记，积累一年就是私人设计资产。',
      '拆解和临摹的区别：临摹练手，拆解练脑。'
    ],
    tags: ['拆解', '信息架构'],
    relatedIds: ['ux-method-01', 'ux-practice-01']
  },
  {
    id: 'ux-practice-03',
    category: 'practice',
    title: '对比复盘：改前截图 vs 改后截图',
    summary: '问"哪个信息变少了、哪个认知步骤变少了"。',
    body: [
      '每次改动留改前/改后两张截图，对比时只问两个问题：信息变少了吗（冗余减少）？认知步骤变少了吗（操作路径缩短）？',
      '两个答案都是"是"，改动就是对的。有一个"否"，就要想是不是改错了方向。',
      '截图也是拍板记录的载体（我们的 12-11 拍板记录就是这么沉淀的）。'
    ],
    tags: ['复盘', '对比'],
    relatedIds: ['ux-method-03']
  },
  {
    id: 'ux-practice-04',
    category: 'practice',
    title: 'dogfooding 实践：用自己产品干一周',
    summary: '所有"难用"会自己冒出来。',
    body: [
      '用自己做的产品处理一周真实工作，不许回退到旧工具。',
      '每天记录三条"别扭时刻"（点击多了、找不到、看不懂），周末集中修。',
      '这是成本最低的可用性测试，也是最有诚意的——自己都不用，凭什么让别人用。'
    ],
    tags: ['dogfooding', '实践'],
    relatedIds: ['ux-method-03']
  },

  // ===== 自查清单（Checklist）=====
  {
    id: 'ux-checklist-01',
    category: 'checklist',
    title: '改 UI 前 checklist（八条）',
    summary: '从这三天整改提炼，可直接复用。',
    body: [
      '① 有没有信息出现两次？（两份列表 / 三处标题）',
      '② 归类对吗？（工作流挂在数据组 = 错位）',
      '③ 命名是领域词汇吗？（Issues > My Issues）',
      '④ 分类是用户要的还是我强加的？（五分类 → 扁平 + 徽章）',
      '⑤ 默认排序有意义吗？（时间倒序）',
      '⑥ 列表和内容分离了吗？（master-detail，指针 vs 容器）',
      '⑦ 操作路径最短吗？（⌘1-9 直达、行内按钮）',
      '⑧ 状态都可见吗？（选中高亮、默认选中第一条）',
      '八条全部通过，才进入视觉调整阶段。'
    ],
    tags: ['checklist', '自查'],
    caseRefIds: ['case-inbox-dup-list', 'case-wf-misclass', 'case-issues-rename', 'case-flat-inbox', 'case-time-sort', 'case-default-select'],
    relatedIds: ['ux-method-02', 'ux-method-05']
  }
];

export const UX_KB_FLOWS: UxKbFlow[] = [
  {
    id: 'ux-flow-01',
    title: '改 UI 前自查流程',
    description: '动手改任何界面前，按这四步走，先架构后视觉。',
    steps: [
      {
        id: 'f1-s1',
        title: '第一步：自查四问',
        description: '冗余吗？归类对吗？命名是用户词汇吗？删了会错过什么吗？全部通过才动手。',
        itemIds: ['ux-method-02', 'ux-ia-01', 'ux-ia-02', 'ux-ia-03']
      },
      {
        id: 'f1-s2',
        title: '第二步：过八条 checklist',
        description: '四问是方向，checklist 是细目。八条逐项核对，命中即改。',
        itemIds: ['ux-checklist-01']
      },
      {
        id: 'f1-s3',
        title: '第三步：小步迭代，每步验证基线',
        description: '一次只改一件事，lint + 单测 + curl 绿了再改下一件。',
        itemIds: ['ux-method-04', 'ux-principle-05']
      },
      {
        id: 'f1-s4',
        title: '第四步：对比复盘',
        description: '留改前/改后截图，问"信息变少了吗、认知步骤变少了吗"。',
        itemIds: ['ux-practice-03']
      }
    ]
  },
  {
    id: 'ux-flow-02',
    title: '学习路径五步',
    description: '从零到能独立产出好 UI 的训练路径。',
    steps: [
      {
        id: 'f2-s1',
        title: '第一步：读《Refactoring UI》',
        description: '工程师做 UI 的第一本书，先建立可操作技巧库。',
        itemIds: ['ux-resource-01', 'ux-visual-01', 'ux-visual-03']
      },
      {
        id: 'f2-s2',
        title: '第二步：临摹一个视图',
        description: '像素级复刻认可产品的某个视图，被迫回答每个细节。',
        itemIds: ['ux-practice-01', 'ux-method-01']
      },
      {
        id: 'f2-s3',
        title: '第三步：每周拆解一个页面',
        description: '写信息架构笔记：列表结构、层级、导航模型。',
        itemIds: ['ux-practice-02']
      },
      {
        id: 'f2-s4',
        title: '第四步：查定律做决策',
        description: '遇到设计决策，查 Laws of UX 找依据，不当凭感觉的设计师。',
        itemIds: ['ux-resource-04', 'ux-principle-01', 'ux-principle-02']
      },
      {
        id: 'f2-s5',
        title: '第五步：dogfooding + 复盘',
        description: '用自己产品干真实工作，别扭时刻集中修，截图复盘。',
        itemIds: ['ux-practice-04', 'ux-practice-03', 'ux-method-03']
      }
    ]
  },
  {
    id: 'ux-flow-03',
    title: '设计顺序：IA → IxD → Visual',
    description: '三层知识体系的应用顺序，反过来做必返工。',
    steps: [
      {
        id: 'f3-s1',
        title: '第一层：信息架构（IA）',
        description: '删冗余、修归类、定命名、排默认序。架构错了，视觉再好也是漂亮的废物。',
        itemIds: ['ux-ia-01', 'ux-ia-02', 'ux-ia-03', 'ux-ia-06']
      },
      {
        id: 'f3-s2',
        title: '第二层：交互设计（IxD）',
        description: '定状态（loading/empty/error/selected）、操作路径、披露层级。',
        itemIds: ['ux-ixd-01', 'ux-ixd-02', 'ux-ixd-03', 'ux-ixd-04']
      },
      {
        id: 'f3-s3',
        title: '第三层：视觉设计（Visual）',
        description: '调层级、一致性、密度、色彩语义。最后一步，也最容易。',
        itemIds: ['ux-visual-01', 'ux-visual-02', 'ux-visual-03', 'ux-visual-04']
      }
    ]
  }
];

// ===== 案例库（一等实体，12-14 升级）=====
// 案例模板五段式：背景 → 问题 → 拍板 → 验证 → 复盘。
// itemIds 与条目 caseRefIds 双向一致（uxKbUtils.test.ts 数据完整性测试保证）。
export const UX_KB_CASES: UxKbCase[] = [
  {
    id: 'case-inbox-dup-list',
    title: '两份列表冗余合并（Inbox panel vs 主区列表）',
    date: '12-11',
    background: '侧栏 Inbox panel 渲染了一份邮件列表，主区 340px 通知栏又渲染了一份同样的列表——「CAE-104 G2 发布放行」「余浩 回复了 CAE-104」左边一份、中间一份。',
    problem: '同一份数据渲染两遍：数据会漂移（改了 A 忘改 B），两处列表抢选中态（点左边右边不高亮），用户无法确认"哪份是真的"。',
    decision: '合并为 Linear 真形——侧栏 panel = 唯一 master 列表，主区 = 详情。列表组装抽成 buildInboxFlatList 纯函数两处共用，选中态 selectedEntry 提升到 AppContext 全局共享。',
    verification: 'lint 零报错 + 56 条单测全过 + curl 3111 正常；点 panel 邮件，主区详情立即跟随，两处高亮同源。',
    review: '信息出现两次即 bug。检查任何界面第一问就是"这个信息在别处出现过吗"。冗余解法永远是单一数据源 + 全局选中态。',
    itemIds: ['ux-ia-01', 'ux-method-02', 'ux-method-05', 'ux-checklist-01']
  },
  {
    id: 'case-breadcrumb',
    title: '面包屑三级重复删除',
    date: '12-11',
    background: '顶部 Header 显示「个人研发空间 · Y › Work Queue › 收件箱 Inbox」。',
    problem: '「Inbox」是 rail 标题、panel 标题之后第三次出现；workspace 名也由 rail avatar 承担。同一标题出现三处，是纯冗余。',
    decision: '面包屑整段删除（getTabBreadcrumb 51 行 switch 映射、Header 左侧 div 全删），主区详情顶栏改放选中邮件标题 + 星标 + 更多按钮（Linear 实测形态）。',
    verification: 'lint 零报错；Header 右侧工具（AI 协同/规范/重置）保留不受影响。',
    review: '标题唯一性：一个页面的名称有一处权威展示位（panel 标题），其余都是重复。删冗余比加装饰更提升质感。',
    itemIds: ['ux-ia-01']
  },
  {
    id: 'case-wf-misclass',
    title: '工作流挂进数据组（归类错位）',
    date: '12-11',
    background: 'Home > Workspace 树的「数据」组下，除了模组还挂着「电机多物理场耦合」「气动弹性仿真」两条工作流。',
    problem: '用户指出：这是工作流不是数据。归类错位让用户找不到（去工作流组找没有）、误解（在数据组看到以为是数据资产）。',
    decision: '两条工作流从数据组挪回「工作流编排与调测」组，作为 indented 子行；数据组只留模组，计数标题「数据 (2)」只统计模组。',
    verification: 'lint 零报错 + 单测全过；数据组现在只含模组，工作流组含入口 + 两条子行。',
    review: '归类错位是架构问题，不是样式问题。逐元素问"它是什么"，再看它挂的分类名称。MECE：一个东西只能有一个归属。',
    itemIds: ['ux-ia-02', 'ux-method-02', 'ux-method-05', 'ux-checklist-01']
  },
  {
    id: 'case-issues-rename',
    title: 'My Issues → Issues（命名用领域词汇）',
    date: '12-11',
    background: '侧栏 Home 聚类下任务入口叫「我的任务 My Issues」。',
    problem: '「My Issues」是实现视角（这是我的任务列表），用户的心智模型来自 GitHub——那边叫 Issues。自造词增加翻译成本。',
    decision: '显示文案四处同步改「Issues」（侧栏、⌘K、HomeWorkstation CTA、AGENTS.md）；tab id 保留 my-issues 兼容深链。',
    verification: 'lint 零报错；⌘K 直达、快捷键、深链全部不受影响。',
    review: '命名用用户词汇，不用实现词汇。这个名字在用户常去的别的产品里存在吗？存在就抄，别造词。',
    itemIds: ['ux-ia-03', 'ux-method-02', 'ux-method-05', 'ux-checklist-01']
  },
  {
    id: 'case-flat-inbox',
    title: '五分类速览 → 扁平列表 + 徽章（不强行分类）',
    date: '12-11',
    background: 'Inbox panel 顶部曾渲染「归类 (N)」速览：越界告警/决策点/需求线索/Agent 报告/同事消息五行计数；主区左侧也是四个分组 section。',
    problem: '用户扫通知时，分组标题是视觉噪音，每组小标题都打断扫描；用户不按分类找通知，分类是我们强加的。',
    decision: '废弃分组，改扁平邮件列表：每条 = 头像/icon + 标题 + 摘要 + 时间 + 右侧类型 label 徽章（决策/告警/报告/线索/PR/验收/平台/消息/动态）；filter tabs 保留为过滤手段；需求线索保留行内「转化」按钮。',
    verification: 'lint 零报错 + 单测全过；列表按时间单调排序，徽章色与 iconKind 一一对应。',
    review: '不强行分类：类型用徽章区分就够了。判断标准是"用户会按类找东西吗"——不会就别分类。Hick 定律：减选项比优化选项更有效。',
    itemIds: ['ux-ia-04', 'ux-ia-05', 'ux-ixd-03', 'ux-visual-04', 'ux-principle-02', 'ux-principle-03', 'ux-principle-05', 'ux-principle-06', 'ux-method-02', 'ux-method-05', 'ux-checklist-01']
  },
  {
    id: 'case-time-sort',
    title: '默认按时间排序（parseTimeLabelMinutes）',
    date: '12-11',
    background: '扁平通知列表混排了 8 类来源（决策/PR/验收/平台/消息/动态/报告/线索），时间标签形态各异（3min / 18m ago / 1h / 1d ago / HH:MM）。',
    problem: '字符串排序不可靠（"8d" 和 "1h" 字典序无意义）；无时间语义的条目（"待命"）混在中间会破坏单调性。',
    decision: '新增 parseTimeLabelMinutes 纯函数：各形态相对时间 → 分钟数，无法解析返回 Infinity 排最后；列表按 minutes 单调排序，最新在前。',
    verification: '+1 条单测覆盖全部时间形态（3min/45m ago/20h ago/1d ago/8d/HH:MM/待命）；列表断言单调不减。',
    review: '默认态是最高频态，它的排序就是产品的观点。排序键必须可解析成可比较数值，不能拿字符串排序。',
    itemIds: ['ux-ia-06', 'ux-checklist-01']
  },
  {
    id: 'case-panel-title',
    title: 'Panel 标题 = 聚类名（workspace 名撤下）',
    date: '12-11',
    background: '侧栏 panel 标题栏显示「个人研发空间」，选中 Inbox rail 后标题还是 workspace 名。',
    problem: 'Linear 实测 panel 标题是聚类名（Home/Inbox/Workbench/Reviews）。显示 workspace 名既冗余（rail avatar 已承担身份）又误导（标题不告诉用户当前在哪组）。',
    decision: 'railTitle 按 railKey 派生：Home/Inbox/Workbench/Reviews/Ops/Settings；workspace 切换保留在标题左侧 avatar 与 rail avatar 上。',
    verification: 'lint 零报错；切 rail 时标题跟随聚类切换，工作区菜单仍可从 avatar 打开。',
    review: 'Gestalt 警告双重编码：视觉上已分组，标题再重复是噪音。标题位只放有信息增量的内容。',
    itemIds: ['ux-ia-01', 'ux-principle-01']
  },
  {
    id: 'case-detail-topbar',
    title: '详情顶栏 = 邮件标题 + 星标 + 更多',
    date: '12-11',
    background: 'Inbox 详情顶栏原来是「code + title + CTA」，Header 面包屑又重复显示「收件箱 Inbox」。',
    problem: 'Linear 实测详情顶栏直接显示选中的 issue 标题 + 星标 + 更多按钮；我们的 code 前缀 + 面包屑重复标题是冗余组合。',
    decision: '顶栏改邮件标题（无 code 前缀）+ Star 星标按钮（hover 黄）+ MoreHorizontal 更多按钮；CTA 保留右侧。',
    verification: 'lint 零报错；与面包屑删除同批验证，标题在页面只出现一次。',
    review: '对齐成熟产品的实测形态，比自研布局更可靠（Jakob 定律）。临摹逼你回答每个细节——这些问题就是学习本身。',
    itemIds: ['ux-practice-01']
  },
  {
    id: 'case-default-select',
    title: '默认选中第一条（避免空态）',
    date: '12-11',
    background: 'master-detail 详情区：用户打开 Inbox 时什么都没选，右侧显示"请选择左侧通知"。',
    problem: '空态把第一认知成本推给用户（"我该点哪条？"），打开页面第一眼没有内容。',
    decision: '默认选中第一条：visibleEntries 变化时若当前选中不在列表内则自动选第一条；选中态全局唯一。',
    verification: '打开 Inbox 即有详情；切换 filter tab 后选中项自动落在可见列表内。',
    review: '状态可见性四态（loading/empty/error/selected）缺一不可；默认选中是空态的上策解法。',
    itemIds: ['ux-ixd-02', 'ux-checklist-01']
  },
  {
    id: 'case-linear-benchmark',
    title: '全程 Linear 实测对照（标杆实测法）',
    date: '12-11',
    background: '本轮整改的每个拍板（panel 标题=聚类名、inbox=邮件列表、详情顶栏=标题+星标、删面包屑）都有 Linear 真实截图对照。',
    problem: '凭感觉设计会自嗨： invented 的五分类速览、workspace 名标题，都是"我觉得有组织"而不是用户需要。',
    decision: '所有结构决策以 Linear 实测截图为准：看到不一致先问"它为什么这样"，想通了再抄。',
    verification: '拍板记录全部注明"对齐 Linear 实测"；改后界面与截图逐项一致。',
    review: '标杆实测法是最快的方法——成熟产品已替你做了一万次用户测试。别发明轮子，每个细节背后都有原因。',
    itemIds: ['ux-principle-01', 'ux-method-01', 'ux-practice-01']
  },
  {
    id: 'case-progressive-disclosure',
    title: 'Activity 时间线「Show N events」折叠',
    date: '既有实践',
    background: 'Inbox 详情 Activity 时间线含大量系统流水（状态变更、链接添加等次要事件）。',
    problem: '默认全展示，用户 90% 场景不想看系统流水账，关键事件被淹没。',
    decision: '次要事件默认折叠为「Show N events」一行 + 前两条动作摘要；点击展开全部。',
    verification: '默认视图只呈现关键事件，次要事件一步可达。',
    review: '渐进披露不是藏信息，是按频率分层：高频默认呈现，低频一步可达。',
    itemIds: ['ux-ixd-04']
  },
  {
    id: 'case-rendernavrow',
    title: 'renderNavRow 统一渲染器（一致性）',
    date: '既有实践',
    background: '侧栏各聚类的导航行（Home 树、Inbox 列表、Ops 列表等）原先各自写样式。',
    problem: '两处行高差 2px、圆角 4px/6px 混用——用户说不出哪不对，但觉得"不高级"。',
    decision: '统一 renderNavRow 渲染器：navKey/label/icon/count/dot/onClick/indented/trailing 八参，14px 字号、h-8 行高、hover/选中同态，全部聚类共用。',
    verification: '改样式只改渲染器一处；全侧栏导航行形态一致。',
    review: '一致性是"高级感"的来源：一个模式一种样式。不一致的代价是用户每遇到一处例外就单独学习一次。',
    itemIds: ['ux-visual-02', 'ux-principle-07']
  },
  {
    id: 'case-visual-tokens',
    title: '透明度阶梯与 token 化（视觉层级）',
    date: '既有实践',
    background: '全平台文本三级阶梯 #e5e5ee（主）/ #9a9aa2（次）/ #5e636e（弱），hover bg-white/[0.035]、选中 bg-white/[0.075]。',
    problem: '若每个层级发明一个新颜色，界面会变调色盘；硬编码 hex 散落各处，改色要全局搜索。',
    decision: '同一色相透明度分层级；--linear-* token 集中管理，组件层引用类名（linear-btn-primary 等）。',
    verification: '全平台文本/hover/选中阶梯统一；docs/UI-Design-System.md 有完整 token 对照。',
    review: '透明度层级 > 发明新颜色。层级三手段：大小、字重、透明度——没有"新颜色"。',
    itemIds: ['ux-visual-01', 'ux-visual-03']
  },
  {
    id: 'case-issues-view',
    title: 'Issues 视图七态徽章 + gh#N 血缘',
    date: '12-11',
    background: 'Issues（原 My Issues）视图需要呈现任务状态、GitHub 血缘、门禁等待状态。',
    problem: '状态用表格列文字表达，用户要逐行读才能判断哪个任务卡在哪——违反"看一眼就懂"。',
    decision: '七态徽章（待签/开发中/待放行/已发布/阻塞/返修/取消）+ gh#N 血缘徽标 + G1/G2 等待指示卡（前置未满足置灰）。',
    verification: 'lint 零报错 + 单测全过；任务状态、血缘、门禁状态全部一眼可辨。',
    review: '识别优于记忆在工具型产品是最高准则：状态、类型、血缘、配额都要"看一眼就懂"。',
    itemIds: ['ux-principle-04']
  },
  {
    id: 'case-review-linear-polish',
    title: 'Review Gate 对齐 Linear 实测：锚点摇摆与界面去污',
    date: '12-16',
    background: 'Review Gate 侧栏 panel 与详情页是早期自绘形态。拿到 Linear 实测证据（review.html 2.2MB 页面快照 + 多张功能截图）后逐项核对，发现弹出层锚点、compose 交互、详情密度三方面都有差距。',
    problem: '① Display options 弹出层锚点改了三次（右侧 flyout → 按钮上缘 → 左下角），用户连续三次指出"没有对齐"；② compose 按钮只是跳转到 Issues 页，交互远低于 Linear 的居中新建弹窗；③ 详情头部挂三个填充徽章、Activity 行 border-b、常驻 CTA 三个，视觉噪音明显高于 Linear。',
    decision: '① 锚点统一为「弹出层左上角 = 触发按钮左下角」，同排按钮同锚点，一致性优先于单点最优；② 状态语义对接 GitHub（pending_review/changes_requested=open、approved=merged），「待我检视」= 全部 open PR；③ compose 升级为 CreateIssueModal（实测 tabs/chips/split button 复刻，不可用项占位禁用标注）；④ 提炼"去污五条"：填充色只给交互、留白分隔、一屏一焦点、四色配额、CTA≤2。⑤ 用户进一步拍板激进拆解：Review Gate 四 tab（检视/队列/册/材料）同形异级——门禁队列并入 Issues（state7 过滤）、检查项册迁入 Documents/apis 注册中心、执行记录并入排查材料，顶栏回到二 tab；仓绑定 chip 因三处重复删除。',
    verification: 'lint 零报错 + 84 条单测全过 + curl 3111 正常；逐截图对照确认锚点与弹窗结构；纯函数层（sortGitPrs / resolveGitPrRowProps / applyGitPrQuickFilters）+ 测试守住数据诚实，mock 无字段的菜单项全部禁用标注不做假功能。',
    review: '"干净"不是元素少，是规则严——Linear 的每一屏都能反推出可执行的硬规则，照抄规则比照抄像素更保值。最大教训是锚点摇摆：没有第一时间拿实测截图就凭感觉动手，改三次才对齐。先拿证据再拍板，摇摆成本最低。',
    itemIds: ['ux-ia-07', 'ux-ixd-05', 'ux-visual-05', 'ux-visual-06', 'ux-visual-07', 'ux-principle-08', 'ux-principle-09']
  }
];

// ===== Design Token 速查表（12-14 新增，第四种访问模式「Token 速查」）=====
// 值来源：index.css 的 --linear-* 变量（声明层）+ 组件层事实硬编码值（de-facto）。
// 注意：组件层当前硬编码 hex（--linear-* 变量一处未用），收敛清单见 docs/UI-Design-System.md §13。
export const UX_KB_TOKENS: UxKbToken[] = [
  // 底色与状态
  { id: 'tk-bg', group: 'surface', name: '--linear-bg', value: '#13131c', usage: 'body / 侧栏 rail / 内容区同底（Linear --bg-color LCH 实测换算值）' },
  { id: 'tk-panel', group: 'surface', name: '--linear-panel', value: '#191a23', usage: '下拉菜单 / select 选项底' },
  { id: 'tk-tint', group: 'surface', name: '--linear-tint', value: 'rgba(255,255,255,0.035)', usage: 'hover 态底色（组件层写 white/[0.035]）' },
  { id: 'tk-active', group: 'surface', name: '--linear-active', value: 'rgba(255,255,255,0.075)', usage: '选中态底色（组件层写 white/[0.075]）' },
  { id: 'tk-card', group: 'surface', name: '--linear-card', value: '#18191e', usage: '卡片底（Registry 契约卡等）' },
  { id: 'tk-input-bg', group: 'surface', name: 'bg-white/[0.04]', value: 'rgba(255,255,255,0.04)', usage: '搜索框 / pill tab 容器 / 输入框底' },
  // 文本层级
  { id: 'tk-text-1', group: 'text', name: '--linear-text-primary', value: '#e5e5ee', usage: '主文本 / 标题 / 选中行文字' },
  { id: 'tk-text-2', group: 'text', name: '--linear-text-muted', value: '#9a9aa2', usage: '次级 / 摘要 / 未选中行文字' },
  { id: 'tk-text-3', group: 'text', name: '--linear-text-dim', value: '#5e636e', usage: '弱信息 / 时间戳 / placeholder / 组描述' },
  { id: 'tk-body-size', group: 'text', name: 'body font-size', value: '0.9375rem (15px)', usage: '正文基准（Linear --font-size-regular）' },
  // 边框分隔
  { id: 'tk-border', group: 'border', name: '--linear-border', value: 'rgba(255,255,255,0.06)', usage: 'hairline 分隔线（组件层 border-white/[0.06]）' },
  { id: 'tk-border-hover', group: 'border', name: '--linear-border-hover', value: 'rgba(255,255,255,0.11)', usage: '选中卡片边框（组件层 border-white/[0.12]）' },
  // 品牌靛蓝
  { id: 'tk-accent', group: 'brand', name: '--linear-accent', value: '#5e6ad2', usage: 'avatar 底 / 品牌主色' },
  { id: 'tk-accent-text', group: 'brand', name: 'text-[#8b95e8]', value: '#8b95e8', usage: '徽章文字 / icon / 链接 hover' },
  { id: 'tk-accent-bg', group: 'brand', name: 'bg-[#5e6ad2]/20', value: 'rgba(94,106,210,0.2)', usage: '徽章底 / icon 容器底 / 选中 pill' },
  // 语义色（徽章）
  { id: 'tk-amber', group: 'semantic', name: 'semantic-amber', value: '#f2c94c', usage: '决策徽章 / 案例 / 星标 hover（bg 用 /20 透明度）' },
  { id: 'tk-red', group: 'semantic', name: 'semantic-red', value: '#e5484d', usage: '告警 / 报告徽章（bg 用 /20 透明度）' },
  { id: 'tk-green', group: 'semantic', name: 'semantic-green', value: '#4cb782', usage: '验收 / 成功徽章（bg 用 /20 透明度）' },
  { id: 'tk-orange', group: 'semantic', name: 'semantic-orange', value: '#f2994a', usage: '平台 triage 徽章' },
  { id: 'tk-red-icon', group: 'semantic', name: 'icon-red-soft', value: '#e57373', usage: 'AlertCircle icon（告警行内 icon）' },
  { id: 'tk-green-icon', group: 'semantic', name: 'icon-green-deep', value: '#27a66b', usage: 'CheckCircle2 icon（验收/动态行内 icon）' },
  // 字号与字重
  { id: 'tk-fs-11', group: 'type', name: 'text-[11px]', value: '11px', usage: '计数 / 时间戳 / 组描述（配 font-mono tabular-nums）' },
  { id: 'tk-fs-12', group: 'type', name: 'text-[12px]', value: '12px', usage: '摘要 / 次级说明' },
  { id: 'tk-fs-13', group: 'type', name: 'text-[13px]', value: '13px', usage: '主文本 / 行标题' },
  { id: 'tk-fs-15', group: 'type', name: 'text-[15px]', value: '15px', usage: '详情标题 / 聚类名（配 font-semibold 600）' },
  { id: 'tk-fw', group: 'type', name: '字重阶梯', value: '400 / 500 / 600', usage: '常规 / 行标题 / 详情标题' },
  // 圆角
  { id: 'tk-r-4', group: 'radius', name: 'rounded-[4px]', value: '4px', usage: '徽章 / label' },
  { id: 'tk-r-5', group: 'radius', name: 'rounded-[5px]', value: '5px', usage: 'icon 容器 / avatar' },
  { id: 'tk-r-6', group: 'radius', name: 'rounded-[6px]', value: '6px', usage: '行 / 卡片 / 按钮（全平台统一）' },
  { id: 'tk-r-full', group: 'radius', name: 'rounded-full', value: '9999px', usage: 'pill tab / filter tab / 选中 pill' },
  // 布局尺寸
  { id: 'tk-rail', group: 'layout', name: 'rail 48px', value: 'w-12 (48px)', usage: '侧栏图标 Rail' },
  { id: 'tk-panel-w', group: 'layout', name: 'panel 244px', value: 'w-[244px]', usage: '侧栏文字 panel（合计侧栏 292px）' },
  { id: 'tk-kb-rail', group: 'layout', name: 'KB 分类 rail 210px', value: 'w-[210px]', usage: '设计知识库分类 rail' },
  { id: 'tk-detail-rail', group: 'layout', name: '详情 rail 365px', value: 'w-[365px]', usage: 'Properties / 知识详情右栏' },
  { id: 'tk-row-h', group: 'layout', name: 'h-8', value: '32px', usage: 'nav row 统一行高（renderNavRow）' },
  { id: 'tk-header-h', group: 'layout', name: 'h-11', value: '44px', usage: 'Header / 详情顶栏高度' },
  { id: 'tk-max-w', group: 'layout', name: 'max-w-[720px]', value: '720px', usage: '正文列宽（KB 卡片列 / 流程时间线）' },
  // 数字与间距
  { id: 'tk-mono', group: 'numeric', name: 'font-mono + tabular-nums', value: '等宽数字', usage: '计数 / 时间戳 / Step 计数（数字不跳动）' },
  { id: 'tk-gap-row', group: 'numeric', name: 'space-y-0.5', value: '2px', usage: '组内行距（列表行之间）' },
  { id: 'tk-gap-inline', group: 'numeric', name: 'gap-1.5 / gap-2', value: '6px / 8px', usage: '行内元素间距（icon-文字-徽章）' },
  { id: 'tk-pad-row', group: 'numeric', name: 'px-2 py-2', value: '8px', usage: '列表行内边距基准' }
];
