import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, ArrowRight, Download } from 'lucide-react';

export const ArtifactViewerModal: React.FC = () => {
  const { selectedArtifactForModal, setSelectedArtifactForModal } = useApp();
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);

  if (!selectedArtifactForModal) return null;

  const art = selectedArtifactForModal;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#191a23] border border-white/[0.08] rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-white text-[15px]">{art.name}</h3>
              <span className="text-[11px] font-mono text-white/45">
                {art.type} · {art.size}
              </span>
            </div>
            <p className="text-xs text-white/45 mt-0.5">
              生成服务: <span className="font-mono text-white/75">{art.generatedByService}</span> · {art.generatedAt}
            </p>
          </div>

          <button
            onClick={() => setSelectedArtifactForModal(null)}
            aria-label="关闭产物预览"
            className="p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/[0.05] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div className="p-4 bg-[#13131c] border border-white/[0.06] rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white/85">
                三维物理场切片与云图重构
              </span>
              <span className="text-[11px] font-mono text-white/40">
                HDF5 / VTK Tensor Mesh
              </span>
            </div>

            <div className="h-64 rounded-lg bg-[#13131c] border border-white/[0.05] p-4 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute inset-0 flex items-center justify-center opacity-80">
                {art.type === 'loss_distribution' && (
                  <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.32)_0%,_rgba(225,29,72,0.22)_40%,_rgba(30,58,138,0.1)_70%,_transparent_100%)]" />
                )}
                {art.type === 'temperature_field' && (
                  <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_rgba(239,68,68,0.32)_0%,_rgba(234,179,8,0.25)_35%,_rgba(16,185,129,0.18)_65%,_transparent_100%)]" />
                )}
                {art.type === 'stress_strain' && (
                  <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_rgba(147,51,234,0.32)_0%,_rgba(59,130,246,0.25)_40%,_rgba(16,185,129,0.14)_70%,_transparent_100%)]" />
                )}
              </div>

              <div className="relative z-10 flex items-start justify-between text-xs">
                <div className="bg-[#13131c]/90 p-2.5 rounded-lg border border-white/[0.06] text-[11px] font-mono space-y-1">
                  <div className="text-white/90 font-medium">
                    {art.type === 'loss_distribution' && '电磁铁损与绕组焦耳热分布 (kW/m³)'}
                    {art.type === 'temperature_field' && '共轭传热稳态温度场分布 (°C)'}
                    {art.type === 'stress_strain' && '定子机壳 Von-Mises 热应力场 (MPa)'}
                  </div>
                  {Object.entries(art.metadata).map(([k, v]) => (
                    <div key={k} className="text-white/50">
                      <span>{k}: </span>
                      <span className="text-white/85">{String(v)}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-[#13131c]/90 p-2 rounded-lg border border-white/[0.06] text-[11px] font-mono flex flex-col items-center gap-1">
                  <span className="text-white/75">MAX</span>
                  <div className="w-2.5 h-24 rounded bg-gradient-to-b from-rose-500 via-amber-400 via-emerald-400 to-blue-600 border border-white/[0.1]" />
                  <span className="text-white/75">MIN</span>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-white/60 bg-[#13131c]/85 px-3 py-1.5 rounded border border-white/[0.06]">
                <span>网格单元: 1,248,600 节点</span>
                <span>插值: RBF 高斯径向基</span>
                <span className="text-[#27a66b]">校核合格</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#13131c] border border-white/[0.06] rounded-xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white/85">产物 Lineage 血缘拓扑</span>
              <span className="text-[11px] font-mono text-white/40">BaaS ID: {art.id}</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-[#13131c] rounded-lg border border-white/[0.05] text-xs font-mono overflow-x-auto gap-3">
              <div className="p-2 bg-[#191a23] rounded border border-white/[0.06] text-center shrink-0">
                <span className="text-[11px] text-white/40 block">CAD 几何源</span>
                <span className="text-white/85">Motor_Stator.step</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-white/30 shrink-0" />

              <div className="p-2 bg-[#191a23] rounded border border-white/[0.06] text-center shrink-0">
                <span className="text-[11px] text-white/40 block">有限元网格</span>
                <span className="text-white/85">Mesh_Stator_v2.msh</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-white/30 shrink-0" />

              <div
                className={`p-2 rounded border text-center shrink-0 ${
                  art.id === 'art-em-loss-001'
                    ? 'bg-[#191a23] border-[#5e6ad2]/80 text-white'
                    : 'bg-[#191a23] border-white/[0.06] text-white/65'
                }`}
              >
                <span className="text-[11px] text-white/40 block">电磁损耗场</span>
                <span>Maxwell_Loss.h5</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-white/30 shrink-0" />

              <div
                className={`p-2 rounded border text-center shrink-0 ${
                  art.id === 'art-fluent-temp-003'
                    ? 'bg-[#191a23] border-[#5e6ad2]/80 text-white'
                    : 'bg-[#191a23] border-white/[0.06] text-white/65'
                }`}
              >
                <span className="text-[11px] text-white/40 block">流体温度场</span>
                <span>Fluent_Temp.dat</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-white/30 shrink-0" />

              <div
                className={`p-2 rounded border text-center shrink-0 ${
                  art.id === 'art-abaqus-stress-004'
                    ? 'bg-[#191a23] border-[#5e6ad2]/80 text-white'
                    : 'bg-[#191a23] border-white/[0.06] text-white/65'
                }`}
              >
                <span className="text-[11px] text-white/40 block">热应力 odb</span>
                <span>Abaqus_Stress.odb</span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/[0.06] flex items-center justify-between">
          <div className="text-xs text-white/45">
            {downloadMessage ? (
              <span className="text-[#27a66b]">{downloadMessage}</span>
            ) : (
              <span>数据与文档权限委托至磐石 BaaS 存储中心 (ADR-0004)</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedArtifactForModal(null)}
              className="linear-btn-ghost px-3.5 py-1.5 rounded-md text-xs cursor-pointer"
            >
              关闭
            </button>
            <button
              onClick={() => {
                setDownloadMessage(`已通过 Sidecar 授权令牌触发下载 [${art.name}]`);
                setTimeout(() => setDownloadMessage(null), 2500);
              }}
              className="linear-btn-primary px-4 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>下载产物</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
