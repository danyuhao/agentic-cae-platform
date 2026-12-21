import {
  ToolContract,
  ServiceContract,
  WorkflowContract,
  EngineeringModule,
  HostProfile,
  ArtifactItem,
  AuditRecord,
  AgentProposal,
  WorkflowRunRecord,
  ServiceLifecycleItem,
  ToolHealthMetric
} from '../types';

export const INITIAL_TOOLS: ToolContract[] = [
  {
    tool: 'maxwell-em-solver',
    version: '2024.2',
    domain: 'em',
    docs: 'https://docs.ansys.internal/maxwell/2024r2/manual-snapshot.pdf',
    owner: 'team:electromagnetics',
    os: 'windows',
    licenseType: 'license-server',
    tokenCost: 2,
    description: '低频电磁场有限元求解器，用于电机铁损、涡流损耗与磁链分布解算。',
    icon: 'Zap'
  },
  {
    tool: 'fluent-thermal-solver',
    version: '2024.1',
    domain: 'fluid',
    docs: 'https://docs.ansys.internal/fluent/2024r1/cht-guide.html',
    owner: 'team:thermal-fluid',
    os: 'linux',
    licenseType: 'license-server',
    tokenCost: 4,
    description: '流体与共轭传热(CHT)求解器，针对电机绕组、定转子风道三维温度场仿真。',
    icon: 'Flame'
  },
  {
    tool: 'abaqus-mech-solver',
    version: '2024.HF3',
    domain: 'structural',
    docs: 'https://docs.simulia.internal/abaqus/2024/thermal-stress-spec.md',
    owner: 'team:structures',
    os: 'windows',
    licenseType: 'node-locked',
    tokenCost: 2,
    description: '非线性结构力学求解器，计算电机定子齿顶热膨胀、热应变及装配预应力。',
    icon: 'Boxes'
  },
  {
    tool: 'openfoam-aero-opt',
    version: 'v2312',
    domain: 'fluid',
    docs: 'https://openfoam.org/release/11/manual',
    owner: 'team:cfd-research',
    os: 'linux',
    licenseType: 'open-source',
    tokenCost: 0,
    description: '开源气动与风阻轻量计算工具，适配轻量级网格及初步风阻快速校验。',
    icon: 'Wind'
  },
  {
    tool: 'mesh-field-interpolator',
    version: '1.4.0',
    domain: 'multiphysics',
    docs: 'https://mesh.internal/field-transfer/specs',
    owner: 'team:platform-core',
    os: 'all',
    licenseType: 'open-source',
    tokenCost: 0,
    description: '内联纯函数算子：将电磁非结构四面体网格的体损耗映射至流体六面体多面体网格。',
    icon: 'Layers'
  }
];

export const INITIAL_SERVICES: ServiceContract[] = [
  {
    tool: 'maxwell-em-solver',
    version: '2024.2',
    service: 'maxwell-em-service',
    domain: 'em',
    tier: 'solver',
    runtime: 'vm',
    os: 'windows',
    hostRequirement: 'ec2-cae-win-01',
    inputs: [
      { name: 'motor_geometry', type: 'artifact', description: '电机定转子CAD/STEP与绕组网格' },
      { name: 'current_excitation_amps', type: 'float', description: '三相交流励磁电流峰值 (A)', defaultVal: 320.0 },
      { name: 'frequency_hz', type: 'float', description: '基波电频率 (Hz)', defaultVal: 400.0 },
      { name: 'core_material', type: 'string', description: '硅钢片牌号', defaultVal: '35WW270' }
    ],
    outputs: [
      { name: 'iron_loss_field', type: 'artifact', description: '铁芯损耗三维场数据分布 (.h5)' },
      { name: 'copper_joule_loss', type: 'artifact', description: '绕组焦耳热体损耗场 (.h5)' },
      { name: 'total_loss_kw', type: 'float', description: '总电磁损耗统计 (kW)' }
    ],
    resources: {
      cpu: 16,
      mem: '64Gi',
      license: 'maxwell-token',
      gpu: false
    },
    progress: {
      parser: 'regex',
      pattern: 'Adaptive Pass\\s+(\\d+)/(\\d+)\\s+\\|\\s+Energy Error:\\s+([0-9.]+)'
    },
    lifecycle: {
      prepare: '/v1/prepare',
      run: '/v1/run',
      status: '/v1/status',
      control: '/v1/control',
      collect: '/v1/collect',
      describe: '/v1/describe'
    },
    status: 'active'
  },
  {
    tool: 'fluent-thermal-solver',
    version: '2024.1',
    service: 'fluent-thermal-service',
    domain: 'thermal',
    tier: 'solver',
    runtime: 'vm',
    os: 'linux',
    hostRequirement: 'linux-hpc-fluent-01',
    inputs: [
      { name: 'heat_source_distribution', type: 'artifact', description: 'Maxwell 损耗场作为体热源输入' },
      { name: 'coolant_inlet_flow_lpm', type: 'float', description: '水道冷却水流量 (L/min)', defaultVal: 15.0 },
      { name: 'inlet_temp_celsius', type: 'float', description: '冷却液入口温度 (°C)', defaultVal: 45.0 },
      { name: 'ambient_temp_celsius', type: 'float', description: '外机舱环境温度 (°C)', defaultVal: 35.0 }
    ],
    outputs: [
      { name: 'motor_temperature_field', type: 'artifact', description: '定转子及绕组三维稳态温度场 (.dat)' },
      { name: 'max_winding_temp_c', type: 'float', description: '绕组热点最高温度 (°C)' },
      { name: 'pressure_drop_kpa', type: 'float', description: '冷却水道压力损失 (kPa)' }
    ],
    resources: {
      cpu: 32,
      mem: '128Gi',
      license: 'fluent-token',
      gpu: false
    },
    progress: {
      parser: 'regex',
      pattern: 'Iteration\\s+(\\d+)/(\\d+)\\s+Residual:\\s+([0-9.e-]+)'
    },
    lifecycle: {
      prepare: '/v1/prepare',
      run: '/v1/run',
      status: '/v1/status',
      control: '/v1/control',
      collect: '/v1/collect',
      describe: '/v1/describe'
    },
    status: 'active'
  },
  {
    tool: 'abaqus-mech-solver',
    version: '2024.HF3',
    service: 'abaqus-thermal-stress-service',
    domain: 'structural',
    tier: 'solver',
    runtime: 'vm',
    os: 'windows',
    hostRequirement: 'ec2-cae-win-01',
    inputs: [
      { name: 'temperature_field', type: 'artifact', description: 'Fluent 温度场文件作为热载荷' },
      { name: 'housing_fix_boundary', type: 'artifact', description: '机壳固定约束与预紧力边界' },
      { name: 'youngs_modulus_gpa', type: 'float', description: '材料热弹性模量随温度曲线', defaultVal: 205.0 }
    ],
    outputs: [
      { name: 'von_mises_stress_field', type: 'artifact', description: '热应力分布云图 (.odb)' },
      { name: 'max_thermal_stress_mpa', type: 'float', description: '定子齿根最大等效应力 (MPa)' },
      { name: 'radial_deformation_um', type: 'float', description: '气隙径向最大热变形量 (μm)' }
    ],
    resources: {
      cpu: 16,
      mem: '64Gi',
      license: 'abaqus-token',
      gpu: false
    },
    progress: {
      parser: 'regex',
      pattern: 'Step\\s+(\\d+)\\s+Increment\\s+(\\d+)\\s+Time\\s+([0-9.]+)'
    },
    lifecycle: {
      prepare: '/v1/prepare',
      run: '/v1/run',
      status: '/v1/status',
      control: '/v1/control',
      collect: '/v1/collect',
      describe: '/v1/describe'
    },
    status: 'active'
  },
  {
    tool: 'mesh-field-interpolator',
    version: '1.4.0',
    service: 'inline-mesh-interpolator',
    domain: 'multiphysics',
    tier: 'inline',
    runtime: 'k8s',
    os: 'linux',
    inputs: [
      { name: 'source_field', type: 'artifact', description: '源场网格数据' },
      { name: 'target_mesh', type: 'artifact', description: '目标几何多面体网格' }
    ],
    outputs: [
      { name: 'interpolated_field', type: 'artifact', description: '守恒插值映射后的体场' }
    ],
    resources: {
      cpu: 2,
      mem: '4Gi',
      license: 'none',
      gpu: false
    },
    progress: {
      parser: 'json',
      pattern: '{"progress": "\\d+"}'
    },
    lifecycle: {
      prepare: '/v1/prepare',
      run: '/v1/run',
      status: '/v1/status',
      control: '/v1/control',
      collect: '/v1/collect',
      describe: '/v1/describe'
    },
    status: 'active'
  }
];

export const INITIAL_MODULES: EngineeringModule[] = [
  {
    id: 'DriveMotor-Model-800V',
    name: '800V 永磁同步驱动电机定转子总成',
    domain: '新能源三电系统 / 电驱多物理场',
    icon: 'Zap',
    geometryAsset: {
      uri: 's3://baas-store/cad/stator_rotor_v2.step',
      format: 'STEP / AP214 (带完整轴承与绝缘漆槽)',
      fileSize: '142.8 MB',
      description: '高精度驱动电机定子、转子、永磁铁与螺旋冷却水套组合三维几何模型'
    },
    meshAsset: {
      uri: 's3://baas-store/mesh/stator_mesh_840k.msh',
      elementCount: '842,100 四面体单元 (Tet10)',
      qualityMetrics: 'Min Orthogonal > 0.38, Max Skewness < 0.72'
    },
    materials: [
      { component: '定子/转子铁心', grade: '35WW270', spec: '高导磁低铁损无取向硅钢片 (厚度 0.35mm)' },
      { component: '定子发卡绕组', grade: 'Cu-ETP (Class H)', spec: '矩形扁线铜导线 (耐温等级 220°C)' },
      { component: '转子内置永磁体', grade: 'NdFeB N45SH', spec: '烧结钕铁硼强磁体 (剩磁 1.35T, 居里温度 350°C)' }
    ],
    boundaryConditions: {
      current_excitation_amps: {
        label: '驱动峰值相电流',
        value: 320.0,
        unit: 'A',
        description: '额定峰值驱动交流输入相电流 (峰值)',
        step: 10
      },
      frequency_hz: {
        label: '基波供电电频率',
        value: 400.0,
        unit: 'Hz',
        description: '对应额定转速 12,000 RPM 时的电气基频',
        step: 20
      },
      coolant_inlet_flow_lpm: {
        label: '螺旋水道冷却液流量',
        value: 15.0,
        unit: 'L/min',
        description: '乙二醇水溶液 (50/50) 循环入口流量',
        step: 1
      },
      inlet_temp_celsius: {
        label: '冷却液入口进水温度',
        value: 45.0,
        unit: '°C',
        description: '机舱散热器循环回水温度',
        step: 1
      }
    },
    linkedWorkflowId: 'wf-motor-thermal-stress',
    baasProject: 'EV-Powertrain-2026',
    accessRole: 'ROLE_SIMULATION_ENGINEER (READ_WRITE)'
  },
  {
    id: 'AeroFoil-NACA0012',
    name: '大展弦比机翼气动弹性流固耦合 (FSI) 模组',
    domain: '航空航天 / 跨音速机翼气弹与颤振',
    icon: 'Boxes',
    geometryAsset: {
      uri: 's3://baas-store/cad/wing_naca0012_transonic.step',
      format: 'STEP / AP214 (带内部双闭室主梁)',
      fileSize: '86.4 MB',
      description: '大展弦比机翼三维翼型，包含机翼蒙皮、前后梁、翼肋与操纵舵面槽口'
    },
    meshAsset: {
      uri: 's3://baas-store/mesh/fsi_hybrid_polyhedral_1200k.msh',
      elementCount: '1,240,000 混合多面体单元 (Poly-Hexcore)',
      qualityMetrics: 'Boundary layer y+ ~ 1.0, Orthogonal Quality > 0.45'
    },
    materials: [
      { component: '机翼主梁与蒙皮', grade: 'Al-Li 2195-T8', spec: '高比强度铝锂合金 (屈服强度 530 MPa)' },
      { component: '翼肋与固定构件', grade: 'CFRP T800/Epoxy', spec: '高模量碳纤维预浸料复合材料' }
    ],
    boundaryConditions: {
      mach_number: {
        label: '自由来流马赫数 (Mach)',
        value: 0.85,
        unit: 'Ma',
        description: '跨音速巡航流场马赫数',
        step: 0.05
      },
      angle_of_attack_deg: {
        label: '机翼初始迎角 (AoA)',
        value: 2.5,
        unit: '°',
        description: '气动分析迎角初始姿态角',
        step: 0.5
      },
      altitude_m: {
        label: '飞行巡航海拔高度',
        value: 10500,
        unit: 'm',
        description: '国际标准大气高空对流层顶环境',
        step: 500
      },
      flutter_q_limit_kpa: {
        label: '颤振临界动压监控限',
        value: 42.5,
        unit: 'kPa',
        description: '结构失稳发散临界动压报警阈值',
        step: 2.5
      }
    },
    linkedWorkflowId: 'wf-fsi-wing-flutter',
    baasProject: 'Aero-Wing-Structure-FSI',
    accessRole: 'ROLE_SIMULATION_ENGINEER (READ_WRITE)'
  },
  {
    id: 'BatteryPack-Thermal-Model',
    name: '800V 动力电池包高倍率快充液冷系统模组',
    domain: '新能源动力电池 / 4C 快充温控与流阻',
    icon: 'Flame',
    geometryAsset: {
      uri: 's3://baas-store/cad/ctp_battery_pack_100kwh.step',
      format: 'STEP / AP214 (CTP 结构集成)',
      fileSize: '215.2 MB',
      description: '100kWh CTP 动力电池包总成，含 192 颗刀片电芯、双向蛇形水冷板与下箱体'
    },
    meshAsset: {
      uri: 's3://baas-store/mesh/battery_cooling_mesh_960k.msh',
      elementCount: '960,500 六面体主导网格 (Hex-Dominant)',
      qualityMetrics: 'EquiSize Skewness < 0.65, Aspect Ratio < 5.0'
    },
    materials: [
      { component: '大容量电芯芯体', grade: 'LiFePO4-HighRate', spec: '高能量密度刀片电芯 (各向异性导热系数)' },
      { component: '蛇形均温冷板', grade: 'Al-3003-H14', spec: '微通道钎焊铝水冷板 (表面阳极氧化)' },
      { component: '导热结构结构胶', grade: 'Polyurethane TIM', spec: '高导热绝缘灌封胶 (导热率 2.8 W/m·K)' }
    ],
    boundaryConditions: {
      fast_charge_rate_c: {
        label: '超快充充电倍率 (C-Rate)',
        value: 4.0,
        unit: 'C',
        description: '400A 大电流持续 4C 极端快充发热工况',
        step: 0.5
      },
      coolant_inlet_flow_lpm: {
        label: '双侧蛇形冷板冷却流量',
        value: 22.0,
        unit: 'L/min',
        description: '水冷机组输入电池包主回路流量',
        step: 2
      },
      inlet_temp_celsius: {
        label: '制冷机组出水温度',
        value: 25.0,
        unit: '°C',
        description: '恒温冷却水机供水温度',
        step: 1
      },
      ambient_temp_celsius: {
        label: '底盘外部环境温度',
        value: 38.0,
        unit: '°C',
        description: '夏季高温沥青路面环境辐射工况',
        step: 1
      }
    },
    linkedWorkflowId: 'wf-motor-thermal-stress',
    baasProject: 'Battery-System-Safety-2026',
    accessRole: 'ROLE_SIMULATION_ENGINEER (READ_WRITE)'
  }
];

