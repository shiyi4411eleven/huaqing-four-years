import type { SagaState } from './types';
import {
  CORE_HEROINE_IDS,
  createInitialV27Relations,
  createInitialZhouRelation,
  getActivePartnerRecord,
  refreshRelationDerivedState,
  syncV27RelationsFromLegacy,
} from './v27-relations';
import { createInitialStartupMetrics, createInitialStartupPillars } from './v27-startup';
import { recordL1Anomaly, syncVerifiedL3AndCosigners } from './v27-evidence';
import type {
  ConsequenceTag,
  CoreHeroineId,
  DecisionRecord,
  GlobalMetaV27_1,
  HelperNpcId,
  SemesterPhase,
  V27ExtensionState,
} from './v27-types';

export function createDefaultV27Extension(): V27ExtensionState {
  return {
    schemaVersion: '27.1',
    phase: 'A',
    aftermathPoints: 2,
    maxAftermathPoints: 2,
    executedOnceEventIds: [],
    committedTxIds: [],
    executedEventIds: [],
    txSeq: 0,
    ledger: [],
    relations: createInitialV27Relations(),
    zhouRelation: createInitialZhouRelation(),
    evidenceBag: [],
    verifiedL3Chains: [],
    cosigners: [],
    ep3JiangSaved: false,
    ep4GuNoAlert: true,
    ep6Commitment: null,
    ep7Track: null,
    startupPillars: createInitialStartupPillars(),
    startupMetrics: createInitialStartupMetrics(),
    startupOutcome: 'NONE',
    ep7RiskChoice: null,
    hearingSubmittedIds: [],
    hearingPassed: false,
    s7HearingRoundsLog: [],
    s7HearingRoundsPassed: false,
    investigationOutcome: 'NONE',
    ep8Progress: {
      thesisDefended: false,
      careerConfirmed: false,
      farewellDone: false,
      dormNightDone: false,
      photoTaken: false,
      partnerResolution: 'NONE',
    },
    ep8Completed: false,
    dormCounters: {
      esports: 0,
      writing: 0,
      chill: 0,
      sideHustle: 0,
    },
    schedule48: null,
    migrationNotes: [],
  };
}

export function cloneV27Extension(v27: V27ExtensionState): V27ExtensionState {
  const relations = {} as V27ExtensionState['relations'];
  for (const id of CORE_HEROINE_IDS) {
    const r = v27.relations[id];
    relations[id] = {
      ...r,
      knowsEvidenceIds: r.knowsEvidenceIds.slice(),
    };
  }
  return {
    ...v27,
    executedOnceEventIds: v27.executedOnceEventIds.slice(),
    committedTxIds: v27.committedTxIds.slice(),
    executedEventIds: v27.executedEventIds.slice(),
    ledger: v27.ledger.map((d) => ({
      ...d,
      affectedCharacters: d.affectedCharacters.slice(),
      tags: d.tags.slice(),
    })),
    relations,
    zhouRelation: {
      ...v27.zhouRelation,
      knowsEvidenceIds: v27.zhouRelation.knowsEvidenceIds.slice(),
      assistedEvents: v27.zhouRelation.assistedEvents.slice(),
    },
    evidenceBag: v27.evidenceBag.map((e) => ({
      ...e,
      dimensions: e.dimensions.slice(),
    })),
    verifiedL3Chains: v27.verifiedL3Chains.slice(),
    cosigners: v27.cosigners.slice(),
    startupPillars: { ...v27.startupPillars },
    startupMetrics: {
      ...v27.startupMetrics,
      helperUpgrades: v27.startupMetrics.helperUpgrades.slice(),
    },
    hearingSubmittedIds: v27.hearingSubmittedIds.slice(),
    s7HearingRoundsLog: (v27.s7HearingRoundsLog ?? []).map((r) => ({ ...r })),
    s7HearingRoundsPassed: Boolean(v27.s7HearingRoundsPassed),
    ep8Progress: { ...v27.ep8Progress },
    dormCounters: { ...v27.dormCounters },
    schedule48: v27.schedule48
      ? {
          ...v27.schedule48,
          completedTasks: v27.schedule48.completedTasks.slice(),
          delegatedTasks: { ...v27.schedule48.delegatedTasks },
          log: v27.schedule48.log.map((l) => ({ ...l })),
        }
      : null,
    migrationNotes: v27.migrationNotes.slice(),
  };
}

