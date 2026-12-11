import type {
  HelperNpcId,
  Schedule48Area,
  Schedule48LogEntry,
  Schedule48State,
  Schedule48TaskId,
  V27ExtensionState,
} from './v27-types';

export interface HelperAvailability48 {
  hasSu: boolean;
  hasJiang: boolean;
  hasZhou: boolean;
  suReason: string;
  jiangReason: string;
  zhouReason: string;
}

export interface Schedule48TaskDef {
  id: Schedule48TaskId;
  label: string;
  shortTag: string;
  area: Schedule48Area | 'ANY';
  durationH: number;
  startWindowH: number;
  deadlineH: number;
  energyDelta: number;
  wealthDelta: number;
  requiresAnyOf?: Schedule48TaskId[];
  delegatedTo?: HelperNpcId;
  resetsAwake?: boolean;
  isCore?: boolean;
  summary: string;
}

export interface Schedule48ActionOption {
  taskId: Schedule48TaskId;
  label: string;
  shortTag: string;
  area: Schedule48Area;
  travelH: number;
  durationH: number;
  startH: number;
  endH: number;
  energyDelta: number;
  wealthDelta: number;
  fatigued: boolean;
  delegatedTo?: HelperNpcId;
  summary: string;
}

export interface Schedule48Solution {
  tasks: Schedule48TaskId[];
  endTimeH: number;
  endEnergy: number;
  endWealth: number;
  guOutcome: 'GOLD' | 'PASS';
  linOutcome: 'HIT' | 'SAVED';
  invTraceLocked: boolean;
  log: Schedule48LogEntry[];
}

export const AREA_LABELS_48: Record<Schedule48Area, string> = {
  CAMPUS: '华清校内',
  OLD_STREET: '红砖老街',
  OFF_CAMPUS: '校外会场',
};

export function travelHoursBetween(from: Schedule48Area, to: Schedule48Area): number {
  return from === to ? 0 : 2;
}

/** 单一事实源：48 小时连续时间轴任务与规则总表（供 UI、测试与思维导图生成器共用） */
export const SCHEDULE48_TASK_SPECS: {
  id: Schedule48TaskId;
  label: string;
  area: Schedule48Area | 'ANY';
  duration: string;
  window: string;
  rule: string;
}[] = [
  { id: 'G1', label: '商赛数据核验与重构', area: 'CAMPUS', duration: '6h（有周子昂 4h）', window: 'H00–H18', rule: '顾线前置；开始前是否先对表决定 ep4GuNoAlert' },
  { id: 'G2', label: '完整财务模型重构', area: 'CAMPUS', duration: '6h（苏晚晴代办 0h）', window: 'H06–H26', rule: '需完成 G1；苏晚晴须非陌生/非决裂/未失守且 trust≥45 才可代办' },
  { id: 'G2_LITE', label: '最小可行财务核对', area: 'CAMPUS', duration: '4h', window: 'H06–H26', rule: '无苏晚晴时的战略降档方案（保证商赛 PASS 但不冲 GOLD）' },
  { id: 'G3_FULL', label: '完整商赛答辩', area: 'OFF_CAMPUS', duration: '6h', window: 'H36–H42', rule: '需完成 G2 或 G2_LITE；按时到场冲击 GOLD/PASS' },
  { id: 'G3_RELAY', label: '中途接替答辩', area: 'OFF_CAMPUS', duration: '4h', window: 'H38–H42', rule: '迟到 2h 后顾知微先顶开场，主角中途接棒（解决固定 6h 与 4h 窗口冲突）' },
  { id: 'G3_GU_SOLO', label: '顾知微独立上场答辩', area: 'OFF_CAMPUS', duration: '0h（主角远程支撑）', window: 'H36–H42', rule: '完成 G2 后由顾独自顶完答辩，商赛保底 PASS，留出主角时间赴老街' },
  { id: 'L1', label: '老街暗房原片公证', area: 'OLD_STREET', duration: '6h（S2 已致歉林 4h）', window: 'H00–H24', rule: '林线前置；直接产出核心原件 L2_ART_TIMELINE（途径①）' },
  { id: 'L2', label: '画廊维权与造谣水军核查', area: 'OLD_STREET', duration: '6h', window: 'H12–H36', rule: '需完成 L1；保住画展并揭穿水军造谣' },
  { id: 'L2_TECH', label: '远程技术溯源水军账号', area: 'CAMPUS', duration: '4h', window: 'H12–H36', rule: '需完成 L1；校内远程完成画展澄清，省跨区交通 2h' },
  { id: 'L3', label: '老街画展引流与口碑反击', area: 'OLD_STREET', duration: '6h（江映月代办 0h）', window: 'H24–H48', rule: '需完成 L2/L2_TECH；江映月仅认大二上 EP.03 已救场且 trust≥40' },
  { id: 'INV_TRACE', label: '趁资金方未警觉锁定对公与外包溯源', area: 'CAMPUS', duration: '2h', window: 'H14–H26', rule: '要求先对表未打草惊蛇（ep4GuNoAlert=true），锁定 L2_BANK_TRACE（若持 L1_SU_IP 同步比对 L2_OUTSOURCE_MATCH）' },
  { id: 'SLEEP_4', label: '短休 4 小时', area: 'ANY', duration: '4h', window: 'H00–H48', rule: '精力 +22，重置 awakeHours 避免 >20h 触发 1.5× 疲劳与过劳中断' },
  { id: 'SLEEP_6', label: '深度休整 6 小时', area: 'ANY', duration: '6h', window: 'H00–H48', rule: '精力 +36，重置 awakeHours' },
  { id: 'WAIT_2', label: '原地等待 / 缓冲 2 小时', area: 'ANY', duration: '2h', window: 'H00–H48', rule: '衔接下一任务开始窗口，精力 +4' },
];

