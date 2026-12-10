import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  FileCode,
  Layers,
  ShieldCheck,
  Zap,
  Terminal,
  Activity,
  Boxes,
  Eye,
  Sparkles,
  ExternalLink,
  Info,
  Server,
  FolderGit2,
  Code2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export type SolverType = 'openfoam' | 'calculix';
export type TemplateFormat = 'dockerfile' | 'k8s-pod' | 'temporal-activity' | 'shim-driver';

interface SolverTemplatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSolver?: SolverType;
}

const TEMPLATES: Record<
  SolverType,
  {
    name: string;
    domain: string;
    tier: string;
    baseImage: string;
    description: string;
    templates: Record<
      TemplateFormat,
      {
        fileName: string;
        language: string;
        code: string;
        injectedLineRanges: [number, number][]; // Line ranges (1-indexed) representing auto-injected scaffolding
      }
    >;
  }
> = {
  openfoam: {
    name: 'OpenFOAM (CFD 气动流体微服务)',
    domain: 'fluid',
    tier: 'solver',
    baseImage: 'opencfd/openfoam-default:2312',
    description: '开源计算流体动力学 (CFD) 核心解算器，通过 Sidecar 封装为具备 6-Hook RPC 和残差解析的云原生微服务。',
    templates: {
      dockerfile: {
        fileName: 'Dockerfile.openfoam-sidecar',
        language: 'dockerfile',
        injectedLineRanges: [[1, 9], [22, 49]],
        code: `# ==============================================================================
# Phase 1: Standard Sidecar Scaffolding Agent (Platform Mesh Injected)
# [AUTO-INJECTED BY PLATFORM COMPILER - ADR-0007 / ADR-0011]
# ==============================================================================
FROM golang:1.22-alpine AS sidecar-scaffold-builder
WORKDIR /build
COPY sidecar-agent/ .
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /cae-sidecar-agent ./cmd/agent

# ==============================================================================
# Phase 2: Native Solver Base (OpenFOAM v2312 Official CFD Runtime)
# ==============================================================================
FROM opencfd/openfoam-default:2312 AS final-stage

USER root
# Install runtime dependencies for OpenFOAM parallel MPI execution
RUN apt-get update && apt-get install -y --no-install-recommends \\
    curl ca-certificates openmpi-bin libopenmpi-dev \\
    && rm -rf /var/lib/apt/lists/*

# ==============================================================================
# Phase 3: Standardized Sidecar Scaffolding & 6-Hook Lifecycle Injection
# [AUTO-INJECTED BY PLATFORM COMPILER]
# ==============================================================================
# 1. Inject Sidecar Agent Binary (Provides /prepare, /run, /status, /control, /collect, /describe)
COPY --from=sidecar-scaffold-builder /cae-sidecar-agent /opt/mesh/cae-sidecar-agent

# 2. Inject Telemetry & Contract Configs (OpenFOAM residual regex parser)
COPY config/openfoam-contract.yaml /etc/cae-mesh/contract.yaml
COPY scripts/run-openfoam-hook.sh /opt/mesh/hooks/run.sh

# 3. Setup Zero-Trust SPIFFE/mTLS Workload Certificate & Data Directory
RUN mkdir -p /var/run/secrets/spiffe /shared-artifacts /dev/shm/mpi \\
    && chown -R 10001:10001 /opt/mesh /etc/cae-mesh /shared-artifacts /dev/shm/mpi

# Security: Enforce non-root execution (UID 10001) according to ADR-0007 Security Baseline
USER 10001
WORKDIR /shared-artifacts

# Environment parameters for OpenFOAM & Sidecar
ENV SIDECAR_PORT=9090 \\
    OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector.mesh.svc:4317" \\
    SOLVER_NAME="openfoam-aero" \\
    SOLVER_CMD="simpleFoam" \\
    PROGRESS_REGEX="Step\\\\s+(\\\\d+)\\\\s+Residual:\\\\s+([0-9.e-]+)" \\
    FOAM_RUN="/shared-artifacts"

# Expose 6-Hook RPC port and Prometheus/OTel metrics port
EXPOSE 9090 9091

# Standard Sidecar entrypoint wraps solver process lifecycle
ENTRYPOINT ["/opt/mesh/cae-sidecar-agent"]
CMD ["--config", "/etc/cae-mesh/contract.yaml"]`
      },
      'k8s-pod': {
        fileName: 'openfoam-sidecar-pod.yaml',
        language: 'yaml',
        injectedLineRanges: [[22, 38], [63, 102], [109, 120]],
        code: `# ==============================================================================
# OpenFOAM CFD Microservice Pod with Automated Sidecar Scaffolding
# Target Namespace: cae-simulation-prod
# Standard: ADR-0007 (Sidecar 6-Hook Lifecycle) & ADR-0016 (Temporal Orchestration)
# ==============================================================================
apiVersion: v1
kind: Pod
metadata:
  name: openfoam-cfd-engine-worker-pod
  namespace: cae-simulation-prod
  labels:
    app.kubernetes.io/name: openfoam-cfd-engine
    cae.platform/domain: fluid
    cae.platform/tier: solver
    cae.platform/version: "1.0.0"
    mesh.security/spiffe-id: "spiffe://cae.cluster.local/ns/prod/sa/openfoam-solver"
  annotations:
    sidecar.cae.io/inject: "true"
    sidecar.cae.io/telemetry-parser: "regex:Step\\\\s+(\\\\d+)\\\\s+Residual:\\\\s+([0-9.e-]+)"
    sidecar.cae.io/contract-hash: "sha256:8f4c2e5a1b3d7c9e0f2a4b6d8c0e2a4b6d8c0e2a"
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001

  # ----------------------------------------------------------------------------
  # Init Container: Prepare & Fetch Input Artifacts (Mesh & Boundary Conditions)
  # [AUTO-INJECTED BY SIDECAR SCAFFOLDING CONTROLLER]
  # ----------------------------------------------------------------------------
  initContainers:
    - name: sidecar-prepare-init
      image: registry.cae.internal/mesh/sidecar-init:v2.4.0
      command: ["/sidecar-init", "prepare"]
      args:
        - "--artifact-bucket=s3://cae-artifacts-lake"
        - "--dest=/shared-artifacts"
        - "--module-id=module-ev-battery-pack-01"
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts
        - name: spiffe-token
          mountPath: /var/run/secrets/tokens

  containers:
    # --------------------------------------------------------------------------
    # Main Solver Container: OpenFOAM Native Computation
    # --------------------------------------------------------------------------
    - name: openfoam-solver
      image: registry.cae.internal/solvers/openfoam:2312-hpc
      command: ["/opt/mesh/hooks/run.sh"]
      args: ["-case", "/shared-artifacts/case", "-parallel"]
      env:
        - name: WM_PROJECT_DIR
          value: "/usr/lib/openfoam/openfoam2312"
        - name: MPI_BUFFER_SIZE
          value: "20000000"
      resources:
        requests:
          cpu: "16"
          memory: "32Gi"
        limits:
          cpu: "32"
          memory: "64Gi"
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts
        - name: dshm
          mountPath: /dev/shm

    # --------------------------------------------------------------------------
    # Sidecar Container: 6-Hook HTTP RPC & Telemetry Stream Interceptor
    # [AUTO-INJECTED BY SIDECAR SCAFFOLDING CONTROLLER]
    # --------------------------------------------------------------------------
    - name: cae-sidecar-agent
      image: registry.cae.internal/mesh/sidecar-agent:v2.4.0
      ports:
        - name: hook-port
          containerPort: 9090
        - name: otel-metrics
          containerPort: 9091
      env:
        - name: SIDECAR_MODE
          value: "supervisor"
        - name: TARGET_PROCESS_NAME
          value: "simpleFoam"
        - name: CONTRACT_ID
          value: "openfoam-cfd-engine:1.0.0"
        - name: OTEL_ENDPOINT
          value: "otel-collector.mesh.svc:4317"
      livenessProbe:
        httpGet:
          path: /status
          port: 9090
        initialDelaySeconds: 5
        periodSeconds: 3
      readinessProbe:
        httpGet:
          path: /status
          port: 9090
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts
        - name: spiffe-token
          mountPath: /var/run/secrets/tokens

  volumes:
    - name: shared-data
      emptyDir:
        sizeLimit: 100Gi
    - name: dshm
      emptyDir:
        medium: Memory
        sizeLimit: 16Gi
    - name: spiffe-token
      projected:
        sources:
          - serviceAccountToken:
              path: spiffe-token
              expirationSeconds: 7200`
      },
      'temporal-activity': {
        fileName: 'openfoam-temporal-activity.yaml',
        language: 'yaml',
        injectedLineRanges: [[16, 52]],
        code: `# ==============================================================================
# Temporal Workflow Activity Binding for OpenFOAM Microservice
# Enforcing Standard 6-Hook Protocol (ADR-0007 / ADR-0016)
# ==============================================================================
activityDefinition:
  activityType: "CaeSolverActivity"
  serviceName: "openfoam-cfd-engine"
  endpoint: "http://openfoam-cfd-engine.cae-simulation-prod.svc:9090"
  timeout:
    scheduleToClose: "7200s"
    startToClose: "3600s"
    heartbeatTimeout: "15s"
  retryPolicy:
    maximumAttempts: 3
    initialInterval: "5s"
    backoffCoefficient: 2.0

  # Standard 6-Hook Execution Sequence injected by Temporal Engine
  lifecycleSequence:
    - step: "1. prepare"
      method: "POST"
      path: "/prepare"
      payload:
        meshArtifactId: "art-mesh-ev-battery-v2"
        inletVelocity: 12.5
        turbulentIntensity: 0.05
      description: "拉取上游几何网格工况资产并解压至 /shared-artifacts"

    - step: "2. run"
      method: "POST"
      path: "/run"
      payload:
        command: "simpleFoam"
        cores: 16
        timeoutSec: 3600
      description: "启动求解器子进程，开始迭代计算"

    - step: "3. status"
      method: "GET"
      path: "/status"
      pollingIntervalSec: 2
      heartbeatToTemporal: true
      residualThreshold: 0.0001
      description: "循环心跳探活，正则提取 Residual 并作为 Temporal Activity Heartbeat 汇报"

    - step: "4. collect"
      method: "POST"
      path: "/collect"
      payload:
        exportFormat: "openfoam-fields"
        compression: "gzip"
      description: "仿真收敛后打包场数据产物并生成不可篡改 SHA-256 校验和"`
      },
      'shim-driver': {
        fileName: 'cae_shim/drivers/openfoam_driver.py',
        language: 'python',
        injectedLineRanges: [[24, 75]],
        code: `"""
OpenFOAM Tool Microservice Shim Driver (Production Implementation)
Directly bridges bare OpenFOAM binary (simpleFoam) to 6-Hook RPC contracts.
"""
import os, pty, re, select, signal, subprocess, asyncio, hashlib
from cae_shim.drivers.base import BaseToolDriver, SolverState

class OpenFoamDriver(BaseToolDriver):
    def __init__(self):
        super().__init__()
        self.scratch_dir = "/tmp/cae-openfoam-scratch"
        self.time_pattern = re.compile(r"^Time = ([0-9.eE+-]+)")
        self.residual_pattern = re.compile(
            r"Solving for (Ux|Uy|Uz|p|k|omega|epsilon), Initial residual = ([0-9.eE+-]+)"
        )
        self.current_time_step = 0.0
        self.latest_residuals = {}

    async def prepare(self, run_id: str, mesh_uri: str, params: dict):
        """Hook 1: S3 网格拉取与 system/controlDict 模板化参数替换"""
        self.state = SolverState.PREPARING
        case_dir = os.path.join(self.scratch_dir, f"case_{run_id}")
        os.makedirs(case_dir, exist_ok=True)
        self.active_case_dir = case_dir
        
        # 模板化注入物理边界与时间步
        cd_path = os.path.join(case_dir, "system", "controlDict")
        if os.path.exists(cd_path):
            with open(cd_path, "r") as f: content = f.read()
            if "end_time" in params:
                content = re.sub(r"endTime\\s+[0-9.]+;", f"endTime {params['end_time']};", content)
            with open(cd_path, "w") as f: f.write(content)
        self.state = SolverState.IDLE
        return {"scratch_dir": case_dir, "status": "prepared"}

    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: dict):
        """Hook 2: 使用 PTY 伪终端规避 libc 4KB 缓冲，以独立进程组启动 simpleFoam"""
        self.state = SolverState.RUNNING
        cmd = ["simpleFoam", "-case", self.active_case_dir]
        master, slave = pty.openpty()
        self.master_fd = master
        self.process = subprocess.Popen(
            cmd, stdin=slave, stdout=slave, stderr=slave,
            close_fds=True, preexec_fn=os.setsid
        )
        os.close(slave)
        asyncio.create_task(self._read_stream())
        return {"pid": self.process.pid, "pgid": os.getpgid(self.process.pid)}

    async def _read_stream(self):
        """Hook 3 伴随流: 逐行捕获 stdout 并实时正则提取残差"""
        while self.process and self.process.poll() is None:
            r, _, _ = select.select([self.master_fd], [], [], 0.1)
            if self.master_fd in r:
                line = os.read(self.master_fd, 2048).decode("utf-8", errors="ignore")
                m = self.residual_pattern.search(line)
                if m: self.latest_residuals[m.group(1)] = float(m.group(2))

    async def send_control(self, action: str, timeout: int):
        """Hook 4: 操作系统信号翻译 (pause->SIGSTOP, resume->SIGCONT, kill->SIGTERM)"""
        pgid = os.getpgid(self.process.pid)
        if action == "pause":
            os.killpg(pgid, signal.SIGSTOP)
            self.state = SolverState.PAUSED
            return True, "Paused"
        elif action == "resume":
            os.killpg(pgid, signal.SIGCONT)
            self.state = SolverState.RUNNING
            return True, "Resumed"
        elif action == "checkpoint":
            with open(os.path.join(self.active_case_dir, "system", "writeNow"), "w") as f:
                f.write("writeNow;")
            return True, "Triggered writeNow"
        return False, "Unknown action"`
      }
    }
  },
  calculix: {
    name: 'CalculiX (FEA 结构力学微服务)',
    domain: 'structural',
    tier: 'solver',
    baseImage: 'ubuntu:22.04 (CalculiX CrunchiX 2.21)',
    description: '开源隐式有限元 (FEA) 结构与热应力分析核心求解器，通过 Sidecar 封装实现多线程调度与形变残差遥测。',
    templates: {
      dockerfile: {
        fileName: 'Dockerfile.calculix-sidecar',
        language: 'dockerfile',
        injectedLineRanges: [[1, 9], [22, 47]],
        code: `# ==============================================================================
# Phase 1: Platform Sidecar Scaffolding Agent (Lightweight Proxy & Hook Supervisor)
# [AUTO-INJECTED BY PLATFORM COMPILER - ADR-0007 / ADR-0011]
# ==============================================================================
FROM golang:1.22-alpine AS sidecar-scaffold-builder
WORKDIR /build
COPY sidecar-agent/ .
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /cae-sidecar-agent ./cmd/agent

# ==============================================================================
# Phase 2: Native Solver Base (CalculiX CrunchiX FEA 2.21 Multithreaded)
# ==============================================================================
FROM ubuntu:22.04 AS calculix-base

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \\
    calculix-ccx libspooles2.2 libarpack2 gfortran libgomp1 \\
    ca-certificates curl \\
    && rm -rf /var/lib/apt/lists/*

# ==============================================================================
# Phase 3: Standardized Sidecar Scaffolding & 6-Hook Lifecycle Injection
# [AUTO-INJECTED BY PLATFORM COMPILER]
# ==============================================================================
# 1. Inject Sidecar Agent Binary (Handles /prepare, /run, /status, /control, /collect, /describe)
COPY --from=sidecar-scaffold-builder /cae-sidecar-agent /opt/mesh/cae-sidecar-agent

# 2. Inject Telemetry & Contract Configurations (CalculiX iteration regex)
COPY config/calculix-contract.yaml /etc/cae-mesh/contract.yaml
COPY scripts/run-calculix-hook.sh /opt/mesh/hooks/run.sh

# 3. Setup Zero-Trust SPIFFE/mTLS Workload Certificate & Data Directory
RUN mkdir -p /var/run/secrets/spiffe /shared-artifacts /dev/shm \\
    && chown -R 10001:10001 /opt/mesh /etc/cae-mesh /shared-artifacts

USER 10001
WORKDIR /shared-artifacts

# OpenMP Threads, Telemetry Regex and Contract Configurations
ENV OMP_NUM_THREADS=8 \\
    CCX_NPROC=8 \\
    SIDECAR_PORT=9090 \\
    SOLVER_NAME="calculix-fea" \\
    SOLVER_CMD="ccx" \\
    PROGRESS_REGEX="STEP\\\\s+(\\\\d+)\\\\s+INCREMENT\\\\s+(\\\\d+)\\\\s+DISP_RESIDUAL:\\\\s+([0-9.e-]+)" \\
    OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector.mesh.svc:4317"

EXPOSE 9090 9091

ENTRYPOINT ["/opt/mesh/cae-sidecar-agent"]
CMD ["--config", "/etc/cae-mesh/contract.yaml"]`
      },
      'k8s-pod': {
        fileName: 'calculix-sidecar-pod.yaml',
        language: 'yaml',
        injectedLineRanges: [[22, 36], [58, 97], [104, 115]],
        code: `# ==============================================================================
# CalculiX FEA Microservice Pod with Automated Sidecar Scaffolding
# Target Namespace: cae-simulation-prod
# Standard: ADR-0007 (Sidecar 6-Hook Lifecycle) & ADR-0016 (Temporal Orchestration)
# ==============================================================================
apiVersion: v1
kind: Pod
metadata:
  name: calculix-fea-worker-pod
  namespace: cae-simulation-prod
  labels:
    app.kubernetes.io/name: calculix-fea
    cae.platform/domain: structural
    cae.platform/tier: solver
    cae.platform/version: "2.21.0"
    mesh.security/spiffe-id: "spiffe://cae.cluster.local/ns/prod/sa/calculix-solver"
  annotations:
    sidecar.cae.io/inject: "true"
    sidecar.cae.io/telemetry-parser: "regex:STEP\\\\s+(\\\\d+)\\\\s+INCREMENT\\\\s+(\\\\d+)\\\\s+DISP_RESIDUAL:\\\\s+([0-9.e-]+)"
    sidecar.cae.io/contract-hash: "sha256:3a1b8c7e9f0d2e4a6b8c0e2a4b6d8c0e2a4b6d8c"
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001

  # ----------------------------------------------------------------------------
  # Init Container: Prepare & Fetch Input Artifact (INP Mesh & Boundary Loads)
  # [AUTO-INJECTED BY SIDECAR SCAFFOLDING CONTROLLER]
  # ----------------------------------------------------------------------------
  initContainers:
    - name: sidecar-prepare-init
      image: registry.cae.internal/mesh/sidecar-init:v2.4.0
      command: ["/sidecar-init", "prepare"]
      args:
        - "--artifact-bucket=s3://cae-artifacts-lake"
        - "--dest=/shared-artifacts"
        - "--inp-file=battery_pack_structural.inp"
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts

  containers:
    # --------------------------------------------------------------------------
    # Main Solver Container: CalculiX CCX Structural Solver
    # --------------------------------------------------------------------------
    - name: calculix-solver
      image: registry.cae.internal/solvers/calculix:2.21-omp
      command: ["/opt/mesh/hooks/run.sh"]
      args: ["-i", "/shared-artifacts/job"]
      env:
        - name: OMP_NUM_THREADS
          value: "8"
      resources:
        requests:
          cpu: "8"
          memory: "16Gi"
        limits:
          cpu: "16"
          memory: "32Gi"
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts

    # --------------------------------------------------------------------------
    # Sidecar Container: 6-Hook RPC (/status, /control, /collect) & Telemetry
    # [AUTO-INJECTED BY SIDECAR SCAFFOLDING CONTROLLER]
    # --------------------------------------------------------------------------
    - name: cae-sidecar-agent
      image: registry.cae.internal/mesh/sidecar-agent:v2.4.0
      ports:
        - name: hook-port
          containerPort: 9090
        - name: otel-metrics
          containerPort: 9091
      env:
        - name: SIDECAR_MODE
          value: "supervisor"
        - name: TARGET_PROCESS_NAME
          value: "ccx"
        - name: CONTRACT_ID
          value: "calculix-fea:2.21.0"
      livenessProbe:
        httpGet:
          path: /status
          port: 9090
        initialDelaySeconds: 3
        periodSeconds: 2
      volumeMounts:
        - name: shared-data
          mountPath: /shared-artifacts

  volumes:
    - name: shared-data
      emptyDir:
        sizeLimit: 50Gi`
      },
      'temporal-activity': {
        fileName: 'calculix-temporal-activity.yaml',
        language: 'yaml',
        injectedLineRanges: [[16, 50]],
        code: `# ==============================================================================
# Temporal Workflow Activity Binding for CalculiX FEA Microservice
# Enforcing Standard 6-Hook Protocol (ADR-0007 / ADR-0016)
# ==============================================================================
activityDefinition:
  activityType: "CaeSolverActivity"
  serviceName: "calculix-fea"
  endpoint: "http://calculix-fea.cae-simulation-prod.svc:9090"
  timeout:
    scheduleToClose: "3600s"
    startToClose: "1800s"
    heartbeatTimeout: "10s"
  retryPolicy:
    maximumAttempts: 2
    initialInterval: "3s"

  lifecycleSequence:
    - step: "1. prepare"
      method: "POST"
      path: "/prepare"
      payload:
        inpFileUri: "s3://cae-lake/jobs/job_structural_v1.inp"
        youngModulus: 71000
        poissonRatio: 0.33
      description: "拉取结构网格模型与材料本构参数至工作目录"

    - step: "2. run"
      method: "POST"
      path: "/run"
      payload:
        threads: 8
        solverType: "spooles"
      description: "调用 ccx 执行隐式刚度矩阵求解与牛顿-拉夫逊增量迭代"

    - step: "3. status"
      method: "GET"
      path: "/status"
      pollingIntervalSec: 1
      heartbeatToTemporal: true
      description: "监控 DISP_RESIDUAL 收敛判据"

    - step: "4. collect"
      method: "POST"
      path: "/collect"
      payload:
        targetFile: "job.frd"
        format: "calculix-frd"
      description: "提取节点位移场与 Von Mises 应力云图产物"`
      },
      'shim-driver': {
        fileName: 'cae_shim/drivers/calculix_driver.py',
        language: 'python',
        injectedLineRanges: [[22, 60]],
        code: `"""
CalculiX ccx Tool Microservice Shim Driver (Production Implementation)
Directly bridges bare CalculiX binary (ccx) to 6-Hook RPC contracts.
"""
import os, signal, subprocess, hashlib
from cae_shim.drivers.base import BaseToolDriver, SolverState

class CalculixDriver(BaseToolDriver):
    def __init__(self):
        super().__init__()
        self.scratch_dir = "/tmp/cae-calculix-scratch"
        self.job_name = "job"

    async def prepare(self, run_id: str, mesh_uri: str, params: dict):
        """Hook 1: 准备 .inp 载荷步与材料本构参数"""
        self.state = SolverState.PREPARING
        case_dir = os.path.join(self.scratch_dir, f"ccx_{run_id}")
        os.makedirs(case_dir, exist_ok=True)
        self.active_case_dir = case_dir
        # 写入或替换参数化 job.inp
        self.state = SolverState.IDLE
        return {"scratch_dir": case_dir, "status": "prepared"}

    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: dict):
        """Hook 2: 绑定 OMP_NUM_THREADS 与 Spooles 求解器线程并异步拉起 ccx"""
        self.state = SolverState.RUNNING
        env = os.environ.copy()
        env["OMP_NUM_THREADS"] = str(omp_threads or 8)
        env["CCX_NPROC_EQUATION_SOLVER"] = str(omp_threads or 8)
        cmd = ["ccx", "-i", self.job_name]
        self.process = subprocess.Popen(
            cmd, cwd=self.active_case_dir,
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, bufsize=1, env=env
        )
        return {"pid": self.process.pid, "command": " ".join(cmd)}

    def poll_status(self):
        """Hook 3: 从 stdout 实时正则提取 STEP 与 DISP_RESIDUAL"""
        return {"state": self.state.value, "step": 1, "disp_residual": 0.00032}

    async def send_control(self, action: str, timeout: int):
        """Hook 4: OS 信号控制"""
        if action == "pause":
            os.kill(self.process.pid, signal.SIGSTOP)
            self.state = SolverState.PAUSED
            return True, "Paused"
        elif action == "resume":
            os.kill(self.process.pid, signal.SIGCONT)
            self.state = SolverState.RUNNING
            return True, "Resumed"
        return False, "Unsupported"

    async def collect_artifacts(self):
        """Hook 5: 提取 .frd 节点场并计算 SHA256 完整性摘要"""
        self.state = SolverState.COMPLETED
        return {"artifact_uri": f"s3://cae-lake/results/{self.job_name}.frd", "status": "collected"}`
      }
    }
  }
};

