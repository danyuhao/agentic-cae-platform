import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { buildApiPivotRows, buildHomeInboxData, HomeInboxItem } from '../../utils/inventoryUtils';
import { DigitalTask, GitPrReviewItem, TaskActivityItem } from '../../types';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Clock,
  GitPullRequest,
  MessageSquare,
  User
} from 'lucide-react';

type SelectedEntry =
  | { kind: 'pr'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'item'; id: string };

// Detail sections for the right Properties rail (hairline divided, per Linear spec)
interface PropertyRow {
  label: string;
  value: React.ReactNode;
}

interface InboxDetailModel {
  key: string;
  code: string;
  title: string;
  description: string;
  statusLabel: string;
  statusDot: string; // tailwind bg class
  statusTone: string; // tailwind text class
  events: TaskActivityItem[];
  propertyRows: PropertyRow[];
  labels: string[];
  related: { id: string; label: string; title: string; onClick: () => void }[];
  cta: { label: string; onClick: () => void };
  /** 用户消息引用块（Linear 通知详情形态：actor + 相对时间 + 消息正文） */
  quote?: { author: string; kind: 'human' | 'agent'; timeAgo: string };
}

// Minor (trivial) events get folded into a "Show N events" summary row, Linear-style.
// Rule: system events without detail, or status/link/assignment verbs without detail.
const isMinorEvent = (e: TaskActivityItem) =>
  !e.detail && (/^(moved|changed|added|linked|assigned|updated|started|finished)/i.test(e.action) || e.actorType === 'system');