/**
 * 严格判定外援可用性（绝不允许陌生人或未解锁/决裂角色自动帮忙！）：
 * - 苏晚晴（跨线主外援）：非 STRANGER/ESTRANGED、未 MISSED_DAMAGED、trust >= 45
 * - 江映月（跨线主外援）：非 STRANGER/ESTRANGED、大二上晚会已救场（ep3JiangSaved）、trust >= 40
 * - 周子昂（校内常驻协助，不计跨线外援数）：非 ESTRANGED、trust >= 35
 */
export function getHelperAvailability48(v27: V27ExtensionState): HelperAvailability48 {
  const su = v27.relations.su;
  const jiang = v27.relations.jiang;
  const zhou = v27.zhouRelation;

  const hasSu =
    su.role !== 'STRANGER' &&
    su.role !== 'ESTRANGED' &&
    su.windowOutcome !== 'MISSED_DAMAGED' &&
    su.trust >= 45;
  const suReason = hasSu
    ? '苏晚晴已就位：可独立接管 G2 完整财务模型（主角 0h，消耗精力 -2）'
    : '苏晚晴暂不可用（需大一下未错失并维持信任）';

  const hasJiang =
    jiang.role !== 'STRANGER' &&
    jiang.role !== 'ESTRANGED' &&
    v27.ep3JiangSaved &&
    jiang.trust >= 40;
  const jiangReason = hasJiang
    ? '江映月已就位：可在 H22–H36 带乐队接管 L2 老街破冰（主角 0h，精力 -2）'
    : '江映月暂不可用（需大二上迎新晚会并肩救场并建立信任）';

  const hasZhou = zhou.role !== 'ESTRANGED' && zhou.trust >= 35;
  const zhouReason = hasZhou
    ? '周子昂在 404 待命：可协助 G1 缩短至 4h，或协同执行 G2-lite / L2-tech'
    : '周子昂暂无法协助';

  return { hasSu, hasJiang, hasZhou, suReason, jiangReason, zhouReason };
}

export function createInitialSchedule48State(params: {
  startEnergy: number;
  startWealth: number;
  guSyncedBeforeG1?: boolean;
}): Schedule48State {
  return {
    active: true,
    completed: false,
    blackout: false,
    timeH: 0,
    location: 'CAMPUS',
    energy: Math.max(10, Math.min(100, Math.round(params.startEnergy))),
    wealth: Math.max(0, Math.min(100, Math.round(params.startWealth))),
    awakeHours: 0,
    completedTasks: [],
    delegatedTasks: {},
    guSyncedBeforeG1: params.guSyncedBeforeG1 ?? true,
    alertedBuyer: !(params.guSyncedBeforeG1 ?? true),
    guOutcome: 'NONE',
    linOutcome: 'NONE',
    invTraceLocked: false,
    log: [],
  };
}

