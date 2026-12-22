import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { HomeWorkstation } from './components/home/HomeWorkstation';
import { MyIssuesView } from './components/tasks/MyIssuesView';
import { KnowledgeView } from './components/knowledge/KnowledgeView';
import { DocumentsView } from './components/documents/DocumentsView';
import { AgentHubView } from './components/agent/AgentHubView';
import { ModuleWorkspace } from './components/module/ModuleWorkspace';
import { WorkflowStudio } from './components/workflow/WorkflowStudio';
import { RegistryView } from './components/registry/RegistryView';
import { CapacityScheduler } from './components/capacity/CapacityScheduler';
import { HostsView } from './components/capacity/HostsView';
import { SidecarMeshView } from './components/mesh/SidecarMeshView';
import { ProvisionView } from './components/provision/ProvisionView';
import { ServiceLifecycleManager } from './components/lifecycle/ServiceLifecycleManager';
import { ArtifactViewerModal } from './components/artifacts/ArtifactViewerModal';
import { GeminiAgentAssistant } from './components/agent/GeminiAgentAssistant';
import { CommandPalette } from './components/layout/CommandPalette';
import { WorkspaceActionModal } from './components/layout/WorkspaceActionModal';
import { WorkspaceFunctionsView } from './components/workspace/WorkspaceFunctionsView';
import { WorkspaceOverview } from './components/workspace/WorkspaceOverview';

const MainLayout: React.FC = () => {
  const { activeTab } = useApp();
  const isReviewWorkspace = activeTab === 'service-lifecycle' || activeTab === 'agent-gate';

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#13131c] font-sans text-[#e5e5ee] selection:bg-[#5e6ad2]/30 selection:text-white">
      <Sidebar />
      <div className={`flex-1 flex flex-col overflow-hidden ${isReviewWorkspace ? 'p-0' : 'p-2 pl-0'}`}>
        <div className={`flex-1 flex flex-col overflow-hidden bg-[#13131c] ${isReviewWorkspace ? '' : 'rounded-xl border border-white/[0.06]'}`}>
          {!isReviewWorkspace && <Header />}
          <main className="flex-1 flex flex-col overflow-hidden relative">
            {(activeTab === 'inbox' || activeTab === 'home') && <HomeWorkstation />}
            {activeTab === 'my-issues' && <MyIssuesView />}
            {activeTab === 'knowledge' && <KnowledgeView />}
            {activeTab === 'documents' && <DocumentsView />}
            {activeTab === 'agent-hub' && <AgentHubView />}
            {activeTab === 'module-view' && <ModuleWorkspace />}
            {activeTab === 'ws-overview' && <WorkspaceOverview />}
            {activeTab === 'ws-functions' && <WorkspaceFunctionsView />}
            {activeTab === 'workflows' && <WorkflowStudio />}
            {isReviewWorkspace && <ServiceLifecycleManager />}
            {activeTab === 'registry' && <RegistryView />}
            {activeTab === 'capacity' && <CapacityScheduler />}
            {activeTab === 'hosts' && <HostsView />}
            {activeTab === 'mesh-security' && <SidecarMeshView />}
            {activeTab === 'provision' && <ProvisionView />}
          </main>
        </div>
      </div>
      <ArtifactViewerModal />
      <GeminiAgentAssistant />
      <CommandPalette />
      <WorkspaceActionModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