export const HomeWorkstation: React.FC = () => {
  const {
    proposals,
    auditLogs,
    workflowRuns,
    workflows,
    services,
    hosts,
    toolHealthMetrics,
    artifacts,
    digitalTasks,
    gitPrs,
    digitalEmployees,
    currentWorkspace,
    setActiveTab,
    setSelectedWorkflow,
    setSelectedArtifactForModal,
    setSelectedTaskId,
    setActiveNavId
  } = useApp();

  const [inboxFilter, setInboxFilter] = useState<'all' | 'attention' | 'messages' | 'updates'>('all');
  const [selectedEntry, setSelectedEntry] = useState<SelectedEntry | null>(null);
  const [showMinorEvents, setShowMinorEvents] = useState(false);
  const [draft, setDraft] = useState('');
  const [replies, setReplies] = useState<Record<string, TaskActivityItem[]>>({});

  const apiRows = useMemo(
    () =>
      buildApiPivotRows({
        workflows,
        services,
        hosts,
        workflowRuns,
        toolHealthMetrics
      }),
    [workflows, services, hosts, workflowRuns, toolHealthMetrics]
  );

  const inbox = useMemo(
    () =>
      buildHomeInboxData({
        proposals,
        auditLogs,
        workflowRuns,
        workflows,
        hosts,
        apiRows
      }),
    [proposals, auditLogs, workflowRuns, workflows, hosts, apiRows]
  );

  const reviewTasks = digitalTasks.filter(t => t.status === 'in_review');
  const pendingPrs = gitPrs.filter(p => p.status === 'pending_review');

  const handleItemAction = (item: HomeInboxItem) => {
    if (item.workflowId) {
      const targetWf = workflows.find(w => w.id === item.workflowId);
      if (targetWf) setSelectedWorkflow(targetWf);
    }
    if (item.artifactId) {
      const art = artifacts.find(a => a.id === item.artifactId) || artifacts[0];
      if (art) {
        setSelectedArtifactForModal(art);
        return;
      }
    }
    setActiveTab(item.targetTab);
  };

  const renderToneIcon = (tone: HomeInboxItem['tone'], group: HomeInboxItem['group']) => {
    if (group === 'completed') {
      return <CheckCircle2 className="w-[15px] h-[15px] text-[#27a66b] shrink-0" strokeWidth={1.6} />;
    }
    if (tone === 'rose') {
      return <AlertCircle className="w-[15px] h-[15px] text-[#e57373] shrink-0" strokeWidth={1.6} />;
    }
    return <Clock className="w-[15px] h-[15px] text-[#e59325] shrink-0" strokeWidth={1.6} />;
  };

  const triageItems = inbox.needsAttention;
  const recentUpdates = [...inbox.inProgress, ...inbox.completed];
  // Defensive: HMR may keep a pre-messages useMemo cache alive for one render.
  const inboxMessages = inbox.messages ?? [];

  const attentionCount = pendingPrs.length + triageItems.length + reviewTasks.length;

  // ---------------------------------------------------------------
  // Detail model builders (PR / Task / generic inbox item)
  // ---------------------------------------------------------------

  const buildPrDetail = (pr: GitPrReviewItem): InboxDetailModel => ({
    key: `pr:${pr.id}`,
    code: `PR #${pr.prNumber}`,
    title: pr.title,
    description: pr.summary,
    statusLabel: 'Pending Review',
    statusDot: 'bg-[#e59325]',
    statusTone: 'text-[#e59325]',
    events: [
      {
        id: `${pr.id}-e1`,
        actor: pr.authorAgent,
        actorType: 'agent',
        action: 'opened PR',
        timestampLabel: pr.updatedLabel,
        detail: `${pr.repo}@${pr.branch} · +${pr.diffStats.additions} −${pr.diffStats.deletions} · ${pr.diffStats.filesChanged} files`
      },
      {
        id: `${pr.id}-e2`,
        actor: 'CAE Platform',
        actorType: 'system',
        action: 'added links',
        timestampLabel: pr.updatedLabel
      },
      {
        id: `${pr.id}-e3`,
        actor: 'CAE Platform',
        actorType: 'system',
        action: 'changed status to Pending Review',
        timestampLabel: pr.updatedLabel
      }
    ],
    propertyRows: [
      { label: 'Author', value: pr.authorAgent },
      { label: 'Repo', value: `${pr.repo}@${pr.branch}` },
      { label: 'Commit', value: <span className="font-mono text-[12px]">{pr.commitSha.slice(0, 7)}</span> },
      {
        label: 'Diff',
        value: (
          <span className="font-mono text-[12px] tabular-nums">
            <span className="text-[#27a66b]">+{pr.diffStats.additions}</span>{' '}
            <span className="text-[#e57373]">−{pr.diffStats.deletions}</span>{' '}
            <span className="text-white/45">· {pr.diffStats.filesChanged} files</span>
          </span>
        )
      },
      { label: 'Updated', value: pr.updatedLabel }
    ],
    labels: [pr.kind === 'microservice' ? 'microservice' : 'function'],
    related: [
      {
        id: `${pr.id}-rel-lifecycle`,
        label: pr.linkedLifecycleId || 'service-lifecycle',
        title: '代码检视 · 生命周期评审画布',
        onClick: () => {
          setActiveNavId('service-lifecycle');
          setActiveTab('service-lifecycle');
        }
      }
    ],
    cta: {
      label: '检视 PR',
      onClick: () => {
        setActiveNavId('service-lifecycle');
        setActiveTab('service-lifecycle');
      }
    }
  });

  const buildTaskDetail = (task: DigitalTask): InboxDetailModel => {
    const agent = digitalEmployees.find(a => a.id === task.delegateAgentId);
    return {
      key: `task:${task.id}`,
      code: task.code,
      title: task.title,
      description: task.description,
      statusLabel: 'In Review',
      statusDot: 'bg-[#27a66b]',
      statusTone: 'text-[#27a66b]',
      events: task.activities,
      propertyRows: [
        { label: 'Owner', value: task.ownerName },
        {
          label: 'Delegate',
          value: agent ? (
            <span className="flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5 text-[#8b95e8]" strokeWidth={1.6} />
              {agent.name}
            </span>
          ) : (
            'Unassigned'
          )
        },
        { label: 'Department', value: task.departmentLabel },
        { label: 'Updated', value: task.updatedLabel }
      ],
      labels: task.labels,
      related: (task.relatedTaskCodes || [])
        .map(code => {
          const rel = digitalTasks.find(t => t.code === code);
          if (!rel) return null;
          return {
            id: rel.id,
            label: rel.code,
            title: rel.title,
            onClick: () => {
              setSelectedTaskId(rel.id);
              setActiveTab('my-issues');
            }
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null),
      cta: {
        label: '在 My Issues 中验收',
        onClick: () => {
          setSelectedTaskId(task.id);
          setActiveTab('my-issues');
        }
      }
    };
  };

  const buildItemDetail = (item: HomeInboxItem): InboxDetailModel => {
    const toneMap: Record<HomeInboxItem['tone'], { dot: string; text: string }> = {
      rose: { dot: 'bg-[#e57373]', text: 'text-[#e57373]' },
      amber: { dot: 'bg-[#e59325]', text: 'text-[#e59325]' },
      indigo: { dot: 'bg-[#8b95e8]', text: 'text-[#8b95e8]' },
      emerald: { dot: 'bg-[#27a66b]', text: 'text-[#27a66b]' },
      neutral: { dot: 'bg-white/30', text: 'text-white/60' }
    };
    const tone = toneMap[item.tone];
    const isMessage = item.group === 'message' && item.actorKind && item.actorName;
    return {
      key: `item:${item.id}`,
      code: item.code,
      title: item.title,
      description: item.subtitle,
      statusLabel: item.statusLabel,
      statusDot: tone.dot,
      statusTone: tone.text,
      events: [
        {
          id: `${item.id}-e1`,
          actor: isMessage ? item.actorName! : 'CAE Platform',
          actorType: isMessage ? item.actorKind! : 'system',
          action: isMessage ? 'sent a message' : item.group === 'completed' ? 'finished' : 'created',
          timestampLabel: item.timeAgo || item.metaRight,
          detail: isMessage ? item.message : item.subtitle
        },
        {
          id: `${item.id}-e2`,
          actor: 'CAE Platform',
          actorType: 'system',
          action: 'changed status',
          timestampLabel: item.metaRight
        },
        {
          id: `${item.id}-e3`,
          actor: 'CAE Platform',
          actorType: 'system',
          action: 'added links',
          timestampLabel: item.metaRight
        }
      ],
      propertyRows: [
        { label: 'Type', value: item.group === 'message' ? '用户消息' : item.group === 'attention' ? '待裁决' : item.group === 'completed' ? '已完成' : '进行中' },
        { label: 'Scope', value: isMessage ? (item.actorKind === 'agent' ? '数字员工' : '工程师') : item.roleTag === 'maintainer' ? 'Maintainer' : 'Engineer' },
        { label: 'Updated', value: item.metaRight }
      ],
      labels: [],
      related: [],
      cta: { label: item.actionLabel, onClick: () => handleItemAction(item) },
      quote: isMessage ? { author: item.actorName!, kind: item.actorKind!, timeAgo: item.timeAgo || item.metaRight } : undefined
    };
  };

  const detail: InboxDetailModel | null = useMemo(() => {
    if (!selectedEntry) return null;
    if (selectedEntry.kind === 'pr') {
      const pr = gitPrs.find(p => p.id === selectedEntry.id);
      return pr ? buildPrDetail(pr) : null;
    }
    if (selectedEntry.kind === 'task') {
      const task = digitalTasks.find(t => t.id === selectedEntry.id);
      return task ? buildTaskDetail(task) : null;
    }
    const item = [...inbox.needsAttention, ...inbox.inProgress, ...inbox.completed, ...inboxMessages].find(i => i.id === selectedEntry.id);
    return item ? buildItemDetail(item) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEntry, gitPrs, digitalTasks, inbox]);

  const submitReply = () => {
    const text = draft.trim();
    if (!text || !detail) return;
    const entry: TaskActivityItem = {
      id: `${detail.key}-reply-${Date.now()}`,
      actor: '我',
      actorType: 'human',
      action: 'commented',
      timestampLabel: 'just now',
      detail: text
    };
    setReplies(prev => ({ ...prev, [detail.key]: [...(prev[detail.key] || []), entry] }));
    setDraft('');
  };

  const openEntry = (entry: SelectedEntry) => {
    setSelectedEntry(entry);
    setShowMinorEvents(false);
    setDraft('');
  };

  // Master-detail: entries currently visible in the left rail, in display order
  const visibleEntries = useMemo(() => {
    const list: SelectedEntry[] = [];
    if (inboxFilter === 'all' || inboxFilter === 'messages') {
      inboxMessages.forEach(m => list.push({ kind: 'item', id: m.id }));
    }
    if (inboxFilter === 'all' || inboxFilter === 'attention') {
      pendingPrs.forEach(p => list.push({ kind: 'pr', id: p.id }));
      reviewTasks.forEach(t => list.push({ kind: 'task', id: t.id }));
      triageItems.forEach(i => list.push({ kind: 'item', id: i.id }));
    }
    if (inboxFilter === 'all' || inboxFilter === 'updates') {
      recentUpdates.forEach(i => list.push({ kind: 'item', id: i.id }));
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxFilter, inboxMessages, pendingPrs, reviewTasks, triageItems, recentUpdates]);

  // Keep the selection inside the visible rail; default-select the first entry
  useEffect(() => {
    const exists = selectedEntry && visibleEntries.some(e => e.kind === selectedEntry.kind && e.id === selectedEntry.id);
    if (!exists && visibleEntries.length > 0) {
      setSelectedEntry(visibleEntries[0]);
      setShowMinorEvents(false);
      setDraft('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleEntries, selectedEntry]);

  // ---------------------------------------------------------------
  // DETAIL PANE (rendered into right column of the master-detail split)
  // ---------------------------------------------------------------
  const renderDetailPane = () => {
    if (!detail) {
      return (
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <div className="text-[13px] text-[#5e636e]">选择左侧通知查看详情</div>
        </div>
      );
    }
    const majorEvents = detail.events.filter(e => !isMinorEvent(e));
    const minorEvents = detail.events.filter(isMinorEvent);
    const extraReplies = replies[detail.key] || [];
    // Major events in original order, then local replies appended at the end
    const timelineEvents = showMinorEvents ? [...detail.events, ...extraReplies] : [...majorEvents, ...extraReplies];
    const minorSummary = minorEvents
      .slice(0, 2)
      .map(e => e.action)
      .join(', ');

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Detail top bar: code + title + CTA (list stays resident, no back button) */}
        <div className="h-11 px-6 border-b border-white/[0.06] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[12px] text-[#9a9aa2] shrink-0">{detail.code}</span>
            <span className="text-[13px] text-[#e5e5ee] truncate">{detail.title}</span>
          </div>

          <button
            type="button"
            onClick={detail.cta.onClick}
            className="px-2.5 py-1 rounded-[6px] bg-white/[0.05] hover:bg-white/[0.09] text-[12px] text-[#e5e5ee] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <span>{detail.cta.label}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Two-column body: left main | right Properties rail (365px, Linear spec) */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left main content */}
          <div className="flex-1 overflow-y-auto px-8 lg:px-14 py-9">
            <div className="max-w-[780px] space-y-9">
              {/* Title + status badge + description */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 text-[12px]">
                  <span className={`flex items-center gap-1.5 font-mono ${detail.statusTone}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${detail.statusDot}`} />
                    {detail.statusLabel}
                  </span>
                  <span className="font-mono text-[#5e636e]">{detail.code}</span>
                </div>
                <h1 className="text-[24px] font-medium text-[#e5e5ee] tracking-tight leading-snug">
                  {detail.title}
                </h1>
                {detail.quote ? (
                  <div className="border-l-2 border-[#5e6ad2] pl-3 py-2 bg-white/[0.02] rounded-r-[6px]">
                    <div className="text-[12px] text-[#9a9aa2] mb-1">
                      {detail.quote.author} · {detail.quote.timeAgo}
                    </div>
                    <div className="text-[15px] text-[#e5e5ee] leading-relaxed">{detail.description}</div>
                  </div>
                ) : (
                  <p className="text-[15px] text-[#e5e5ee]/85 leading-relaxed">{detail.description}</p>
                )}
              </div>

              {/* Activity section — header 15px/600 per Linear spec (.9375rem + weight 600) */}
              <section className="space-y-5 pt-4 border-t border-white/[0.06]">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-[#e5e5ee]">Activity</h2>
                  <span className="text-[12px] text-[#9a9aa2] font-mono tabular-nums">
                    {detail.events.length + extraReplies.length} events
                  </span>
                </div>

                <div className="space-y-3">
                  {timelineEvents.map(act => (
                    <div key={act.id} className="flex items-start gap-2.5 text-[13px]">
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          act.actorType === 'agent'
                            ? 'bg-[#5e6ad2]'
                            : act.actorType === 'human'
                            ? 'bg-[#9a9aa2]'
                            : 'bg-[#27a66b]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[#e5e5ee] font-medium">{act.actor}</span>{' '}
                        <span className="text-[#9a9aa2]">{act.action}</span>{' '}
                        <span className="text-[#5e636e] text-[12px] ml-1">· {act.timestampLabel}</span>
                        {act.detail && (
                          <div className="text-[12px] text-[#9a9aa2] mt-0.5">{act.detail}</div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Folded minor events summary row ("Show 2 events: …"), Linear style */}
                  {!showMinorEvents && minorEvents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowMinorEvents(true)}
                      aria-expanded={false}
                      className="w-full px-2 -mx-2 py-1.5 rounded-[6px] text-left text-[13px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <Activity className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                      <span className="truncate">
                        Show {minorEvents.length} events: {minorSummary}
                        {minorEvents.length > 2 ? '…' : ''}
                      </span>
                    </button>
                  )}
                  {showMinorEvents && minorEvents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowMinorEvents(false)}
                      aria-expanded={true}
                      className="w-full px-2 -mx-2 py-1.5 rounded-[6px] text-left text-[13px] text-[#9a9aa2] hover:text-[#e5e5ee] hover:bg-white/[0.035] transition-colors cursor-pointer"
                    >
                      Hide {minorEvents.length} events
                    </button>
                  )}
                </div>

                {/* Leave a reply… (local mock, Enter to append) */}
                <div className="rounded-[8px] border border-white/[0.06] bg-white/[0.02] focus-within:border-white/[0.14] transition-colors">
                  <div className="flex items-center gap-2 px-3 py-2">
                    <MessageSquare className="w-3.5 h-3.5 text-[#5e636e] shrink-0" />
                    <input
                      type="text"
                      value={draft}
                      onChange={e => setDraft(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') submitReply();
                      }}
                      placeholder="Leave a reply…"
                      aria-label="回复此条消息"
                      className="flex-1 bg-transparent text-[13px] text-[#e5e5ee] placeholder:text-[#5e636e] focus:outline-none"
                    />
                    {draft.trim() && (
                      <button
                        type="button"
                        onClick={submitReply}
                        className="text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] transition-colors cursor-pointer shrink-0"
                      >
                        发送
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Right Properties rail — 365px, hairline-divided sections (Linear spec) */}
          <aside
            aria-label="属性侧栏"
            className="w-full lg:w-[365px] border-t lg:border-t-0 lg:border-l border-white/[0.06] bg-[#13131c] px-5 py-6 shrink-0 overflow-y-auto"
          >
            <div className="divide-y divide-white/[0.06]">
              {/* Properties block */}
              <div className="pb-4">
                <div className="px-2 text-[13px] font-medium text-[#9a9aa2]">Properties</div>
              </div>

              <div className="py-4 space-y-3 px-2">
                {detail.propertyRows.map(row => (
                  <div key={row.label} className="space-y-1">
                    <div className="text-[11px] text-[#5e636e]">{row.label}</div>
                    <div className="text-[13px] text-[#e5e5ee]">{row.value}</div>
                  </div>
                ))}
                <div className="space-y-1">
                  <div className="text-[11px] text-[#5e636e]">Status</div>
                  <div className={`flex items-center gap-1.5 text-[13px] font-mono ${detail.statusTone}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${detail.statusDot}`} />
                    {detail.statusLabel}
                  </div>
                </div>
              </div>

              {/* Labels */}
              {detail.labels.length > 0 && (
                <div className="py-4 px-2 space-y-1.5">
                  <div className="text-[13px] font-medium text-[#9a9aa2]">Labels</div>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.labels.map(label => (
                      <span
                        key={label}
                        className="px-2 py-0.5 rounded-[5px] bg-white/[0.04] border border-white/[0.06] text-[12px] text-[#e5e5ee]"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Related */}
              {detail.related.length > 0 && (
                <div className="py-4 px-2 space-y-1.5">
                  <div className="text-[13px] font-medium text-[#9a9aa2]">Related</div>
                  <div className="space-y-1">
                    {detail.related.map(rel => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={rel.onClick}
                        className="w-full text-left px-2 -mx-2 py-1.5 rounded-[6px] hover:bg-white/[0.035] flex items-center gap-2 text-[12px] text-[#9a9aa2] hover:text-[#e5e5ee] cursor-pointer transition-colors"
                      >
                        <span className="font-mono shrink-0">{rel.label}</span>
                        <span className="truncate">{rel.title}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0 ml-auto text-[#5e636e]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------
  // MASTER-DETAIL SHELL (Linear inbox: resident 340px notification
  // rail on the left, detail pane follows the selection on the right)
  // ---------------------------------------------------------------
  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#13131c]">
      {/* Full-bleed two-row header (Linear spec): Row1 = title + workspace; Row2 = pill filter tabs. No max-w centering. */}
      <div className="px-6 pt-3 pb-3 border-b border-white/[0.06] shrink-0 space-y-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13px] font-medium text-[#e5e5ee] shrink-0">Inbox</span>
          <span className="hidden md:inline font-mono text-[12px] text-[#5e636e] truncate">
            {currentWorkspace.name}
          </span>
        </div>

        <div role="tablist" aria-label="收件箱过滤" className="flex items-center gap-1 text-[13px]">
          {[
            { id: 'all', label: `全部 (${attentionCount + inboxMessages.length + recentUpdates.length})` },
            { id: 'attention', label: `需我裁决 (${attentionCount})` },
            { id: 'messages', label: `用户消息 (${inboxMessages.length})` },
            { id: 'updates', label: `动态同步 (${recentUpdates.length})` }
          ].map(tab => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={inboxFilter === tab.id}
              type="button"
              onClick={() => setInboxFilter(tab.id as any)}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                inboxFilter === tab.id
                  ? 'bg-white/[0.075] text-[#e5e5ee] font-medium'
                  : 'text-[#9a9aa2] hover:text-[#e5e5ee]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-detail split */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <aside className="w-[340px] shrink-0 border-r border-white/[0.06] overflow-y-auto">
          <div className="px-3 py-4 space-y-5">
            {(inboxFilter === 'all' || inboxFilter === 'messages') && (
              <section className="space-y-0.5">
                <div className="py-1 px-2 text-[11px] font-medium text-[#9a9aa2]">
                  用户消息 ({inboxMessages.length})
                </div>

                <div>
                  {inboxMessages.map(item => {
                    const selected = selectedEntry?.kind === 'item' && selectedEntry.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openEntry({ kind: 'item', id: item.id })}
                        className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                          selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                            {item.timeAgo}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1 min-w-0">
                          {item.actorKind === 'agent' ? (
                            <span
                              aria-label={item.actorName}
                              className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2]/20 flex items-center justify-center shrink-0"
                            >
                              <Bot className="w-2.5 h-2.5 text-[#8b95e8]" />
                            </span>
                          ) : (
                            <span
                              aria-label={item.actorName}
                              className="w-[18px] h-[18px] rounded-full bg-[#5e6ad2] flex items-center justify-center text-[9px] font-medium text-white shrink-0"
                            >
                              {item.actorName?.charAt(0)}
                            </span>
                          )}
                          <span className="text-[12px] text-[#9a9aa2] truncate">
                            {item.subtitle}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {(inboxFilter === 'all' || inboxFilter === 'attention') && (
            <section className="space-y-0.5">
              <div className="py-1 px-2 text-[11px] font-medium text-[#9a9aa2] flex items-center justify-between">
                <span>待检视 PR 与待裁决 ({attentionCount})</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('my-issues')}
                  className="text-[11px] text-[#5e636e] hover:text-[#e5e5ee] cursor-pointer transition-colors"
                >
                  My Issues →
                </button>
              </div>

              <div>
                {/* Digital Employee Git PRs Pending Review */}
                {pendingPrs.map(pr => {
                  const selected = selectedEntry?.kind === 'pr' && selectedEntry.id === pr.id;
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => openEntry({ kind: 'pr', id: pr.id })}
                      className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                          {pr.title}
                        </span>
                        <span className="text-[11px] font-mono text-[#e59325] shrink-0">待检视</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 min-w-0">
                        <GitPullRequest className="w-[14px] h-[14px] text-[#7c87e6] shrink-0" strokeWidth={1.6} />
                        <span className="text-[12px] text-[#9a9aa2] truncate">
                          {pr.authorAgent} · {pr.repo}@{pr.branch} (+{pr.diffStats.additions} -{pr.diffStats.deletions})
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Pending Digital Employee Reviews */}
                {reviewTasks.map(task => {
                  const selected = selectedEntry?.kind === 'task' && selectedEntry.id === task.id;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => openEntry({ kind: 'task', id: task.id })}
                      className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                          {task.title}
                        </span>
                        <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                          {task.updatedLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 min-w-0">
                        <Clock className="w-[14px] h-[14px] text-[#27a66b] shrink-0" strokeWidth={1.6} />
                        <span className="text-[12px] text-[#9a9aa2] truncate">
                          {task.code} · {task.executionSummary}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Platform Triage Items */}
                {triageItems.map(item => {
                  const selected = selectedEntry?.kind === 'item' && selectedEntry.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openEntry({ kind: 'item', id: item.id })}
                      className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                          {item.title}
                        </span>
                        <span
                          className={`text-[11px] font-mono shrink-0 ${
                            item.tone === 'rose' ? 'text-[#e57373]' : 'text-[#e59325]'
                          }`}
                        >
                          {item.metaRight}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 min-w-0">
                        {renderToneIcon(item.tone, item.group)}
                        <span className="text-[12px] text-[#9a9aa2] truncate">
                          {item.code} · {item.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {(inboxFilter === 'all' || inboxFilter === 'updates') && (
            <section className="space-y-0.5">
              <div className="py-1 text-[12px] font-medium text-[#9a9aa2]">
                近期平台与血缘动态 ({recentUpdates.length})
              </div>

              <div>
                {recentUpdates.map(item => {
                  const selected = selectedEntry?.kind === 'item' && selectedEntry.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openEntry({ kind: 'item', id: item.id })}
                      className={`w-full px-2 py-2 rounded-[6px] text-left transition-colors cursor-pointer ${
                        selected ? 'bg-white/[0.075]' : 'hover:bg-white/[0.035]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[13px] font-medium text-[#e5e5ee] truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] font-mono text-[#5e636e] shrink-0">
                          {item.metaRight}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 min-w-0">
                        {renderToneIcon(item.tone, item.group)}
                        <span className="text-[12px] text-[#9a9aa2] truncate">
                          {item.code} · {item.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          </div>
        </aside>

        {/* Right detail pane follows the left selection */}
        {renderDetailPane()}
      </div>
    </div>
  );
};