export function hasCompletedGuPrep(s: Schedule48State): boolean {
  return s.completedTasks.includes('G2') || s.completedTasks.includes('G2_LITE');
}

export function hasCompletedGuDefense(s: Schedule48State): boolean {
  return (
    s.completedTasks.includes('G3_FULL') ||
    s.completedTasks.includes('G3_RELAY') ||
    s.completedTasks.includes('G3_GU_SOLO')
  );
}

export function hasCompletedLinStage2(s: Schedule48State): boolean {
  return s.completedTasks.includes('L2') || s.completedTasks.includes('L2_TECH');
}

export function isDualSaveAchieved(s: Schedule48State): boolean {
  return (
    !s.blackout &&
    s.completedTasks.includes('G1') &&
    hasCompletedGuPrep(s) &&
    hasCompletedGuDefense(s) &&
    s.completedTasks.includes('L1') &&
    hasCompletedLinStage2(s) &&
    s.completedTasks.includes('L3')
  );
}

export function computeSchedule48Outcomes(s: Schedule48State): {
  guOutcome: 'NONE' | 'GOLD' | 'PASS' | 'FAILED';
  linOutcome: 'NONE' | 'HIT' | 'SAVED' | 'FAILED';
} {
  let guOutcome: 'NONE' | 'GOLD' | 'PASS' | 'FAILED' = 'FAILED';
  if (!s.blackout && s.completedTasks.includes('G1') && hasCompletedGuPrep(s) && hasCompletedGuDefense(s)) {
    if (s.completedTasks.includes('G2') && s.completedTasks.includes('G3_FULL')) {
      guOutcome = 'GOLD';
    } else {
      guOutcome = 'PASS';
    }
  }

  let linOutcome: 'NONE' | 'HIT' | 'SAVED' | 'FAILED' = 'FAILED';
  if (!s.blackout && s.completedTasks.includes('L1') && hasCompletedLinStage2(s) && s.completedTasks.includes('L3')) {
    if (s.completedTasks.includes('L2')) {
      linOutcome = 'HIT';
    } else {
      linOutcome = 'SAVED';
    }
  }

  return { guOutcome, linOutcome };
}

export interface Schedule48ContextConfig {
  hasSu: boolean;
  hasJiang: boolean;
  hasZhou: boolean;
  linRepaired: boolean;
  canInvTrace: boolean;
  guNotEstranged?: boolean;
}

/**
 * 统一规则引擎：列出当前时间点所有合法可执行动作（游戏 UI 与 DFS 求解器共用同一套函数！）
 * - 显式拆解 G3_FULL（6h，H28-34）、G3_RELAY（4h，H30-34，迟到 2h 接替）、G3_GU_SOLO（0h，顾独立顶上）
 * - 显式处理跨区交通 2h、疲劳 1.5x 精力惩罚、并行委派（苏接管 G2 / 江接管 L2）
 */