export const INITIAL_WORKFLOWS: WorkflowContract[] = [
  {
    id: 'wf-motor-thermal-stress',
    name: '电机多物理场耦合自动化流 (电磁-热-结构耦合)',
    version: '1.2.0',
    module: 'DriveMotor-Model-800V',
    description: '从电磁损耗(Maxwell)求解，经场数据网格映射，传给Fluent计算温度场，再由Abaqus评估热应力变形；自带温升与应力收敛判据循环。',
    nodes: [
      {
        id: 'node-1-em',
        label: 'Maxwell 电磁损耗计算',
        serviceId: 'maxwell-em-service',
        tier: 'solver',
        inputs: { current_excitation_amps: 320.0, frequency_hz: 400.0, core_material: '35WW270' },
        outputs: { iron_loss_field: 'art-em-01', total_loss_kw: 4.82 },
        x: 100,
        y: 180,
        status: 'completed',
        progress: 100,
        currentIteration: 8,
        maxIterations: 8,
        artifactRef: 'art-em-loss-001',
        executionLogs: [
          '[Sidecar PEP] Check(subject=alice, action=run, resource=maxwell-em-service) -> ALLOW (3ms)',
          '[Maxwell] Mesh generated: 842,100 tet elements',
          '[Maxwell] Adaptive Pass 1/8 | Energy Error: 12.4%',
          '[Maxwell] Adaptive Pass 5/8 | Energy Error: 2.1%',
          '[Maxwell] Adaptive Pass 8/8 | Energy Error: 0.78% (Converged)',
          '[Sidecar] Iron loss & Copper loss written to BaaS ObjectStore (48.2 MB)'
        ]
      },
      {
        id: 'node-2-interp',
        label: '内联算子：损耗场网格重采样',
        serviceId: 'inline-mesh-interpolator',
        tier: 'inline',
        inputs: { source_field: 'art-em-01' },
        outputs: { interpolated_field: 'art-interp-01' },
        x: 380,
        y: 180,
        status: 'completed',
        progress: 100,
        artifactRef: 'art-interp-002',
        executionLogs: [
          '[Worker Inline] Invoking pure spatial interpolation operator in Temporal Worker',
          '[Operator] RBF Gaussian weight interpolation completed in 1.42s',
          '[Lineage] Lineage edge created: art-em-loss-001 -> art-interp-002'
        ]
      },
      {
        id: 'node-3-fluent',
        label: 'Fluent 流体与温度场计算',
        serviceId: 'fluent-thermal-service',
        tier: 'solver',
        inputs: { coolant_inlet_flow_lpm: 15.0, inlet_temp_celsius: 45.0, ambient_temp_celsius: 35.0 },
        outputs: { motor_temperature_field: 'art-temp-01', max_winding_temp_c: 82.4, pressure_drop_kpa: 18.2 },
        x: 660,
        y: 180,
        status: 'running',
        progress: 74,
        currentIteration: 370,
        maxIterations: 500,
        residual: 0.00032,
        artifactRef: 'art-fluent-temp-003',
        executionLogs: [
          '[Sidecar] Forwarding token license check: fluent-token leased from Central Server (1/8 used)',
          '[Fluent] Ingesting volumetric heat source from art-interp-002',
          '[Fluent] Iteration 100/500 Residual: 4.2e-2 Winding Temp: 94.1 C',
          '[Fluent] Iteration 250/500 Residual: 1.8e-3 Winding Temp: 85.3 C',
          '[Fluent] Iteration 370/500 Residual: 3.2e-4 Winding Temp: 82.4 C (In limits: <85°C)'
        ]
      },
      {
        id: 'node-4-abaqus',
        label: 'Abaqus 结构热应力分析',
        serviceId: 'abaqus-thermal-stress-service',
        tier: 'solver',
        inputs: { youngs_modulus_gpa: 205.0 },
        outputs: { max_thermal_stress_mpa: 189.5, radial_deformation_um: 32.1 },
        x: 940,
        y: 180,
        status: 'idle',
        progress: 0,
        artifactRef: 'art-abaqus-stress-004',
        executionLogs: [
          '[Engine] Waiting for node-3-fluent artifact output...',
          '[License Service] Reserved node-locked token on host ec2-cae-win-01'
        ]
      },
      {
        id: 'node-5-eval',
        label: '收敛判定与温升应力门控',
        serviceId: 'inline-mesh-interpolator',
        tier: 'inline',
        inputs: { temp_limit: 85.0, stress_limit: 220.0 },
        outputs: { converged: true, safety_margin_pct: 13.8 },
        x: 1220,
        y: 180,
        status: 'idle',
        progress: 0,
        executionLogs: [
          '[Gate] Condition: max_winding_temp <= 85C && max_stress <= 220MPa',
          '[Temporal] Continues-as-new if thermal limits exceeded, triggers re-mesh loop'
        ]
      }
    ],
    edges: [
      { id: 'e1', source: 'node-1-em', target: 'node-2-interp', label: '损耗场' },
      { id: 'e2', source: 'node-2-interp', target: 'node-3-fluent', label: '映射热源' },
      { id: 'e3', source: 'node-3-fluent', target: 'node-4-abaqus', label: '温度场' },
      { id: 'e4', source: 'node-4-abaqus', target: 'node-5-eval', label: '热应力' },
      { id: 'e5', source: 'node-5-eval', target: 'node-1-em', label: '超标调整参数(回退循环)', type: 'feedback_loop' }
    ],
    rawYaml: `# Agentic CAE Workflow Contract
workflow: wf-motor-thermal-stress
version: 1.2.0
module: DriveMotor-Model-800V
description: "Motor Multiphysics Thermal-Stress Pipeline"
execution:
  engine: temporal
  continue_as_new_threshold: 50
nodes:
  - id: node-1-em
    service: maxwell-em-service
    tier: solver
    inputs:
      current_excitation_amps: 320.0
      frequency_hz: 400.0
  - id: node-2-interp
    service: inline-mesh-interpolator
    tier: inline
  - id: node-3-fluent
    service: fluent-thermal-service
    tier: solver
    inputs:
      coolant_inlet_flow_lpm: 15.0
      inlet_temp_celsius: 45.0
  - id: node-4-abaqus
    service: abaqus-thermal-stress-service
    tier: solver
  - id: node-5-eval
    service: inline-evaluator
    tier: inline
    convergence_criteria:
      max_temp_celsius: 85.0
      max_stress_mpa: 220.0
`,
    publishedApi: {
      endpoint: '/api/v1/workflows/wf-motor-thermal-stress/execute',
      method: 'POST',
      tokenRequirement: 'Bearer <SPIFFE/OIDC_JWT>',
      samplePayload: {
        moduleId: 'DriveMotor-Model-800V',
        parameters: {
          current_excitation_amps: 320,
          coolant_inlet_flow_lpm: 15
        }
      }
    },
    status: 'published'
  },
  {
    id: 'wf-fsi-wing-flutter',
    name: '气动弹性双向流固耦合 (FSI) 迭代收敛流',
    version: '2.0.1',
    module: 'AeroFoil-NACA0012',
    description: 'CFD (Fluent) 计算瞬态气动压力载荷，传给 FEA (Abaqus) 计算机翼弹性形变，再将网格位移回传更新流体网格，循环收敛至残差<1e-4。',
    nodes: [
      {
        id: 'fsi-1-cfd',
        label: 'Fluent 气动力分布解算',
        serviceId: 'fluent-thermal-service',
        tier: 'solver',
        inputs: { mach_number: 0.85, angle_of_attack_deg: 2.5 },
        outputs: { surface_pressure: 'art-fsi-press-01' },
        x: 120,
        y: 180,
        status: 'idle',
        progress: 0
      },
      {
        id: 'fsi-2-fea',
        label: 'Abaqus 气动弹性位移解算',
        serviceId: 'abaqus-thermal-stress-service',
        tier: 'solver',
        inputs: { pressure_load: 'art-fsi-press-01' },
        outputs: { wing_displacement_field: 'art-fsi-disp-01' },
        x: 480,
        y: 180,
        status: 'idle',
        progress: 0
      },
      {
        id: 'fsi-3-residual',
        label: 'FSI 界面能量残差判据 (||R|| < 1e-4)',
        serviceId: 'inline-mesh-interpolator',
        tier: 'inline',
        inputs: { tolerance: 0.0001 },
        outputs: { converged: true },
        x: 840,
        y: 180,
        status: 'idle',
        progress: 0
      }
    ],
    edges: [
      { id: 'fsi-e1', source: 'fsi-1-cfd', target: 'fsi-2-fea', label: '面压力' },
      { id: 'fsi-e2', source: 'fsi-2-fea', target: 'fsi-3-residual', label: '结构位移' },
      { id: 'fsi-e3', source: 'fsi-3-residual', target: 'fsi-1-cfd', label: '网格位移回传迭代', type: 'feedback_loop' }
    ],
    rawYaml: `workflow: wf-fsi-wing-flutter
version: 2.0.1
module: AeroFoil-NACA0012
execution:
  engine: temporal
  loop:
    max_cycles: 20
    convergence_tolerance: 1e-4
nodes:
  - id: fsi-1-cfd
    service: fluent-thermal-service
  - id: fsi-2-fea
    service: abaqus-thermal-stress-service
  - id: fsi-3-residual
    service: inline-mesh-interpolator
`,
    publishedApi: {
      endpoint: '/api/v1/workflows/wf-fsi-wing-flutter/execute',
      method: 'POST',
      tokenRequirement: 'Bearer <SPIFFE/OIDC_JWT>',
      samplePayload: {
        moduleId: 'AeroFoil-NACA0012',
        parameters: { mach: 0.85 }
      }
    },
    status: 'published'
  }
];