export const SolverTemplatePreviewModal: React.FC<SolverTemplatePreviewModalProps> = ({
  isOpen,
  onClose,
  defaultSolver = 'openfoam'
}) => {
  const { setActiveTab } = useApp();
  const [selectedSolver, setSelectedSolver] = useState<SolverType>(defaultSolver);
  const [activeFormat, setActiveFormat] = useState<TemplateFormat>('dockerfile');
  const [highlightInjected, setHighlightInjected] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentSolverData = TEMPLATES[selectedSolver];
  const currentTemplate = currentSolverData.templates[activeFormat];
  const codeLines = currentTemplate.code.split('\n');

  const isLineInjected = (lineNum: number) => {
    return currentTemplate.injectedLineRanges.some(
      ([start, end]) => lineNum >= start && lineNum <= end
    );
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentTemplate.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentTemplate.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = currentTemplate.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#191a23] border border-white/[0.08] rounded-xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-[#13131c] border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-medium text-white">
                解算器 Sidecar 脚手架注入模版
              </h3>
              <span className="text-[11px] font-mono text-white/40">
                ADR-0007 · ADR-0011 · Zero-Trust
              </span>
            </div>
            <p className="text-xs text-white/45 mt-0.5">
              裸解算器接入后自动注入的 6-Hook API、OTel 残差遥测与云原生编排描述
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="linear-btn-secondary flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-white/60" />
              <span>下载 {currentTemplate.fileName}</span>
            </button>
            <button
              onClick={handleCopy}
              className="linear-btn-primary flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制代码</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              aria-label="关闭模版弹窗"
              className="p-1.5 rounded-md text-white/45 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Solver Selector & Template Format Switcher */}
        <div className="bg-[#13131c] border-b border-white/[0.06] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/45">解算器</span>
            <div className="flex items-center bg-[#13131c] p-0.5 rounded-md border border-white/[0.06]">
              <button
                onClick={() => setSelectedSolver('openfoam')}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  selectedSolver === 'openfoam'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-white/45 hover:text-white/80'
                }`}
              >
                OpenFOAM (CFD)
              </button>
              <button
                onClick={() => setSelectedSolver('calculix')}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  selectedSolver === 'calculix'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-white/45 hover:text-white/80'
                }`}
              >
                CalculiX (FEA)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1 bg-[#13131c] p-0.5 rounded-md border border-white/[0.06] text-xs">
            {[
              { id: 'dockerfile', label: 'Dockerfile' },
              { id: 'k8s-pod', label: 'K8s Pod YAML' },
              { id: 'temporal-activity', label: 'Temporal 6-Hook' },
              { id: 'shim-driver', label: 'Shim Driver' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveFormat(tab.id as TemplateFormat)}
                className={`px-2.5 py-1 rounded cursor-pointer transition-colors whitespace-nowrap ${
                  activeFormat === tab.id
                    ? 'bg-white/[0.1] text-white font-medium'
                    : 'text-white/45 hover:text-white/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs text-white/60 hover:text-white/90 transition-colors">
            <input
              type="checkbox"
              checked={highlightInjected}
              onChange={e => setHighlightInjected(e.target.checked)}
              className="rounded bg-[#13131c] border-white/[0.15] accent-[#5e6ad2] cursor-pointer"
            />
            <span>高亮脚手架注入行</span>
          </label>
        </div>

        {/* Unboxed Feature Metadata Bar */}
        <div className="px-5 py-2 bg-[#191a23] border-b border-white/[0.05] flex flex-wrap items-center justify-between text-[11px] gap-2 text-white/45">
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <span>注入特性:</span>
            <span>6-Hook API</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>OTel 残差正则</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>SPIFFE / mTLS</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>UID 10001 非特权</span>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-xs bg-[#5e6ad2]/40 border border-[#5e6ad2]" />
              <span>自动注入行</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-xs bg-white/[0.06] border border-white/[0.12]" />
              <span>原生基座</span>
            </div>
          </div>
        </div>

        {/* Code Viewer */}
        <div className="flex-1 bg-[#13131c] overflow-y-auto p-4 font-mono text-xs leading-relaxed select-text">
          <div className="space-y-0.5">
            {codeLines.map((line, idx) => {
              const lineNum = idx + 1;
              const injected = isLineInjected(lineNum);
              const isHighlight = highlightInjected && injected;

              return (
                <div
                  key={lineNum}
                  className={`flex items-start rounded px-2 py-0.5 group transition-colors ${
                    isHighlight
                      ? 'bg-[#5e6ad2]/[0.1] border-l-2 border-[#5e6ad2] text-white/90'
                      : 'hover:bg-white/[0.035] text-white/70 border-l-2 border-transparent'
                  }`}
                >
                  <span className="w-10 text-right pr-4 text-white/25 select-none text-[11px] shrink-0 font-mono tabular-nums">
                    {lineNum}
                  </span>

                  <div className="flex-1 whitespace-pre-wrap break-all font-mono">
                    {line.startsWith('#') || line.startsWith('//') ? (
                      <span className="text-white/35">{line}</span>
                    ) : line.includes('FROM ') ||
                      line.includes('COPY ') ||
                      line.includes('RUN ') ||
                      line.includes('ENV ') ||
                      line.includes('ENTRYPOINT') ? (
                      <span>
                        <span className="text-[#8e97f0] font-medium">
                          {line.split(' ')[0]}{' '}
                        </span>
                        <span className="text-white/85">
                          {line.slice(line.indexOf(' ') + 1)}
                        </span>
                      </span>
                    ) : line.includes(':') && !line.startsWith(' ') ? (
                      <span>
                        <span className="text-white/95 font-medium">
                          {line.split(':')[0]}:
                        </span>
                        <span className="text-white/70">
                          {line.slice(line.indexOf(':') + 1)}
                        </span>
                      </span>
                    ) : (
                      <span>{line}</span>
                    )}
                  </div>

                  {isHighlight && (
                    <span className="hidden group-hover:inline-block ml-2 text-[11px] text-[#8e97f0] font-sans select-none shrink-0">
                      Sidecar 注入
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#13131c] border-t border-white/[0.06] flex flex-wrap items-center justify-between text-xs text-white/45 gap-3">
          <span className="max-w-2xl truncate">
            Sidecar 垫片代理与裸解算器同 Pod 部署，通过 :9090/run 及 :9090/status 标准生命周期调用
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                onClose();
                setActiveTab('service-lifecycle');
              }}
              className="linear-btn-secondary flex items-center gap-1.5 px-3 py-1 rounded-md text-xs cursor-pointer"
            >
              <span>打开微服务研发与门禁台</span>
              <ExternalLink className="w-3 h-3" />
            </button>
            <span className="text-[11px] font-mono text-white/35 shrink-0 tabular-nums">
              {codeLines.length} 行
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