export function ensureV27State(state: SagaState): V27ExtensionState {
  if (!state.v27 || state.v27.schemaVersion !== '27.1') {
    state.v27 = createDefaultV27Extension();
    syncV27RelationsFromLegacy(state.v27, state.characters, state.committedPartnerId);
  } else {
    if (!Array.isArray(state.v27.s7HearingRoundsLog)) {
      state.v27.s7HearingRoundsLog = [];
    }
    if (typeof state.v27.s7HearingRoundsPassed !== 'boolean') {
      state.v27.s7HearingRoundsPassed = Boolean(state.v27.hearingPassed);
    }
  }
  return state.v27;
}

export interface CommitTransactionInput {
  /** 一次性事件唯一 ID（若提供，则同一周目绝不允许重复执行） */
  onceEventId?: string;
  /** 可重复活动 ID（学习、运动、游戏、日常社交等，允许跨回合重复） */
  activityId?: string;
  /** 显式单次点击/动作事务 ID（同一事务绝不重复提交） */
  txId?: string;
  choiceId: string;
  semester: number;
  phase: SemesterPhase;
  affectedCharacters?: HelperNpcId[];
  tags?: ConsequenceTag[];
}

export interface CommitTransactionResult<TState extends SagaState> {
  committed: boolean;
  duplicateReason?: 'ONCE_EVENT_ALREADY_EXECUTED' | 'TX_ALREADY_COMMITTED' | 'INVARIANT_FAILED';
  nextState: TState;
  record?: DecisionRecord;
}

function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * 原子事件事务提交器（区分一次性事件 ID / 可重复活动 ID / 单次行动事务 ID）：
 * 1. 若 onceEventId 已执行，直接幂等拦截（防连点或回溯重放重复记账）；
 * 2. 若显式 txId 已提交，直接幂等拦截（防同一次点击重复扣属性）；
 * 3. 可重复日常活动（仅提供 activityId 而无 onceEventId）允许在后续回合正常重复执行；
 * 4. 变更后校验全部数值范围 [0..100] 与单伴侣硬不变量，失败则自动回滚返回原 state。
 */