export const INITIAL_HOSTS: HostProfile[] = [
  {
    id: 'ec2-cae-win-01',
    name: 'EC2-Windows-CAE-Workstation-01',
    os: 'windows',
    hostClass: 'gpu.c5.4xlarge',
    resources: {
      cpu: { total: 32, used: 16 },
      memGiB: { total: 128, used: 64 },
      gpu: { total: 1, used: 0 },
      diskGiB: { total: 1000, used: 340 }
    },
    installedTools: [
      { tool: 'maxwell-em-solver', version: '2024.2', tier: 'solver' },
      { tool: 'abaqus-mech-solver', version: '2024.HF3', tier: 'solver' }
    ],
    licenseBinding: {
      type: 'server-token',
      ipOrMac: '10.240.12.8 / 02:42:AC:11:00:02',
      availableTokens: 2,
      totalTokens: 4,
      tokenKey: 'maxwell-token, abaqus-token'
    },
    policies: {
      installCoexistence: 'shared',
      runtimeConcurrency: 'concurrent',
      isolation: 'process'
    },
    state: 'ready',
    currentRunningJobId: 'job-em-8812',
    hostAgentVersion: 'v2.4.1-spiffe',
    lastHeartbeat: '2秒前 (mTLS OK)'
  },
  {
    id: 'ec2-cae-win-02',
    name: 'EC2-Windows-Heavy-Dedicated-02',
    os: 'windows',
    hostClass: 'c5n.18xlarge',
    resources: {
      cpu: { total: 72, used: 72 },
      memGiB: { total: 192, used: 192 },
      gpu: { total: 2, used: 2 },
      diskGiB: { total: 2000, used: 1450 }
    },
    installedTools: [
      { tool: 'abaqus-mech-solver', version: '2024.HF3', tier: 'solver' }
    ],
    licenseBinding: {
      type: 'node-locked',
      ipOrMac: '10.240.12.19 (Fixed ENI)',
      availableTokens: 0,
      totalTokens: 1,
      tokenKey: 'abaqus-node-locked'
    },
    policies: {
      installCoexistence: 'exclusive',
      runtimeConcurrency: 'exclusive',
      isolation: 'process'
    },
    state: 'busy',
    currentRunningJobId: 'job-crash-test-994',
    hostAgentVersion: 'v2.4.1-spiffe',
    lastHeartbeat: '1秒前 (mTLS OK)'
  },
  {
    id: 'linux-hpc-fluent-01',
    name: 'HPC-Linux-Cluster-HeadNode',
    os: 'linux',
    hostClass: 'hpc6a.48xlarge-cluster',
    resources: {
      cpu: { total: 128, used: 32 },
      memGiB: { total: 512, used: 128 },
      gpu: { total: 4, used: 0 },
      diskGiB: { total: 5000, used: 820 }
    },
    installedTools: [
      { tool: 'fluent-thermal-solver', version: '2024.1', tier: 'solver' },
      { tool: 'openfoam-aero-opt', version: 'v2312', tier: 'lightweight' }
    ],
    licenseBinding: {
      type: 'server-token',
      ipOrMac: '10.240.18.5',
      availableTokens: 5,
      totalTokens: 8,
      tokenKey: 'fluent-token'
    },
    policies: {
      installCoexistence: 'shared',
      runtimeConcurrency: 'concurrent',
      isolation: 'container'
    },
    state: 'ready',
    hostAgentVersion: 'v2.4.1-spiffe',
    lastHeartbeat: '3秒前 (mTLS OK)'
  },
  {
    id: 'ec2-cae-win-idle-03',
    name: 'EC2-Win-Standby-Pool-03 (Scale-to-Zero)',
    os: 'windows',
    hostClass: 'c5.4xlarge',
    resources: {
      cpu: { total: 32, used: 0 },
      memGiB: { total: 128, used: 0 },
      gpu: { total: 0, used: 0 },
      diskGiB: { total: 1000, used: 180 }
    },
    installedTools: [
      { tool: 'maxwell-em-solver', version: '2024.2', tier: 'solver' },
      { tool: 'abaqus-mech-solver', version: '2024.HF3', tier: 'solver' }
    ],
    licenseBinding: {
      type: 'node-locked',
      ipOrMac: '10.240.12.33 (Elastic ENI reserved)',
      availableTokens: 1,
      totalTokens: 1,
      tokenKey: 'maxwell-node-locked'
    },
    policies: {
      installCoexistence: 'shared',
      runtimeConcurrency: 'exclusive',
      isolation: 'process'
    },
    state: 'scaled_to_zero',
    hostAgentVersion: 'v2.4.1-spiffe',
    lastHeartbeat: '停机保盘 (EBS与ENI锁定中)'
  }
];

export const INITIAL_ARTIFACTS: ArtifactItem[] = [
  {
    id: 'art-em-loss-001',
    name: 'DriveMotor_800V_IronCopperLoss.h5',
    type: 'loss_distribution',
    size: '48.2 MB',
    generatedByService: 'maxwell-em-service',
    generatedAt: '2026-10-27 13:42:10',
    upstreamArtifactIds: ['art-cad-mesh-000'],
    visualType: 'heatmap',
    metadata: {
      totalLossKW: 4.82,
      peakLossDensityMW_m3: 18.6,
      harmonicsAnalyzed: 15
    }
  },
  {
    id: 'art-fluent-temp-003',
    name: 'Motor_Thermal_Field_3D_Steady.dat',
    type: 'temperature_field',
    size: '124.6 MB',
    generatedByService: 'fluent-thermal-service',
    generatedAt: '2026-10-27 13:58:32',
    upstreamArtifactIds: ['art-em-loss-001'],
    visualType: 'contour',
    metadata: {
      maxWindingTempCelsius: 82.4,
      rotorTempCelsius: 68.1,
      statorCoreTempCelsius: 74.3,
      coolantTempRiseDeltaC: 6.8
    }
  },
  {
    id: 'art-abaqus-stress-004',
    name: 'Motor_Housing_Thermal_VonMises.odb',
    type: 'stress_strain',
    size: '210.8 MB',
    generatedByService: 'abaqus-thermal-stress-service',
    generatedAt: '2026-10-27 14:05:18',
    upstreamArtifactIds: ['art-fluent-temp-003'],
    visualType: 'cloud',
    metadata: {
      maxVonMisesStressMPa: 189.5,
      allowableYieldStressMPa: 250.0,
      safetyFactor: 1.32,
      maxRadialDisplacementMicrons: 32.1
    }
  }
];

export const INITIAL_AUDIT_LOGS: AuditRecord[] = [
  {
    id: 'aud-9801',
    timestamp: '2026-10-27 14:05:19',
    subject: 'spiffe://cae.mesh/ns/default/sa/workflow-worker-01',
    role: 'Temporal-Worker',
    action: 'control:checkpoint',
    resource: 'module:DriveMotor-Model-800V/abaqus-thermal-stress-service',
    decision: 'ALLOW',
    decisionTimeMs: 2.1,
    failMode: 'normal',
    details: 'ReBAC: subject has worker role on module DriveMotor-Model-800V'
  },
  {
    id: 'aud-9802',
    timestamp: '2026-10-27 14:04:42',
    subject: 'user:y67655@gmail.com',
    role: 'Simulation-Engineer',
    action: 'run',
    resource: 'capability:thermal-fluent-service',
    decision: 'ALLOW',
    decisionTimeMs: 3.4,
    failMode: 'normal',
    details: 'ABAC check passed: ip in VPC range, token valid, quota remaining 85%'
  },
  {
    id: 'aud-9803',
    timestamp: '2026-10-27 13:59:10',
    subject: 'app:external-cad-viewer-saas',
    role: 'External-WebApp',
    action: 'run:raw-binary-exec',
    resource: 'host:ec2-cae-win-01/cmd.exe',
    decision: 'DENY',
    decisionTimeMs: 1.2,
    failMode: 'normal',
    details: 'PEP 拦截：外部应用严禁绕过微服务直接调用主机命令行'
  },
  {
    id: 'aud-9804',
    timestamp: '2026-10-27 13:52:01',
    subject: 'user:unauthorized-contractor@partner.com',
    role: 'Guest-Auditor',
    action: 'collect:odb-mesh',
    resource: 'artifact:Motor_Housing_Thermal_VonMises.odb',
    decision: 'DENY',
    decisionTimeMs: 1.8,
    failMode: 'normal',
    details: 'ReBAC 裁决失败：Guest 对该保密模组仅具备 describe 权限，无数据下载权限 (HTTP 403)'
  }
];

export const INITIAL_PROPOSALS: AgentProposal[] = [
  {
    id: 'prop-openfoam-771',
    toolName: 'openfoam-aero-opt',
    sourceDocUri: 'https://openfoam.org/release/11/manual',
    schemaValid: true,
    status: 'pending_review',
    generatedTimestamp: '2026-10-27 14:10:00',
    rationale: 'Agent 读取 OpenFOAM 官方用户手册与边界字典示例，抽取出 snappyHexMesh 自动化网格与 simpleFoam 不可压缩稳态雷诺应力模型，包装为标准 REST 微服务契约。',
    generatedContract: {
      tool: 'openfoam-aero-opt',
      version: 'v2312',
      service: 'openfoam-aero-service',
      domain: 'fluid',
      tier: 'lightweight',
      runtime: 'k8s',
      os: 'linux',
      inputs: [
        { name: 'surface_stl', type: 'artifact', description: '待分析翼型或车体表面三维网格' },
        { name: 'inlet_velocity_mps', type: 'float', description: '入口风速 (m/s)', defaultVal: 30.0 },
        { name: 'turbulence_intensity_pct', type: 'float', description: '湍流强度百分比', defaultVal: 1.0 }
      ],
      outputs: [
        { name: 'drag_coefficient_cd', type: 'float', description: '风阻系数 Cd' },
        { name: 'lift_coefficient_cl', type: 'float', description: '升力系数 Cl' },
        { name: 'pressure_cut_plane', type: 'artifact', description: '对称面静压与流线切片' }
      ],
      resources: { cpu: 8, mem: '16Gi', license: 'none', gpu: false },
      progress: { parser: 'regex', pattern: 'Time = (\\d+)\\s+Ux residual = ([0-9.e-]+)' },
      lifecycle: {
        prepare: '/v1/prepare',
        run: '/v1/run',
        status: '/v1/status',
        control: '/v1/control',
        collect: '/v1/collect',
        describe: '/v1/describe'
      },
      status: 'draft'
    },
    testSuites: [
      {
        name: 'test_naca0012_benchmark_cd',
        inputs: { inlet_velocity_mps: 30.0, turbulence_intensity_pct: 1.0 },
        expectedOutputs: { drag_coefficient_cd: 0.0082 },
        status: 'pass'
      },
      {
        name: 'test_empty_stl_validation',
        inputs: { inlet_velocity_mps: -5.0 },
        expectedOutputs: { error: 'Invalid velocity' },
        status: 'pass'
      }
    ],
    stubMockResponses: {
      '/v1/run': { jobId: 'mock-openfoam-9921', status: 'submitted' },
      '/v1/status': { progress: 85, residual: 0.00012 }
    }
  }
];

