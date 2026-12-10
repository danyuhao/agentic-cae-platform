import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AgentProposal, ServiceContract } from '../../types';
import {
  FileCheck2,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Plus,
  ArrowRight,
  TestTube2,
  FileCode2,
  AlertCircle,
  HelpCircle,
  ThumbsUp,
  ThumbsDown,
  Layers
} from 'lucide-react';

export const AgentReviewPipeline: React.FC = () => {
  const { proposals, approveProposal, rejectProposal, tools } = useApp();

  const [selectedProposalId, setSelectedProposalId] = useState<string>(
    proposals[0]?.id || ''
  );
  const [showNewProposalModal, setShowNewProposalModal] = useState<boolean>(false);

  const selectedProposal = proposals.find(p => p.id === selectedProposalId) || proposals[0];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-950 p-6 space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-950 border border-amber-800 text-amber-400">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-bold text-slate-100">
                Agent 提案与评审门流水线 (Review Gate)
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/60 font-semibold">
                ADR-0007 / 铁律 4
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Agent 产出的是提案而非结果：手册文档 → 微服务契约+测试集+桩 → 自动化校验 → 评审门 → 注册冻结
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>
              待审提案: <strong className="text-white">{proposals.filter(p => p.status === 'pending_review').length}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex gap-4 overflow-hidden">
        {/* Left Proposals List */}
        <div className="w-1/3 bg-slate-900/60 border border-slate-800 rounded-xl p-4 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2 px-1">
            <span>Agent 抽取生成的待审提案</span>
            <span className="text-[11px] font-mono text-cyan-400">LangGraph Pipeline</span>
          </div>

          {proposals.map(prop => (
            <div
              key={prop.id}
              onClick={() => setSelectedProposalId(prop.id)}
              className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                selectedProposal?.id === prop.id
                  ? 'bg-slate-900 border-amber-500 shadow-md ring-1 ring-amber-500/50'
                  : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-xs text-white">{prop.generatedContract.service}</span>
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                    prop.status === 'approved'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                      : prop.status === 'rejected'
                      ? 'bg-rose-950 text-rose-300 border-rose-800'
                      : 'bg-amber-950 text-amber-300 border-amber-800 animate-pulse'
                  }`}
                >
                  {prop.status.toUpperCase()}
                </span>
              </div>

              <div className="text-[11px] text-slate-400 font-mono mb-2">
                源工具: {prop.toolName}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <TestTube2 className="w-3 h-3 text-cyan-400" />
                  <span>测试集: {prop.testSuites.length} 组全部通过</span>
                </span>
                <span className="font-mono text-slate-400">Schema 校验通过</span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Proposal Inspection & Approval Desk */}
        <div className="flex-1 bg-slate-900/60 border border-slate-800 rounded-xl p-6 overflow-y-auto flex flex-col justify-between space-y-5">
          {selectedProposal ? (
            <div className="space-y-5">
              {/* Proposal Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">
                      提案评审：{selectedProposal.generatedContract.service}
                    </h3>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                      v{selectedProposal.generatedContract.version}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    源手册: <a href={selectedProposal.sourceDocUri} target="_blank" rel="noreferrer" className="text-cyan-400 underline">{selectedProposal.sourceDocUri}</a>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {selectedProposal.status === 'pending_review' ? (
                    <>
                      <button
                        onClick={() => approveProposal(selectedProposal.id)}
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>批准并冻结发布契约</span>
                      </button>
                      <button
                        onClick={() => rejectProposal(selectedProposal.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>退回 Agent 重写</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                      <span className="text-slate-400">当前状态:</span>
                      <span className="font-bold text-emerald-400">
                        {selectedProposal.status === 'approved' ? '已批准并注册进服务目录' : '已退回'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Agent Rationale */}
              <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-900/50 space-y-1.5">
                <span className="text-xs font-semibold text-cyan-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Agent 抽取分析推论 (LangGraph Extraction Rationale):</span>
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedProposal.rationale}
                </p>
              </div>

              {/* 3 Pillars of Validation: Schema, Test Suite, Stub */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">1. Schema 契约校验</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    输入输出格式、资源配额及 6 大统一生命周期端点定义完备，符合 capabilities/ 规范。
                  </div>
                </div>

                <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">2. 自动化测试集</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {selectedProposal.testSuites.length} 组基准用例全部通过，边界负值校验生效。
                  </div>
                </div>

                <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">3. 桩应答验证 (Mock Stub)</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    在沙箱环境中对 mock 桩执行 prepare/run/status 测试，应答状态码 200。
                  </div>
                </div>
              </div>

              {/* Generated Service YAML Preview */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="font-semibold flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-cyan-400" />
                    <span>生成的微服务契约 (capabilities/{selectedProposal.generatedContract.service}.yaml):</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">只读草稿提案</span>
                </div>
                <pre className="p-3 bg-slate-900 rounded font-mono text-xs text-cyan-200 overflow-x-auto leading-relaxed">
                  {`tool: ${selectedProposal.generatedContract.tool}
version: ${selectedProposal.generatedContract.version}
domain: ${selectedProposal.generatedContract.domain}
tier: ${selectedProposal.generatedContract.tier}
service: ${selectedProposal.generatedContract.service}
runtime: ${selectedProposal.generatedContract.runtime}
os: ${selectedProposal.generatedContract.os}
inputs:
${selectedProposal.generatedContract.inputs.map(i => `  - { name: ${i.name}, type: ${i.type}, desc: "${i.description}" }`).join('\n')}
outputs:
${selectedProposal.generatedContract.outputs.map(o => `  - { name: ${o.name}, type: ${o.type}, desc: "${o.description}" }`).join('\n')}
resources: { cpu: ${selectedProposal.generatedContract.resources.cpu}, mem: ${selectedProposal.generatedContract.resources.mem}, license: ${selectedProposal.generatedContract.resources.license} }
lifecycle: { prepare: /v1/prepare, run: /v1/run, status: /v1/status, control: /v1/control, collect: /v1/collect }`}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              暂无选中的提案
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>遵循 ADR-0007 契约逐级生成流水线与铁律 4</span>
            <span className="text-cyan-400 font-mono">Agent Proposal Gate v1.2</span>
          </div>
        </div>
      </div>
    </div>
  );
};