export function getAvailableSchedule48Actions(
  s: Schedule48State,
  cfg: Schedule48ContextConfig,
): Schedule48ActionOption[] {
  if (s.completed || s.blackout || s.timeH >= 48) return [];

  const done = new Set(s.completedTasks);
  const fatigued = s.awakeHours > 20 || s.energy < 20;
  const scaleEnergyCost = (base: number) =>
    base < 0 && fatigued ? -Math.ceil(Math.abs(base) * 1.5) : base;

  const actions: Schedule48ActionOption[] = [];

  const pushTask = (opts: {
    taskId: Schedule48TaskId;
    label: string;
    shortTag: string;
    area: Schedule48Area;
    durationH: number;
    minStartH: number;
    maxEndH: number;
    baseEnergy: number;
    wealthDelta: number;
    delegatedTo?: HelperNpcId;
    ignoreTravel?: boolean;
    summary: string;
  }) => {
    const travelH = opts.ignoreTravel ? 0 : travelHoursBetween(s.location, opts.area);
    const arrivalH = s.timeH + travelH;
    const startH = Math.max(arrivalH, opts.minStartH);
    const endH = startH + opts.durationH;
    if (endH > opts.maxEndH || endH > 48) return;
    if (s.wealth + opts.wealthDelta < 0) return;

    const waitBeforeH = Math.max(0, opts.minStartH - arrivalH);
    const totalAwakeAdd = travelH + waitBeforeH + opts.durationH;
    const energyDelta = scaleEnergyCost(opts.baseEnergy);
    // 并行委派不额外移动主角位置也不消耗主角清醒时长
    const effectiveEndH = opts.durationH === 0 ? s.timeH : endH;
    const effectiveStartH = opts.durationH === 0 ? s.timeH : startH;
    if (opts.durationH === 0 && s.timeH > opts.maxEndH) return;

    actions.push({
      taskId: opts.taskId,
      label: opts.label,
      shortTag: opts.shortTag,
      area: opts.durationH === 0 ? s.location : opts.area,
      travelH: opts.durationH === 0 ? 0 : travelH,
      durationH: opts.durationH,
      startH: effectiveStartH,
      endH: effectiveEndH,
      energyDelta,
      wealthDelta: opts.wealthDelta,
      fatigued: fatigued && opts.baseEnergy < 0 && totalAwakeAdd > 0,
      delegatedTo: opts.delegatedTo,
      summary: opts.summary,
    });
  };

  // G1：固定泄密链（H00-H10；周子昂协助 4h，无协助 6h）
  if (!done.has('G1')) {
    pushTask({
      taskId: 'G1',
      label: cfg.hasZhou ? 'G1 固定泄密链（周子昂协助 · 4h）' : 'G1 固定泄密链（6h）',
      shortTag: '顾线·固证',
      area: 'CAMPUS',
      durationH: cfg.hasZhou ? 4 : 6,
      minStartH: 0,
      maxEndH: 10,
      baseEnergy: -10,
      wealthDelta: 0,
      delegatedTo: cfg.hasZhou ? 'zhou' : undefined,
      summary: '锁死陆明哲云端导出日志与设备指纹，先与顾知微对表不惊动买家。',
    });
  }

  // G2 / G2_LITE（依赖 G1；H04-H26）
  if (done.has('G1') && !hasCompletedGuPrep(s)) {
    if (cfg.hasSu) {
      pushTask({
        taskId: 'G2',
        label: '委派苏晚晴接管 G2 完整财务模型（主角 0h）',
        shortTag: '外援·苏晚晴',
        area: s.location,
        durationH: 0,
        minStartH: 0,
        maxEndH: 26,
        baseEnergy: -2,
        wealthDelta: 0,
        delegatedTo: 'su',
        ignoreTravel: true,
        summary: '苏晚晴连夜重写风险测算模型，为冲刺商赛金奖留出主角档期。',
      });
    } else {
      pushTask({
        taskId: 'G2',
        label: 'G2 亲自重写完整财务模型（10h · 冲金奖）',
        shortTag: '顾线·满模',
        area: 'CAMPUS',
        durationH: 10,
        minStartH: 4,
        maxEndH: 26,
        baseEnergy: -16,
        wealthDelta: 0,
        summary: '通宵搭完完整三表与敏感度测算，耗时最长但保留商赛金奖资格。',
      });
    }

    if (cfg.hasZhou) {
      pushTask({
        taskId: 'G2_LITE',
        label: 'G2-lite 精简保底模型（周子昂协助 · 6h）',
        shortTag: '顾线·保底',
        area: 'CAMPUS',
        durationH: 6,
        minStartH: 4,
        maxEndH: 26,
        baseEnergy: -10,
        wealthDelta: 0,
        delegatedTo: 'zhou',
        summary: '放弃复杂扩展页，用核心数据保底晋级（失金奖但不崩盘）。',
      });
    }
  }

  // G3 三变体（依赖 G2/G2_LITE）：
  // - G3_FULL: H28-34（6h，按时到场）
  // - G3_RELAY: H30-34（4h，迟到 2h 接替收尾，彻底消除 6h vs 4h 矛盾）
  // - G3_GU_SOLO: H28-34（0h，顾知微独立顶上，仅保晋级）
  if (hasCompletedGuPrep(s) && !hasCompletedGuDefense(s)) {
    const travelToHall = travelHoursBetween(s.location, 'OFF_CAMPUS');
    const arriveHall = s.timeH + travelToHall;
    if (arriveHall <= 28) {
      pushTask({
        taskId: 'G3_FULL',
        label: 'G3 准点出席商赛闭门答辩（H28–H34 · 6h）',
        shortTag: '顾线·完整答辩',
        area: 'OFF_CAMPUS',
        durationH: 6,
        minStartH: 28,
        maxEndH: 34,
        baseEnergy: -12,
        wealthDelta: -4,
        summary: '按时踏入校外会场完成全场答辩，配完整模型可拿下金奖。',
      });
    } else if (arriveHall <= 30) {
      pushTask({
        taskId: 'G3_RELAY',
        label: 'G3-relay 迟到 2h 赶场接替后半程答辩（H30–H34 · 4h）',
        shortTag: '顾线·中途接替',
        area: 'OFF_CAMPUS',
        durationH: 4,
        minStartH: 30,
        maxEndH: 34,
        baseEnergy: -10,
        wealthDelta: -4,
        summary: '顾知微先独自顶住开场两小时，你赶到会场接手后半程质询保住晋级。',
      });
    }

    if (cfg.guNotEstranged !== false && s.timeH <= 34) {
      pushTask({
        taskId: 'G3_GU_SOLO',
        label: 'G3-solo 由顾知微独立完成闭门答辩（主角 0h）',
        shortTag: '顾独立答辩',
        area: s.location,
        durationH: 0,
        minStartH: 0,
        maxEndH: 34,
        baseEnergy: -2,
        wealthDelta: 0,
        delegatedTo: 'gu',
        ignoreTravel: true,
        summary: '你分身乏术时顾知微独自迎战评委，稳保晋级但与金奖失之交臂。',
      });
    }
  }

  // L1：暗房底片公证（H00-H20，必须主角亲自到场；未修复 S2 裂痕则多耗 2h 沟通 → 8h）
  if (!done.has('L1')) {
    const dur = cfg.linRepaired ? 6 : 8;
    pushTask({
      taskId: 'L1',
      label: cfg.linRepaired ? 'L1 老街暗房底片公证（6h）' : 'L1 暗房底片公证（含沟通修复 · 8h）',
      shortTag: '林线·公证',
      area: 'OLD_STREET',
      durationH: dur,
      minStartH: 0,
      maxEndH: 20,
      baseEnergy: -10,
      wealthDelta: -6,
      summary: '封存原始 PSD 图层与校猫黑白底片，直接解锁 L2_ART_TIMELINE。',
    });
  }

  // L2 / L2_TECH（依赖 L1；H14-H36）
  if (done.has('L1') && !hasCompletedLinStage2(s)) {
    if (cfg.hasJiang) {
      pushTask({
        taskId: 'L2',
        label: '委派江映月带乐队接管 L2 老街义演破冰（主角 0h）',
        shortTag: '外援·江映月',
        area: s.location,
        durationH: 0,
        minStartH: 0,
        maxEndH: 36,
        baseEnergy: -2,
        wealthDelta: 0,
        delegatedTo: 'jiang',
        ignoreTravel: true,
        summary: '江映月在 H22–H36 扛着音箱带乐队到老街义演暖场，瞬间压制水军。',
      });
    } else {
      pushTask({
        taskId: 'L2',
        label: 'L2 亲自在老街组织现场破冰（8h · 最高人气）',
        shortTag: '林线·现场破冰',
        area: 'OLD_STREET',
        durationH: 8,
        minStartH: 14,
        maxEndH: 36,
        baseEnergy: -14,
        wealthDelta: 0,
        summary: '把三年铅笔原稿贴满红砖墙现场答疑，口碑爆棚但耗时长。',
      });
    }

    if (cfg.hasZhou) {
      pushTask({
        taskId: 'L2_TECH',
        label: 'L2-tech 404 技术反黑溯源（周子昂协助 · 4h）',
        shortTag: '林线·技术反黑',
        area: 'CAMPUS',
        durationH: 4,
        minStartH: 14,
        maxEndH: 36,
        baseEnergy: -8,
        wealthDelta: -8,
        delegatedTo: 'zhou',
        summary: '在 404 抓出批量水军账号规律发长帖澄清，省下 4 小时档期但花一笔推广费。',
      });
    }
  }

  // L3：画展开幕公证反击（固定 H38-H44，6h）
  if (hasCompletedLinStage2(s) && !done.has('L3')) {
    pushTask({
      taskId: 'L3',
      label: 'L3 画展开幕公证反击（H38–H44 · 6h）',
      shortTag: '林线·开幕决胜',
      area: 'OLD_STREET',
      durationH: 6,
      minStartH: 38,
      maxEndH: 44,
      baseEnergy: -10,
      wealthDelta: 0,
      summary: '公证原稿与时间轴当场亮相，彻底击溃周总监水军造谣。',
    });
  }

  // INV_TRACE：顺藤摸瓜固证（4h，前置：发现 L1_FIN_8842 且已做完 G1 或 L1，且当前未过劳）
  if (
    cfg.canInvTrace &&
    !done.has('INV_TRACE') &&
    (done.has('G1') || done.has('L1')) &&
    !fatigued &&
    s.timeH <= 40
  ) {
    const traceArea: Schedule48Area = s.location === 'OFF_CAMPUS' ? 'CAMPUS' : s.location;
    pushTask({
      taskId: 'INV_TRACE',
      label: 'INV_TRACE 顺藤摸瓜锁定对公回单（4h · 省 S4 善后点）',
      shortTag: '暗线·固证',
      area: traceArea,
      durationH: 4,
      minStartH: 0,
      maxEndH: 44,
      baseEnergy: -8,
      wealthDelta: -6,
      summary: '趁资金方尚未警觉提前留存对公回单，直接锁定 L2_BANK_TRACE。',
    });
  }

  // SLEEP_4 / SLEEP_6：补觉重置连续清醒时长
  if (s.timeH + 4 <= 46 && (s.awakeHours >= 8 || s.energy < 80)) {
    actions.push({
      taskId: 'SLEEP_4',
      label: 'SLEEP 小睡补觉（4h · 精力 +16，重置清醒计时）',
      shortTag: '休整·4h',
      area: s.location,
      travelH: 0,
      durationH: 4,
      startH: s.timeH,
      endH: s.timeH + 4,
      energyDelta: 16,
      wealthDelta: 0,
      fatigued: false,
      summary: '在附近休息室眯四小时，避开 20 小时连续清醒疲劳惩罚。',
    });
  }
  if (s.timeH + 6 <= 46 && (s.awakeHours >= 10 || s.energy < 70)) {
    actions.push({
      taskId: 'SLEEP_6',
      label: 'SLEEP 深度补觉（6h · 精力 +24，重置清醒计时）',
      shortTag: '休整·6h',
      area: s.location,
      travelH: 0,
      durationH: 6,
      startH: s.timeH,
      endH: s.timeH + 6,
      energyDelta: 24,
      wealthDelta: 0,
      fatigued: false,
      summary: '扎实睡满六小时，彻底清零疲劳迎接下一场硬仗。',
    });
  }

  return actions;
}