export const INITIAL_WORKFLOW_RUNS: WorkflowRunRecord[] = [
  {
    runId: 'run-20261028-0910',
    workflowId: 'wf-motor-thermal-stress',
    workflowName: '电机多物理场耦合自动化流 (电磁-热-结构耦合)',
    moduleId: 'DriveMotor-Model-800V',
    moduleName: '800V 永磁同步驱动电机定转子总成',
    isDecoupledRun: true,
    status: 'completed',
    triggeredBy: 'dr.chen@cae-lab.org',
    executionEngine: 'Temporal',
    iterationCount: 8,
    durationSeconds: 452,
    injectedParameters: {
      current_excitation_amps: 320.0,
      frequency_hz: 400.0,
      coolant_inlet_flow_lpm: 15.0,
      inlet_temp_celsius: 45.0
    },
    peakMetrics: {
      maxTempC: 84.1,
      maxStressMpa: 198.4,
      cpuCoresUsed: 48,
      licenseTokens: 'fluent-token:1, maxwell-token:2, abaqus-token:1'
    },
    outputArtifactId: 'art-stress-001',
    createdAt: '2026-10-28 09:10:24'
  },
  {
    runId: 'run-20261028-1120',
    workflowId: 'wf-motor-thermal-stress',
    workflowName: '电机多物理场耦合自动化流 (解耦复用于电池包流热)',
    moduleId: 'BatteryPack-Thermal-Model',
    moduleName: '800V 动力电池包高倍率快充液冷系统模组',
    isDecoupledRun: true,
    status: 'completed',
    triggeredBy: 'battery-lead@cae-lab.org',
    executionEngine: 'Temporal',
    iterationCount: 5,
    durationSeconds: 618,
    injectedParameters: {
      fast_charge_rate_c: 4.0,
      coolant_inlet_flow_lpm: 22.0,
      inlet_temp_celsius: 25.0
    },
    peakMetrics: {
      maxTempC: 39.8,
      maxStressMpa: 42.1,
      cpuCoresUsed: 32,
      licenseTokens: 'fluent-token:1, abaqus-token:1'
    },
    outputArtifactId: 'art-thermal-field-001',
    createdAt: '2026-10-28 11:20:05'
  },
  {
    runId: 'run-20261028-1405',
    workflowId: 'wf-fsi-wing-flutter',
    workflowName: '气动弹性双向流固耦合 (FSI) 迭代收敛流',
    moduleId: 'AeroFoil-NACA0012',
    moduleName: '大展弦比机翼气动弹性流固耦合 (FSI) 模组',
    isDecoupledRun: true,
    status: 'running',
    triggeredBy: 'aero-specialist@cae-lab.org',
    executionEngine: 'Temporal',
    iterationCount: 4,
    durationSeconds: 184,
    injectedParameters: {
      mach_number: 0.85,
      angle_of_attack_deg: 2.5,
      altitude_m: 10500
    },
    peakMetrics: {
      maxTempC: -22.4,
      maxStressMpa: 312.0,
      cpuCoresUsed: 64,
      licenseTokens: 'fluent-token:2, abaqus-token:2'
    },
    outputArtifactId: 'art-fsi-press-01',
    createdAt: '2026-10-28 14:05:40'
  },
  {
    runId: 'run-20261028-1540',
    workflowId: 'wf-motor-thermal-stress',
    workflowName: '电机多物理场耦合自动化流 (360A 极端过载验证)',
    moduleId: 'DriveMotor-Model-800V',
    moduleName: '800V 永磁同步驱动电机定转子总成',
    isDecoupledRun: true,
    status: 'completed',
    triggeredBy: 'dr.chen@cae-lab.org',
    executionEngine: 'Temporal',
    iterationCount: 11,
    durationSeconds: 520,
    injectedParameters: {
      current_excitation_amps: 360.0,
      frequency_hz: 420.0,
      coolant_inlet_flow_lpm: 12.0,
      inlet_temp_celsius: 48.0
    },
    peakMetrics: {
      maxTempC: 88.5,
      maxStressMpa: 218.0,
      cpuCoresUsed: 48,
      licenseTokens: 'fluent-token:1, maxwell-token:2, abaqus-token:1'
    },
    outputArtifactId: 'art-stress-001',
    createdAt: '2026-10-28 15:40:12'
  },
  {
    runId: 'run-20261028-1615',
    workflowId: 'wf-fsi-wing-flutter',
    workflowName: '气动弹性双向流固耦合 (转子风摩阻跨模组评估)',
    moduleId: 'DriveMotor-Model-800V',
    moduleName: '800V 永磁同步驱动电机定转子总成',
    isDecoupledRun: true,
    status: 'queued',
    triggeredBy: 'rotor-opt@cae-lab.org',
    executionEngine: 'Temporal',
    iterationCount: 0,
    durationSeconds: 0,
    injectedParameters: {
      mach_number: 0.35,
      angle_of_attack_deg: 0.0,
      altitude_m: 50
    },
    peakMetrics: {
      cpuCoresUsed: 32,
      licenseTokens: 'fluent-token:1'
    },
    createdAt: '2026-10-28 16:15:33'
  },
  {
    runId: 'run-20261028-1702',
    workflowId: 'wf-motor-thermal-stress',
    workflowName: '通用抽象求解管线 (Generic Stateless CI Dry-Run)',
    moduleId: 'GENERIC_DRYRUN_SLOT',
    moduleName: '无实体物理模组 (CI 自动化冒烟测试桩)',
    isDecoupledRun: true,
    status: 'completed',
    triggeredBy: 'ci-bot@temporal-worker.internal',
    executionEngine: 'Temporal',
    iterationCount: 1,
    durationSeconds: 19,
    injectedParameters: {
      current_excitation_amps: 100.0,
      frequency_hz: 50.0
    },
    peakMetrics: {
      cpuCoresUsed: 8,
      licenseTokens: 'mock-token'
    },
    createdAt: '2026-10-28 17:02:18'
  }
];

export const INITIAL_LIFECYCLE_SERVICES: ServiceLifecycleItem[] = [
  {
    id: 'lifecycle-openfoam-aero',
    serviceContract: {
      tool: 'openfoam-cfd-engine',
      version: 'v2312',
      service: 'openfoam-aerodynamic-service',
      domain: 'fluid',
      tier: 'solver',
      runtime: 'k8s',
      os: 'linux',
      hostRequirement: 'linux-hpc-fluent-01',
      inputs: [
        { name: 'surface_stl', type: 'artifact', description: '待分析翼型或车体表面三维网格' },
        { name: 'inlet_velocity_mps', type: 'float', description: '入口风速 (m/s)', defaultVal: 30.0 },
        { name: 'turbulence_intensity_pct', type: 'float', description: '湍流强度百分比', defaultVal: 1.0 }
      ],
      outputs: [
        { name: 'drag_coefficient_cd', type: 'float', description: '风阻系数 Cd' },
        { name: 'lift_coefficient_cl', type: 'float', description: '升力系数 Cl' },
        { name: 'pressure_cut_plane', type: 'artifact', description: '对称面静压与流线切片' }
      ],
      resources: {
        cpu: 16,
        mem: '32Gi',
        license: 'openfoam-gpl',
        gpu: false
      },
      progress: {
        parser: 'regex',
        pattern: 'Time = (\\d+)\\s+Ux residual = ([0-9.e-]+)'
      },
      lifecycle: {
        prepare: '/v1/prepare',
        run: '/v1/run',
        status: '/v1/status',
        control: '/v1/control',
        collect: '/v1/collect',
        describe: '/v1/describe'
      },
      status: 'draft'
    },
    stage: 'draft',
    environment: 'development',
    validationResults: [
      {
        ruleId: 'VAL-01',
        title: '6 大生命周期钩子完整性检查',
        category: 'lifecycle',
        status: 'pass',
        details: '已完整定义 /prepare, /run, /status, /control, /collect, /describe 路由'
      },
      {
        ruleId: 'VAL-02',
        title: '输入输出参数类型与契约声明 (I/O Schema)',
        category: 'schema',
        status: 'pass',
        details: '包含 3 项严格类型输入与 3 项严格类型输出，含 Artifact 引用'
      },
      {
        ruleId: 'VAL-03',
        title: '进度正则捕获组健全性 (Telemetry Parser)',
        category: 'telemetry',
        status: 'pass',
        details: '正则包含迭代步(\\d+)与残差([0-9.e-]+)双捕获组'
      },
      {
        ruleId: 'VAL-04',
        title: '资源限额与算力装箱需求 (Resource Quota)',
        category: 'resource',
        status: 'pass',
        details: 'CPU: 16核, 内存: 32Gi, 运行时: k8s'
      },
      {
        ruleId: 'VAL-05',
        title: 'Sidecar 零信任 PEP 拦截与最小特权策略',
        category: 'security',
        status: 'pass',
        details: '非 root 容器运行，兼容 fail-closed 拦截网关'
      }
    ],
    sandboxTest: {
      status: 'untested'
    },
    deployedHost: 'linux-hpc-fluent-01'
  },
  {
    id: 'lifecycle-calculix-thermal',
    serviceContract: {
      tool: 'calculix-fea',
      version: '2.21',
      service: 'calculix-thermal-service',
      domain: 'thermal',
      tier: 'solver',
      runtime: 'vm',
      os: 'linux',
      hostRequirement: 'linux-hpc-fluent-01',
      inputs: [
        { name: 'thermal_mesh_inp', type: 'artifact', description: 'CalculiX 网格与热边界卡片' },
        { name: 'convection_coeff_w_m2k', type: 'float', description: '表面对流换热系数', defaultVal: 25.0 }
      ],
      outputs: [
        { name: 'nodal_temperature_frd', type: 'artifact', description: '节点温度场结果文件' },
        { name: 'peak_temp_c', type: 'float', description: '最高热点温升' }
      ],
      resources: {
        cpu: 8,
        mem: '16Gi',
        license: 'calculix-gpl',
        gpu: false
      },
      progress: {
        parser: 'regex',
        pattern: 'STEP\\s+(\\d+)\\s+ITERATION\\s+(\\d+)'
      },
      lifecycle: {
        prepare: '/v1/prepare',
        run: '/v1/run',
        status: '/v1/status',
        control: '/v1/control',
        collect: '/v1/collect',
        describe: '/v1/describe'
      },
      status: 'draft'
    },
    stage: 'validating',
    environment: 'development',
    validationResults: [
      {
        ruleId: 'VAL-01',
        title: '6 大生命周期钩子完整性检查',
        category: 'lifecycle',
        status: 'pass',
        details: '全部 6 钩子均映射至合法微服务端点'
      },
      {
        ruleId: 'VAL-02',
        title: '输入输出参数类型与契约声明 (I/O Schema)',
        category: 'schema',
        status: 'pass',
        details: '入参出参类型完备'
      },
      {
        ruleId: 'VAL-03',
        title: '进度正则捕获组健全性 (Telemetry Parser)',
        category: 'telemetry',
        status: 'warning',
        details: '当前正则仅捕获了 Step 和 Iteration，缺少收敛残差 (Residual) 捕获组'
      },
      {
        ruleId: 'VAL-04',
        title: '资源限额与算力装箱需求 (Resource Quota)',
        category: 'resource',
        status: 'pass',
        details: '资源分配合规'
      },
      {
        ruleId: 'VAL-05',
        title: 'Sidecar 零信任 PEP 拦截与最小特权策略',
        category: 'security',
        status: 'pass',
        details: '安全策略合格'
      }
    ],
    sandboxTest: {
      status: 'untested'
    },
    deployedHost: 'linux-hpc-fluent-01'
  },
  {
    id: 'lifecycle-fluent-thermal',
    serviceContract: {
      tool: 'fluent-thermal-solver',
      version: '2024.1',
      service: 'fluent-thermal-service',
      domain: 'thermal',
      tier: 'solver',
      runtime: 'vm',
      os: 'linux',
      hostRequirement: 'linux-hpc-fluent-01',
      inputs: [
        { name: 'heat_source_distribution', type: 'artifact', description: '体热源输入' },
        { name: 'coolant_inlet_flow_lpm', type: 'float', description: '冷却液流量 (L/min)', defaultVal: 15.0 },
        { name: 'inlet_temp_celsius', type: 'float', description: '入口温度 (°C)', defaultVal: 45.0 }
      ],
      outputs: [
        { name: 'motor_temperature_field', type: 'artifact', description: '三维稳态温度场' },
        { name: 'max_winding_temp_c', type: 'float', description: '热点最高温度' }
      ],
      resources: {
        cpu: 32,
        mem: '128Gi',
        license: 'fluent-token',
        gpu: false
      },
      progress: {
        parser: 'regex',
        pattern: 'Iteration\\s+(\\d+)/(\\d+)\\s+Residual:\\s+([0-9.e-]+)'
      },
      lifecycle: {
        prepare: '/v1/prepare',
        run: '/v1/run',
        status: '/v1/status',
        control: '/v1/control',
        collect: '/v1/collect',
        describe: '/v1/describe'
      },
      status: 'active'
    },
    stage: 'promoted',
    environment: 'production',
    validationResults: [
      { ruleId: 'VAL-01', title: '6 大生命周期钩子完整性检查', category: 'lifecycle', status: 'pass', details: '全钩子合规' },
      { ruleId: 'VAL-02', title: '输入输出参数类型与契约声明 (I/O Schema)', category: 'schema', status: 'pass', details: '契约严谨' },
      { ruleId: 'VAL-03', title: '进度正则捕获组健全性 (Telemetry Parser)', category: 'telemetry', status: 'pass', details: '双捕获组正常' },
      { ruleId: 'VAL-04', title: '资源限额与算力装箱需求 (Resource Quota)', category: 'resource', status: 'pass', details: '装箱配置合格' },
      { ruleId: 'VAL-05', title: 'Sidecar 零信任 PEP 拦截与最小特权策略', category: 'security', status: 'pass', details: '安全审计通过' }
    ],
    sandboxTest: {
      runId: 'sb-fluent-0881',
      status: 'passed',
      durationSec: 14.2,
      logSample: [
        '2026-10-28 10:11:02 [Sidecar] /v1/prepare: S3 mesh artifact cached (2.1s)',
        '2026-10-28 10:11:04 [Solver] Launching fluent -t32 -g',
        '2026-10-28 10:11:08 [Telemetry] Iteration 12/50 Residual: 4.821e-04 matched regex',
        '2026-10-28 10:11:15 [Sidecar] /v1/collect: Artifact dat uploaded to S3',
        '2026-10-28 10:11:16 [Sandbox] Smoke test passed with return code 0'
      ],
      testedAt: '2026-10-28 10:11:16'
    },
    deployedHost: 'linux-hpc-fluent-01',
    promotedAt: '2026-10-28 10:15:00',
    promotedBy: 'lead-architect@cae.internal',
    contractHash: 'sha256:7f9a2b8c4d1e9f0a2b4c6e8d0f1a3b5c7e9f0a2b4c6e8d0f1a3b5c7e9f0a2b4c'
  },
  {
    id: 'lifecycle-maxwell-em',
    serviceContract: {
      tool: 'maxwell-em-solver',
      version: '2024.2',
      service: 'maxwell-em-service',
      domain: 'em',
      tier: 'solver',
      runtime: 'vm',
      os: 'windows',
      hostRequirement: 'ec2-cae-win-01',
      inputs: [
        { name: 'motor_geometry', type: 'artifact', description: 'CAD/STEP几何网格' },
        { name: 'current_excitation_amps', type: 'float', description: '励磁电流 (A)', defaultVal: 320.0 },
        { name: 'frequency_hz', type: 'float', description: '基波频率 (Hz)', defaultVal: 400.0 }
      ],
      outputs: [
        { name: 'iron_loss_field', type: 'artifact', description: '铁芯损耗三维场' },
        { name: 'total_loss_kw', type: 'float', description: '总损耗 (kW)' }
      ],
      resources: {
        cpu: 16,
        mem: '64Gi',
        license: 'maxwell-token',
        gpu: false
      },
      progress: {
        parser: 'regex',
        pattern: 'Adaptive Pass\\s+(\\d+)/(\\d+)\\s+\\|\\s+Energy Error:\\s+([0-9.]+)'
      },
      lifecycle: {
        prepare: '/v1/prepare',
        run: '/v1/run',
        status: '/v1/status',
        control: '/v1/control',
        collect: '/v1/collect',
        describe: '/v1/describe'
      },
      status: 'active'
    },
    stage: 'promoted',
    environment: 'production',
    validationResults: [
      { ruleId: 'VAL-01', title: '6 大生命周期钩子完整性检查', category: 'lifecycle', status: 'pass', details: '全钩子合规' },
      { ruleId: 'VAL-02', title: '输入输出参数类型与契约声明 (I/O Schema)', category: 'schema', status: 'pass', details: '契约严谨' },
      { ruleId: 'VAL-03', title: '进度正则捕获组健全性 (Telemetry Parser)', category: 'telemetry', status: 'pass', details: '自适应步与残差捕获组完整' },
      { ruleId: 'VAL-04', title: '资源限额与算力装箱需求 (Resource Quota)', category: 'resource', status: 'pass', details: '装箱配置合格' },
      { ruleId: 'VAL-05', title: 'Sidecar 零信任 PEP 拦截与最小特权策略', category: 'security', status: 'pass', details: '安全审计通过' }
    ],
    sandboxTest: {
      runId: 'sb-maxwell-0312',
      status: 'passed',
      durationSec: 18.5,
      logSample: [
        '2026-10-28 09:30:10 [Sidecar] Preparing workspace C:\\CAE\\Maxwell_Run',
        '2026-10-28 09:30:15 [Solver] Maxwell batch run initialized',
        '2026-10-28 09:30:24 [Telemetry] Adaptive Pass 4/8 | Energy Error: 0.00342',
        '2026-10-28 09:30:28 [Sidecar] Field exported to HDF5'
      ],
      testedAt: '2026-10-28 09:30:30'
    },
    deployedHost: 'ec2-cae-win-01',
    promotedAt: '2026-10-28 09:35:00',
    promotedBy: 'lead-architect@cae.internal',
    contractHash: 'sha256:1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b'
  }
];

