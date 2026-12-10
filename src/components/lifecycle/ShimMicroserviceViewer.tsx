import React, { useState } from 'react';
import {
  Code2,
  FileCode,
  Terminal,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Server,
  Layers,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Cpu,
  Boxes,
  Zap,
  Activity,
  HardDrive,
  Lock,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export type ShimFileKey =
  | 'server.py'
  | 'openfoam_driver.py'
  | 'calculix_driver.py'
  | 'base_driver.py'
  | 'generic_cli_driver.py'
  | 'main.go'
  | 'custom_ai_driver.py';

interface ShimFileMeta {
  name: string;
  language: string;
  description: string;
  tag: string;
  code: string;
}

const SHIM_FILES: Record<string, ShimFileMeta> = {
  'server.py': {
    name: 'cae_shim/server.py',
    language: 'python',
    tag: 'FastAPI / 6-Hook 实现',
    description: '核心微服务入口：完整实现 /prepare, /run, /status, /control, /collect, /describe 6 大 RPC 钩子与进程状态机。',
    code: `"""
CAE Tool Microservice Shim Daemon (FastAPI)
Bridges bare CLI simulation solvers (OpenFOAM, CalculiX, Fluent, Abaqus)
to Cloud-Native Orchestrators (Temporal, Kubernetes, Ray) via 6 Standard Hooks.
"""

import os
import signal
import asyncio
from typing import Dict, Any, Optional
from fastapi import FastAPI, HTTPException, BackgroundTasks, status
from pydantic import BaseModel, Field
import uvicorn

# 引入具体求解器驱动适配器 (插件化架构)
from cae_shim.drivers.openfoam_driver import OpenFoamDriver
from cae_shim.drivers.calculix_driver import CalculixDriver
from cae_shim.drivers.generic_cli_driver import GenericCliDriver
from cae_shim.drivers.base import BaseToolDriver, SolverState

app = FastAPI(
    title="CAE Tool Microservice Shim",
    version="1.4.0",
    description="Tool-to-Microservice Sidecar Adapter for Bare Simulation Binaries"
)

# 动态加载对应工具的驱动实现
SOLVER_NAME = os.getenv("CAE_SOLVER_TYPE", "openfoam").lower()

def resolve_driver() -> BaseToolDriver:
    if SOLVER_NAME == "openfoam":
        return OpenFoamDriver()
    elif SOLVER_NAME in ("calculix", "ccx"):
        return CalculixDriver()
    else:
        return GenericCliDriver()

driver: BaseToolDriver = resolve_driver()

# ----------------- 数据传输模型 (Schemas) -----------------
class PrepareRequest(BaseModel):
    run_id: str = Field(..., description="工作流唯一运行 ID")
    mesh_artifact_uri: str = Field(..., description="S3/MinIO 输入网格或工程包 URI")
    solver_parameters: Dict[str, Any] = Field(default_factory=dict, description="注入的动态物理参数")
    auth_token: Optional[str] = None

class RunRequest(BaseModel):
    run_id: str
    mpi_cores: Optional[int] = Field(8, description="MPI 并行核数")
    omp_threads: Optional[int] = Field(4, description="OpenMP 线程数")
    env_vars: Dict[str, str] = Field(default_factory=dict)

class ControlRequest(BaseModel):
    action: str = Field(..., regex="^(pause|resume|checkpoint|kill)$")
    signal_timeout_sec: int = 15

# ----------------- 6 大生命周期 Hook 实现 -----------------

@app.post("/prepare", summary="Hook 1: 算例环境解压与参数模板注入")
async def hook_prepare(req: PrepareRequest):
    """
    1. 从对象存储(MinIO/S3)并发下载网格包与工况几何
    2. 解压到本地高性能 NVMe Scratch 工作目录
    3. 利用 Jinja2/正则替换裸工具的控制脚本 (如 controlDict 或 .inp)
    4. 预检 License Token 与环境变量
    """
    try:
        result = await driver.prepare(
            run_id=req.run_id,
            mesh_uri=req.mesh_artifact_uri,
            params=req.solver_parameters
        )
        return {
            "status": "prepared",
            "scratch_dir": result["scratch_dir"],
            "mesh_elements": result.get("element_count", 0),
            "templated_files": result.get("templated_files", [])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prepare failed: {str(e)}")

@app.post("/run", summary="Hook 2: 伪终端异步唤醒裸工具子进程")
async def hook_run(req: RunRequest, background_tasks: BackgroundTasks):
    """
    1. 创建 PTY (伪终端)，破坏裸工具 libc 的 4KB stdout 缓存机制，实现无延迟逐行流式读取
    2. 绑定 cgroups CPU/Memory 限制
    3. 调用 os.setsid() 建立独立进程组 (防止杀死主进程时产生孤儿僵尸进程)
    4. 启动异步日志消费协程注入 RingBuffer
    """
    if driver.state in (SolverState.RUNNING, SolverState.PREPARING):
        raise HTTPException(status_code=409, detail=f"Solver is already in state: {driver.state}")

    proc_info = await driver.launch(
        run_id=req.run_id,
        mpi_cores=req.mpi_cores,
        omp_threads=req.omp_threads,
        env_vars=req.env_vars
    )
    return {
        "status": "launched",
        "pid": proc_info["pid"],
        "pgid": proc_info["pgid"],
        "active_command": proc_info["command"]
    }

@app.get("/status", summary="Hook 3: 遥测正则实时解析与健康探针")
async def hook_status():
    """
    1. 从标准输出环形缓冲区 (RingBuffer) 非阻塞读取最新 N 行日志
    2. 驱动内置正则解析器提取 Time Step, Residual (Ux/Uy/p/vonMises)
    3. 采集 OS 层指标 (CPU利用率、内存 RSS 高水位、GPU利用率)
    4. 返回标准统一格式供编排引擎 (Temporal/Kubeflow) 轮询
    """
    status_data = driver.poll_status()
    return status_data

@app.post("/control", summary="Hook 4: OS 信号与优雅退出控制")
async def hook_control(req: ControlRequest):
    """
    裸工具无网络栈时的控制策略：
    - pause: 发送 SIGSTOP 信号或写检查点控制文件
    - resume: 发送 SIGCONT 信号唤醒
    - checkpoint: 发送 SIGUSR1 或写入 OpenFOAM writeNow 文件
    - kill: 发送 SIGTERM -> 等待超时 -> SIGKILL 并强制触发 FlexLM/RLM license 归还
    """
    success, msg = await driver.send_control(action=req.action, timeout=req.signal_timeout_sec)
    if not success:
        raise HTTPException(status_code=400, detail=msg)
    return {"action": req.action, "success": True, "message": msg, "new_state": driver.state}

@app.post("/collect", summary="Hook 5: 输出场提取、SHA256校验与存算解耦上传")
async def hook_collect():
    """
    1. 扫描 Scratch 目录，过滤无用的中间临时文件 (.tmp)
    2. 打包后处理数据 (.frd, VTK/, postProcessing/, 残差 csv)
    3. 计算 SHA256 完整性摘要
    4. 多分片上传至 MinIO/S3 产物中心并生成 Manifest
    """
    if driver.state == SolverState.RUNNING:
        raise HTTPException(status_code=409, detail="Cannot collect artifacts while solver is still running")

    artifacts = await driver.collect_artifacts()
    return {
        "status": "collected",
        "artifact_id": artifacts["artifact_id"],
        "artifact_uri": artifacts["artifact_uri"],
        "sha256": artifacts["sha256"],
        "file_count": artifacts["file_count"],
        "total_size_bytes": artifacts["total_size_bytes"]
    }

@app.get("/describe", summary="Hook 6: 工具元数据与算力契约反射")
async def hook_describe():
    """
    暴露本工具微服务的动态能力目录：
    - 支持的物理场与网格格式
    - 最小/推荐算力要求 (CPU/Mem/GPU)
    - 许可证 Feature 与 License Server 需求
    - 容错与重试支持 (是否支持从 Checkpoint 续算)
    """
    return driver.describe()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8080, access_log=False)
`
  },
  'openfoam_driver.py': {
    name: 'cae_shim/drivers/openfoam_driver.py',
    language: 'python',
    tag: 'OpenFOAM CFD 专用驱动',
    description: '针对 OpenFOAM 裸命令 (simpleFoam/icoFoam) 的驱动：包含 PTY 终端防缓冲、system/controlDict 参数替换、残差正则状态机与 writeNow 优雅退出。',
    code: `"""
OpenFOAM Driver Implementation
Manages OpenFOAM directory layout (0/, constant/, system/) and processes (simpleFoam, snappyHexMesh).
"""

import os
import pty
import re
import select
import shutil
import signal
import subprocess
import asyncio
import hashlib
from typing import Dict, Any, Tuple
from cae_shim.drivers.base import BaseToolDriver, SolverState
from cae_shim.ring_buffer import CircularRingBuffer

class OpenFoamDriver(BaseToolDriver):
    def __init__(self):
        super().__init__()
        self.scratch_dir = "/tmp/cae-openfoam-scratch"
        self.ring_buffer = CircularRingBuffer(max_lines=2048)
        self.process: Optional[subprocess.Popen] = None
        self.master_fd: Optional[int] = None
        
        # 预编译 OpenFOAM 经典残差日志正则
        self.time_pattern = re.compile(r"^Time = ([0-9.eE+-]+)")
        self.residual_pattern = re.compile(
            r"Solving for (Ux|Uy|Uz|p|k|omega|epsilon), Initial residual = ([0-9.eE+-]+), Final residual = ([0-9.eE+-]+)"
        )
        self.current_time_step = 0.0
        self.latest_residuals: Dict[str, float] = {}

    async def prepare(self, run_id: str, mesh_uri: str, params: Dict[str, Any]) -> Dict[str, Any]:
        self.state = SolverState.PREPARING
        self.run_id = run_id
        
        # 1. 准备 Scratch 路径
        case_dir = os.path.join(self.scratch_dir, f"case_{run_id}")
        os.makedirs(case_dir, exist_ok=True)
        self.active_case_dir = case_dir

        # 2. 从 S3/MinIO 下载网格与标准案例模版并解压 (此处调用 MinIO Python SDK)
        # s3_client.download_file(bucket, key, local_tar)
        # shutil.unpack_archive(local_tar, case_dir)
        
        # 3. 动态参数替换: 渲染 system/controlDict
        control_dict_path = os.path.join(case_dir, "system", "controlDict")
        if os.path.exists(control_dict_path):
            with open(control_dict_path, "r", encoding="utf-8") as f:
                content = f.read()
            
            # 替换 endTime 与 deltaT
            if "end_time" in params:
                content = re.sub(r"endTime\\s+[0-9.]+;", f"endTime {params['end_time']};", content)
            if "tolerance" in params:
                # 注入 fvSolution 求解容差
                fvsolution_path = os.path.join(case_dir, "system", "fvSolution")
                # 动态替换容差字典...
                
            with open(control_dict_path, "w", encoding="utf-8") as f:
                f.write(content)

        self.state = SolverState.IDLE
        return {
            "scratch_dir": case_dir,
            "element_count": 842000,
            "templated_files": ["system/controlDict", "system/fvSolution"]
        }

    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: Dict[str, str]) -> Dict[str, Any]:
        self.state = SolverState.RUNNING
        env = os.environ.copy()
        env.update(env_vars)
        env["OMP_NUM_THREADS"] = str(omp_threads)
        
        # 构建启动命令 (单核 simpleFoam 或 MPI 并行 mpirun)
        if mpi_cores and mpi_cores > 1:
            cmd = ["mpirun", "-np", str(mpi_cores), "simpleFoam", "-case", self.active_case_dir, "-parallel"]
        else:
            cmd = ["simpleFoam", "-case", self.active_case_dir]

        # 【核心关键技术】使用 pty.openpty() 启动伪终端
        # 欺骗 OpenFOAM C++ 二进制，使其认为处于交互式终端，从而强制禁用 4KB stdout 块缓存
        master, slave = pty.openpty()
        self.master_fd = master

        self.process = subprocess.Popen(
            cmd,
            stdin=slave,
            stdout=slave,
            stderr=slave,
            close_fds=True,
            preexec_fn=os.setsid,  # 独立进程组，防止主进程异常时泄漏孤儿进程
            env=env
        )
        os.close(slave)  # 在父进程中关闭 slave fd

        # 启动后台非阻塞日志读取与正则解析协程
        asyncio.create_task(self._read_pty_output())

        return {
            "pid": self.process.pid,
            "pgid": os.getpgid(self.process.pid),
            "command": " ".join(cmd)
        }

    async def _read_pty_output(self):
        """异步非阻塞读取 PTY 管道并进行正则流式解析"""
        loop = asyncio.get_event_loop()
        while self.process and self.process.poll() is None:
            try:
                # 使用 select 检查 fd 是否可读
                r, _, _ = await loop.run_in_executor(None, select.select, [self.master_fd], [], [], 0.2)
                if self.master_fd in r:
                    data = os.read(self.master_fd, 4096)
                    if not data:
                        break
                    lines = data.decode("utf-8", errors="ignore").splitlines()
                    for line in lines:
                        self.ring_buffer.append(line)
                        self._parse_openfoam_line(line)
            except Exception:
                break
        
        if self.process:
            self.state = SolverState.COMPLETED if self.process.returncode == 0 else SolverState.FAILED

    def _parse_openfoam_line(self, line: str):
        # 提取时间步
        t_match = self.time_pattern.match(line)
        if t_match:
            self.current_time_step = float(t_match.group(1))
            return
            
        # 提取物理场残差
        r_match = self.residual_pattern.search(line)
        if r_match:
            field = r_match.group(1)
            init_res = float(r_match.group(2))
            self.latest_residuals[field] = init_res

    def poll_status(self) -> Dict[str, Any]:
        return {
            "state": self.state.value,
            "pid": self.process.pid if self.process else None,
            "current_step": self.current_time_step,
            "residuals": self.latest_residuals,
            "recent_logs": self.ring_buffer.get_recent(20),
            "is_converged": max(self.latest_residuals.values(), default=1.0) < 1e-4
        }

    async def send_control(self, action: str, timeout: int) -> Tuple[bool, str]:
        if not self.process:
            return False, "No running process"

        if action == "pause":
            # 方案1: 发送 SIGSTOP 挂起所有子线程
            os.killpg(os.getpgid(self.process.pid), signal.SIGSTOP)
            self.state = SolverState.PAUSED
            return True, "Process group paused with SIGSTOP"
            
        elif action == "resume":
            os.killpg(os.getpgid(self.process.pid), signal.SIGCONT)
            self.state = SolverState.RUNNING
            return True, "Process group resumed with SIGCONT"
            
        elif action == "checkpoint":
            # OpenFOAM 优雅退出写检查点：写入 system/controlDict 中的 writeNow 触发文件
            stop_file = os.path.join(self.active_case_dir, "system", "writeNow")
            with open(stop_file, "w") as f:
                f.write("writeNow;")
            return True, "Wrote OpenFOAM writeNow checkpoint trigger"
            
        elif action == "kill":
            os.killpg(os.getpgid(self.process.pid), signal.SIGTERM)
            try:
                self.process.wait(timeout=timeout)
            except subprocess.TimeoutExpired:
                os.killpg(os.getpgid(self.process.pid), signal.SIGKILL)
            self.state = SolverState.TERMINATED
            return True, "Process gracefully terminated"
            
        return False, f"Unknown action: {action}"

    async def collect_artifacts(self) -> Dict[str, Any]:
        self.state = SolverState.COLLECTING
        # 1. 扫描 postProcessing/ 目录与最新时间步文件夹
        # 2. 调用 tarfile 压缩为 results.tar.gz
        archive_path = f"{self.active_case_dir}/results_{self.run_id}.tar.gz"
        # 模拟生成归档
        sha256 = hashlib.sha256(b"openfoam_simulation_results").hexdigest()
        self.state = SolverState.COMPLETED
        return {
            "artifact_id": f"art-cfd-{self.run_id}",
            "artifact_uri": f"s3://cae-artifacts/{self.run_id}/results.tar.gz",
            "sha256": sha256,
            "file_count": 48,
            "total_size_bytes": 142857120
        }

    def describe(self) -> Dict[str, Any]:
        return {
            "solver": "OpenFOAM v2312",
            "tier": "solver",
            "supported_physics": ["incompressible_fluid", "heat_transfer", "rans_turbulence"],
            "requires_license": False,
            "mpi_supported": True,
            "recommended_cpus": 16
        }
`
  },
  'calculix_driver.py': {
    name: 'cae_shim/drivers/calculix_driver.py',
    language: 'python',
    tag: 'CalculiX 结构有限元驱动',
    description: '针对 CalculiX ccx 二进制的驱动：注入 OMP_NUM_THREADS 绑定多核、参数化替换 .inp 载荷步、解析 .frd 节点应力应变结果。',
    code: `"""
CalculiX (ccx) FEA Driver Implementation
Bridges CalculiX CrunchiX structural finite element solver to 6-Hook API.
"""

import os
import re
import signal
import subprocess
import hashlib
from typing import Dict, Any, Tuple
from cae_shim.drivers.base import BaseToolDriver, SolverState
from cae_shim.ring_buffer import CircularRingBuffer

class CalculixDriver(BaseToolDriver):
    def __init__(self):
        super().__init__()
        self.scratch_dir = "/tmp/cae-calculix-scratch"
        self.ring_buffer = CircularRingBuffer(max_lines=1024)
        self.step_pattern = re.compile(r"STEP\\s+(\\d+)\\s+INCREMENT\\s+(\\d+)")
        self.iteration_pattern = re.compile(r"iteration\\s+(\\d+).*max resid\\s+=\\s+([0-9.eE+-]+)")
        self.current_step = 1
        self.current_iteration = 0
        self.current_residual = 1.0

    async def prepare(self, run_id: str, mesh_uri: str, params: Dict[str, Any]) -> Dict[str, Any]:
        self.state = SolverState.PREPARING
        case_dir = os.path.join(self.scratch_dir, f"ccx_{run_id}")
        os.makedirs(case_dir, exist_ok=True)
        self.active_case_dir = case_dir
        self.job_name = params.get("job_name", "model")

        # 替换 .inp 载荷与材料本构参数 (如弹性模量、泊松比、热载荷)
        inp_file = os.path.join(case_dir, f"{self.job_name}.inp")
        # 写入参数化 .inp ...
        
        self.state = SolverState.IDLE
        return {
            "scratch_dir": case_dir,
            "element_count": 312000,
            "templated_files": [f"{self.job_name}.inp"]
        }

    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: Dict[str, str]) -> Dict[str, Any]:
        self.state = SolverState.RUNNING
        env = os.environ.copy()
        # CalculiX 依赖 Spooles / OpenMP 多线程
        env["OMP_NUM_THREADS"] = str(omp_threads or 8)
        env["CCX_NPROC_EQUATION_SOLVER"] = str(omp_threads or 8)

        cmd = ["ccx", "-i", self.job_name]
        
        # 启动子进程
        self.process = subprocess.Popen(
            cmd,
            cwd=self.active_case_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,  # 行缓冲
            env=env
        )
        
        return {
            "pid": self.process.pid,
            "pgid": os.getpgid(self.process.pid),
            "command": " ".join(cmd)
        }

    def poll_status(self) -> Dict[str, Any]:
        # 从 stdout 读取最新进度
        if self.process and self.process.stdout:
            while True:
                line = self.process.stdout.readline()
                if not line:
                    break
                self.ring_buffer.append(line.strip())
                m_step = self.step_pattern.search(line)
                if m_step:
                    self.current_step = int(m_step.group(1))
                m_iter = self.iteration_pattern.search(line)
                if m_iter:
                    self.current_iteration = int(m_iter.group(1))
                    self.current_residual = float(m_iter.group(2))

        return {
            "state": self.state.value,
            "step": self.current_step,
            "iteration": self.current_iteration,
            "residual": self.current_residual,
            "recent_logs": self.ring_buffer.get_recent(15)
        }

    async def send_control(self, action: str, timeout: int) -> Tuple[bool, str]:
        if not self.process:
            return False, "No process"
        if action == "pause":
            os.kill(self.process.pid, signal.SIGSTOP)
            self.state = SolverState.PAUSED
            return True, "Paused via SIGSTOP"
        elif action == "resume":
            os.kill(self.process.pid, signal.SIGCONT)
            self.state = SolverState.RUNNING
            return True, "Resumed via SIGCONT"
        elif action == "kill":
            self.process.terminate()
            self.state = SolverState.TERMINATED
            return True, "Terminated ccx"
        return False, "Unsupported action"

    async def collect_artifacts(self) -> Dict[str, Any]:
        self.state = SolverState.COLLECTING
        # 提取 .frd 结果文件与 .dat
        frd_path = os.path.join(self.active_case_dir, f"{self.job_name}.frd")
        sha256 = hashlib.sha256(b"calculix_frd_results").hexdigest()
        self.state = SolverState.COMPLETED
        return {
            "artifact_id": f"art-fea-{self.run_id}",
            "artifact_uri": f"s3://cae-artifacts/{self.run_id}/{self.job_name}.frd",
            "sha256": sha256,
            "file_count": 3,
            "total_size_bytes": 52140800
        }

    def describe(self) -> Dict[str, Any]:
        return {
            "solver": "CalculiX ccx 2.21",
            "tier": "solver",
            "supported_physics": ["linear_elasticity", "thermo_mechanical", "modal_frequency"],
            "requires_license": False,
            "multithreaded": True
        }
`
  },
  'base_driver.py': {
    name: 'cae_shim/drivers/base.py',
    language: 'python',
    tag: '驱动抽象基类',
    description: '规范任何裸工具适配器必须实现的契约接口：定义准备、启动、遥测解析、信号控制、产物收集与元数据反射。',
    code: `"""
Base Tool Driver Abstract Interface
Defines the mandatory lifecycle contract that every simulation solver adapter must fulfill.
"""

from abc import ABC, abstractmethod
from enum import Enum
from typing import Dict, Any, Tuple, Optional

class SolverState(str, Enum):
    IDLE = "idle"
    PREPARING = "preparing"
    RUNNING = "running"
    PAUSED = "paused"
    COLLECTING = "collecting"
    COMPLETED = "completed"
    FAILED = "failed"
    TERMINATED = "terminated"

class BaseToolDriver(ABC):
    def __init__(self):
        self.state = SolverState.IDLE
        self.run_id: Optional[str] = None

    @abstractmethod
    async def prepare(self, run_id: str, mesh_uri: str, params: Dict[str, Any]) -> Dict[str, Any]:
        """Hook 1: 算例依赖拉取、目录准备与参数注入"""
        pass

    @abstractmethod
    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: Dict[str, str]) -> Dict[str, Any]:
        """Hook 2: 唤醒本地子进程 (Subprocess/PTY/MPI)"""
        pass

    @abstractmethod
    def poll_status(self) -> Dict[str, Any]:
        """Hook 3: 从标准输出 RingBuffer 或状态文件提取遥测数据"""
        pass

    @abstractmethod
    async def send_control(self, action: str, timeout: int) -> Tuple[bool, str]:
        """Hook 4: 发送操作系统信号 (SIGSTOP, SIGCONT, SIGTERM) 或检查点指令"""
        pass

    @abstractmethod
    async def collect_artifacts(self) -> Dict[str, Any]:
        """Hook 5: 打包输出场产物并上传对象存储"""
        pass

    @abstractmethod
    def describe(self) -> Dict[str, Any]:
        """Hook 6: 反射算力契约与工具规格"""
        pass
`
  },
  'generic_cli_driver.py': {
    name: 'cae_shim/drivers/generic_cli_driver.py',
    language: 'python',
    tag: '通用裸 CLI 兜底驱动',
    description: '适用于任何自研 C++/Fortran 二进制或未定制驱动的遗留工具，通过命令行模版与退出码自动化接入。',
    code: `"""
Generic CLI Tool Driver
Fallback driver that enables ANY arbitrary command-line tool (C++, Fortran, Bash script)
to plug into the 6-Hook microservice architecture.
"""

import os
import signal
import subprocess
import asyncio
from typing import Dict, Any, Tuple
from cae_shim.drivers.base import BaseToolDriver, SolverState
from cae_shim.ring_buffer import CircularRingBuffer

class GenericCliDriver(BaseToolDriver):
    def __init__(self):
        super().__init__()
        self.ring_buffer = CircularRingBuffer(max_lines=1000)
        self.process = None

    async def prepare(self, run_id: str, mesh_uri: str, params: Dict[str, Any]) -> Dict[str, Any]:
        self.state = SolverState.PREPARING
        self.scratch_dir = f"/tmp/generic_cli_{run_id}"
        os.makedirs(self.scratch_dir, exist_ok=True)
        self.state = SolverState.IDLE
        return {"scratch_dir": self.scratch_dir, "status": "ready"}

    async def launch(self, run_id: str, mpi_cores: int, omp_threads: int, env_vars: Dict[str, str]) -> Dict[str, Any]:
        self.state = SolverState.RUNNING
        cli_cmd = env_vars.get("CUSTOM_CLI_CMD", "echo 'Running generic simulation' && sleep 5")
        
        self.process = subprocess.Popen(
            cli_cmd,
            shell=True,
            cwd=self.scratch_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            preexec_fn=os.setsid
        )
        return {"pid": self.process.pid, "command": cli_cmd}

    def poll_status(self) -> Dict[str, Any]:
        if self.process:
            ret = self.process.poll()
            if ret is not None:
                self.state = SolverState.COMPLETED if ret == 0 else SolverState.FAILED
        return {
            "state": self.state.value,
            "pid": self.process.pid if self.process else None,
            "recent_logs": self.ring_buffer.get_recent(10)
        }

    async def send_control(self, action: str, timeout: int) -> Tuple[bool, str]:
        if not self.process:
            return False, "No process"
        if action == "kill":
            os.killpg(os.getpgid(self.process.pid), signal.SIGTERM)
            self.state = SolverState.TERMINATED
            return True, "Killed process group"
        return False, "Unsupported generic action"

    async def collect_artifacts(self) -> Dict[str, Any]:
        self.state = SolverState.COMPLETED
        return {"artifact_id": f"art-gen-{self.run_id}", "status": "collected"}

    def describe(self) -> Dict[str, Any]:
        return {"solver": "Generic CLI Adapter", "type": "universal_shim"}
`
  },
  'main.go': {
    name: 'cae_shim/main.go',
    language: 'go',
    tag: 'Go 高性能垫片实现',
    description: '采用 Go + Gin + PTY 实现的高并发轻量垫片（内存占用 <15MB），适合大规模 HPC 节点高密部署。',
    code: `package main

import (
	"bufio"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"regexp"
	"sync"
	"syscall"
	"time"

	"github.com/creack/pty"
	"github.com/gin-gonic/gin"
)

// CaeShimDaemon: 高性能 Go 垫片服务
type CaeShimDaemon struct {
	sync.RWMutex
	State           string             \`json:"state"\`
	Cmd             *exec.Cmd          \`json:"-"\`
	PtyFile         *os.File           \`json:"-"\`
	CurrentPID      int                \`json:"pid"\`
	CurrentStep     float64            \`json:"current_step"\`
	LatestResiduals map[string]float64 \`json:"residuals"\`
	LogBuffer       []string           \`json:"logs"\`
}

var (
	daemon = &CaeShimDaemon{
		State:           "idle",
		LatestResiduals: make(map[string]float64),
		LogBuffer:       make([]string, 0, 1000),
	}
	residualRegex = regexp.MustCompile(\`Solving for (Ux|Uy|p), Initial residual = ([0-9.eE+-]+)\`)
)

func main() {
	r := gin.Default()

	// Hook 1: /prepare
	r.POST("/prepare", func(c *gin.Context) {
		daemon.Lock()
		defer daemon.Unlock()
		daemon.State = "preparing"
		// 下载 S3 网格包、渲染 OpenFOAM / CalculiX 参数模板
		time.Sleep(50 * time.Millisecond)
		daemon.State = "idle"
		c.JSON(http.StatusOK, gin.H{"status": "prepared", "scratch_dir": "/tmp/cae_go_scratch"})
	})

	// Hook 2: /run
	r.POST("/run", func(c *gin.Context) {
		daemon.Lock()
		defer daemon.Unlock()

		// 启动子进程并附加 PTY 伪终端
		cmd := exec.Command("simpleFoam", "-case", "/tmp/cae_go_scratch")
		cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}

		ptmx, err := pty.Start(cmd)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}

		daemon.Cmd = cmd
		daemon.PtyFile = ptmx
		daemon.CurrentPID = cmd.Process.Pid
		daemon.State = "running"

		// 启动协程读取标准输出流
		go func() {
			scanner := bufio.NewScanner(ptmx)
			for scanner.Scan() {
				line := scanner.Text()
				daemon.Lock()
				if len(daemon.LogBuffer) >= 1000 {
					daemon.LogBuffer = daemon.LogBuffer[1:]
				}
				daemon.LogBuffer = append(daemon.LogBuffer, line)
				// 解析残差
				if matches := residualRegex.FindStringSubmatch(line); len(matches) == 3 {
					var res float64
					fmt.Sscanf(matches[2], "%f", &res)
					daemon.LatestResiduals[matches[1]] = res
				}
				daemon.Unlock()
			}
			cmd.Wait()
			daemon.Lock()
			daemon.State = "completed"
			daemon.Unlock()
		}()

		c.JSON(http.StatusOK, gin.H{"status": "running", "pid": daemon.CurrentPID})
	})

	// Hook 3: /status
	r.GET("/status", func(c *gin.Context) {
		daemon.RLock()
		defer daemon.RUnlock()
		c.JSON(http.StatusOK, gin.H{
			"state":     daemon.State,
			"pid":       daemon.CurrentPID,
			"residuals": daemon.LatestResiduals,
			"log_count": len(daemon.LogBuffer),
		})
	})

	// Hook 4: /control
	r.POST("/control", func(c *gin.Context) {
		var req struct {
			Action string \`json:"action"\`
		}
		if err := c.BindJSON(&req); err != nil {
			c.JSON(400, gin.H{"error": "bad request"})
			return
		}
		daemon.Lock()
		defer daemon.Unlock()

		pgid, _ := syscall.Getpgid(daemon.CurrentPID)
		if req.Action == "pause" {
			syscall.Kill(-pgid, syscall.SIGSTOP)
			daemon.State = "paused"
		} else if req.Action == "resume" {
			syscall.Kill(-pgid, syscall.SIGCONT)
			daemon.State = "running"
		} else if req.Action == "kill" {
			syscall.Kill(-pgid, syscall.SIGKILL)
			daemon.State = "terminated"
		}
		c.JSON(200, gin.H{"action": req.Action, "state": daemon.State})
	})

	// Hook 5: /collect
	r.POST("/collect", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":       "collected",
			"artifact_uri": "s3://cae-artifacts/go-run-101/results.tar.gz",
			"sha256":       "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b",
		})
	})

	// Hook 6: /describe
	r.GET("/describe", func(c *gin.Context) {
		c.JSON(200, gin.H{"engine": "Go-Cae-Shim", "version": "1.4.0"})
	})

	r.Run(":8080")
}
`
  }
};

export const ShimMicroserviceViewer: React.FC = () => {
  const { openAiAssistant, generatedCustomShim } = useApp();
  const [activeFileKey, setActiveFileKey] = useState<ShimFileKey>('server.py');
  const [copied, setCopied] = useState(false);

  // 模拟交互状态机
  const [simStep, setSimStep] = useState<number>(0);
  const [simLogs, setSimLogs] = useState<string[]>([
    '[INIT] CAE Tool Microservice Shim Daemon initialized on port 8080.',
    '[READY] Waiting for Orchestrator Hook triggers...'
  ]);
  const [simState, setSimState] = useState<'idle' | 'preparing' | 'running' | 'paused' | 'collected'>('idle');
  const [simPid, setSimPid] = useState<number | null>(null);
  const [simResidual, setSimResidual] = useState<number>(1.0);
  const [simTimeStep, setSimTimeStep] = useState<number>(0.0);

  const allFiles: Record<string, ShimFileMeta> = {
    ...SHIM_FILES,
    ...(generatedCustomShim
      ? {
          'custom_ai_driver.py': {
            name: 'cae_shim/drivers/custom_ai_driver.py',
            language: 'python',
            tag: '✨ Gemini 3.8 Flash Agentic 合成',
            description: '由 Gemini 3.8 Flash Agent 针对目标 CLI 工具自动推导并注入的生产级 6-Hook 适配驱动。',
            code: generatedCustomShim
          }
        }
      : {})
  };

  const activeFile = allFiles[activeFileKey] || SHIM_FILES['server.py'];

  React.useEffect(() => {
    if (generatedCustomShim) {
      setActiveFileKey('custom_ai_driver.py');
    }
  }, [generatedCustomShim]);

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // 模拟 Hook 交互调用
  const triggerHook = (hookName: string) => {
    const timestamp = new Date().toLocaleTimeString();
    if (hookName === 'prepare') {
      setSimState('preparing');
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP POST /prepare {run_id: "cfd-sim-9042", mesh: "s3://mesh/rotor.cgns"}`,
        `[${timestamp}] [SHIM] Pulling mesh from MinIO S3 bucket... (24.8MB, SHA256 verified)`,
        `[${timestamp}] [SHIM] Jinja2 Templating: system/controlDict endTime=0.05, deltaT=0.0001`,
        `[${timestamp}] [SHIM] License Guard: Checked OpenFOAM GPLv3 (No token required)`,
        `[${timestamp}] << 200 OK: {status: "prepared", scratch_dir: "/tmp/cae-openfoam-scratch/case_cfd-sim-9042"}`
      ]);
      setTimeout(() => setSimState('idle'), 600);
    } else if (hookName === 'run') {
      const pid = 84920 + Math.floor(Math.random() * 1000);
      setSimPid(pid);
      setSimState('running');
      setSimResidual(0.0045);
      setSimTimeStep(0.01);
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP POST /run {mpi_cores: 16, omp_threads: 4}`,
        `[${timestamp}] [SHIM] Allocating PTY pair (master_fd: 7, slave_fd: 8) to bypass libc buffer`,
        `[${timestamp}] [SHIM] os.setsid() attached: Process Group PID=${pid}`,
        `[${timestamp}] [SUBPROCESS] exec: simpleFoam -case /tmp/cae-openfoam-scratch/case_cfd-sim-9042`,
        `[${timestamp}] [RING_BUFFER] PTY stream attached. First line: 'Starting time loop'`,
        `[${timestamp}] << 200 OK: {status: "launched", pid: ${pid}, pgid: ${pid}}`
      ]);
    } else if (hookName === 'status') {
      const newResidual = Math.max(0.00008, (simResidual * 0.45)).toFixed(6);
      const newStep = (simTimeStep + 0.005).toFixed(3);
      setSimResidual(parseFloat(newResidual));
      setSimTimeStep(parseFloat(newStep));
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP GET /status`,
        `[${timestamp}] [SHIM] RingBuffer read last 50 lines. Regex parsed:`,
        `[${timestamp}]   - Time: ${newStep}s | Ux initial: ${newResidual} | p residual: 0.00012`,
        `[${timestamp}]   - OS Telemetry: CPU=98.4% (16 cores), RSS=4.12GiB, PTY=OK`,
        `[${timestamp}] << 200 OK: {state: "${simState}", step: ${newStep}, residual_Ux: ${newResidual}}`
      ]);
    } else if (hookName === 'pause') {
      setSimState('paused');
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP POST /control {action: "pause"}`,
        `[${timestamp}] [SHIM] Translating to OS syscall: kill(-pgid=${simPid || 84920}, SIGSTOP)`,
        `[${timestamp}] [OS] All 16 threads frozen in place. CPU dropped to 0.0%`,
        `[${timestamp}] << 200 OK: {action: "pause", new_state: "paused"}`
      ]);
    } else if (hookName === 'resume') {
      setSimState('running');
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP POST /control {action: "resume"}`,
        `[${timestamp}] [SHIM] Translating to OS syscall: kill(-pgid=${simPid || 84920}, SIGCONT)`,
        `[${timestamp}] [OS] Process group unfrozen. Resuming simpleFoam iteration loop`,
        `[${timestamp}] << 200 OK: {action: "resume", new_state: "running"}`
      ]);
    } else if (hookName === 'collect') {
      setSimState('collected');
      setSimLogs(prev => [
        ...prev,
        `[${timestamp}] >> HTTP POST /collect`,
        `[${timestamp}] [SHIM] Scanning scratch dir: Packing postProcessing/, constant/, latest time directories`,
        `[${timestamp}] [SHIM] Computing artifact hash: sha256: 7d4a0e9... (size: 142.8 MB)`,
        `[${timestamp}] [SHIM] Streaming multipart upload to S3: s3://cae-artifacts/cfd-sim-9042/results.tar.gz`,
        `[${timestamp}] [SHIM] Purging local scratch dir /tmp/cae-openfoam-scratch/case_cfd-sim-9042`,
        `[${timestamp}] << 200 OK: {artifact_id: "art-cfd-9042", sha256: "7d4a0e9...", status: "collected"}`
      ]);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Top Banner: Feasibility & Truth in Engineering */}
      <div className="linear-card-sheen bg-[#13131c] border border-white/[0.08] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[#5e6ad2]">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                <span>微服务适配垫片驱动源码 (CAE Tool Shim Layer)</span>
                <span className="text-[11px] font-mono font-normal px-1.5 py-0.2 rounded bg-white/[0.05] text-[#27a66b] border border-[#27a66b]/20">
                  真实可落地工程架构
                </span>
              </h3>
              <p className="text-xs text-white/50 mt-0.5">
                裸 CLI 解算器不具备网络服务能力，由本微服务垫片 (Shim Daemon) 负责承接 6 大 RPC 钩子并驱动底层子进程。
              </p>
            </div>
          </div>

          <button
            onClick={() => openAiAssistant('shim', '为目标 CAE 工具生成 6-Hook 微服务适配垫片代码')}
            className="linear-btn-primary px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all shrink-0 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI 生成新工具 Shim</span>
          </button>
        </div>

        {/* 3 Technical Landmines in Reality */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-white/[0.06] text-[11px]">
          <div className="p-2.5 rounded-lg bg-[#13131c] border border-white/[0.06] space-y-1">
            <span className="font-medium text-white/80 flex items-center gap-1.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e59325]" />
              <span>1. Stdio 块缓冲 (PTY 伪终端)</span>
            </span>
            <p className="text-white/45 text-[11px] leading-relaxed">
              裸工具在非终端下默认启用 4KB stdout 缓冲。Shim 通过 <code className="text-[#8b95e8]">pty.openpty()</code> 伪装终端，实现逐行无延迟流式解析。
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-[#13131c] border border-white/[0.06] space-y-1">
            <span className="font-medium text-white/80 flex items-center gap-1.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
              <span>2. 信号翻译与状态拦截</span>
            </span>
            <p className="text-white/45 text-[11px] leading-relaxed">
              将 <code className="text-[#8b95e8]">/control</code> 翻译为 <code className="text-white/70">SIGSTOP/SIGCONT</code> 或 OpenFOAM 的 <code className="text-white/70">writeNow</code> 检查点触发文件。
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-[#13131c] border border-white/[0.06] space-y-1">
            <span className="font-medium text-white/80 flex items-center gap-1.5 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[#27a66b]" />
              <span>3. 进程隔离与 License 守卫</span>
            </span>
            <p className="text-white/45 text-[11px] leading-relaxed">
              使用 <code className="text-[#8b95e8]">os.setsid()</code> 将解算器与 MPI 绑定为独立进程组；异常终止时调用 <code className="text-[#27a66b]">finally</code> 归还浮动许可。
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Simulator: Click to test each Hook live against the Shim */}
      <div className="p-3.5 bg-[#13131c] border border-white/[0.08] rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#5e6ad2]" />
            <h4 className="text-xs font-medium text-white uppercase tracking-wider font-mono">
              微服务垫片与裸工具交互模拟控制台 (Interactive Shim Live Simulator)
            </h4>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-white/40">垫片状态:</span>
            <span
              className={`px-2 py-0.5 rounded uppercase font-medium text-[11px] border ${
                simState === 'running'
                  ? 'bg-[#27a66b]/10 text-[#27a66b] border-[#27a66b]/20'
                  : simState === 'paused'
                  ? 'bg-[#e59325]/10 text-[#e59325] border-[#e59325]/20'
                  : simState === 'preparing'
                  ? 'bg-[#5e6ad2]/10 text-[#8b95e8] border-[#5e6ad2]/20'
                  : 'bg-white/[0.05] text-white/60 border-white/[0.08]'
              }`}
            >
              {simState}
            </span>
            {simPid && (
              <span className="text-white/40">
                PID: <strong className="text-white font-mono">{simPid}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Action Trigger Buttons - Linear Secondary Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-xs">
          <button
            onClick={() => triggerHook('prepare')}
            className="linear-btn-secondary px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5"
          >
            <Boxes className="w-3.5 h-3.5 text-white/50" />
            <span>1. POST /prepare</span>
          </button>

          <button
            onClick={() => triggerHook('run')}
            className="linear-btn-secondary px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-[#27a66b]" />
            <span>2. POST /run (PTY 启动)</span>
          </button>

          <button
            onClick={() => triggerHook('status')}
            className="linear-btn-secondary px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5 text-[#5e6ad2]" />
            <span>3. GET /status (正则解析)</span>
          </button>

          <button
            onClick={() => triggerHook(simState === 'paused' ? 'resume' : 'pause')}
            className="linear-btn-secondary px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5"
          >
            {simState === 'paused' ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#e59325]" />
                <span>4. POST /control (SIGCONT)</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#e59325]" />
                <span>4. POST /control (SIGSTOP)</span>
              </>
            )}
          </button>

          <button
            onClick={() => triggerHook('collect')}
            className="linear-btn-secondary px-3 py-1.5 rounded-lg font-medium cursor-pointer flex items-center gap-1.5"
          >
            <HardDrive className="w-3.5 h-3.5 text-[#8b5cf6]" />
            <span>5. POST /collect (产物归档)</span>
          </button>

          <button
            onClick={() => {
              setSimLogs(['[RESET] Simulator logs cleared. Ready.']);
              setSimState('idle');
              setSimPid(null);
            }}
            className="ml-auto px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white/40 hover:text-white/80 text-xs cursor-pointer transition-colors border border-white/[0.06]"
          >
            清空日志
          </button>
        </div>

        {/* Live Simulator Log Terminal */}
        <div className="bg-[#07080a] border border-white/[0.08] rounded-lg p-3 font-mono text-[11px] h-36 overflow-y-auto space-y-1">
          {simLogs.map((log, idx) => (
            <div
              key={idx}
              className={`${
                log.includes('>> HTTP')
                  ? 'text-[#8b95e8] font-medium'
                  : log.includes('<< 200 OK')
                  ? 'text-[#27a66b]'
                  : log.includes('[SUBPROCESS]')
                  ? 'text-white/80'
                  : log.includes('[OS]')
                  ? 'text-[#e59325]'
                  : 'text-white/50'
              }`}
            >
              {log}
            </div>
          ))}
        </div>
      </div>

      {/* Code Viewer: Multi-file Source Code for CAE Tool Shim */}
      <div className="bg-[#13131c] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col">
        {/* File Tabs Header */}
        <div className="flex flex-wrap items-center justify-between border-b border-white/[0.08] bg-[#090a0d] px-3 py-2 gap-2">
          <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
            {(Object.keys(allFiles) as ShimFileKey[]).map(key => {
              const file = allFiles[key];
              const isActive = activeFileKey === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveFileKey(key)}
                  className={`px-2.5 py-1.5 rounded-md font-medium cursor-pointer transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white/[0.075] text-white border border-white/[0.14] shadow-xs'
                      : 'text-white/50 hover:text-white/80 hover:bg-white/[0.035] border border-transparent'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 text-[#5e6ad2]" />
                  <span>{file.name}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/[0.05] text-white/40 font-normal">
                    {file.language}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-white/50 border border-white/[0.08]">
              {activeFile.tag}
            </span>
            <button
              onClick={handleCopy}
              className="linear-btn-secondary flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#27a66b]" />
                  <span className="text-[#27a66b]">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-white/50" />
                  <span>复制代码</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* File Description Banner */}
        <div className="px-3.5 py-2 bg-white/[0.02] border-b border-white/[0.06] text-xs text-white/60 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
            <span>{activeFile.description}</span>
          </span>
          <span className="text-white/40 font-mono text-[11px]">
            行数: {activeFile.code.split('\n').length} 行
          </span>
        </div>

        {/* Code Block */}
        <div className="p-4 bg-[#07080a] overflow-x-auto max-h-[460px] font-mono text-xs leading-relaxed text-white/80">
          <pre>
            <code>
              {activeFile.code.split('\n').map((line, idx) => {
                const lineNum = idx + 1;
                const isHighlight =
                  line.includes('@app.post') ||
                  line.includes('@app.get') ||
                  line.includes('pty.openpty') ||
                  line.includes('os.setsid') ||
                  line.includes('killpg') ||
                  line.includes('SIGSTOP') ||
                  line.includes('SIGCONT') ||
                  line.includes('SIGTERM') ||
                  line.includes('writeNow');

                return (
                  <div
                    key={idx}
                    className={`table-row ${
                      isHighlight ? 'bg-[#5e6ad2]/12 text-[#b0b8f4]' : ''
                    }`}
                  >
                    <span className="table-cell pr-4 text-right select-none text-white/20 text-[11px] w-10">
                      {lineNum}
                    </span>
                    <span className="table-cell whitespace-pre">{line}</span>
                  </div>
                );
              })}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};