export function commitEventTransaction<TState extends SagaState>(
  state: TState,
  cloneFn: (s: TState) => TState,
  input: CommitTransactionInput,
  mutations: (draft: TState) => void,
): CommitTransactionResult<TState> {
  const curV27 = state.v27 ?? createDefaultV27Extension();

  if (input.onceEventId && curV27.executedOnceEventIds.includes(input.onceEventId)) {
    return { committed: false, duplicateReason: 'ONCE_EVENT_ALREADY_EXECUTED', nextState: state };
  }
  if (input.txId && curV27.committedTxIds.includes(input.txId)) {
    return { committed: false, duplicateReason: 'TX_ALREADY_COMMITTED', nextState: state };
  }

  const draft = cloneFn(state);
  const v27 = ensureV27State(draft);

  try {
    v27.txSeq += 1;
    const baseEventKey = input.onceEventId ?? input.activityId ?? input.choiceId;
    const txId =
      input.txId ??
      `${input.semester}_${input.phase}_${baseEventKey}_${v27.txSeq}`;

    if (v27.committedTxIds.includes(txId)) {
      return { committed: false, duplicateReason: 'TX_ALREADY_COMMITTED', nextState: state };
    }

    const record: DecisionRecord = {
      txId,
      onceEventId: input.onceEventId,
      activityId: input.activityId,
      eventId: input.onceEventId ?? txId,
      choiceId: input.choiceId,
      semester: input.semester,
      phase: input.phase,
      affectedCharacters: input.affectedCharacters ? [...input.affectedCharacters] : [],
      tags: input.tags ? [...input.tags] : [],
      timestamp: Date.now(),
    };

    if (input.onceEventId) {
      v27.executedOnceEventIds.push(input.onceEventId);
      if (!v27.executedEventIds.includes(input.onceEventId)) {
        v27.executedEventIds.push(input.onceEventId);
      }
    }
    v27.committedTxIds.push(txId);
    if (v27.committedTxIds.length > 400) {
      v27.committedTxIds = v27.committedTxIds.slice(-300);
    }
    v27.ledger.push(record);

    mutations(draft);

    // 数值边界守卫 [0..100]
    draft.stats.academic = clampStat(draft.stats.academic);
    draft.stats.career = clampStat(draft.stats.career);
    draft.stats.charm = clampStat(draft.stats.charm);
    draft.stats.wealth = clampStat(draft.stats.wealth);
    draft.stats.network = clampStat(draft.stats.network);
    draft.stats.energy = clampStat(draft.stats.energy);

    // 关系状态与单伴侣硬不变量校验
    let partnerCount = 0;
    for (const id of CORE_HEROINE_IDS) {
      refreshRelationDerivedState(v27.relations[id]);
      if (v27.relations[id].role === 'PARTNER') {
        partnerCount += 1;
      }
    }
    if (partnerCount > 1) {
      return { committed: false, duplicateReason: 'INVARIANT_FAILED', nextState: state };
    }

    // 同步活跃伴侣到顶层字段（保持兼容）
    const activePartner = getActivePartnerRecord(v27.relations);
    draft.committedPartnerId = activePartner ? activePartner.id : null;

    syncVerifiedL3AndCosigners(v27);

    return { committed: true, nextState: draft, record };
  } catch {
    return { committed: false, duplicateReason: 'INVARIANT_FAILED', nextState: state };
  }
}

export function countLedgerTag(v27: V27ExtensionState, tag: ConsequenceTag): number {
  let n = 0;
  for (const r of v27.ledger) {
    if (r.tags.includes(tag)) n += 1;
  }
  return n;
}

export function hasLedgerEvent(v27: V27ExtensionState, eventId: string): boolean {
  return (
    v27.executedOnceEventIds.includes(eventId) ||
    v27.ledger.some((r) => r.eventId === eventId || r.onceEventId === eventId)
  );
}

/**
 * 单向写入跨周目元档案（仅记录玩家见过的 L1 疑点笔记与解锁结局，绝不反向赋予新周目主角先知！）
 */
export function mergeRunIntoGlobalMetaV27(
  meta: GlobalMetaV27_1,
  v27: V27ExtensionState,
  opts?: { unlockedEndingCode?: string; usedRollback?: boolean },
): GlobalMetaV27_1 {
  const nextNotes = new Set(meta.metaAnomalyNotes);
  for (const ev of v27.evidenceBag) {
    if (ev.tier === 'L1_ANOMALY') {
      nextNotes.add(ev.id);
    }
  }
  const nextEndings = new Set(meta.unlockedEndings);
  if (opts?.unlockedEndingCode) {
    nextEndings.add(opts.unlockedEndingCode);
  }
  const boardEnabled =
    meta.archiveBoardEnabled ||
    nextEndings.size > 0 ||
    Boolean(opts?.usedRollback);

  return {
    schemaVersion: '27.1',
    metaAnomalyNotes: Array.from(nextNotes),
    unlockedEndings: Array.from(nextEndings),
    archiveBoardEnabled: boardEnabled,
  };
}

/**
 * 旧档无损兼容迁移器（支持 v25 / v26 存档平滑升级至 v27.1）：
 * - 最大程度保留已有关系、剧情进度、事件结果、信物、历史事实、挂科/住院与宿舍志趣计数；
 * - 显式处理 v26 的 xiaSilentBetrayal（转入 ledger）、布尔型 evidenceBag（安全降级为 L1_ANOMALY，禁止绕过 L2 合法校验）与废弃孤儿字段；
 * - 记录无法无损恢复项的 migrationNotes 供校验和透明提示。
 */