export const INITIAL_TOOL_HEALTH: ToolHealthMetric[] = [
  {
    toolId: 'maxwell-em-solver',
    name: 'Maxwell EM Solver',
    domain: 'em',
    version: '2024.2',
    status: 'healthy',
    latencyMs: 18,
    p99LatencyMs: 34,
    uptimePercent: 99.98,
    lastHeartbeat: '刚刚 (3秒前)',
    endpoint: 'mTLS://sidecar-maxwell.mesh.internal:8443',
    protocol: 'gRPC / mTLS',
    activeInstances: 3,
    errorRate: 0.01,
    latencyHistory: [22, 19, 18, 25, 20, 18, 17, 18],
    hostName: 'ec2-cae-win-01'
  },
  {
    toolId: 'fluent-thermal-solver',
    name: 'Fluent CHT Thermal Solver',
    domain: 'fluid',
    version: '2024.1',
    status: 'healthy',
    latencyMs: 28,
    p99LatencyMs: 46,
    uptimePercent: 99.95,
    lastHeartbeat: '刚刚 (2秒前)',
    endpoint: 'mTLS://sidecar-fluent.mesh.internal:8443',
    protocol: 'gRPC / mTLS',
    activeInstances: 4,
    errorRate: 0.03,
    latencyHistory: [35, 30, 27, 31, 29, 28, 26, 28],
    hostName: 'ec2-cae-linux-01'
  },
  {
    toolId: 'abaqus-mech-solver',
    name: 'Abaqus Structural Solver',
    domain: 'structural',
    version: '2024.HF3',
    status: 'degraded',
    latencyMs: 82,
    p99LatencyMs: 145,
    uptimePercent: 98.72,
    lastHeartbeat: '刚刚 (8秒前)',
    endpoint: 'PTY://sidecar-abaqus.mesh.internal:8080',
    protocol: 'HTTP/2 PTY',
    activeInstances: 2,
    errorRate: 1.42,
    latencyHistory: [45, 55, 68, 79, 94, 88, 85, 82],
    hostName: 'ec2-cae-win-02'
  },
  {
    toolId: 'openfoam-aero-opt',
    name: 'OpenFOAM CFD Engine',
    domain: 'fluid',
    version: 'v2312',
    status: 'healthy',
    latencyMs: 14,
    p99LatencyMs: 24,
    uptimePercent: 99.99,
    lastHeartbeat: '刚刚 (1秒前)',
    endpoint: 'mTLS://sidecar-openfoam.mesh.internal:8443',
    protocol: 'gRPC / mTLS',
    activeInstances: 6,
    errorRate: 0.00,
    latencyHistory: [16, 15, 14, 18, 15, 13, 14, 14],
    hostName: 'hpc-node-cluster-04'
  },
  {
    toolId: 'mesh-field-interpolator',
    name: 'Mesh Field Interpolator (RBF)',
    domain: 'multiphysics',
    version: '1.4.0',
    status: 'healthy',
    latencyMs: 4,
    p99LatencyMs: 8,
    uptimePercent: 100.0,
    lastHeartbeat: '刚刚 (1秒前)',
    endpoint: 'ipc:///var/run/cae/mesh_rbf.sock',
    protocol: 'IPC / SharedMem',
    activeInstances: 8,
    errorRate: 0.00,
    latencyHistory: [5, 4, 4, 6, 4, 3, 5, 4],
    hostName: 'Local Sidecar IPC'
  },
  {
    toolId: 'calculix-fea-solver',
    name: 'CalculiX CrunchiX FEA',
    domain: 'structural',
    version: '2.21',
    status: 'healthy',
    latencyMs: 21,
    p99LatencyMs: 38,
    uptimePercent: 99.89,
    lastHeartbeat: '刚刚 (4秒前)',
    endpoint: 'mTLS://sidecar-calculix.mesh.internal:8443',
    protocol: 'gRPC / mTLS',
    activeInstances: 2,
    errorRate: 0.05,
    latencyHistory: [25, 23, 22, 28, 24, 21, 20, 21],
    hostName: 'ec2-cae-linux-02'
  },
  {
    toolId: 'radioss-crash-solver',
    name: 'Altair Radioss Explicit',
    domain: 'structural',
    version: '2024.1',
    status: 'critical',
    latencyMs: 184,
    p99LatencyMs: 310,
    uptimePercent: 94.20,
    lastHeartbeat: '45秒前 (网络拥塞)',
    endpoint: 'mTLS://sidecar-radioss.mesh.internal:8443',
    protocol: 'gRPC / mTLS',
    activeInstances: 1,
    errorRate: 4.85,
    latencyHistory: [110, 130, 155, 168, 192, 185, 178, 184],
    hostName: 'hpc-gpu-cluster-09'
  },
  {
    toolId: 'custom-fortran-solver',
    name: 'Custom Fortran HT-3D',
    domain: 'thermal',
    version: '1.0.0',
    status: 'standby',
    latencyMs: 0,
    p99LatencyMs: 0,
    uptimePercent: 100.0,
    lastHeartbeat: '缩容就绪 (Scaled to Zero)',
    endpoint: 'mTLS://sidecar-fortran.mesh.internal:8443',
    protocol: 'HTTP/2 PTY',
    activeInstances: 0,
    errorRate: 0.00,
    latencyHistory: [0, 0, 0, 0, 0, 0, 0, 0],
    hostName: 'ec2-cae-win-03 (Idle)'
  }
];

/** 平台核心仓：人类主导维护，数字员工只读消费（Sidecar 网格 / 调度器是核心代码） */
export const PLATFORM_CORE_REPO = 'cae/platform-core';
/** 业务消费仓：数字员工的写权限范围（微服务 / 函数 / 服务 / 工作流） */
export const BUSINESS_CODE_REPO = 'cae/business-apps';

export const INITIAL_DIGITAL_EMPLOYEES: import('../types').DigitalEmployee[] = [
  {
    id: 'agent-intake',
    name: 'Intake-Agent',
    handle: '@intake',
    roleTitle: '需求分析数字员工',
    specialty: '澄清需求口径、补全验收标准，把模糊意图拆分为可派发的 issue 并移交开发',
    avatarCode: 'IA',
    status: 'active',
    capabilities: ['需求澄清反问', '验收口径补全', 'issue 拆分建档', '业务上下文检索'],
    phase: '需求',
    scopeNote: '无代码写权限；产出需求文档与 issue 后移交开发数字员工。'
  },
  {
    id: 'agent-shim-builder',
    name: 'Shim-Agent',
    handle: '@shim-builder',
    roleTitle: '微服务开发数字员工',
    specialty: '解析工具手册、生成 6-Hook FastAPI 垫片并向业务仓提交 PR',
    avatarCode: 'SA',
    status: 'active',
    capabilities: ['6-Hook 生成', 'Schema 推断', '正则进度提取', '业务仓 PR 提交'],
    phase: '开发',
    scopeNote: '写权限仅限业务仓 cae/business-apps；平台核心仓只读消费。'
  },
  {
    id: 'agent-workflow-arch',
    name: 'Workflow-Agent',
    handle: '@workflow-architect',
    roleTitle: '工作流开发数字员工',
    specialty: '搭建多物理场耦合 DAG、配置 Temporal Continue-as-New 闭环与边界映射',
    avatarCode: 'WA',
    status: 'active',
    capabilities: ['多场 DAG 合成', '网格插值对齐', 'Temporal 状态编排', 'DSL Round-Trip'],
    phase: '开发',
    scopeNote: '写权限仅限业务仓 cae/business-apps；平台核心仓只读消费。'
  },
  {
    id: 'agent-test-runner',
    name: 'Test-Agent',
    handle: '@test-runner',
    roleTitle: '验证数字员工',
    specialty: '编写自动化测试用例与验证脚本提交业务仓，通过算力 API 发起冒烟/回归/收敛校验',
    avatarCode: 'TA',
    status: 'idle',
    capabilities: ['测试用例编写', '沙箱冒烟执行', '回归基线比对', '验证报告出具'],
    phase: '测试',
    scopeNote: '可向业务仓 cae/business-apps 提交测试用例与验证脚本；算力调度 API 仅消费调用，不持有调度器等平台核心代码写权限。'
  },
  {
    id: 'agent-review-gate',
    name: 'Review-Agent',
    handle: '@review-gate',
    roleTitle: '代码检视数字员工',
    specialty: '对业务仓 PR 做静态检视与 6-Hook 契约合规检查，出具门禁意见与风险热区标注',
    avatarCode: 'RA',
    status: 'active',
    capabilities: ['Diff 静态检视', '契约合规检查', '门禁意见出具', '风险热区标注'],
    phase: '检视',
    scopeNote: '仅可写评审意见；合并与发布永远由人类裁决。'
  },
  {
    id: 'agent-delivery',
    name: 'Delivery-Agent',
    handle: '@delivery',
    roleTitle: '交付数字员工',
    specialty: '将验证通过的产物登记到注册中心业务区、封印版本并归档血缘谱系',
    avatarCode: 'DA',
    status: 'idle',
    capabilities: ['产物登记上架', '版本封印归档', '血缘谱系生成', '交付清单出具'],
    phase: '交付',
    scopeNote: '写权限仅限注册中心业务区；平台服务生命周期由人类主导。'
  }
];