/**
 * 在共享状态机上执行单个 48h 调度动作（UI 点击与 DFS 搜索器完全共用！）
 */
export function applySchedule48Action(
  s: Schedule48State,
  action: Schedule48ActionOption,
): Schedule48State {
  const next: Schedule48State = {
    ...s,
    completedTasks: s.completedTasks.slice(),
    delegatedTasks: { ...s.delegatedTasks },
    log: s.log.slice(),
  };

  const isSleep = action.taskId === 'SLEEP_4' || action.taskId === 'SLEEP_6';
  const wasFatigued = s.awakeHours > 20 || s.energy < 20;

  if (action.durationH === 0) {
    // 委派任务不推进主角时钟，仅扣除协调精力
    next.energy = Math.min(100, next.energy + action.energyDelta);
    next.wealth = Math.max(0, next.wealth + action.wealthDelta);
  } else {
    const elapsedH = action.endH - s.timeH;
    next.timeH = action.endH;
    next.location = action.area;
    next.energy = Math.min(100, next.energy + action.energyDelta);
    next.wealth = Math.max(0, next.wealth + action.wealthDelta);
    next.awakeHours = isSleep ? 0 : s.awakeHours + elapsedH;
  }

  // 疲劳态下继续排高耗能任务导致精力 <= 0 → 过劳晕倒，强制中断后续全部任务
  if (!isSleep && wasFatigued && next.energy <= 0) {
    next.energy = 0;
    next.blackout = true;
    next.completed = true;
    next.guOutcome = 'FAILED';
    next.linOutcome = 'FAILED';
    next.log.push({
      taskId: action.taskId,
      label: `${action.label}（过劳晕倒中断）`,
      startH: action.startH,
      endH: action.endH,
      travelH: action.travelH,
      area: action.area,
      delegatedTo: action.delegatedTo,
      energyDelta: action.energyDelta,
      wealthDelta: action.wealthDelta,
      fatigued: true,
    });
    return next;
  }

  // 非疲劳态单次扣至 <= 0 同样视为体力见底晕倒
  if (!isSleep && next.energy <= 0) {
    next.energy = 0;
    next.blackout = true;
    next.completed = true;
    next.guOutcome = 'FAILED';
    next.linOutcome = 'FAILED';
    return next;
  }

  if (!isSleep) {
    if (!next.completedTasks.includes(action.taskId)) {
      next.completedTasks.push(action.taskId);
    }
    if (action.delegatedTo) {
      next.delegatedTasks[action.taskId] = action.delegatedTo;
    }
    if (action.taskId === 'INV_TRACE') {
      next.invTraceLocked = true;
    }
  }

  next.log.push({
    taskId: action.taskId,
    label: action.label,
    startH: action.startH,
    endH: action.endH,
    travelH: action.travelH,
    area: action.area,
    delegatedTo: action.delegatedTo,
    energyDelta: action.energyDelta,
    wealthDelta: action.wealthDelta,
    fatigued: action.fatigued,
  });

  const out = computeSchedule48Outcomes(next);
  next.guOutcome = out.guOutcome;
  next.linOutcome = out.linOutcome;
  if (isDualSaveAchieved(next) || next.timeH >= 44) {
    // 达标或时钟到尾时允许继续（若未做 INV_TRACE），由 finalizeSchedule48 最终结算
  }
  return next;
}