export function migrateSaveToV27_1(rawInput: unknown): {
  migrated: SagaState | null;
  migrationNotes: string[];
} {
  if (!rawInput || typeof rawInput !== 'object') {
    return { migrated: null, migrationNotes: ['存档为空或格式不可解析'] };
  }

  const raw = JSON.parse(JSON.stringify(rawInput)) as Record<string, unknown>;
  const notes: string[] = [];

  // 若已经是 v27.1，只需确保所有子结构完整
  const existingV27 = raw.v27 as Partial<V27ExtensionState> | undefined;
  const state = raw as unknown as SagaState;
  if (typeof state.sagaVersion !== 'number') {
    state.sagaVersion = 27;
  }

  const v27: V27ExtensionState = existingV27 && existingV27.schemaVersion === '27.1'
    ? {
        ...createDefaultV27Extension(),
        ...existingV27,
        relations: {
          ...createInitialV27Relations(),
          ...(existingV27.relations ?? {}),
        },
        zhouRelation: {
          ...createInitialZhouRelation(),
          ...(existingV27.zhouRelation ?? {}),
        },
        startupPillars: {
          ...createInitialStartupPillars(),
          ...(existingV27.startupPillars ?? {}),
        },
        startupMetrics: {
          ...createInitialStartupMetrics(),
          ...(existingV27.startupMetrics ?? {}),
        },
        ep8Progress: {
          ...createDefaultV27Extension().ep8Progress,
          ...(existingV27.ep8Progress ?? {}),
        },
        dormCounters: {
          ...createDefaultV27Extension().dormCounters,
          ...(existingV27.dormCounters ?? {}),
        },
      }
    : createDefaultV27Extension();

  // 1. 保留旧版宿舍志趣计数与阶段
  const oc = state.optionCounts ?? {};
  v27.dormCounters.esports = Math.max(
    v27.dormCounters.esports,
    (oc.dorm_game ?? 0) + (oc.dorm_late_game ?? 0),
  );
  v27.dormCounters.writing = Math.max(
    v27.dormCounters.writing,
    (oc.dorm_novel ?? 0) + (oc.dorm_late_novel ?? 0),
  );
  v27.dormCounters.chill = Math.max(
    v27.dormCounters.chill,
    (oc.dorm_rest ?? 0) + (oc.dorm_late_recover ?? 0) + (oc.dorm_game ?? 0) + (oc.dorm_novel ?? 0),
  );
  v27.dormCounters.sideHustle = Math.max(
    v27.dormCounters.sideHustle,
    (oc.dorm_side ?? 0) + (oc.dorm_late_proj ?? 0),
  );

  // 2. 迁移关系与伴侣状态（保留历史承诺与窗口记录）
  const legacyCommitted =
    state.committedPartnerId ??
    ((state.flags ?? [])
      .find((f) => f.startsWith('partner_choice_'))
      ?.replace('partner_choice_', '') as CoreHeroineId | undefined) ??
    null;

  if (state.characters) {
    syncV27RelationsFromLegacy(v27, state.characters, legacyCommitted);
    if (!existingV27) {
      notes.push('已保留旧档角色好感、信任、信物与窗口结果；新增「尊重度」与「日常互动数」已按原信任度平滑补全。');
    }
  }

  // 3. 迁移标志位到结构化账本与状态
  const flags = Array.isArray(state.flags) ? state.flags : [];
  if (flags.includes('jiang_saved_stage')) {
    v27.ep3JiangSaved = true;
  }
  if (flags.includes('solo_vow_active') && !v27.ep6Commitment) {
    v27.ep6Commitment = 'SOLO_VOW';
  } else if (legacyCommitted && !v27.ep6Commitment) {
    v27.ep6Commitment = 'PARTNER';
  }
  if (flags.includes('route_startup')) v27.ep7Track = 'startup';
  else if (flags.includes('route_tech')) v27.ep7Track = 'bigtech';
  else if (flags.includes('route_acad')) v27.ep7Track = 'phd';
  else if (flags.includes('route_steady')) v27.ep7Track = 'stable';

  if (flags.includes('startup_failed')) v27.startupOutcome = 'BANKRUPT';
  else if (flags.includes('startup_succeeded')) v27.startupOutcome = 'ANGEL_FUNDED';

  if (state.phase === 'ending' || state.endingId) {
    v27.ep8Completed = true;
  } else if (!existingV27) {
    v27.phase = state.phase === 'hub' ? 'B' : state.phase === 'scene' ? 'C' : 'B';
    v27.aftermathPoints = 2;
  }

  // 4. 兼容 v26 特定旧字段迁移（xiaSilentBetrayal / 布尔 evidenceBag / 废弃孤儿字段）
  const v26Silent = Boolean(raw.xiaSilentBetrayal) || flags.includes('silent_bystander');
  if (v26Silent && !hasLedgerEvent(v27, 'EP05_XIA_SIGN_SCAPEGOAT')) {
    v27.executedOnceEventIds.push('EP05_XIA_SIGN_SCAPEGOAT');
    v27.executedEventIds.push('EP05_XIA_SIGN_SCAPEGOAT');
    v27.ledger.push({
      txId: 'migrated_ep05_xia_scapegoat',
      onceEventId: 'EP05_XIA_SIGN_SCAPEGOAT',
      eventId: 'EP05_XIA_SIGN_SCAPEGOAT',
      choiceId: 'ms5_xia_silent',
      semester: 5,
      phase: 'C',
      affectedCharacters: ['xia'],
      tags: ['INTENTIONAL_BETRAYAL'],
      timestamp: Date.now(),
    });
    v27.relations.xia.role = 'ESTRANGED';
    v27.relations.xia.quality = 'STRAINED';
    refreshRelationDerivedState(v27.relations.xia);
    notes.push('已将旧版夏柠沉默签字记录无损迁移至事件账本 EP05_XIA_SIGN_SCAPEGOAT。');
  }

  // v26 布尔型 evidenceBag 安全降级映射为 L1_ANOMALY（绝不跳过 v27.1 L2 合法校验）
  const legacyEvBag = raw.evidenceBag as Record<string, boolean> | undefined;
  if (legacyEvBag && typeof legacyEvBag === 'object' && !Array.isArray(legacyEvBag)) {
    const mapToL1: Record<string, string> = {
      suIp: 'L1_SU_IP',
      fin8842: 'L1_FIN_8842',
      xiaApi: 'L1_XIA_API',
      jiangMs: 'L1_JIANG_MS',
      campusList: 'L1_CAMPUS_LIST',
    };
    let downgraded = 0;
    for (const [k, val] of Object.entries(legacyEvBag)) {
      if (val && mapToL1[k]) {
        if (recordL1Anomaly(v27, mapToL1[k], Math.min(state.semester || 2, 6), '旧档安全降级迁移')) {
          downgraded += 1;
        }
      }
    }
    if (downgraded > 0) {
      notes.push(`旧版 ${downgraded} 项布尔证据已安全降级为 L1 疑点，请在本局合规调取 L2 原件。`);
    }
  }

  // 清理已知废弃孤儿字段
  for (const orphan of ['xiaSilentBetrayal', 'evidenceBag', 'legacyEvidenceFlags', 'v26DraftFlags']) {
    if (orphan in raw) {
      delete raw[orphan];
    }
  }

  v27.migrationNotes = [...v27.migrationNotes, ...notes];
  syncVerifiedL3AndCosigners(v27);

  state.v27 = v27;
  state.sagaVersion = 27;
  return { migrated: state, migrationNotes: notes };
}