export const INITIAL_DIGITAL_TASKS: import('../types').DigitalTask[] = [
  {
    id: 'task-104',
    code: 'CAE-104',
    title: '封装 OpenFOAM v2312 为标准 6-Hook 微服务并提交门禁',
    description: '基于 OpenFOAM 官方手册提取 snappyHexMesh 与 simpleFoam 稳态气动边界，生成 REST 垫片并通过 NACA0012 基准冒烟。',
    status: 'in_review',
    category: 'service_edit',
    priority: 'high',
    ownerName: 'CAE Lead',
    delegateAgentId: 'agent-shim-builder',
    departmentId: 'aero-research',
    departmentLabel: '航空气动部',
    moduleId: 'AeroFoil-NACA0012',
    linkedServiceId: 'openfoam-aero-service',
    labels: ['微服务编辑', '6-Hook 封装'],
    createdMinutesAgo: 180,
    updatedMinutesAgo: 18,
    updatedLabel: '18m ago',
    createdLabel: '3h ago',
    sessionTitle: 'Shim-Agent Session · prop-openfoam-771',
    sessionState: 'finished',
    executionSummary: '已完成 6-Hook 契约生成与 2 组沙箱基准验证，已推送至 Reviews 等待人工冻结。',
    executionProgress: 100,
    agentPlanSteps: [
      { label: '读取 OpenFOAM v2312 手册与字典约束', done: true },
      { label: '生成 /prepare /run /status /control /collect /describe 路由', done: true },
      { label: '运行 NACA0012 风阻基准沙箱单测 (2/2 Passed)', done: true },
      { label: '等待架构师在 Reviews 面板冻结发布', done: false }
    ],
    activities: [
      { id: 'act-1', actor: 'CAE Lead', actorType: 'human', action: 'created task', timestampLabel: '3h ago' },
      { id: 'act-2', actor: 'CAE Lead', actorType: 'human', action: 'delegated to Shim-Agent', timestampLabel: '2h ago' },
      { id: 'act-3', actor: 'Shim-Agent', actorType: 'agent', action: 'moved from Backlog to In Review', timestampLabel: '18m ago', detail: '契约静态检查 VAL-01..05 全部通过，耗时 11.4s' }
    ],
    relatedTaskCodes: ['CAE-103'],
    github: {
      repo: 'cae/business-apps',
      number: 104,
      url: 'https://github.com/cae/business-apps/issues/104',
      state: 'open'
    },
    state7: 'pending-approval',
    tier: 'core',
    reworkCount: 2,
    quota: { machineHours: 40, tokens: 2_000_000, usedMachineHours: 31, usedTokens: 1_630_000 },
    baseline: 'official'
  },
  {
    id: 'task-103',
    code: 'CAE-103',
    title: '跑通 DriveMotor-800V 电磁-热-结构三场闭环迭代',
    description: '在 320A / 400Hz 工况下串联 Maxwell、网格插值内联算子、Fluent 与 Abaqus，校验温升 ≤85°C 且应力 ≤220 MPa。',
    status: 'in_progress',
    category: 'simulation_run',
    priority: 'urgent',
    ownerName: 'CAE Lead',
    delegateAgentId: 'agent-test-runner',
    departmentId: 'ev-powertrain',
    departmentLabel: '电驱与三电部',
    moduleId: 'DriveMotor-Model-800V',
    linkedWorkflowId: 'wf-motor-thermal-stress',
    labels: ['工作流运行', '多场耦合'],
    createdMinutesAgo: 260,
    updatedMinutesAgo: 4,
    updatedLabel: '4m ago',
    createdLabel: '4h ago',
    sessionTitle: 'Temporal Run Session · run-20261118-live01',
    sessionState: 'running',
    executionSummary: 'Temporal 协调器正在宿主机 linux-hpc-fluent-01 执行 CAE-03 Fluent 温度场计算。',
    executionProgress: 74,
    agentPlanSteps: [
      { label: 'CAE-01 Maxwell 电磁损耗计算 (art-em-loss-001)', done: true },
      { label: 'CAE-02 内联算子：损耗场网格重采样', done: true },
      { label: 'CAE-03 Fluent 流体与温度场计算 (Step 370/500)', done: false },
      { label: 'CAE-04 Abaqus 结构热应力分析与收敛判据', done: false }
    ],
    activities: [
      { id: 'act-21', actor: 'CAE Lead', actorType: 'human', action: 'created task', timestampLabel: '4h ago' },
      { id: 'act-22', actor: 'CAE Lead', actorType: 'human', action: 'delegated to Test-Agent', timestampLabel: '4h ago' },
      { id: 'act-23', actor: 'Test-Agent', actorType: 'agent', action: 'dispatched workflow on ec2-cae-win-01 & linux-hpc-fluent-01', timestampLabel: '4m ago', detail: 'Checkpoint 已每 50 步同步写入 PostgreSQL' }
    ],
    relatedTaskCodes: ['CAE-102'],
    github: {
      repo: 'cae/business-apps',
      number: 103,
      url: 'https://github.com/cae/business-apps/issues/103',
      state: 'open'
    },
    state7: 'executing',
    tier: 'core',
    reworkCount: 1,
    quota: { machineHours: 60, tokens: 3_000_000, usedMachineHours: 44, usedTokens: 2_280_000 },
    baseline: 'provisional'
  },
  {
    id: 'task-102',
    code: 'CAE-102',
    title: '解耦复用电机耦合工作流至 800V 动力电池液冷板模组',
    description: '保持 Maxwell-Fluent-Abaqus 拓扑不变，注入 4C 快充热源与 22 L/min 冷却液流量边界，生成独立 DSL 版本。',
    status: 'in_progress',
    category: 'workflow_edit',
    priority: 'medium',
    ownerName: 'CAE Lead',
    delegateAgentId: 'agent-workflow-arch',
    departmentId: 'ev-powertrain',
    departmentLabel: '电驱与三电部',
    moduleId: 'BatteryPack-Thermal-Model',
    linkedWorkflowId: 'wf-motor-thermal-stress',
    labels: ['工作流编排', '模组解耦'],
    createdMinutesAgo: 720,
    updatedMinutesAgo: 45,
    updatedLabel: '45m ago',
    createdLabel: '12h ago',
    sessionTitle: 'Workflow-Agent Session · wf-battery-pack',
    sessionState: 'running',
    executionSummary: '已完成模组边界注入与 YAML 契约校准，正在等待上游热源节点验证。',
    executionProgress: 65,
    agentPlanSteps: [
      { label: '映射 BatteryPack-Thermal-Model 几何与网格资产', done: true },
      { label: '覆盖边界条件 fast_charge_rate_c=4.0 & flow=22L/min', done: true },
      { label: '运行单步干跑校验输出 Schema', done: false }
    ],
    activities: [
      { id: 'act-31', actor: 'CAE Lead', actorType: 'human', action: 'delegated to Workflow-Agent', timestampLabel: '12h ago' },
      { id: 'act-32', actor: 'Workflow-Agent', actorType: 'agent', action: 'synced YAML DSL and boundary conditions', timestampLabel: '45m ago' }
    ],
    relatedTaskCodes: ['CAE-103'],
    github: {
      repo: 'cae/business-apps',
      number: 102,
      url: 'https://github.com/cae/business-apps/issues/102',
      state: 'open'
    },
    state7: 'pending-sign',
    tier: 'light',
    reworkCount: 0,
    quota: { machineHours: 10, tokens: 500_000, usedMachineHours: 1, usedTokens: 40_000 },
    baseline: 'none'
  },
  {
    id: 'task-101',
    code: 'CAE-101',
    title: '为 Abaqus 热应力服务新增径向气隙变形量输出字段',
    description: '修改 abaqus-thermal-stress-service 契约，从 .odb 后处理中抽取 radial_deformation_um 字段并补充回归校验。',
    status: 'backlog',
    category: 'service_edit',
    priority: 'medium',
    ownerName: 'CAE Lead',
    delegateAgentId: null,
    departmentId: 'ev-powertrain',
    departmentLabel: '电驱与三电部',
    moduleId: 'DriveMotor-Model-800V',
    linkedServiceId: 'abaqus-thermal-stress-service',
    labels: ['微服务编辑', '契约变更'],
    createdMinutesAgo: 1680,
    updatedMinutesAgo: 1440,
    updatedLabel: '1d ago',
    createdLabel: '1d ago',
    sessionTitle: '待委派数字员工',
    sessionState: 'waiting',
    executionSummary: '尚未指派数字员工，可在右侧 Properties 或点击委派给 Shim-Agent 开始提取。',
    executionProgress: 0,
    agentPlanSteps: [
      { label: '定位 Abaqus Python 后处理脚本字段映射', done: false },
      { label: '更新 capabilities/abaqus-thermal-stress.yaml 契约版本', done: false }
    ],
    activities: [
      { id: 'act-41', actor: 'CAE Lead', actorType: 'human', action: 'created task', timestampLabel: '1d ago' }
    ],
    relatedTaskCodes: ['CAE-103'],
    github: {
      repo: 'cae/business-apps',
      number: 101,
      url: 'https://github.com/cae/business-apps/issues/101',
      state: 'open'
    },
    state7: 'draft',
    tier: 'light',
    reworkCount: 0,
    quota: { machineHours: 8, tokens: 400_000, usedMachineHours: 0, usedTokens: 0 },
    baseline: 'none'
  },
  {
    id: 'task-099',
    code: 'CAE-099',
    title: '完成 360A 极端过载工况回归验证并归档血缘产物',
    description: '验证极端过载工况下温升 88.5°C 触发 Temporal continue-as-new 告警标记，将最终 .odb 写入磐石 BaaS。',
    status: 'done',
    category: 'simulation_run',
    priority: 'high',
    ownerName: 'CAE Lead',
    delegateAgentId: 'agent-test-runner',
    departmentId: 'ev-powertrain',
    departmentLabel: '电驱与三电部',
    moduleId: 'DriveMotor-Model-800V',
    linkedWorkflowId: 'wf-motor-thermal-stress',
    labels: ['仿真验证', '产物归档'],
    createdMinutesAgo: 4320,
    updatedMinutesAgo: 2880,
    updatedLabel: '2d ago',
    createdLabel: '3d ago',
    sessionTitle: 'Temporal Run Session · run-20261028-1540',
    sessionState: 'finished',
    executionSummary: '11 轮迭代执行完成，温升超标触发告警并已将 Motor_Housing_Thermal_VonMises.odb 密封入库。',
    executionProgress: 100,
    agentPlanSteps: [
      { label: '执行 11 轮耦合求解迭代 (520s)', done: true },
      { label: '记录峰值温升 88.5°C 与应力 218 MPa', done: true },
      { label: '写入 BaaS 元数据与血缘追踪链', done: true }
    ],
    activities: [
      { id: 'act-51', actor: 'CAE Lead', actorType: 'human', action: 'delegated to Test-Agent', timestampLabel: '3d ago' },
      { id: 'act-52', actor: 'Test-Agent', actorType: 'agent', action: 'completed workflow and archived artifacts', timestampLabel: '2d ago' },
      { id: 'act-53', actor: 'CAE Lead', actorType: 'human', action: 'marked as Done', timestampLabel: '2d ago' }
    ],
    relatedTaskCodes: ['CAE-103'],
    github: {
      repo: 'cae/business-apps',
      number: 99,
      url: 'https://github.com/cae/business-apps/issues/99',
      state: 'closed'
    },
    state7: 'delivered',
    tier: 'core',
    reworkCount: 2,
    quota: { machineHours: 50, tokens: 2_500_000, usedMachineHours: 48, usedTokens: 2_400_000 },
    baseline: 'official'
  }
];

// ===== 检查项册（IA-Design §6：与业务代码同等维护，含规则来源）=====
export const INITIAL_CHECK_ITEMS: import('../types').CheckItem[] = [
  {
    id: 'CHK-001',
    trigger: '每次产物提交（shim / workflow 代码）',
    logic: '静态扫描是否包含宿主系统调用（sudo / ssh / root 路径写入）',
    action: '拦截并升级至人（触线事件置顶 Inbox）',
    source: '事故转化：12-03 某 shim 越权申请宿主磁盘权限',
    enabled: true
  },
  {
    id: 'CHK-002',
    trigger: '数据写入前',
    logic: '校验只追加新版本号，无 UPDATE / DELETE 历史仿真记录',
    action: '拒绝写入并升级至人',
    source: '事故转化：11-28 仿真结果被原地覆盖',
    enabled: true
  },
  {
    id: 'CHK-003',
    trigger: '④ 自动化测试（基线偏差比对）',
    logic: '输出与 golden 基线偏差 > 容差带即判定失败',
    action: '打回返工（计入返工轮次）',
    source: '人工沉淀：G2 复核案例 2026-10',
    enabled: true
  },
  {
    id: 'CHK-004',
    trigger: 'G1 签字前',
    logic: '验收标准可判定 + 无未关闭的澄清型需求单',
    action: '阻塞签字并提示数量',
    source: '排查材料起草：连续失败案例 INT-2026-07',
    enabled: true
  },
  {
    id: 'CHK-005',
    trigger: '直通修复产物提交',
    logic: 'baseVersion 与当前主干基线一致才允许写入',
    action: '拒绝写入并升级至人',
    source: '人工沉淀：直通干预工程纪律',
    enabled: true
  },
  {
    id: 'CHK-006',
    trigger: '每轮迭代结算配额',
    logic: '机时或 token 任一 ≥80% 预警、≥100% 冻结',
    action: '预警通知 Intake 与执行 agent / 冻结任务',
    source: '平台自检',
    enabled: true
  }
];