export function finalizeSchedule48(s: Schedule48State): Schedule48State {
  const out = computeSchedule48Outcomes(s);
  return {
    ...s,
    active: false,
    completed: true,
    guOutcome: s.blackout ? 'FAILED' : out.guOutcome,
    linOutcome: s.blackout ? 'FAILED' : out.linOutcome,
  };
}

/**
 * 约束搜索验证器（与游戏 UI 100% 共用 getAvailableSchedule48Actions + applySchedule48Action）：
 * 在 H00–H48 内执行记忆化 DFS，搜索全部合法双救解并返回按品质/代价去重的 Pareto 前沿解集。
 */
export function searchFeasibleDualSaveSchedules(initConfig: {
  hasSu: boolean;
  hasJiang: boolean;
  hasZhou?: boolean;
  linRepaired: boolean;
  startEnergy: number;
  startWealth: number;
  canInvTrace?: boolean;
  allowGuSolo?: boolean;
  maxSolutions?: number;
}): Schedule48Solution[] {
  const cfg: Schedule48ContextConfig = {
    hasSu: initConfig.hasSu,
    hasJiang: initConfig.hasJiang,
    hasZhou: initConfig.hasZhou ?? true,
    linRepaired: initConfig.linRepaired,
    canInvTrace: initConfig.canInvTrace ?? false,
    guNotEstranged: initConfig.allowGuSolo ?? true,
  };

  const startState = createInitialSchedule48State({
    startEnergy: initConfig.startEnergy,
    startWealth: initConfig.startWealth,
  });

  const solutions: Schedule48Solution[] = [];
  const visited = new Map<string, number>();
  const maxSolutions = initConfig.maxSolutions ?? 12;

  function stateSignature(st: Schedule48State): string {
    const coreFlags = [
      st.completedTasks.includes('G1') ? '1' : '0',
      st.completedTasks.includes('G2') ? '2' : st.completedTasks.includes('G2_LITE') ? '1' : '0',
      st.completedTasks.includes('G3_FULL')
        ? '3'
        : st.completedTasks.includes('G3_RELAY')
          ? '2'
          : st.completedTasks.includes('G3_GU_SOLO')
            ? '1'
            : '0',
      st.completedTasks.includes('L1') ? '1' : '0',
      st.completedTasks.includes('L2') ? '2' : st.completedTasks.includes('L2_TECH') ? '1' : '0',
      st.completedTasks.includes('L3') ? '1' : '0',
      st.invTraceLocked ? 'T' : 'N',
    ].join('');
    const awakeBucket = st.awakeHours > 20 ? 22 : Math.floor(st.awakeHours / 4) * 4;
    return `${st.timeH}|${st.location}|${awakeBucket}|${st.wealth}|${coreFlags}`;
  }

  function dfs(st: Schedule48State, depth: number) {
    if (solutions.length >= maxSolutions * 3 || depth > 14) return;

    if (isDualSaveAchieved(st)) {
      const fin = finalizeSchedule48(st);
      if (
        (fin.guOutcome === 'GOLD' || fin.guOutcome === 'PASS') &&
        (fin.linOutcome === 'HIT' || fin.linOutcome === 'SAVED')
      ) {
        solutions.push({
          tasks: fin.log.map((l) => l.taskId),
          endTimeH: fin.timeH,
          endEnergy: fin.energy,
          endWealth: fin.wealth,
          guOutcome: fin.guOutcome,
          linOutcome: fin.linOutcome,
          invTraceLocked: fin.invTraceLocked,
          log: fin.log,
        });
      }
      // 若还未做 INV_TRACE 且时间充裕则允许再看一步，否则返回
      if (!cfg.canInvTrace || st.invTraceLocked) return;
    }

    const sig = stateSignature(st);
    const bestEnergySeen = visited.get(sig);
    if (bestEnergySeen !== undefined && bestEnergySeen >= st.energy) return;
    visited.set(sig, st.energy);

    const actions = getAvailableSchedule48Actions(st, cfg);
    // 启发式排序：优先委派零耗时满质外援（苏 G2 / 江 L2）→ 核心主线 → G3_FULL/G3_RELAY → INV_TRACE → 兜底 G3_GU_SOLO → SLEEP
    actions.sort((a, b) => {
      const rank = (x: Schedule48ActionOption) => {
        if ((x.taskId === 'G2' || x.taskId === 'L2') && x.durationH === 0) return 0;
        if (x.taskId === 'G1' || x.taskId === 'L1') return 1;
        if (x.taskId === 'G2' || x.taskId === 'L2' || x.taskId === 'G2_LITE' || x.taskId === 'L2_TECH') return 2;
        if (x.taskId === 'INV_TRACE') return 3;
        if (x.taskId === 'G3_FULL' || x.taskId === 'G3_RELAY' || x.taskId === 'L3') return 4;
        if (x.taskId === 'G3_GU_SOLO') return 5;
        return 6;
      };
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      return a.endH - b.endH;
    });

    for (const act of actions) {
      // 避免连续两次补觉
      const prevTask = st.log[st.log.length - 1]?.taskId;
      if (prevTask?.startsWith('SLEEP') && act.taskId.startsWith('SLEEP')) continue;
      const next = applySchedule48Action(st, act);
      if (next.blackout) continue;
      dfs(next, depth + 1);
    }
  }

  dfs(startState, 0);

  // Pareto 筛选：按（奖项品质、是否含暗线固证、剩余精力、剩余资金）去重排序
  const dedup = new Map<string, Schedule48Solution>();
  for (const sol of solutions) {
    const key = `${sol.guOutcome}|${sol.linOutcome}|${sol.invTraceLocked}|${sol.tasks.join(',')}`;
    if (!dedup.has(key)) dedup.set(key, sol);
  }
  return Array.from(dedup.values())
    .sort((a, b) => {
      const score = (x: Schedule48Solution) =>
        (x.guOutcome === 'GOLD' ? 200 : 100) +
        (x.linOutcome === 'HIT' ? 200 : 100) +
        (x.invTraceLocked ? 80 : 0) +
        x.endEnergy +
        x.endWealth;
      return score(b) - score(a);
    })
    .slice(0, maxSolutions);
}