// ===== 三类单据：需求单（澄清 / 变更）=====
export const INITIAL_REQUIREMENT_TICKETS: import('../types').RequirementTicket[] = [
  {
    id: 'rt-001',
    kind: 'clarify',
    taskId: 'task-104',
    title: '冒烟基准容差带确认',
    detail: 'NACA0012 风阻基准的容差带取多少？历史案例用 ±2%。',
    expectedFormat: '百分比偏差阈值',
    status: 'closed',
    createdLabel: '1d ago'
  },
  {
    id: 'rt-002',
    kind: 'clarify',
    taskId: 'task-102',
    title: '快充边界工况确认',
    detail: '4C 快充热源是按恒定倍率还是按 BMS 曲线注入？影响验收标准的可判定性。',
    expectedFormat: '工况参数表或曲线引用',
    status: 'open',
    createdLabel: '3h ago'
  },
  {
    id: 'rt-003',
    kind: 'change',
    taskId: 'task-103',
    title: '应力验收标准收紧',
    detail: '验收标准由应力 ≤220 MPa 收紧至 ≤200 MPa（客户侧新要求）。',
    affectsAcceptance: true,
    status: 'open',
    createdLabel: '2h ago'
  }
];

// ===== 三类单据：缺陷单 =====
export const INITIAL_DEFECT_TICKETS: import('../types').DefectTicket[] = [
  {
    id: 'dt-001',
    taskId: 'task-104',
    severity: 'P1',
    summary: '/collect 在网格规模 >1.2M 时缺失 residuals 字段',
    reproduce: 'snappyHexMesh 网格 1.31M，simpleFoam 稳态 500 步后调用 /collect',
    expected: '返回 residuals、forces、yPlus 三组完整字段',
    actual: 'residuals 字段缺失，forces 为 500 步前快照',
    evidence: 'run-20261211-bench03.log 第 1182 行',
    reworkCount: 2,
    status: 'open',
    createdLabel: '5h ago'
  },
  {
    id: 'dt-002',
    taskId: 'task-103',
    severity: 'P2',
    summary: 'Fluent 温度场 Step 200 后收敛速率低于基线',
    reproduce: 'DriveMotor-800V 320A/400Hz 工况，Step 200-370',
    expected: '残差下降斜率 ≥ 基线 v2 的 0.8 倍',
    actual: '斜率 0.61 倍，Checkpoint 超时一次',
    evidence: 'temporal-run-live01.log 第 88 行',
    reworkCount: 1,
    status: 'fixed',
    createdLabel: '1d ago'
  }
];

// ===== 三类单据：介入记录（含 baseVersion）=====
export const INITIAL_INTERVENTION_RECORDS: import('../types').InterventionRecord[] = [
  {
    id: 'iv-001',
    taskId: 'task-103',
    initiator: 'CAE Lead',
    targetAgent: '@test',
    kind: 'correction',
    baseVersion: 'v2',
    resultVersion: 'v3',
    gateResult: 'passed',
    note: 'v2 边界条件未覆盖 320A 峰值电流，锁 baseVersion=v2 拉修复分支改为 v3',
    createdLabel: '3h ago'
  },
  {
    id: 'iv-002',
    taskId: 'task-104',
    initiator: 'CAE Lead',
    targetAgent: '@shim',
    kind: 'override',
    baseVersion: 'v1',
    gateResult: 'failed',
    note: '人指定垫片路由合并改动，触发 CHK-001 门禁失败一次（计入直通门禁失败率）',
    createdLabel: '1d ago'
  }
];

// ===== Inbox 需求线索（候选材料，非单据）=====
export const INITIAL_LEAD_ITEMS: import('../types').LeadItem[] = [
  {
    id: 'lead-001',
    sourceChannel: '企业微信 · 仿真工具交流群',
    summary: '结构组同事反映电池包热失控巡检要手动跑 6 个脚本，希望一键出报告。',
    draft: '建议生成「电池包热失控巡检」工作流：串联热失控模型 + 报告模板渲染；验收标准 = 报告关键字段齐全且可复现。',
    status: 'pending',
    createdLabel: '2h ago'
  },
  {
    id: 'lead-002',
    sourceChannel: '线上问题系统 · CAE-OPS-Board',
    summary: '排模报错工单周均 12 起，约 70% 是 License 配置问题。',
    draft: '建议新增 License 自检检查项，宿主机上线前自动校验账本配置。',
    status: 'pending',
    createdLabel: '5h ago'
  },
  {
    id: 'lead-003',
    sourceChannel: '企业微信 · 航空气动部',
    summary: 'NACA 系列翼型要扩展到自定义翼型族，每周手动改参数 3 次以上。',
    draft: '建议模组参数化：支持自定义翼型族注册与基准库扩展。',
    status: 'converted',
    convertedTaskId: 'task-102',
    createdLabel: '1d ago'
  }
];

export const INITIAL_WORKSPACE_FUNCTIONS: import('../types').WorkspaceFunctionItem[] = [
  {
    id: 'fn-y-loss-mapper',
    workspaceId: 'ws-personal-lead',
    name: 'ws.y.winding_loss_mapper',
    runtimeBackend: 'Python Worker',
    entrypoint: 'personal/loss_mapper.py:map_copper_loss',
    description: '个人空间定制脚本：从 Maxwell 结果映射 800V 扁线绕组集肤效应损耗密度至 Fluent 网格。',
    status: 'active',
    memoryMb: 256,
    timeoutSec: 15,
    updatedLabel: '12m ago'
  },
  {
    id: 'fn-y-db-normalizer',
    workspaceId: 'ws-personal-lead',
    name: 'ws.y.pg_result_normalizer',
    runtimeBackend: 'FastAPI Sidecar',
    entrypoint: 'personal/pg_sync.py:normalize_metrics',
    description: '轻量级后端钩子：将工作流收敛峰值温度与应力摘要转换为个人 Postgres 实验表结构写回。',
    status: 'active',
    memoryMb: 512,
    timeoutSec: 30,
    updatedLabel: '1h ago'
  },
  {
    id: 'fn-ev-cell-hotspot',
    workspaceId: 'ws-team-ev',
    name: 'ws.ev.cell_hotspot_gate',
    runtimeBackend: 'WASM Edge',
    entrypoint: 'ev/hotspot_gate.wasm:eval_cell_delta',
    description: '电驱与三电空间内联函数：实时校验电芯温差 ≤5.0°C 收敛门限并输出异常节点索引。',
    status: 'active',
    memoryMb: 128,
    timeoutSec: 5,
    updatedLabel: '24m ago'
  },
  {
    id: 'fn-ev-torque-curve',
    workspaceId: 'ws-team-ev',
    name: 'ws.ev.torque_derate_curve',
    runtimeBackend: 'Python Worker',
    entrypoint: 'ev/derate.py:compute_continuous_torque',
    description: '根据铁芯与永磁体峰值温度推算 800V 电机连续降额扭矩包络线，直写磐石 BaaS。',
    status: 'active',
    memoryMb: 512,
    timeoutSec: 20,
    updatedLabel: '3h ago'
  },
  {
    id: 'fn-aero-cp-integrator',
    workspaceId: 'ws-team-aero',
    name: 'ws.aero.cp_lift_drag_integrator',
    runtimeBackend: 'Python Worker',
    entrypoint: 'aero/cp_integral.py:integrate_cl_cd',
    description: '航空气动空间专属函数：对 NACA0012 翼型表面压力系数 Cp 积分并自动计算升阻比 CL/CD。',
    status: 'active',
    memoryMb: 512,
    timeoutSec: 25,
    updatedLabel: '45m ago'
  },
  {
    id: 'fn-aero-flutter-fft',
    workspaceId: 'ws-team-aero',
    name: 'ws.aero.flutter_modal_fft',
    runtimeBackend: 'FastAPI Sidecar',
    entrypoint: 'aero/flutter_fft.py:extract_damping_ratio',
    description: '流固耦合后处理轻量后端：提取翼尖位移时程阻尼比与颤振临界马赫数。',
    status: 'draft',
    memoryMb: 1024,
    timeoutSec: 45,
    updatedLabel: '2h ago'
  }
];

export const INITIAL_WORKSPACE_EXTERNAL_APIS: import('../types').WorkspaceExternalApi[] = [
  {
    id: 'ext-y-matdb',
    workspaceId: 'ws-personal-lead',
    name: 'MatDB 材料非线性 B-H 曲线服务',
    method: 'GET',
    endpointUrl: 'https://materials.internal/api/v2/bh-curves',
    authMode: 'API Key',
    purpose: '仿真启动前动态拉取 35WW270 硅钢片与 NdFeB N45SH 温度修正材料曲线。',
    status: 'active',
    lastSyncedLabel: '8m ago'
  },
  {
    id: 'ext-y-webhook',
    workspaceId: 'ws-personal-lead',
    name: '个人实验收敛钉钉/Webhook 通知',
    method: 'POST',
    endpointUrl: 'https://hooks.internal/cae/y-personal-notify',
    authMode: 'Bearer JWT',
    purpose: '工作流完成收敛判定后主动推送峰值温升与残差指标摘要。',
    status: 'active',
    lastSyncedLabel: '2h ago'
  },
  {
    id: 'ext-ev-plm',
    workspaceId: 'ws-team-ev',
    name: 'PDM / Teamcenter BOM 同步接口',
    method: 'POST',
    endpointUrl: 'https://plm.ev-corp.internal/gateway/v1/bom-sync',
    authMode: 'mTLS SPIFFE',
    purpose: '读取定转子装配物料清单并将通过 800V 温升校验的工程版本回写 PLM。',
    status: 'active',
    lastSyncedLabel: '4m ago'
  },
  {
    id: 'ext-ev-bms',
    workspaceId: 'ws-team-ev',
    name: '车端 BMS 4C 实测工况遥测源',
    method: 'GET',
    endpointUrl: 'https://telemetry.ev-corp.internal/bms/v3/drive-cycle',
    authMode: 'OAuth2',
    purpose: '注入真实台架与路试电流波形作为 Maxwell 与 Fluent 瞬态边界激励。',
    status: 'active',
    lastSyncedLabel: '26m ago'
  },
  {
    id: 'ext-aero-tunnel',
    workspaceId: 'ws-team-aero',
    name: '跨音速风洞试验测压归档 API',
    method: 'GET',
    endpointUrl: 'https://windtunnel.aero.internal/v1/naca0012/cp-runs',
    authMode: 'mTLS SPIFFE',
    purpose: '拉取风洞试验表面静压系数 Cp 基准曲线，与 Fluent/OpenFOAM CFD 对比校准。',
    status: 'active',
    lastSyncedLabel: '35m ago'
  }
];

export const INITIAL_WORKSPACES: import('../types').WorkspaceProfile[] = [
  {
    id: 'ws-personal-lead',
    name: '个人研发空间 · Y',
    shortCode: 'PY',
    kind: 'personal',
    description: '个人私有调试空间：挂载自研实验数据库、外部接口与轻量函数，用于预研工作流调测并将收敛结果写回个人库。',
    accentColor: '#5e6ad2',
    dataSource: {
      id: 'ds-personal-pg',
      label: 'y_exp_postgres · 个人实验库',
      engine: 'PostgreSQL',
      connectionUri: 'postgres://y67655@dev-db.internal:5432/cae_personal_y',
      schemaNamespace: 'exp_motor_v2',
      syncStatus: 'connected',
      lastSyncAt: '12 分钟前同步'
    },
    gitRepo: {
      repoName: 'git@internal:cae-platform/solver-shims.git',
      branch: 'agent/openfoam-6hook',
      syncAgent: 'Shim-Agent'
    },
    computeQuota: {
      maxCpuCores: 64,
      maxTokens: 8,
      hostPoolLabel: 'dev-sandbox-pool'
    },
    moduleIds: ['DriveMotor-Model-800V', 'BatteryPack-Thermal-Model'],
    workflowIds: ['wf-motor-thermal-stress', 'wf-fsi-wing-flutter'],
    functionIds: ['fn-y-loss-mapper', 'fn-y-db-normalizer'],
    externalApiIds: ['ext-y-matdb', 'ext-y-webhook'],
    members: [
      {
        id: 'mem-owner',
        name: 'CAE Lead',
        email: 'y67655@gmail.com',
        role: 'Owner',
        status: 'active',
        avatarInitials: 'Y'
      },
      {
        id: 'mem-shim-agent',
        name: 'Shim-Agent',
        email: 'shim-agent@apex-cae.bot',
        role: 'Dev',
        status: 'active',
        avatarInitials: 'SA'
      }
    ]
  },
  {
    id: 'ws-team-ev',
    name: '电驱与三电团队 Workspace',
    shortCode: 'EV',
    kind: 'team',
    description: '电驱系统部共享工作区：统一隔离三电生产模型库、800V 电机/电池包耦合流、外部 PLM 接口与共享 HPC 配额。',
    accentColor: '#27a66b',
    dataSource: {
      id: 'ds-ev-baas',
      label: '磐石 BaaS · ev_powertrain_prod',
      engine: '磐石 BaaS SQL',
      connectionUri: 'baas://panshi.cae.internal/ev_powertrain_prod',
      schemaNamespace: 'ev_team_release',
      syncStatus: 'connected',
      lastSyncAt: '4 分钟前自动归档'
    },
    gitRepo: {
      repoName: 'git@internal:ev-cae/powertrain-services.git',
      branch: 'main',
      syncAgent: 'Shim-Agent'
    },
    computeQuota: {
      maxCpuCores: 256,
      maxTokens: 28,
      hostPoolLabel: 'ev-hpc-cluster'
    },
    moduleIds: ['DriveMotor-Model-800V', 'BatteryPack-Thermal-Model'],
    workflowIds: ['wf-motor-thermal-stress'],
    functionIds: ['fn-ev-cell-hotspot', 'fn-ev-torque-curve'],
    externalApiIds: ['ext-ev-plm', 'ext-ev-bms'],
    members: [
      {
        id: 'mem-owner',
        name: 'CAE Lead',
        email: 'y67655@gmail.com',
        role: 'Owner',
        status: 'active',
        avatarInitials: 'Y'
      },
      {
        id: 'mem-ev-ops',
        name: 'Lin Ops',
        email: 'lin.ops@apex-cae.io',
        role: 'Ops',
        status: 'active',
        avatarInitials: 'LO'
      },
      {
        id: 'mem-ev-sim',
        name: 'Chen Motor',
        email: 'chen.motor@apex-cae.io',
        role: 'Simulation',
        status: 'active',
        avatarInitials: 'CM'
      }
    ]
  },
  {
    id: 'ws-team-aero',
    name: '航空气动团队 Workspace',
    shortCode: 'AE',
    kind: 'team',
    description: '气动与流固耦合团队共享工作区：隔离 NACA0012 翼型数据、Fluent/OpenFOAM 大网格、风洞接口与气动流。',
    accentColor: '#d98a22',
    dataSource: {
      id: 'ds-aero-pg',
      label: 'aero_cfd_lake · 气动专项库',
      engine: 'PostgreSQL',
      connectionUri: 'postgres://aero-svc@cfd-lake.internal:5432/aero_fsi',
      schemaNamespace: 'naca_fsi_curated',
      syncStatus: 'connected',
      lastSyncAt: '28 分钟前同步'
    },
    gitRepo: {
      repoName: 'git@internal:aero-cae/cfd-operators.git',
      branch: 'release/v2.0',
      syncAgent: 'Workflow-Agent'
    },
    computeQuota: {
      maxCpuCores: 512,
      maxTokens: 32,
      hostPoolLabel: 'linux-hpc-fluent-pool'
    },
    moduleIds: ['AeroFoil-NACA0012'],
    workflowIds: ['wf-fsi-wing-flutter'],
    functionIds: ['fn-aero-cp-integrator', 'fn-aero-flutter-fft'],
    externalApiIds: ['ext-aero-tunnel'],
    members: [
      {
        id: 'mem-owner',
        name: 'CAE Lead',
        email: 'y67655@gmail.com',
        role: 'Owner',
        status: 'active',
        avatarInitials: 'Y'
      },
      {
        id: 'mem-aero-sim',
        name: 'Zhao Aero',
        email: 'zhao.aero@apex-cae.io',
        role: 'Simulation',
        status: 'active',
        avatarInitials: 'ZA'
      }
    ]
  }
];

export const INITIAL_GIT_PRS: import('../types').GitPrReviewItem[] = [
  {
    id: 'pr-142',
    prNumber: 142,
    title: 'feat(openfoam): 自动同步 v2312 手册生成 6-Hook 微服务与沙箱桩',
    kind: 'microservice',
    repo: 'cae-platform/solver-shims',
    branch: 'agent/openfoam-aero-service',
    commitSha: 'a84f29c',
    authorAgent: 'Shim-Agent',
    status: 'pending_review',
    linkedLifecycleId: 'lifecycle-openfoam-aero',
    diffStats: { filesChanged: 4, additions: 186, deletions: 14 },
    updatedLabel: '18m ago',
    summary: '数字员工已连接代码仓，解析 openfoam-aero-opt v2312 CLI 规范，自动生成 FastAPI 6-Hook 契约与 2 组沙箱验证脚本并推送 PR。',
    baseBranch: 'master',
    author: '余浩',
    hasConflicts: false,
    linkedIssueLabel: 'CUT-112',
    reviewers: ['余浩', 'redguardtoo'],
    files: [
      { path: 'capabilities/openfoam-aero-service.yaml', additions: 12, deletions: 2, category: 'implementation' },
      { path: 'shims/openfoam_aero/driver.py', additions: 98, deletions: 8, category: 'implementation' },
      { path: 'shims/openfoam_aero/contracts.py', additions: 52, deletions: 4, category: 'implementation' },
      { path: 'tests/test_openfoam_aero.py', additions: 24, deletions: 0, category: 'tests' }
    ],
    activity: [
      { id: 'pr142-e1', actor: '余浩', action: 'Opened this review', timeLabel: '2h ago' },
      { id: 'pr142-e1b', actor: '余浩', action: 'G1 需求签字通过', detail: 'CUT-112', timeLabel: '90m ago' },
      { id: 'pr142-e2', actor: 'Shim-Agent', action: 'pushed 3 commits', timeLabel: '1h ago' },
      { id: 'pr142-e3', actor: 'Shim-Agent', action: 'committed', detail: 'a84f29c · 生成 6-Hook 契约与沙箱验证脚本', timeLabel: '45m ago' },
      { id: 'pr142-e4', actor: 'Workflow-Agent', action: 'requested contract validation', detail: '5 项静态门禁通过', timeLabel: '20m ago' },
      { id: 'pr142-e5', actor: 'Shim-Agent', action: 'synced with openfoam-aero-opt v2312 manual', timeLabel: '18m ago' }
    ],
    diffHunk: `--- a/capabilities/openfoam-aero-service.yaml
+++ b/capabilities/openfoam-aero-service.yaml
@@ -1,6 +1,11 @@
 service: openfoam-aero-service
 tool: openfoam-aero-opt@v2312
+runtime: k8s
+lifecycle:
+  prepare: /v1/prepare
+  run: /v1/run
+  status: /v1/status
+  control: /v1/control
+  collect: /v1/collect
+  describe: /v1/describe
+progress:
+  parser: regex
+  pattern: "Time = ([0-9.e-]+).*Courant Number mean: ([0-9.]+)"`
  },
  {
    id: 'pr-145',
    prNumber: 145,
    title: 'rfc(functions): 新增 inline.vtk_slice_extractor 无状态切面函数算子',
    kind: 'function',
    repo: 'cae-platform/inline-operators',
    branch: 'agent/fn-vtk-slice',
    commitSha: '7c10e4b',
    authorAgent: 'Workflow-Agent',
    status: 'pending_review',
    diffStats: { filesChanged: 2, additions: 94, deletions: 0 },
    updatedLabel: '42m ago',
    summary: '无状态科学函数 PR：从 ODB/HDF5 结果抽取 2D 云图切片 JSON，供工作流后处理节点与数字员工免 License 内联调用。',
    baseBranch: 'master',
    author: '余浩',
    hasConflicts: false,
    reviewers: ['余浩'],
    files: [
      { path: 'operators/vtk_slice_extractor.py', additions: 64, deletions: 0, category: 'implementation' },
      { path: 'tests/test_vtk_slice.py', additions: 30, deletions: 0, category: 'tests' }
    ],
    activity: [
      { id: 'pr145-e1', actor: '余浩', action: 'Opened this review', timeLabel: '1h ago' },
      { id: 'pr145-e1b', actor: '余浩', action: 'G1 需求签字通过', timeLabel: '55m ago' },
      { id: 'pr145-e2', actor: 'Workflow-Agent', action: 'pushed 1 commit', timeLabel: '50m ago' },
      { id: 'pr145-e3', actor: 'Workflow-Agent', action: 'committed', detail: '7c10e4b · 新增 inline.vtk_slice_extractor 算子', timeLabel: '42m ago' }
    ],
    diffHunk: `--- /dev/null
+++ b/operators/vtk_slice_extractor.py
@@ -0,0 +1,14 @@
+@inline_operator(name="inline.vtk_slice_extractor", stateless=True)
+def extract_slice(odb_uri: str, plane_normal: tuple[float, float, float]) -> dict:
+    """Zero-license headless VTK slice peak extractor."""
+    field = load_hdf5_field(odb_uri)
+    peak_temp, peak_stress = slice_and_reduce(field, plane_normal)
+    return {"peak_temp_c": peak_temp, "peak_stress_mpa": peak_stress}`
  },
  {
    id: 'pr-138',
    prNumber: 138,
    title: 'chore(abaqus): 同步 Abaqus 2024.HF3 径向气隙变形量输出字段契约',
    kind: 'microservice',
    repo: 'cae-platform/solver-shims',
    branch: 'agent/abaqus-radial-gap',
    commitSha: '3d91b02',
    authorAgent: 'Shim-Agent',
    status: 'changes_requested',
    linkedLifecycleId: 'lifecycle-abaqus-stress',
    diffStats: { filesChanged: 3, additions: 62, deletions: 8 },
    updatedLabel: '3h ago',
    summary: '契约字段更新已推送；检视时检出与 master 冲突（docs/contracts 目录重命名），已退回数字员工先行解冲突再复审。',
    baseBranch: 'master',
    author: '余浩',
    hasConflicts: true,
    linkedIssueLabel: 'CUT-98',
    reviewers: ['余浩', 'TooChaos'],
    files: [
      { path: 'capabilities/abaqus-thermal-stress-service.yaml', additions: 5, deletions: 0, category: 'implementation' },
      { path: 'shims/abaqus_thermal/driver.py', additions: 41, deletions: 8, category: 'implementation' },
      { path: 'docs/contracts/abaqus-fields.md', additions: 16, deletions: 0, category: 'documentation', conflicted: true }
    ],
    activity: [
      { id: 'pr138-e1', actor: '余浩', action: 'Opened this review', timeLabel: '1d ago' },
      { id: 'pr138-e1b', actor: '余浩', action: 'G1 需求签字通过', detail: 'CUT-98', timeLabel: '20h ago' },
      { id: 'pr138-e2', actor: 'Shim-Agent', action: 'pushed 2 commits', timeLabel: '5h ago' },
      { id: 'pr138-e3', actor: 'TooChaos', action: 'committed', detail: '3d91b02 · 同步径向气隙变形量输出字段', timeLabel: '4h ago' },
      { id: 'pr138-e4', actor: 'GitHub', action: 'reported merge conflicts', detail: 'master ← agent/abaqus-radial-gap', timeLabel: '3h ago' },
      { id: 'pr138-e5', actor: '余浩', action: 'requested changes', detail: '需先解决 master 冲突后复审', timeLabel: '3h ago' },
      { id: 'pr138-e6', actor: '余浩', action: 'G2 发布放行退回', detail: '门禁未过 · master 冲突未解', timeLabel: '3h ago' }
    ],
    diffHunk: `--- a/capabilities/abaqus-thermal-stress-service.yaml
+++ b/capabilities/abaqus-thermal-stress-service.yaml
@@ -18,3 +18,5 @@ outputs:
   - name: max_stress_mpa
     type: float
+  - name: radial_deformation_um
+    type: float`
  }
];





export const INITIAL_AGENT_SKILLS: import('../types').AgentSkill[] = [
  {
    id: 'skill-shim-extractor',
    name: '6-Hook 微服务垫片提取 (6-Hook Shim Extractor)',
    agentId: 'agent-shim-builder',
    agentName: 'Shim-Agent',
    triggerDesc: '读取商业/开源求解器手册，自动抽取 /prepare /run /status /control /collect /describe 契约与正则进度表达式。',
    tags: ['Tool Manual', 'FastAPI', 'Sandbox'],
    defaultTaskTitle: '基于 OpenFOAM 手册补充压力场切片输出契约',
    category: 'service_edit'
  },
  {
    id: 'skill-workflow-decouple',
    name: '多物理场工作流解耦编排 (Multiphysics DAG Decoupling)',
    agentId: 'agent-workflow-arch',
    agentName: 'Workflow-Agent',
    triggerDesc: '将物理场 DAG 与具体工程模组（几何/网格/边界）解耦，生成 Temporal Continue-as-New 闭环收敛流。',
    tags: ['Temporal DSL', 'RBF 插值', '模组复用'],
    defaultTaskTitle: '为 DriveMotor-800V 合成降阶快速热评估工作流',
    category: 'workflow_edit'
  },
  {
    id: 'skill-binpack-audit',
    name: '算例收敛与回归验证巡检 (Convergence & Regression Audit)',
    agentId: 'agent-test-runner',
    agentName: 'Test-Agent',
    triggerDesc: '通过算力 API 拉取作业日志与残差序列，比对回归基线并出具验证报告；调度策略本身由平台团队人类维护。',
    tags: ['收敛基线', '回归比对', 'Lineage'],
    defaultTaskTitle: '核查电池包温升算例的收敛基线并执行回归验证',
    category: 'simulation_run'
  }
];
