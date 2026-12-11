import { CHARACTER_REGISTRY, createInitialCharacters, getCharacterDef, getRelationStage } from './characters';
import { getHangoutPack, type HangoutChatDef } from './hangouts';
import {
  adjudicateHearingPanel,
  archiveHearingBranchMut,
  buildHearingSceneForNode,
  createDefaultHearingRuntimeState,
  ensureHearingState,
  HEARING_EVIDENCE_DOCS,
  HEARING_FOCUSES,
  isHearingPanelComplete,
} from './hearing';
import {
  buildLocationScene,
  buildOpeningPrologueScene,
  buildPhoneFeedForSemester,
  buildSemesterMilestone,
  CAREER_ENDINGS_MAP,
  computeHeroineEpilogues,
  DAY1_OPENING_CHOICES,
  ENDINGS_MAP,
  EPISODE_META,
  explainHeroineCause,
  resolveCareerEnding,
  resolvePartnerAtGraduation,
  ROOMMATE_TIPS,
  SEMESTER_LABELS,
} from './story';
import type {
  CharacterId,
  ChoiceOption,
  ChronicleEntry,
  CompletedTimeline,
  DirectionHint,
  DirectionLevel,
  EffectDelta,
  EndingId,
  GlobalCharacterArchive,
  GlobalCharacterArchiveEntry,
  GraduationCarryover,
  HearingEvidenceId,
  HearingFocusId,
  HearingPurposeId,
  HearingSubmission,
  HearingVerdictRecord,
  HeroineCauseReport,
  HeroineEpilogueCard,
  HiddenStats,
  LifestyleTier,
  SagaState,
  SavedArchiveSlot,
  SceneCard,
  SnapshotNodeKind,
  StatKey,
  TreeNodeSnapshot,
} from './types';
import {
  applySchedule48Action,
  computeSchedule48Outcomes,
  createInitialSchedule48State,
  finalizeSchedule48,
  getAvailableSchedule48Actions,
  getHelperAvailability48,
  type Schedule48ContextConfig,
} from './scheduler48';
import {
  acquireL2Evidence,
  adjudicateS7JointHearing,
  recordL1Anomaly,
  syncVerifiedL3AndCosigners,
  type S7HearingRoundAnswers,
} from './v27-evidence';
import {
  cloneV27Extension,
  commitEventTransaction,
  createDefaultV27Extension,
  ensureV27State,
  mergeRunIntoGlobalMetaV27,
  migrateSaveToV27_1,
} from './v27-ledger';
import {
  executeEp8GraduationStep,
  executePhaseBEvidenceAction,
  executePhaseDAftermathAction,
  getAvailablePhaseBEvidenceActions,
  getAvailablePhaseDActions,
  recordS2HearingPostEffects,
} from './v27-phases';
import {
  applyAmicableBreakup,
  applyEstrangement,
  applyRelationshipRift,
  attemptConfirmPartner,
  CORE_HEROINE_IDS,
  getActivePartnerId,
  recordDailyBonding,
  syncLegacyCharactersFromV27,
  syncV27RelationsFromLegacy,
} from './v27-relations';
import {
  buildFourTrackSettlement,
  evaluateNo00Invariants,
  resolveV27Ending,
} from './v27-settlement';
import { deriveStartupSnapshotFromRun, evaluateStartupOutcome } from './v27-startup';
import {
  isCoreHeroineId,
  type Ep7RiskChoice,
  type HelperNpcId,
  type Schedule48TaskId,
} from './v27-types';

export {
  buildFourTrackSettlement,
  ensureV27State,
  evaluateNo00Invariants,
  getAvailablePhaseBEvidenceActions,
  getAvailablePhaseDActions,
  getAvailableSchedule48Actions,
  getHelperAvailability48,
  mergeRunIntoGlobalMetaV27,
  migrateSaveToV27_1,
  resolveV27Ending,
};

export const SAVE_STORAGE_KEY = 'hq_uni_sim_save_v3';
export const ARCHIVE_SAVES_STORAGE_KEY = 'hq_uni_sim_archives_v1';
export const ENDINGS_STORAGE_KEY = 'hq_uni_sim_endings_v3';
export const CARRYOVER_STORAGE_KEY = 'hq_uni_sim_career_carryover_v3';
export const TIMELINES_STORAGE_KEY = 'hq_uni_sim_timelines_v1';
export const CHARACTER_ARCHIVE_STORAGE_KEY = 'hq_uni_sim_char_archive_v1';

const STAT_LABELS: Record<StatKey, string> = {
  academic: '学业',
  career: '事业',
  charm: '魅力',
  wealth: '财力',
  network: '人脉',
  energy: '精力',
};

const STAT_BOUNDS: Record<Exclude<StatKey, 'energy'>, [number, number]> = {
  academic: [26, 48],
  career: [10, 28],
  charm: [24, 48],
  wealth: [14, 30],
  network: [14, 34],
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 受约束波动初始属性生成算法：
 * - 精力固定 82（留出规划休息与连轴透支的策略空间）
 * - 其余 5 项各自严守单维上下限（避免极端废档或神豪档）
 * - 5 项总和严格收敛在 [125, 155] 之间
 */
export function rollConstrainedInitialStats(): {
  stats: HiddenStats;
  bioSummary: string;
  bioTags: string[];
} {
  const keys: Exclude<StatKey, 'energy'>[] = ['academic', 'career', 'charm', 'wealth', 'network'];
  const targetTotal = randInt(125, 155);
  const rolled: Record<Exclude<StatKey, 'energy'>, number> = {
    academic: randInt(STAT_BOUNDS.academic[0], STAT_BOUNDS.academic[1]),
    career: randInt(STAT_BOUNDS.career[0], STAT_BOUNDS.career[1]),
    charm: randInt(STAT_BOUNDS.charm[0], STAT_BOUNDS.charm[1]),
    wealth: randInt(STAT_BOUNDS.wealth[0], STAT_BOUNDS.wealth[1]),
    network: randInt(STAT_BOUNDS.network[0], STAT_BOUNDS.network[1]),
  };

  let sum = keys.reduce((acc, k) => acc + rolled[k], 0);
  let guard = 0;
  while (sum !== targetTotal && guard < 200) {
    guard += 1;
    const k = keys[randInt(0, keys.length - 1)];
    const [lo, hi] = STAT_BOUNDS[k];
    if (sum < targetTotal && rolled[k] < hi) {
      const step = Math.min(targetTotal - sum, hi - rolled[k], randInt(1, 3));
      rolled[k] += step;
      sum += step;
    } else if (sum > targetTotal && rolled[k] > lo) {
      const step = Math.min(sum - targetTotal, rolled[k] - lo, randInt(1, 3));
      rolled[k] -= step;
      sum -= step;
    }
  }

  const stats: HiddenStats = {
    ...rolled,
    energy: 82,
  };

  const bioTags: string[] = [];
  if (stats.academic >= 42) bioTags.push('理科尖子底子');
  else if (stats.academic <= 32) bioTags.push('小城压线逆袭');
  else bioTags.push('稳健中游学风');

  if (stats.career >= 23) bioTags.push('天生执行派');
  else if (stats.network >= 28) bioTags.push('自来熟社交达人');
  else if (stats.charm >= 42) bioTags.push('清爽自带磁场');
  else bioTags.push('慢热潜力股');

  if (stats.wealth >= 25) bioTags.push('生活费宽裕');
  else if (stats.wealth <= 18) bioTags.push('精打细算自立派');
  else bioTags.push('收支刚好平衡');

  const topKey = keys.slice().sort((a, b) => stats[b] - stats[a])[0];
  const lowKey = keys.slice().sort((a, b) => stats[a] - stats[b])[0];
  const bioSummary = `你的入校底色偏向「${STAT_LABELS[topKey]}」突出，前期「${STAT_LABELS[lowKey]}」相对青涩；整体起步${
    sum >= 146 ? '略占先机' : sum <= 134 ? '偏逆风开局' : '均衡稳健'
  }——平衡好学业、精力与生活费，才能在华清走得更远。`;

  return { stats, bioSummary, bioTags };
}

export function getQualitativeStatTier(key: StatKey, val: number): { label: string; fillPercent: number } {
  const bucket = val >= 85 ? 5 : val >= 68 ? 4 : val >= 50 ? 3 : val >= 32 ? 2 : 1;
  const fillPercent = bucket * 18 + 6;
  const maps: Record<StatKey, string[]> = {
    academic: ['挂科边缘', '勉强过关', '稳居上游', '奖学金段位', '满绩学神'],
    career: ['懵懂新生', '初具经验', '实战骨干', '大厂潜力股', '行业新星'],
    charm: ['略显青涩', '清爽耐看', '很有磁场', '校园焦点', '氛围感拉满'],
    wealth: ['月底吃土', '刚好温饱', '小有积蓄', '经济独立', '财务自由'],
    network: ['独来独往', '圈子融洽', '社团红人', '跨界人脉', '资源广布'],
    energy: ['过劳预警', '明显疲惫', '略有疲态', '状态良好', '精力充沛'],
  };
  return { label: maps[key][bucket - 1], fillPercent };
}

export type VitalTone = 'emerald' | 'sky' | 'amber' | 'rose';

/** 校园大厅用的定性状态感知（无生硬数值，直观体现精力疲劳与生活费松紧） */
export function getVitalStatus(state: SagaState): {
  energyLabel: string;
  energyTone: VitalTone;
  wealthLabel: string;
  wealthTone: VitalTone;
} {
  const e = state.stats.energy;
  const w = state.stats.wealth;
  const energyLabel = e >= 70 ? '充沛' : e >= 42 ? '良好' : e >= 22 ? '偏低' : '透支';
  const energyTone: VitalTone = e >= 70 ? 'emerald' : e >= 42 ? 'sky' : e >= 22 ? 'amber' : 'rose';
  const wealthLabel = w >= 38 ? '宽裕' : w >= 22 ? '够用' : w >= 10 ? '吃紧' : '见底';
  const wealthTone: VitalTone = w >= 38 ? 'emerald' : w >= 22 ? 'sky' : w >= 10 ? 'amber' : 'rose';
  return { energyLabel, energyTone, wealthLabel, wealthTone };
}

function deltaToDir(val: number): DirectionLevel {
  if (val >= 10) return 'up2';
  if (val > 0) return 'up';
  if (val <= -10) return 'down2';
  return 'down';
}

export function formatDirArrow(dir: DirectionLevel): string {
  if (dir === 'up2') return '↑↑';
  if (dir === 'up') return '↑';
  if (dir === 'down2') return '↓↓';
  return '↓';
}

export function inferActiveNodeId(raw: Partial<SagaState> | null | undefined): string | null {
  if (!raw) return null;
  if (typeof raw.activeNodeId === 'string' && raw.activeNodeId.length > 0) {
    return raw.activeNodeId;
  }
  const sid = raw.activeScene?.id;
  if (!sid) return null;
  if (sid === 'prologue_day1' || sid.startsWith('hearing_')) return sid;
  if (sid === 'ms_sem2') return 'hearing_s1_desk';
  if (sid.startsWith('ms_sem')) return sid;
  if (sid.startsWith('loc_dorm')) return 'loc:dorm';
  if (sid.startsWith('loc_lib')) return 'loc:library';
  if (sid.startsWith('loc_art')) return 'loc:art';
  if (sid.startsWith('loc_ven')) return 'loc:venture';
  if (sid.startsWith('loc_live')) return 'loc:live';
  if (sid.startsWith('loc_car')) return 'loc:career';
  return sid;
}

/**
 * 单一规则场景重建器：无论是正常游玩、点热点、做完挑战、退后台重读存档还是时间树回溯，
 * 全部用同一套纯规则根据 activeNodeId 与纯数据状态重建可用选项及判定/结算函数。
 */
export function rebuildSceneForState(state: SagaState): SceneCard | null {
  if (state.phase !== 'scene') return null;
  const nodeId = inferActiveNodeId(state);
  if (!nodeId) return null;
  state.activeNodeId = nodeId;

  if (nodeId.startsWith('hearing_')) {
    return buildHearingSceneForNode(nodeId, state);
  }
  if (nodeId === 'prologue_day1') {
    return buildOpeningPrologueScene(state, state.openingChoiceId);
  }
  if (nodeId.startsWith('loc:')) {
    return buildLocationScene(nodeId.slice(4), state);
  }
  if (nodeId.startsWith('ms_sem')) {
    return buildSemesterMilestone(state);
  }
  return null;
}

export function toPureSerializableSagaState(state: SagaState): SagaState {
  const activeNodeId = state.phase === 'scene' ? inferActiveNodeId(state) : null;
  return {
    ...state,
    activeNodeId,
    activeScene: null,
  };
}

export function hydrateSagaState(rawInput: unknown): SagaState | null {
  if (!rawInput) return null;
  let parsed: SagaState;
  try {
    const str = typeof rawInput === 'string' ? rawInput : JSON.stringify(rawInput);
    parsed = JSON.parse(str) as SagaState;
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || typeof parsed.sagaVersion !== 'number') {
    return null;
  }
  const { migrated } = migrateSaveToV27_1(parsed);
  if (!migrated) return null;
  parsed = migrated;

  const inferredNode = inferActiveNodeId(parsed);
  parsed.runId = parsed.runId || `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  parsed.activeNodeId = parsed.phase === 'scene' ? inferredNode : null;
  parsed.locationVisits = parsed.locationVisits ?? {};
  parsed.optionCounts = parsed.optionCounts ?? {};
  parsed.chronicle = Array.isArray(parsed.chronicle) ? parsed.chronicle : [];
  parsed.relationshipLogs = parsed.relationshipLogs ?? [];
  parsed.committedPartnerId = parsed.committedPartnerId ?? null;
  parsed.careerEndingId = parsed.careerEndingId ?? null;
  parsed.branchIndex = parsed.branchIndex ?? 1;
  parsed.treeSnapshots = Array.isArray(parsed.treeSnapshots) ? parsed.treeSnapshots : [];
  ensureHearingState(parsed);
  ensureV27State(parsed);
  parsed.activeScene = parsed.phase === 'scene' ? rebuildSceneForState(parsed) : null;
  return parsed;
}

export function cloneSagaState(
  state: SagaState,
  opts?: { rebuildScene?: boolean },
): SagaState {
  const nextCharacters: SagaState['characters'] = {};
  for (const [k, cs] of Object.entries(state.characters)) {
    nextCharacters[k] = {
      ...cs,
      keepsakes: cs.keepsakes.slice(),
      keepsakeNotes: cs.keepsakeNotes ? { ...cs.keepsakeNotes } : undefined,
      memories: cs.memories.slice(),
    };
  }

  const h = state.hearing;
  const nextHearing = h
    ? {
        ...h,
        verifiedEvidence: h.verifiedEvidence.slice(),
        draftSubmissions: {
          focus_origin: { ...h.draftSubmissions.focus_origin },
          focus_presence: { ...h.draftSubmissions.focus_presence },
          focus_mechanism: { ...h.draftSubmissions.focus_mechanism },
        },
        pendingZeroValidEvals: h.pendingZeroValidEvals
          ? h.pendingZeroValidEvals.map((ev) => ({ ...ev }))
          : null,
        branchHistory: h.branchHistory.slice(),
      }
    : undefined;

  const next: SagaState = {
    ...state,
    bioTags: state.bioTags.slice(),
    initialStatsSnapshot: { ...state.initialStatsSnapshot },
    stats: { ...state.stats },
    flags: state.flags.slice(),
    characters: nextCharacters,
    activeScene: state.activeScene,
    activeFeedback: state.activeFeedback
      ? { ...state.activeFeedback, hints: state.activeFeedback.hints.slice() }
      : null,
    phoneMoments: state.phoneMoments.map((m) => ({ ...m })),
    phoneMessages: state.phoneMessages.map((m) => ({ ...m })),
    recentHints: state.recentHints.slice(),
    historyLog: state.historyLog.slice(),
    chronicle: state.chronicle ? state.chronicle.slice() : [],
    optionCounts: state.optionCounts ? { ...state.optionCounts } : {},
    // 每个 TreeNodeSnapshot 均不可变替换（含 stateJson 字符串），仅浅拷贝数组即可避免 36×JSON 反复序列化风暴
    treeSnapshots: state.treeSnapshots.slice(),
    locationVisits: { ...(state.locationVisits ?? {}) },
    relationshipLogs: (state.relationshipLogs ?? []).slice(),
    carryover: state.carryover
      ? {
          ...state.carryover,
          finalStats: { ...state.carryover.finalStats },
          flags: state.carryover.flags.slice(),
        }
      : null,
    hearing: nextHearing,
    v27: state.v27 ? cloneV27Extension(state.v27) : createDefaultV27Extension(),
  };

  ensureHearingState(next);
  ensureV27State(next);
  if (opts?.rebuildScene && next.phase === 'scene') {
    next.activeScene = rebuildSceneForState(next);
  }
  return next;
}

export function createInitialSagaState(playerName = '林晨'): SagaState {
  const { stats, bioSummary, bioTags } = rollConstrainedInitialStats();
  const initialChars = createInitialCharacters();
  const initialV27 = createDefaultV27Extension();
  syncV27RelationsFromLegacy(initialV27, initialChars, null);
  const base: SagaState = {
    sagaVersion: 27,
    runId: `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    activeChapter: 'university',
    phase: 'setup',
    activeNodeId: null,
    openingChoiceId: undefined,
    playerName,
    rerollLeft: 2,
    bioSummary,
    bioTags,
    initialStatsSnapshot: { ...stats },
    stats,
    semester: 1,
    turnInSemester: 1,
    maxTurnsThisSemester: 3,
    lifestyle: 'balanced',
    sideIncomeActive: false,
    failCount: 0,
    hospitalCount: 0,
    brokenPromiseCount: 0,
    clashTriggered: false,
    clashFailed: false,
    internUnlocked: false,
    flags: [],
    characters: initialChars,
    activeScene: null,
    activeFeedback: null,
    phoneMoments: [],
    phoneMessages: [],
    roommateTip: ROOMMATE_TIPS[1],
    recentHints: [],
    historyLog: [],
    chronicle: [],
    optionCounts: {},
    treeSnapshots: [],
    locationVisits: {},
    committedPartnerId: null,
    careerEndingId: null,
    relationshipLogs: [],
    branchIndex: 1,
    endingId: null,
    endingPartnerId: null,
    carryover: null,
    hearing: createDefaultHearingRuntimeState(false),
    v27: initialV27,
  };
  const phone = buildPhoneFeedForSemester(1, base);
  base.phoneMoments = phone.moments;
  base.phoneMessages = phone.messages;
  return base;
}

export function rerollSetupState(state: SagaState): SagaState {
  if (state.rerollLeft <= 0) return state;
  const next = cloneSagaState(state);
  const { stats, bioSummary, bioTags } = rollConstrainedInitialStats();
  next.stats = stats;
  next.initialStatsSnapshot = { ...stats };
  next.bioSummary = bioSummary;
  next.bioTags = bioTags;
  next.rerollLeft -= 1;
  return next;
}

function snapshotNodeIdForKind(semester: number, kind: SnapshotNodeKind, turnInSemester?: number): string {
  if (kind === 'turn') return `sem_${semester}_turn_${turnInSemester ?? 1}`;
  if (kind === 'choice') return `sem_${semester}_choice`;
  if (kind === 'milestone') return `sem_${semester}_ms`;
  if (kind === 'hearing_desk') return `sem_${semester}_hearing_desk`;
  if (kind === 'hearing_fork') return `sem_${semester}_hearing_fork`;
  if (kind === 'hearing_panel') return `sem_${semester}_hearing_panel`;
  return `sem_${semester}_hub`;
}

function defaultSceneKeyForSemester(semester: number, kind: SnapshotNodeKind): string {
  if (kind === 'hearing_desk') return 'deskEvidence';
  if (kind === 'hearing_fork') return 'adminHallway';
  if (kind === 'hearing_panel') return 'reviewRoom';
  const semScene: Record<number, string> = {
    1: 'titleCampus',
    2: 'library',
    3: 'livehouse',
    4: 'ventureBackstage',
    5: 'rooftopNight',
    6: 'rainRehearsal',
    7: 'ventureHall',
    8: 'graduationGate',
  };
  return semScene[semester] ?? 'campusDusk';
}

function captureNodeSnapshot(
  state: SagaState,
  kind: SnapshotNodeKind,
  highlight: string,
  challengeSummary?: string,
  extra?: { sceneKey?: string; location?: string; choiceLabel?: string },
): void {
  const copy = toPureSerializableSagaState(state);
  const cleanCopy: SagaState = {
    ...copy,
    treeSnapshots: [],
    activeScene: null,
    activeFeedback: null,
    hearing: copy.hearing
      ? {
          ...copy.hearing,
          branchHistory: [],
        }
      : undefined,
  };
  const meta = EPISODE_META[state.semester];
  const windowNotes = CHARACTER_REGISTRY.filter((c) => state.characters[c.id].windowStatus !== 'pending').map((c) => {
    const ws = state.characters[c.id].windowStatus;
    return ws === 'saved' ? `✓ ${c.name}` : `· ${c.name}擦肩`;
  });
  const nodeId = snapshotNodeIdForKind(state.semester, kind, state.turnInSemester);
  const snap: TreeNodeSnapshot = {
    nodeId,
    kind,
    semester: state.semester,
    semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
    turnInSemester: state.turnInSemester,
    episodeTitle: meta ? `${meta.ep} ${meta.title}` : `第${state.semester}集`,
    highlight,
    choiceLabel: extra?.choiceLabel,
    location: extra?.location ?? state.activeScene?.location,
    sceneKey: extra?.sceneKey ?? state.activeScene?.sceneKey ?? defaultSceneKeyForSemester(state.semester, kind),
    challengeSummary,
    windowNotes,
    stateJson: JSON.stringify(cleanCopy),
  };
  const idx = state.treeSnapshots.findIndex((s) =>
    s.nodeId ? s.nodeId === nodeId : s.semester === state.semester && (s.kind ?? 'semester') === kind,
  );
  if (idx >= 0) {
    state.treeSnapshots[idx] = snap;
  } else {
    state.treeSnapshots.push(snap);
  }
  if (state.treeSnapshots.length > 36) {
    // 优先保留学期初、听证与关键节点，精简过旧的普通日常节点
    const turnIdx = state.treeSnapshots.findIndex((s) => s.kind === 'turn');
    if (turnIdx >= 0) {
      state.treeSnapshots.splice(turnIdx, 1);
    }
  }
}

function captureSemesterSnapshot(state: SagaState, highlight: string, sceneKey?: string): void {
  captureNodeSnapshot(state, 'semester', highlight, undefined, { sceneKey });
}

function appendChronicleMut(
  state: SagaState,
  entry: Omit<ChronicleEntry, 'id' | 'semester' | 'semesterLabel'>,
): void {
  state.chronicle = state.chronicle ?? [];
  state.chronicle.push({
    id: `chr_${state.semester}_${state.turnInSemester}_${state.chronicle.length + 1}`,
    semester: state.semester,
    semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
    ...entry,
  });
  if (state.chronicle.length > 48) {
    state.chronicle = state.chronicle.slice(-48);
  }
}

export function startUniversityWithOpening(
  state: SagaState,
  customName: string,
  openingChoiceId?: string,
): SagaState {
  const next = cloneSagaState(state);
  next.playerName = customName.trim().slice(0, 8) || '林晨';
  next.openingChoiceId = openingChoiceId;
  next.phase = 'hub';
  next.activeNodeId = null;

  let openingSceneKey = 'titleCampus';
  if (openingChoiceId) {
    const opening = DAY1_OPENING_CHOICES.find((c) => c.id === openingChoiceId);
    if (opening) {
      openingSceneKey = opening.sceneKey;
      const hints = applyEffectsMut(next, opening.effects);
      next.recentHints = hints;
      next.historyLog.unshift(`【报到日】${opening.shortLabel}：${opening.teaser}`);
      appendChronicleMut(next, {
        location: opening.tag,
        title: `九月报到日 · ${opening.shortLabel}`,
        summary: opening.label,
        sceneKey: opening.sceneKey,
      });
    }
  }
  captureSemesterSnapshot(next, '九月报到 · 踏入华清大学南校门', openingSceneKey);
  next.phase = 'scene';
  next.activeNodeId = 'prologue_day1';
  next.activeScene = rebuildSceneForState(next);
  return next;
}

export function applyEffectsMut(state: SagaState, eff?: EffectDelta): DirectionHint[] {
  if (!eff) return [];
  const hints: DirectionHint[] = [];
  let seq = 0;

  if (eff.stats) {
    for (const [k, delta] of Object.entries(eff.stats) as [StatKey, number][]) {
      if (!delta) continue;
      let applied = delta;
      if (delta > 0) {
        const cur = state.stats[k];
        if (k === 'energy') {
          if (cur >= 78) applied = Math.max(1, Math.round(delta * 0.45));
          else if (cur >= 60) applied = Math.max(1, Math.round(delta * 0.75));
        } else if (k === 'academic' || k === 'career' || k === 'wealth' || k === 'network') {
          if (cur >= 74) applied = Math.max(1, Math.round(delta * 0.5));
          else if (cur >= 56) applied = Math.max(1, Math.round(delta * 0.72));
        }
      }
      state.stats[k] = clamp(state.stats[k] + applied, 0, 100);
      hints.push({
        id: `h_s_${seq++}_${k}`,
        label: STAT_LABELS[k],
        dir: deltaToDir(applied),
        category: 'stat',
      });
    }
  }

  if (eff.unlockChar && state.characters[eff.unlockChar]) {
    state.characters[eff.unlockChar].unlocked = true;
    if (eff.unlockChar === 'xia') {
      state.internUnlocked = true;
    }
  }

  // 不可逆时间窗：成功破局 vs 错过锁死好感上限
  if (eff.resolveWindowChar && state.characters[eff.resolveWindowChar]) {
    const cs = state.characters[eff.resolveWindowChar];
    cs.unlocked = true;
    cs.windowStatus = 'saved';
    cs.affinityCap = 100;
    state.relationshipLogs = state.relationshipLogs ?? [];
    state.relationshipLogs.push({
      semester: state.semester,
      semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
      charId: eff.resolveWindowChar,
      event: 'window_save',
      summary: `在${SEMESTER_LABELS[state.semester]}守住了${getCharacterDef(eff.resolveWindowChar).name}的关键难关`,
    });
    hints.push({
      id: `h_win_ok_${seq++}`,
      label: `✅ ${getCharacterDef(eff.resolveWindowChar).name}命运破局`,
      dir: 'up2',
      category: 'window',
    });
  }

  if (eff.missWindowChar && state.characters[eff.missWindowChar]) {
    const cs = state.characters[eff.missWindowChar];
    if (cs.windowStatus !== 'saved') {
      cs.windowStatus = 'missed';
      cs.affinityCap = 48;
      cs.affinity = Math.min(cs.affinity, 48);
      state.relationshipLogs = state.relationshipLogs ?? [];
      state.relationshipLogs.push({
        semester: state.semester,
        semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
        charId: eff.missWindowChar,
        event: 'window_miss',
        summary: `错过了${getCharacterDef(eff.missWindowChar).name}在${SEMESTER_LABELS[state.semester]}的关键窗口`,
      });
      hints.push({
        id: `h_win_miss_${seq++}`,
        label: `🔒 ${getCharacterDef(eff.missWindowChar).name}错窗锁上限`,
        dir: 'down2',
        category: 'window',
      });
    }
  }

  if (eff.affinity) {
    for (const [cid, delta] of Object.entries(eff.affinity) as [CharacterId, number][]) {
      if (!delta || !state.characters[cid]) continue;
      const cs = state.characters[cid];
      cs.unlocked = true;
      const cap = cs.affinityCap ?? 100;
      const prev = cs.affinity;
      cs.affinity = clamp(cs.affinity + delta, 0, cap);
      const name = getCharacterDef(cid).name;
      if (cs.windowStatus === 'missed' && delta > 0 && cs.affinity === prev) {
        hints.push({
          id: `h_a_cap_${seq++}_${cid}`,
          label: `${name} 已错窗（上限封顶）`,
          dir: 'down',
          category: 'window',
        });
      } else {
        hints.push({
          id: `h_a_${seq++}_${cid}`,
          label: `${name} 好感`,
          dir: deltaToDir(delta),
          category: 'affinity',
        });
      }
    }
  }

  if (eff.trust) {
    for (const [cid, delta] of Object.entries(eff.trust) as [CharacterId, number][]) {
      if (!delta || !state.characters[cid]) continue;
      const cs = state.characters[cid];
      const cap = cs.windowStatus === 'missed' ? 48 : 100;
      cs.trust = clamp(cs.trust + delta, 0, cap);
      const name = getCharacterDef(cid).name;
      hints.push({
        id: `h_t_${seq++}_${cid}`,
        label: `${name} 信任`,
        dir: deltaToDir(delta),
        category: 'trust',
      });
    }
  }

  if (eff.grantKeepsake) {
    const { charId, keepsakeId, memoryText } = eff.grantKeepsake;
    const cs = state.characters[charId];
    if (cs) {
      cs.keepsakeNotes = cs.keepsakeNotes ?? {};
      cs.keepsakeNotes[keepsakeId] = memoryText;
      if (!cs.keepsakes.includes(keepsakeId)) {
        cs.keepsakes.push(keepsakeId);
        cs.memories.unshift(memoryText);
        const def = getCharacterDef(charId);
        const kDef = def.keepsakes.find((k) => k.id === keepsakeId);
        hints.push({
          id: `h_k_${seq++}_${keepsakeId}`,
          label: `解锁信物 · ${kDef?.name ?? '专属信物'}`,
          dir: 'up2',
          category: 'keepsake',
        });
      }
    }
  }

  if (eff.addMemory) {
    const cs = state.characters[eff.addMemory.charId];
    if (cs && !cs.memories.includes(eff.addMemory.text)) {
      cs.memories.unshift(eff.addMemory.text);
    }
  }

  if (eff.promiseChar && state.characters[eff.promiseChar]) {
    state.characters[eff.promiseChar].promisedSemester = state.semester;
  }

  if (eff.clearPromiseChar && state.characters[eff.clearPromiseChar]) {
    state.characters[eff.clearPromiseChar].promisedSemester = null;
  }

  if (eff.breakPromiseChar && state.characters[eff.breakPromiseChar]) {
    const cs = state.characters[eff.breakPromiseChar];
    cs.promisedSemester = null;
    cs.affinity = clamp(cs.affinity - 16, 0, cs.affinityCap ?? 100);
    cs.trust = clamp(cs.trust - 20, 0, 100);
    state.brokenPromiseCount += 1;
    state.relationshipLogs = state.relationshipLogs ?? [];
    state.relationshipLogs.push({
      semester: state.semester,
      semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
      charId: eff.breakPromiseChar,
      event: 'break',
      summary: `你失约爽掉了此前和${getCharacterDef(eff.breakPromiseChar).name}说好的重要约定`,
    });
    // v27.1 关系身份与质量解耦：普通失约裂痕进入 STRAINED，绝不自动解除 PARTNER 身份！
    const v27 = ensureV27State(state);
    if (isCoreHeroineId(eff.breakPromiseChar)) {
      applyRelationshipRift(v27.relations, eff.breakPromiseChar, 'missed_promise');
    }
    hints.push({
      id: `h_bp_${seq++}`,
      label: `${getCharacterDef(eff.breakPromiseChar).name} 失信`,
      dir: 'down2',
      category: 'trust',
    });
  }

  if (eff.alienateChar && state.characters[eff.alienateChar]) {
    state.characters[eff.alienateChar].alienated = true;
    state.characters[eff.alienateChar].affinityCap = 30;
    state.characters[eff.alienateChar].affinity = Math.min(state.characters[eff.alienateChar].affinity, 20);
    state.relationshipLogs = state.relationshipLogs ?? [];
    state.relationshipLogs.push({
      semester: state.semester,
      semesterLabel: SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`,
      charId: eff.alienateChar,
      event: 'break',
      summary: `关键节点选择沉默明哲保身，${getCharacterDef(eff.alienateChar).name}彻底心寒拉黑了你`,
    });
    if (isCoreHeroineId(eff.alienateChar)) {
      applyEstrangement(ensureV27State(state).relations, eff.alienateChar);
    }
    if (state.committedPartnerId === eff.alienateChar) {
      state.committedPartnerId = null;
      if (!state.flags.includes(`partner_broken_${eff.alienateChar}`)) {
        state.flags.push(`partner_broken_${eff.alienateChar}`);
      }
    }
  }

  if (eff.setFlags) {
    for (const f of eff.setFlags) {
      if (!state.flags.includes(f)) state.flags.push(f);
      if (f === 'side_income_started') state.sideIncomeActive = true;
    }
  }

  // 同步增量关系变化到 v27.relations（保留 PARTNER / EX_AMICABLE / STRAINED / dailyBondingCount 权威态）
  const v27Sync = ensureV27State(state);
  syncV27RelationsFromLegacy(v27Sync, state.characters, state.committedPartnerId);
  if (eff.affinity) {
    for (const [cid, delta] of Object.entries(eff.affinity)) {
      if (delta && delta > 0 && isCoreHeroineId(cid)) {
        const rel = v27Sync.relations[cid];
        rel.respect = clamp(rel.respect + Math.max(1, Math.round(delta / 3)), 0, 100);
      }
    }
  }

  return hints;
}

function buildHearingVerdictEffectDelta(state: SagaState, verdict: HearingVerdictRecord): EffectDelta {
  const h = ensureHearingState(state);
  const hadLinPromise = h.sliceMode || state.characters.lin?.promisedSemester === 2;
  const suKeepsakeMemory =
    verdict.keepsakeInscription ??
    '大一下课题署名复核会后，苏晚晴把写满蓝墨推导批注的网格草稿本交给了你。';

  switch (verdict.code) {
    case 'full_clear_award':
      return {
        stats: { academic: 12, network: 6, energy: -13 },
        affinity: { su: 22, ...(hadLinPromise ? { lin: -4 } : {}) },
        trust: { su: 24, ...(hadLinPromise ? { lin: -4 } : {}) },
        clearPromiseChar: hadLinPromise ? 'lin' : undefined,
        resolveWindowChar: 'su',
        setFlags: [
          'su_window_saved',
          'su_authorship_confirmed',
          'su_scholarship_won',
          'chen_exposed',
          ...(hadLinPromise ? ['lin_old_street_apologized'] : []),
        ],
        grantKeepsake: {
          charId: 'su',
          keepsakeId: 'su_k2',
          memoryText: suKeepsakeMemory,
        },
      };

    case 'authorship_clear_no_award':
      return {
        stats: { academic: 8, network: 3, energy: -14 },
        affinity: { su: 16, ...(hadLinPromise ? { lin: -4 } : {}) },
        trust: { su: 18, ...(hadLinPromise ? { lin: -4 } : {}) },
        clearPromiseChar: hadLinPromise ? 'lin' : undefined,
        resolveWindowChar: 'su',
        setFlags: [
          'su_window_saved',
          'su_authorship_confirmed',
          'su_scholarship_missed',
          'su_night_shift_continues',
          ...(hadLinPromise ? ['lin_old_street_apologized'] : []),
        ],
        grantKeepsake: {
          charId: 'su',
          keepsakeId: 'su_k2',
          memoryText: suKeepsakeMemory,
        },
      };

    case 'disputed_saved_by_draft':
      return {
        stats: { academic: 5, energy: -16 },
        affinity: { su: 13, ...(hadLinPromise ? { lin: -4 } : {}) },
        trust: { su: 15, ...(hadLinPromise ? { lin: -4 } : {}) },
        clearPromiseChar: hadLinPromise ? 'lin' : undefined,
        resolveWindowChar: 'su',
        setFlags: [
          'su_window_saved',
          'su_authorship_recovered_review',
          'su_scholarship_missed',
          'su_night_shift_continues',
          ...(hadLinPromise ? ['lin_old_street_apologized'] : []),
        ],
        grantKeepsake: {
          charId: 'su',
          keepsakeId: 'su_k2',
          memoryText: suKeepsakeMemory,
        },
      };

    case 'zero_valid_accompanied':
      return {
        stats: { academic: 2, energy: -24 },
        affinity: { su: 16, ...(hadLinPromise ? { lin: -4 } : {}) },
        trust: { su: 22, ...(hadLinPromise ? { lin: -4 } : {}) },
        clearPromiseChar: hadLinPromise ? 'lin' : undefined,
        resolveWindowChar: 'su',
        setFlags: [
          'su_window_saved',
          'su_authorship_recovered_review',
          'su_scholarship_missed',
          'su_night_shift_continues',
          'su_72h_review_accompanied',
          ...(hadLinPromise ? ['lin_old_street_apologized'] : []),
        ],
        grantKeepsake: {
          charId: 'su',
          keepsakeId: 'su_k2',
          memoryText: suKeepsakeMemory,
        },
      };

    case 'zero_valid_left_early':
      return {
        stats: { energy: -8 },
        affinity: { su: -4, ...(hadLinPromise ? { lin: -4 } : {}) },
        trust: { su: -6, ...(hadLinPromise ? { lin: -4 } : {}) },
        clearPromiseChar: hadLinPromise ? 'lin' : undefined,
        missWindowChar: 'su',
        setFlags: [
          'su_window_missed',
          'su_authorship_unresolved',
          'su_scholarship_missed',
          'su_hearing_left_early',
          ...(hadLinPromise ? ['lin_old_street_apologized'] : []),
        ],
      };

    case 'absent_old_street':
      return {
        stats: { charm: 10, network: 6, energy: -8 },
        affinity: { lin: 18 },
        trust: { lin: 20 },
        clearPromiseChar: 'lin',
        missWindowChar: 'su',
        setFlags: [
          'su_window_missed',
          'su_authorship_unresolved',
          'su_scholarship_missed',
          'lin_promise_kept',
        ],
        grantKeepsake: {
          charId: 'lin',
          keepsakeId: 'lin_k1',
          memoryText:
            '四月周六上午，你在胶片机到期前陪林鹿鸣拍完了老街红砖墙的校猫底片；那天的复核室你未曾到场。',
        },
      };

    case 'absent_self_project':
      return {
        stats: { career: 13, wealth: 12, academic: 6, energy: -9 },
        missWindowChar: 'su',
        // 手机静音两边放鸽子：仅当原本有约时记林鹿鸣重度失约！
        ...(hadLinPromise ? { breakPromiseChar: 'lin' as CharacterId } : {}),
        setFlags: [
          'su_window_missed',
          'su_authorship_unresolved',
          'su_scholarship_missed',
          'side_income_started',
        ],
      };
  }
}

function finalizeHearingVerdictOnStateMut(state: SagaState, verdict: HearingVerdictRecord): DirectionHint[] {
  const h = ensureHearingState(state);
  h.currentVerdict = verdict;
  h.pendingZeroValidEvals = null;
  h.responseStage = 'aftermath';
  const eff = buildHearingVerdictEffectDelta(state, verdict);
  const hints = applyEffectsMut(state, eff);
  recordS2HearingPostEffects(state);
  syncVerifiedL3AndCosigners(ensureV27State(state));
  state.recentHints = hints;
  state.historyLog.unshift(`【大一复核】${verdict.title}`);
  if (state.historyLog.length > 28) state.historyLog.length = 28;
  appendChronicleMut(state, {
    location: verdict.suNextSceneLocation,
    title: verdict.title,
    summary: verdict.whatChanged,
    sceneKey: verdict.suNextSceneKey,
  });
  archiveHearingBranchMut(state, verdict);
  state.activeNodeId = 'hearing_s5_su_response';
  state.phase = 'scene';
  state.activeFeedback = null;
  state.activeScene = rebuildSceneForState(state);
  return hints;
}

export function openLocationInHub(state: SagaState, locId: string): SagaState {
  const next = cloneSagaState(state);
  next.locationVisits = next.locationVisits ?? {};
  next.phase = 'scene';
  next.activeNodeId = `loc:${locId}`;
  next.activeScene = rebuildSceneForState(next);
  return next;
}

export function executeSceneChoice(state: SagaState, optionOrId: ChoiceOption | string): SagaState {
  const next = cloneSagaState(state);
  const canonicalScene = rebuildSceneForState(next) ?? next.activeScene;
  if (!canonicalScene) return state;
  next.activeScene = canonicalScene;

  const optId = typeof optionOrId === 'string' ? optionOrId : optionOrId.id;
  const canonicalOption =
    canonicalScene.options.find((o) => o.id === optId) ??
    (typeof optionOrId === 'string' ? undefined : optionOrId);
  if (!canonicalOption) return state;

  // 引擎层统一执行解锁条件校验（即使 UI 传入反序列化对象也绝不越权）
  if (canonicalOption.require && !canonicalOption.require(next)) {
    return state;
  }

  const sceneId = canonicalScene.id;

  // === 大一复核灰盒节点流转：纯数据节点切换 + 级联清理下游快照防串证物 ===
  if (sceneId.startsWith('hearing_')) {
    const prevNodeId = sceneId;
    const resolved = canonicalOption.resolve
      ? canonicalOption.resolve(next)
      : { title: canonicalOption.label, story: '' };

    applyEffectsMut(next, canonicalOption.effects);
    applyEffectsMut(next, resolved.effects);

    if (prevNodeId === 'hearing_cold_open' && next.activeNodeId === 'hearing_s1_desk') {
      next.phase = 'scene';
      invalidateHearingSnapshotsMut(next, ['hearing_fork', 'hearing_panel']);
      captureNodeSnapshot(next, 'hearing_desk', '周五夜 22:10 · 自习桌核验三份材料');
      next.activeScene = rebuildSceneForState(next);
      return next;
    }

    if (prevNodeId === 'hearing_s1_desk' && next.activeNodeId === 'hearing_s2_fork') {
      next.phase = 'scene';
      const hh = ensureHearingState(next);
      hh.activeFocusIdx = 0;
      hh.draftSubmissions = createDefaultHearingRuntimeState(hh.sliceMode).draftSubmissions;
      // 每次从书桌重新迈向分岔口，立即作废旧分支的复核席快照，杜绝跨分支串证物！
      invalidateHearingSnapshotsMut(next, ['hearing_panel']);
      const count = hh.verifiedEvidence.length;
      captureNodeSnapshot(
        next,
        'hearing_fork',
        count > 0
          ? `周六清晨 08:45 · 分岔口（携带 ${count} 份材料）`
          : '周六清晨 08:45 · 分岔口（空手出发）',
        count > 0 ? `携带 ${count} 份材料` : '未带材料',
      );
      next.activeScene = rebuildSceneForState(next);
      return next;
    }

    if (prevNodeId === 'hearing_s2_fork' && next.activeNodeId === 'hearing_s3_panel') {
      next.phase = 'scene';
      const hh = ensureHearingState(next);
      hh.activeFocusIdx = 0;
      hh.pendingZeroValidEvals = null;
      hh.draftSubmissions = createDefaultHearingRuntimeState(hh.sliceMode).draftSubmissions;
      const count = hh.verifiedEvidence.length;
      captureNodeSnapshot(
        next,
        'hearing_panel',
        count > 0
          ? `周六上午 09:00 · 复核席核查（携带 ${count} 份材料）`
          : '周六上午 09:00 · 复核席核查（口头到场）',
        count > 0 ? `携带 ${count} 份材料` : '口头到场',
      );
      next.activeScene = rebuildSceneForState(next);
      return next;
    }

    const verdict = ensureHearingState(next).currentVerdict;
    if (next.activeNodeId === 'hearing_s5_su_response' && verdict) {
      finalizeHearingVerdictOnStateMut(next, verdict);
      return next;
    }

    next.phase = 'scene';
    next.activeScene = rebuildSceneForState(next);
    return next;
  }

  const isMilestone = sceneId.startsWith('ms_');

  const resolved = canonicalOption.resolve
    ? canonicalOption.resolve(next)
    : {
        title: canonicalOption.label,
        story: '你做出了自己的决定，青春的齿轮悄然向前转动了一格。',
        speakerId: canonicalScene.speakerId,
      };

  // 记录同选项累计次数（放在 resolve 之后递增，让第 1/2/3 次各自呈现不同桥段与细节！）
  next.optionCounts = next.optionCounts ?? {};
  next.optionCounts[optId] = (next.optionCounts[optId] ?? 0) + 1;

  // 疲劳机制：精力 <= 30 仍强行高耗能连轴转时，学业与事业正向收益折半，迫使玩家真正规划休息节奏
  const energyBefore = next.stats.energy;
  const rawEnergyDelta =
    (canonicalOption.effects?.stats?.energy ?? 0) + (resolved.effects?.stats?.energy ?? 0);
  const isFatiguedGrind = !resolved.endingId && energyBefore <= 30 && rawEnergyDelta <= -6;

  const scaleForFatigue = (eff?: EffectDelta): EffectDelta | undefined => {
    if (!eff || !eff.stats || !isFatiguedGrind) return eff;
    const nextStats = { ...eff.stats };
    if (typeof nextStats.academic === 'number' && nextStats.academic > 0) {
      nextStats.academic = Math.max(1, Math.round(nextStats.academic * 0.5));
    }
    if (typeof nextStats.career === 'number' && nextStats.career > 0) {
      nextStats.career = Math.max(1, Math.round(nextStats.career * 0.5));
    }
    return { ...eff, stats: nextStats };
  };

  const hints1 = applyEffectsMut(next, scaleForFatigue(canonicalOption.effects));
  const hints2 = applyEffectsMut(next, scaleForFatigue(resolved.effects));
  const allHints = [...hints1, ...hints2];

  // 疲劳提示 + 透支进校医院惩罚（扣除真实医药花销与额外消耗 1 日节奏；满 3 次触发《失衡的天平》）
  let softAlert: string | undefined = isFatiguedGrind
    ? '精力偏低还在硬撑，这一回学业与事业收获折了半——记得回梧桐 404 缓口气。'
    : undefined;
  let wentToInfirmary = false;
  if (next.stats.energy < 15 && !resolved.endingId) {
    wentToInfirmary = true;
    next.hospitalCount += 1;
    next.stats.wealth = clamp(next.stats.wealth - 6, 0, 100);
    next.stats.energy = 48;
    softAlert =
      next.hospitalCount >= 3
        ? '你已累计三次重度透支进校医院，不仅花掉一笔医药费，身体也亮起红灯——毕业时将面临《失衡的天平》休整结局。'
        : '连续熬夜让你发烧进了校医院输液，花掉了一笔医药费，精力勉强缓回一半，本学期节奏也被打乱了一拍。';
    if (next.turnInSemester < next.maxTurnsThisSemester) {
      next.turnInSemester += 1;
    }
  }

  const resolvedLocation = wentToInfirmary
    ? '华清校医院'
    : resolved.location ?? canonicalScene.location;
  const resolvedSceneKey = wentToInfirmary
    ? 'infirmaryBed'
    : resolved.sceneKey ?? canonicalScene.sceneKey;

  next.recentHints = allHints;
  next.historyLog.unshift(`【${SEMESTER_LABELS[next.semester]}】${resolved.title}`);
  if (next.historyLog.length > 28) next.historyLog.length = 28;
  appendChronicleMut(next, {
    location: resolvedLocation,
    title: resolved.title,
    summary: canonicalOption.label,
    sceneKey: resolvedSceneKey,
  });

  // === v27.1 场景结果同步（宿舍计数 / L1 疑点含红鲱鱼 / Phase C 核心产出 / 关系账本 / 创业四支柱） ===
  recordV27SceneOutcomeMut(next, sceneId, optId, isMilestone);

  // 若终局已结算：严格标记完成 EP.08，并按 v27.1 权威四轨独立结算！
  if (resolved.endingId) {
    const v27End = ensureV27State(next);
    v27End.ep8Progress.photoTaken = true;
    v27End.ep8Completed = true;
    v27End.phase = 'E';
    syncVerifiedL3AndCosigners(v27End);
    const endId = resolveV27Ending(next);
    next.endingId = endId;
    next.careerEndingId = resolveCareerEnding(next);
    next.endingPartnerId = resolvePartnerAtGraduation(next);
    next.carryover = buildGraduationCarryover(next, endId);
    next.activeFeedback = null;
    next.activeNodeId = null;
    next.activeScene = null;
    next.phase = 'ending';
    return next;
  }

  // 判断下一步：序章完成直入大一上第1天 / 回到自由日程 / 进入本集高潮 / 进入 Phase D 善后窗口
  let nextPhase: 'hub' | 'milestone' | 'aftermath' | 'ending' = 'hub';
  let captureTurnAfterAdvance = false;
  if (sceneId === 'prologue_day1') {
    ensureV27State(next).phase = 'B';
    nextPhase = 'hub';
  } else if (!isMilestone) {
    if (next.turnInSemester >= next.maxTurnsThisSemester) {
      ensureV27State(next).phase = 'C';
      nextPhase = 'milestone';
    } else {
      next.turnInSemester += 1;
      ensureV27State(next).phase = 'B';
      nextPhase = 'hub';
      captureTurnAfterAdvance = true;
    }
  } else {
    const v27After = ensureV27State(next);
    v27After.phase = 'D';
    v27After.aftermathPoints = v27After.maxAftermathPoints;
    nextPhase = 'aftermath';
  }

  // 仅当玩家真正在地标内完成一次抉择后，才递增该地标的访问次数（直接点「离开」不会误推进或切换地标事件）
  if (!isMilestone && sceneId !== 'prologue_day1') {
    const visitedLocId = next.activeNodeId?.startsWith('loc:')
      ? next.activeNodeId.slice(4)
      : sceneId.startsWith('loc_dorm')
        ? 'dorm'
        : sceneId.startsWith('loc_lib')
          ? 'library'
          : sceneId.startsWith('loc_art')
            ? 'art'
            : sceneId.startsWith('loc_venture')
              ? 'venture'
              : sceneId.startsWith('loc_live')
                ? 'live'
                : sceneId.startsWith('loc_career')
                  ? 'career'
                  : null;
    if (visitedLocId) {
      next.locationVisits = next.locationVisits ?? {};
      next.locationVisits[visitedLocId] = (next.locationVisits[visitedLocId] ?? 0) + 1;
    }
  }

  next.activeNodeId = null;
  next.activeScene = null;

  if (captureTurnAfterAdvance) {
    next.phase = 'hub';
    captureNodeSnapshot(
      next,
      'turn',
      `${resolvedLocation} · ${resolved.title}`,
      undefined,
      {
        sceneKey: resolvedSceneKey,
        location: resolvedLocation,
        choiceLabel: canonicalOption.label,
      },
    );
  }

  next.activeFeedback = {
    chosenLabel: canonicalOption.label,
    location: resolvedLocation,
    title: resolved.title,
    story: resolved.story,
    speakerId: resolved.speakerId,
    mood: resolved.mood ?? 'normal',
    sceneKey: resolvedSceneKey,
    cgKey: wentToInfirmary ? undefined : resolved.cgKey,
    assistBanner: resolved.assistBanner,
    hints: allHints,
    softAlert,
    nextPhase,
  };
  next.phase = 'feedback';
  return next;
}

/**
 * 同步场景抉择对 v27.1 账本、宿舍计数、L1/L2 证据、创业四支柱与关系状态的真实影响
 */
function recordV27SceneOutcomeMut(
  state: SagaState,
  sceneId: string,
  optId: string,
  isMilestone: boolean,
): void {
  const v27 = ensureV27State(state);
  const sem = state.semester;

  // 1. 宿舍休闲/志趣计数器（支持 A_ESPORTS / A_NOVELIST / A_SLASH / B_CHILL，含第 2/3 次回访变体）
  if (optId === 'dorm_game' || optId === 'dorm_late_game') {
    v27.dormCounters.esports += 1;
    v27.dormCounters.chill += 1;
  } else if (optId === 'dorm_novel' || optId === 'dorm_late_novel') {
    v27.dormCounters.writing += 1;
    v27.dormCounters.chill += 1;
  } else if (
    optId === 'dorm_rest' ||
    optId === 'dorm_late_recover' ||
    optId.startsWith('dorm_v1_rest_') ||
    optId.startsWith('dorm_v2_sleepin_')
  ) {
    v27.dormCounters.chill += 1;
  } else if (
    optId === 'dorm_side' ||
    optId === 'dorm_late_proj' ||
    optId.startsWith('dorm_v1_freelance_')
  ) {
    v27.dormCounters.sideHustle += 1;
  }

  // 2. 纯粹校园日常相处计数（用于自然从初识升至挚友/知己，不靠英雄救美）
  if (!isMilestone && sceneId !== 'prologue_day1') {
    const locMap: { prefix: string; charId: 'su' | 'lin' | 'gu' | 'jiang' | 'xia' }[] = [
      { prefix: 'loc_lib', charId: 'su' },
      { prefix: 'loc_art', charId: 'lin' },
      { prefix: 'loc_ven', charId: 'gu' },
      { prefix: 'loc_live', charId: 'jiang' },
      { prefix: 'loc_car', charId: 'xia' },
    ];
    for (const item of locMap) {
      if (sceneId.startsWith(item.prefix) && state.characters[item.charId]?.unlocked) {
        const rel = v27.relations[item.charId];
        if (rel.role !== 'ESTRANGED') {
          rel.dailyBondCount += 1;
        }
      }
    }
    if (sceneId.startsWith('loc_dorm')) {
      v27.zhouRelation.trust = clamp(v27.zhouRelation.trust + 2, 0, 100);
    }

    // 3. 自然发现一级疑点 L1（含 2 项真实红鲱鱼干扰项，绝不靠全局提示透传）
    if (sem === 2 && sceneId.startsWith('loc_lib')) {
      recordL1Anomaly(v27, 'L1_SU_IP', sem, '图书馆课题自习');
    }
    if ((sem === 3 || sem === 4) && sceneId.startsWith('loc_ven')) {
      recordL1Anomaly(v27, 'L1_RH_ALUMNI', sem, '创协往届赞助名录');
      if (sem === 4) {
        recordL1Anomaly(v27, 'L1_FIN_8842', sem, '创协路演厅咨询单');
      }
    }
    if (sem === 4 && sceneId.startsWith('loc_art')) {
      recordL1Anomaly(v27, 'L1_FIN_8842', sem, '红砖老街水军票据');
    }
    if (sem === 5 && sceneId.startsWith('loc_car')) {
      recordL1Anomaly(v27, 'L1_XIA_API', sem, state.internUnlocked ? '大厂工区日志' : '308 机房接口日志');
      recordL1Anomaly(v27, 'L1_RH_SERVER', sem, '308 机房年度维保台账');
    }
    if ((sem === 5 || sem === 6) && (sceneId.startsWith('loc_lib') || sceneId.startsWith('loc_ven'))) {
      recordL1Anomaly(v27, 'L1_CAMPUS_LIST', sem, '校内校企合作公示栏');
    }
    if (sem === 6 && sceneId.startsWith('loc_live')) {
      recordL1Anomaly(v27, 'L1_JIANG_MS', sem, '南苑剧场演出担保函');
    }
  }

  // 4. 关键里程碑（Phase C）状态映射与核心产出
  if (isMilestone) {
    if (sem === 3 && state.flags.includes('jiang_saved_stage')) {
      v27.ep3JiangSaved = true;
    }
    if (sem === 4) {
      recordL1Anomaly(v27, 'L1_FIN_8842', 4, 'EP.04 撞期四十八小时');
      if (state.flags.includes('lin_window_saved')) {
        acquireL2Evidence(v27, 'L2_ART_TIMELINE', 4, { handlers: ['lin'] });
      }
      if (state.flags.includes('gu_window_saved')) {
        v27.relations.gu.windowOutcome = 'SAVED_WITH_MC';
      }
      if (
        (optId === 'ms4_solo_focus' || optId === 'ms4_solo_drop' || optId === 'ms4_solo') &&
        !v27.executedOnceEventIds.includes('EP04_UTILITARIAN_DROP')
      ) {
        v27.executedOnceEventIds.push('EP04_UTILITARIAN_DROP');
        v27.executedEventIds.push('EP04_UTILITARIAN_DROP');
        v27.ledger.push({
          txId: `ms4_util_${++v27.txSeq}`,
          onceEventId: 'EP04_UTILITARIAN_DROP',
          eventId: 'EP04_UTILITARIAN_DROP',
          choiceId: optId,
          semester: 4,
          phase: 'C',
          affectedCharacters: ['gu', 'lin'],
          tags: ['UTILITARIAN_EXPLOIT'],
          timestamp: Date.now(),
        });
      }
    }
    if (sem === 5) {
      recordL1Anomaly(v27, 'L1_XIA_API', 5, sceneId === 'ms_sem5_intern' ? '大厂深夜复盘会' : '308 机房午夜排错');
      if (optId === 'ms5_xia_silent') {
        if (!v27.executedOnceEventIds.includes('EP05_XIA_SIGN_SCAPEGOAT')) {
          v27.executedOnceEventIds.push('EP05_XIA_SIGN_SCAPEGOAT');
          v27.executedEventIds.push('EP05_XIA_SIGN_SCAPEGOAT');
          v27.ledger.push({
            txId: `ms5_betray_${++v27.txSeq}`,
            onceEventId: 'EP05_XIA_SIGN_SCAPEGOAT',
            eventId: 'EP05_XIA_SIGN_SCAPEGOAT',
            choiceId: optId,
            semester: 5,
            phase: 'C',
            affectedCharacters: ['xia'],
            tags: ['INTENTIONAL_BETRAYAL'],
            timestamp: Date.now(),
          });
        }
        applyEstrangement(v27.relations, 'xia');
      } else if (optId === 'ms5_rational_resign') {
        // 拒绝签甩锅协议并体面辞职：属于合法理性自保，绝不计入背弃或 NO.24，也不与夏柠决裂
        if (!v27.executedOnceEventIds.includes('EP05_RATIONAL_RESIGN')) {
          v27.executedOnceEventIds.push('EP05_RATIONAL_RESIGN');
          v27.executedEventIds.push('EP05_RATIONAL_RESIGN');
          v27.ledger.push({
            txId: `ms5_resign_${++v27.txSeq}`,
            onceEventId: 'EP05_RATIONAL_RESIGN',
            eventId: 'EP05_RATIONAL_RESIGN',
            choiceId: optId,
            semester: 5,
            phase: 'C',
            affectedCharacters: ['xia'],
            tags: ['RATIONAL_SELF_PROTECT'],
            timestamp: Date.now(),
          });
        }
      } else if (sceneId === 'ms_sem5_campus' || optId.startsWith('ms5_camp_')) {
        if (!state.flags.includes('ep5_campus_308_lab')) {
          state.flags.push('ep5_campus_308_lab');
        }
        if (optId === 'ms5_camp_debug' || optId === 'ms5_camp_grind') {
          v27.zhouRelation.trust = clamp(v27.zhouRelation.trust + 8, 0, 100);
          if (!v27.zhouRelation.assistedEvents.includes('EP05_LAB308_DEBUG')) {
            v27.zhouRelation.assistedEvents.push('EP05_LAB308_DEBUG');
          }
        }
      }
    }
    if (sem === 6) {
      recordL1Anomaly(v27, 'L1_JIANG_MS', 6, '南苑剧场解约风波');
      if (optId === 'ms6_save_jiang' || optId === 'ms6_confess_jiang') {
        // 傍晚联合法务救下江映月，直接形成 L2_CONTRACT_AUDIT 法务核验函（解决路径 B S6 善后点冲突）
        const handlers: HelperNpcId[] = ['jiang'];
        if (v27.relations.gu.windowOutcome === 'SAVED_WITH_MC' || state.flags.includes('assist_gu_to_jiang')) {
          handlers.push('gu');
        }
        acquireL2Evidence(v27, 'L2_CONTRACT_AUDIT', 6, { handlers });
      }
      if (optId === 'ms6_save_jiang') {
        // 纯朋友仗义相助：绝不静默自动锁死江映月为伴侣！
        if (!v27.ep6Commitment) v27.ep6Commitment = 'UNCOMMITTED';
      } else if (optId.startsWith('ms6_confess_')) {
        const target = optId.replace('ms6_confess_', '');
        if (isCoreHeroineId(target)) {
          const conf = attemptConfirmPartner(v27.relations, target);
          if (conf.accepted) {
            v27.ep6Commitment = 'PARTNER';
            state.committedPartnerId = target;
          } else {
            v27.ep6Commitment = 'UNCOMMITTED';
            state.committedPartnerId = null;
          }
        }
      } else if (optId === 'ms6_solo_vow') {
        v27.ep6Commitment = 'SOLO_VOW';
      } else if (optId === 'ms6_uncommitted') {
        v27.ep6Commitment = 'UNCOMMITTED';
      }
    }
    if (sem === 7) {
      if (optId === 'ms7_startup_allin') v27.ep7Track = 'startup';
      else if (optId === 'ms7_tech_sp') v27.ep7Track = 'bigtech';
      else if (optId === 'ms7_acad_phd') v27.ep7Track = 'phd';
      else if (optId === 'ms7_steady_compromise') v27.ep7Track = 'stable';

      if (v27.ep7Track === 'startup') {
        const snap = deriveStartupSnapshotFromRun({
          academic: state.stats.academic,
          career: state.stats.career,
          wealth: state.stats.wealth,
          network: state.stats.network,
          charm: state.stats.charm,
          sideIncomeActive: state.sideIncomeActive,
          sideHustleCount: v27.dormCounters.sideHustle,
          currentPillars: v27.startupPillars,
          currentMetrics: {
            ...v27.startupMetrics,
            investorTermSheetSigned:
              v27.startupMetrics.investorTermSheetSigned || state.flags.includes('startup_succeeded'),
          },
        });
        v27.startupPillars = snap.pillars;
        v27.startupMetrics = snap.metrics;
        v27.startupOutcome = state.flags.includes('startup_failed')
          ? 'BANKRUPT'
          : evaluateStartupOutcome(v27.startupPillars, v27.startupMetrics);
      }
    }
  }

  syncV27RelationsFromLegacy(v27, state.characters, state.committedPartnerId);
  syncVerifiedL3AndCosigners(v27);
}

/**
 * 点击 2D 实景画面内的互动热区：不消耗行动回合，且通过纯数据规则完整重建当前场景（绝不丢失选项判定函数！）
 */
export function inspectSceneHotspot(
  state: SagaState,
  hotspotId: string,
  bonusEffects?: EffectDelta,
): { nextState: SagaState; hints: DirectionHint[]; firstTime: boolean } {
  const flag = `hs_${hotspotId}`;
  const firstTime = !state.flags.includes(flag);
  const next = cloneSagaState(state);
  let hints: DirectionHint[] = [];
  if (firstTime) {
    next.flags.push(flag);
    const h = ensureHearingState(next);
    if (hotspotId === 'ev_git_log' && !h.verifiedEvidence.includes('git_log')) {
      h.verifiedEvidence.push('git_log');
    } else if (hotspotId === 'ev_keycard' && !h.verifiedEvidence.includes('lab_keycard')) {
      h.verifiedEvidence.push('lab_keycard');
    } else if (hotspotId === 'ev_draft' && !h.verifiedEvidence.includes('hand_draft')) {
      h.verifiedEvidence.push('hand_draft');
    }
    if (bonusEffects) {
      hints = applyEffectsMut(next, bonusEffects);
      next.recentHints = hints;
    }
  }
  next.activeScene = next.phase === 'scene' ? rebuildSceneForState(next) : null;
  return { nextState: next, hints, firstTime };
}

function advanceToNextSemesterMut(state: SagaState): string | undefined {
  const alerts: string[] = [];

  // 期末挂科线随学年平缓抬升：兼顾休闲/兴趣路线正常毕业空间，但彻底荒废学业仍会挂科延毕或退学
  const examPassLine = [0, 34, 38, 42, 46, 50, 53, 56, 58][state.semester] ?? 46;
  let nextMaxTurns = 3;
  if (state.stats.academic < examPassLine) {
    state.failCount += 1;
    nextMaxTurns = 2;
    alerts.push(`上学期期末挂科（累计 ${state.failCount} 次），新学期需要腾出精力补考重修。`);
  } else if (state.stats.academic >= 80) {
    state.stats.wealth = clamp(state.stats.wealth + 8, 0, 100);
    alerts.push('凭优异绩点拿下华清学院奖学金，手头宽裕了不少。');
  }

  // 每学期真实生活开支（节俭只是少花，并非凭空涨钱；精致生活需真正有底气）
  if (state.lifestyle === 'frugal') {
    state.stats.wealth = clamp(state.stats.wealth - 2, 0, 100);
  } else if (state.lifestyle === 'balanced') {
    state.stats.wealth = clamp(state.stats.wealth - 6, 0, 100);
  } else if (state.lifestyle === 'refined') {
    if (state.stats.wealth >= 12) {
      state.stats.wealth = clamp(state.stats.wealth - 12, 0, 100);
      state.stats.charm = clamp(state.stats.charm + 5, 0, 100);
    } else {
      state.stats.wealth = clamp(state.stats.wealth - 6, 0, 100);
      alerts.push('手头生活费不太够撑起精致开销，只好临时降回普通标准。');
    }
  }

  if (state.sideIncomeActive) {
    state.stats.wealth = clamp(state.stats.wealth + 6, 0, 100);
    state.stats.career = clamp(state.stats.career + 1, 0, 100);
  }

  // 生活费见底触发真实兼职凑饭钱代价（耗精力且拖累复习）
  if (state.stats.wealth <= 6) {
    state.stats.energy = clamp(state.stats.energy - 12, 0, 100);
    state.stats.academic = clamp(state.stats.academic - 4, 0, 100);
    alerts.push('学期末生活费见底，你只好在校外连顶三天兼职凑饭钱，耗掉不少精力。');
  }

  // 寒暑假自适应休整：透支时恢复更多（防低随开局意外过劳），充沛时仅小幅回补（防满值饱和）
  const breakEnergyGain = state.stats.energy < 50 ? 15 : state.stats.energy < 75 ? 10 : 5;
  state.stats.energy = clamp(state.stats.energy + breakEnergyGain, 0, 100);

  const alertMsg = alerts.length > 0 ? alerts.join(' ') : undefined;

  if (state.semester < 8) {
    state.semester += 1;
    state.turnInSemester = 1;
    state.maxTurnsThisSemester = nextMaxTurns;
    state.roommateTip = ROOMMATE_TIPS[state.semester] ?? ROOMMATE_TIPS[1];

    // v27.1 真实初遇规则：顾知微与江映月不再随学期自动解锁，必须经由真实地标访问或剧情事件相识
    const v27 = ensureV27State(state);
    v27.phase = 'B';
    v27.aftermathPoints = v27.maxAftermathPoints;
    syncV27RelationsFromLegacy(v27, state.characters, state.committedPartnerId);
    syncVerifiedL3AndCosigners(v27);

    const phone = buildPhoneFeedForSemester(state.semester, state);
    state.phoneMoments = phone.moments;
    state.phoneMessages = phone.messages;

    captureSemesterSnapshot(state, alertMsg ?? `进入${SEMESTER_LABELS[state.semester]}`);
  }
  return alertMsg;
}

export function continueFromFeedback(state: SagaState): SagaState {
  const next = cloneSagaState(state);
  const fb = next.activeFeedback;
  if (!fb) {
    next.phase = 'hub';
    next.activeNodeId = null;
    next.activeScene = null;
    return next;
  }
  next.activeFeedback = null;
  if (fb.nextPhase === 'milestone') {
    const meta = EPISODE_META[next.semester];
    next.phase = 'scene';
    ensureV27State(next).phase = 'C';
    next.activeNodeId = next.semester === 2 ? 'hearing_cold_open' : `ms_sem${next.semester}`;
    if (next.semester === 2 && next.flags.includes('su_git_prepared')) {
      const h = ensureHearingState(next);
      if (!h.verifiedEvidence.includes('git_log')) h.verifiedEvidence.push('git_log');
    }
    captureNodeSnapshot(
      next,
      'milestone',
      meta ? `${meta.title} · 关键抉择` : `第${next.semester}学期关键节点`,
    );
    next.activeScene = rebuildSceneForState(next);
  } else if (fb.nextPhase === 'aftermath') {
    const v27 = ensureV27State(next);
    v27.phase = 'D';
    v27.aftermathPoints = v27.maxAftermathPoints;
    next.activeNodeId = null;
    next.activeScene = null;
    next.phase = 'hub';
    captureNodeSnapshot(
      next,
      'choice',
      `${SEMESTER_LABELS[next.semester] ?? `第${next.semester}学期`} · 善后与核查窗口`,
      '进入善后窗口',
    );
  } else {
    next.activeNodeId = null;
    next.activeScene = null;
    next.phase = 'hub';
  }
  return next;
}

export function handlePhoneMomentChoice(
  state: SagaState,
  momentId: string,
  optionId: string,
): { nextState: SagaState; hints: DirectionHint[]; replyPreview: string } {
  const next = cloneSagaState(state);
  const mom = next.phoneMoments.find((m) => m.id === momentId);
  if (!mom || mom.handled) return { nextState: state, hints: [], replyPreview: '' };
  const opt = mom.options.find((o) => o.id === optionId);
  if (!opt) return { nextState: state, hints: [], replyPreview: '' };
  mom.handled = true;
  const hints = applyEffectsMut(next, opt.effects);
  next.recentHints = hints;
  return { nextState: next, hints, replyPreview: opt.replyPreview };
}

export function handlePhoneMessageChoice(
  state: SagaState,
  msgId: string,
  optionId: string,
): { nextState: SagaState; hints: DirectionHint[]; replyText: string } {
  const next = cloneSagaState(state);
  const msg = next.phoneMessages.find((m) => m.id === msgId);
  if (!msg || msg.handled) return { nextState: state, hints: [], replyText: '' };
  const opt = msg.options.find((o) => o.id === optionId);
  if (!opt) return { nextState: state, hints: [], replyText: '' };
  msg.handled = true;
  const hints = applyEffectsMut(next, opt.effects);
  next.recentHints = hints;
  return { nextState: next, hints, replyText: opt.replyText };
}

export function setLifestyleTier(state: SagaState, tier: LifestyleTier): SagaState {
  const next = cloneSagaState(state);
  next.lifestyle = tier;
  return next;
}

export function rollbackToNode(
  state: SagaState,
  semester: number,
  kind: SnapshotNodeKind = 'semester',
): { nextState: SagaState; preservedChallengeSummary?: string } {
  const targetNodeId = snapshotNodeIdForKind(semester, kind);
  const snap =
    state.treeSnapshots.find((s) => s.nodeId === targetNodeId) ??
    state.treeSnapshots.find((s) => s.semester === semester && (s.kind ?? 'semester') === kind) ??
    (kind === 'choice'
      ? state.treeSnapshots.find((s) => s.nodeId === `sem_${semester}_ms` || (s.semester === semester && s.kind === 'milestone'))
      : undefined) ??
    state.treeSnapshots.find((s) => s.semester === semester);
  if (!snap) return { nextState: state };

  const restored = hydrateSagaState(snap.stateJson);
  if (!restored) return { nextState: state };

  // 非破坏性时间树：保留原人生、全部已解锁快照与听证平行对照历史！
  const preservedHearingBranches = ensureHearingState(state).branchHistory.map((b) => ({ ...b }));
  restored.treeSnapshots = state.treeSnapshots.map((s) => ({ ...s }));
  ensureHearingState(restored).branchHistory = preservedHearingBranches;
  restored.careerEndingId = null;
  restored.branchIndex = (state.branchIndex ?? 1) + 1;
  restored.activeFeedback = null;
  restored.endingId = null;
  restored.endingPartnerId = null;
  restored.carryover = null;

  if (kind === 'hearing_desk' || kind === 'hearing_fork' || kind === 'hearing_panel') {
    restored.phase = 'scene';
    restored.activeNodeId =
      kind === 'hearing_desk'
        ? 'hearing_s1_desk'
        : kind === 'hearing_fork'
          ? 'hearing_s2_fork'
          : 'hearing_s3_panel';
    const rh = ensureHearingState(restored);
    rh.currentVerdict = null;
    rh.pendingZeroValidEvals = null;
    restored.activeScene = rebuildSceneForState(restored);
    return {
      nextState: restored,
      preservedChallengeSummary: snap.challengeSummary,
    };
  }

  if (kind === 'milestone' || kind === 'choice') {
    restored.phase = 'scene';
    restored.activeNodeId = semester === 2 ? 'hearing_cold_open' : `ms_sem${semester}`;
    restored.activeScene = rebuildSceneForState(restored);
    return {
      nextState: restored,
      preservedChallengeSummary: kind === 'choice' ? snap.challengeSummary ?? '已保留当时现场结果' : undefined,
    };
  }
  restored.phase = 'hub';
  restored.activeNodeId = null;
  restored.activeScene = null;
  return { nextState: restored };
}

export function rollbackToSemester(state: SagaState, semester: number): SagaState {
  return rollbackToNode(state, semester, 'semester').nextState;
}

/**
 * 任意时刻精确回溯：支持从当前局时间树或历史存档中的任意快照节点（学期初/第X日/书桌/分岔口/复核席/关键现场/只改抉择）一键还原！
 */
export function rollbackToSnapshot(
  currentState: SagaState,
  snap: TreeNodeSnapshot,
  sourceSnapshots?: TreeNodeSnapshot[],
): { nextState: SagaState; preservedChallengeSummary?: string } {
  const restored = hydrateSagaState(snap.stateJson);
  if (!restored) return { nextState: currentState };

  const kind: SnapshotNodeKind = snap.kind ?? 'semester';
  const sameRun = !sourceSnapshots || restored.runId === currentState.runId;
  const snapshotsToKeep = sourceSnapshots ?? currentState.treeSnapshots;
  restored.treeSnapshots = snapshotsToKeep.map((s) => ({ ...s }));
  if (sameRun) {
    ensureHearingState(restored).branchHistory = ensureHearingState(currentState).branchHistory.map((b) => ({
      ...b,
    }));
    restored.branchIndex = (currentState.branchIndex ?? 1) + 1;
  } else {
    restored.branchIndex = (restored.branchIndex ?? 1) + 1;
  }

  restored.careerEndingId = null;
  restored.activeFeedback = null;
  restored.endingId = null;
  restored.endingPartnerId = null;
  restored.carryover = null;

  if (kind === 'hearing_desk' || kind === 'hearing_fork' || kind === 'hearing_panel') {
    restored.phase = 'scene';
    restored.activeNodeId =
      kind === 'hearing_desk'
        ? 'hearing_s1_desk'
        : kind === 'hearing_fork'
          ? 'hearing_s2_fork'
          : 'hearing_s3_panel';
    const rh = ensureHearingState(restored);
    rh.activeFocusIdx = 0;
    rh.responseStage = 'aftermath';
    rh.currentVerdict = null;
    rh.pendingZeroValidEvals = null;
    rh.draftSubmissions = createDefaultHearingRuntimeState(rh.sliceMode).draftSubmissions;
    if (kind === 'hearing_desk') {
      invalidateHearingSnapshotsMut(restored, ['hearing_fork', 'hearing_panel']);
      rh.verifiedEvidence = [];
      restored.flags = restored.flags.filter(
        (f) => f !== 'hs_ev_git_log' && f !== 'hs_ev_keycard' && f !== 'hs_ev_draft',
      );
    } else if (kind === 'hearing_fork') {
      invalidateHearingSnapshotsMut(restored, ['hearing_panel']);
    }
    restored.activeScene = rebuildSceneForState(restored);
    return { nextState: restored, preservedChallengeSummary: snap.challengeSummary };
  }

  if (kind === 'milestone' || kind === 'choice') {
    restored.phase = 'scene';
    restored.activeNodeId = snap.semester === 2 ? 'hearing_cold_open' : `ms_sem${snap.semester}`;
    restored.activeScene = rebuildSceneForState(restored);
    return {
      nextState: restored,
      preservedChallengeSummary: kind === 'choice' ? snap.challengeSummary ?? '已保留当时现场结果' : undefined,
    };
  }

  restored.phase = 'hub';
  restored.activeNodeId = null;
  restored.activeScene = null;
  return { nextState: restored };
}

/**
 * 构建可持久化的多档存档槽位（同时收录当前最新进度与最多 30 个历史时刻快照，避免 JSON 嵌套膨胀）
 */
export function buildSavedArchiveSlot(state: SagaState, fallbackSceneKey?: string): SavedArchiveSlot {
  const pure = toPureSerializableSagaState(state);
  const compactLatest: SagaState = {
    ...pure,
    treeSnapshots: [],
  };
  const lastSnap = state.treeSnapshots[state.treeSnapshots.length - 1];
  const lastChr = state.chronicle && state.chronicle.length > 0 ? state.chronicle[state.chronicle.length - 1] : null;
  const endDef = state.endingId ? ENDINGS_MAP[state.endingId] : null;
  const semLabel = SEMESTER_LABELS[state.semester] ?? `第${state.semester}学期`;
  const latestHighlight = endDef
    ? `已达成结局「${endDef.title}」`
    : lastChr
      ? `${lastChr.location} · ${lastChr.title}`
      : lastSnap?.highlight ?? `${semLabel} · 第 ${state.turnInSemester} 日`;

  return {
    runId: state.runId || `run_${Date.now()}`,
    playerName: state.playerName || '林晨',
    updatedAt: new Date().toISOString(),
    semester: state.semester,
    semesterLabel: endDef ? '毕业终章' : semLabel,
    turnInSemester: state.turnInSemester,
    endingId: state.endingId ?? null,
    endingTitle: endDef?.title,
    latestHighlight,
    latestSceneKey:
      lastChr?.sceneKey ??
      state.activeFeedback?.sceneKey ??
      lastSnap?.sceneKey ??
      fallbackSceneKey ??
      defaultSceneKeyForSemester(state.semester, 'semester'),
    latestStateJson: JSON.stringify(compactLatest),
    checkpoints: state.treeSnapshots.slice(-30).map((s) => ({ ...s })),
  };
}

/** 从历史存档槽位恢复其最新进度，并完整还原该档的全部时间树快照 */
export function restoreArchiveLatest(slot: SavedArchiveSlot): SagaState | null {
  const restored = hydrateSagaState(slot.latestStateJson);
  if (!restored) return null;
  restored.runId = slot.runId;
  restored.treeSnapshots = (slot.checkpoints ?? []).map((s) => ({ ...s }));
  return restored;
}

export function buildGraduationCarryover(state: SagaState, endingId: EndingId): GraduationCarryover {
  const bonds: Record<
    string,
    { affinity: number; trust: number; keepsakes: string[]; windowStatus: 'pending' | 'saved' | 'missed' }
  > = {};
  for (const c of CHARACTER_REGISTRY) {
    const cs = state.characters[c.id];
    bonds[c.id] = {
      affinity: cs.affinity,
      trust: cs.trust,
      keepsakes: [...cs.keepsakes],
      windowStatus: cs.windowStatus,
    };
  }
  const careerId = state.careerEndingId ?? resolveCareerEnding(state);
  return {
    sagaVersion: state.sagaVersion,
    fromChapter: 'university',
    nextChapter: 'career',
    playerName: state.playerName,
    graduatedAt: new Date().toISOString(),
    endingId,
    endingTitle: ENDINGS_MAP[endingId].title,
    careerEndingId: careerId,
    careerTitle: CAREER_ENDINGS_MAP[careerId].title,
    finalStats: { ...state.stats },
    partnerId: state.endingPartnerId,
    characterBonds: bonds,
    flags: [...state.flags],
    readyForCareerArc: true,
  };
}

export function getHeroineEpilogues(state: SagaState): HeroineEpilogueCard[] {
  return computeHeroineEpilogues(state);
}

export function getHeroineCauseReport(state: SagaState, charId: CharacterId): HeroineCauseReport {
  return explainHeroineCause(state, charId);
}

export function buildCompletedTimeline(
  state: SagaState,
  existingCount: number,
): CompletedTimeline | null {
  if (!state.endingId) return null;
  const endDef = ENDINGS_MAP[state.endingId];
  const careerId = state.careerEndingId ?? resolveCareerEnding(state);
  const careerDef = CAREER_ENDINGS_MAP[careerId];
  const partnerId = state.endingPartnerId ?? resolvePartnerAtGraduation(state);
  const partnerName = partnerId
    ? getCharacterDef(partnerId).name
    : state.flags.includes('solo_vow_active')
      ? '清醒独行'
      : '满堂挚友';
  const epilogues = computeHeroineEpilogues(state);
  return {
    id: `tl_${Date.now()}_${existingCount + 1}`,
    branchLabel: existingCount === 0 ? '原人生' : `支线 #${existingCount + 1}`,
    completedAt: new Date().toISOString(),
    playerName: state.playerName,
    endingId: state.endingId,
    endingTitle: endDef.title,
    endingTier: endDef.tier,
    careerEndingId: careerId,
    careerTitle: careerDef.title,
    partnerId,
    partnerName,
    heroineSummary: epilogues.map((e) => ({
      charId: e.charId,
      name: e.name,
      badge: e.badge,
      headline: e.headline,
      outcome: e.outcome,
    })),
  };
}

export function getAvailableChatForHeroine(
  state: SagaState,
  charId: CharacterId,
): { chat: HangoutChatDef | null; completedCount: number; totalCount: number } {
  const pack = getHangoutPack(charId);
  const cs = state.characters[charId];
  const stageLevel = !cs ? 0 : cs.affinity >= 58 ? 2 : cs.affinity >= 32 ? 1 : 0;
  const completedCount = pack.chats.filter((c) => state.flags.includes(`chat_${c.id}`)).length;
  const nextChat =
    pack.chats.find((c) => !state.flags.includes(`chat_${c.id}`) && c.minStage <= stageLevel) ??
    pack.chats.find((c) => !state.flags.includes(`chat_${c.id}`)) ??
    null;
  return { chat: nextChat, completedCount, totalCount: pack.chats.length };
}

export function hasChattedWithHeroineThisSemester(state: SagaState, charId: CharacterId): boolean {
  return state.flags.includes(`sem_chat_${state.semester}_${charId}`);
}

export function hasGiftedHeroineThisSemester(state: SagaState, charId: CharacterId): boolean {
  return state.flags.includes(`sem_gift_${state.semester}_${charId}`);
}

export function executeHeroineHangoutChat(
  state: SagaState,
  charId: CharacterId,
  chatId: string,
  choiceId: string,
): {
  nextState: SagaState;
  hints: DirectionHint[];
  reply: string;
  happy: boolean;
  blockedReason?: string;
} {
  const cs = state.characters[charId];
  // 错过不可逆时间窗的女生，聊天克制礼貌且无法再涨突破上限的好感！
  if (cs && (cs.windowStatus === 'missed' || cs.alienated)) {
    const next = cloneSagaState(state);
    const semFlag = `sem_chat_${next.semester}_${charId}`;
    if (!next.flags.includes(semFlag)) next.flags.push(semFlag);
    return {
      nextState: next,
      hints: [
        {
          id: `h_locked_${charId}`,
          label: cs.alienated ? `${getCharacterDef(charId).name} 已拉黑疏离` : `${getCharacterDef(charId).name} 已错窗（仅限普通校友）`,
          dir: 'down',
          category: 'window',
        },
      ],
      reply: cs.alienated
        ? '她淡淡扫了你一眼，没有接话，转身走进了人流里。'
        : `“最近各忙各的挺好的，${next.playerName}你也多注意休息呀。”她笑得很客气，却把距离留得清清楚楚。`,
      happy: false,
    };
  }

  const pack = getHangoutPack(charId);
  const chat = pack.chats.find((c) => c.id === chatId);
  const opt = chat?.choices.find((o) => o.id === choiceId);
  if (!chat || !opt) {
    return { nextState: state, hints: [], reply: '她笑着点了点头。', happy: false };
  }

  if (typeof opt.wealthDelta === 'number' && opt.wealthDelta < 0) {
    const need = Math.abs(opt.wealthDelta) + 2;
    if (state.stats.wealth < need) {
      return {
        nextState: state,
        hints: [],
        reply: '',
        happy: false,
        blockedReason: '手头生活费不太够，换个回应吧。',
      };
    }
  }

  const next = cloneSagaState(state);
  const semFlag = `sem_chat_${next.semester}_${charId}`;
  const chatFlag = `chat_${chat.id}`;
  if (!next.flags.includes(semFlag)) next.flags.push(semFlag);
  if (!next.flags.includes(chatFlag)) next.flags.push(chatFlag);

  const isNegative = opt.affinity < 0;
  const statsDelta: Partial<Record<StatKey, number>> = {};
  if (!isNegative && opt.stat) {
    statsDelta[opt.stat] = (statsDelta[opt.stat] ?? 0) + 3;
  }
  if (typeof opt.wealthDelta === 'number' && opt.wealthDelta !== 0) {
    statsDelta.wealth = (statsDelta.wealth ?? 0) + opt.wealthDelta;
  }
  if (typeof opt.energyDelta === 'number' && opt.energyDelta !== 0) {
    statsDelta.energy = (statsDelta.energy ?? 0) + opt.energyDelta;
  }

  const hints = applyEffectsMut(next, {
    affinity: { [charId]: opt.affinity },
    trust: { [charId]: opt.trust },
    stats: Object.keys(statsDelta).length > 0 ? statsDelta : undefined,
    addMemory: {
      charId,
      text: isNegative
        ? `【日常小聚】${chat.title}：话没说到点子上，气氛一下子冷了下来。`
        : `【日常小聚】${chat.title}：你和她聊得很投机。`,
    },
  });
  next.recentHints = hints;
  return {
    nextState: next,
    hints,
    reply: opt.reply,
    happy: opt.happy,
  };
}

export type GiftTierStatus = 'locked_missed' | 'locked_low' | 'casual' | 'favorite';

export function getHeroineGiftTier(
  state: SagaState,
  charId: CharacterId,
): { tier: GiftTierStatus; giftName: string; buttonLabel: string; hintText: string } {
  const pack = getHangoutPack(charId);
  const cs = state.characters[charId];
  if (!cs || cs.windowStatus === 'missed' || cs.alienated) {
    return {
      tier: 'locked_missed',
      giftName: pack.casualGift.name,
      buttonLabel: '赠礼',
      hintText: '她礼貌地把小礼推了回来：“太客气啦，不用破费。”',
    };
  }
  if (cs.affinity < 32) {
    return {
      tier: 'locked_low',
      giftName: pack.casualGift.name,
      buttonLabel: '赠礼',
      hintText: '暂未解锁',
    };
  }
  if (cs.affinity < 58) {
    return {
      tier: 'casual',
      giftName: pack.casualGift.name,
      buttonLabel: `赠礼 · ${pack.casualGift.name}`,
      hintText: pack.casualGift.desc,
    };
  }
  return {
    tier: 'favorite',
    giftName: pack.favoriteGift.name,
    buttonLabel: `赠礼 · ${pack.favoriteGift.name}`,
    hintText: pack.favoriteGift.desc,
  };
}

export function giveHeroineFavoriteGift(
  state: SagaState,
  charId: CharacterId,
): { nextState: SagaState; hints: DirectionHint[]; reaction: string; giftName: string; ok: boolean } {
  const pack = getHangoutPack(charId);
  const tierInfo = getHeroineGiftTier(state, charId);
  if (tierInfo.tier === 'locked_missed' || tierInfo.tier === 'locked_low') {
    return {
      nextState: state,
      hints: [],
      giftName: tierInfo.giftName,
      reaction: tierInfo.hintText,
      ok: false,
    };
  }
  if (hasGiftedHeroineThisSemester(state, charId)) {
    return {
      nextState: state,
      hints: [],
      giftName: tierInfo.giftName,
      reaction: '这学期已经送过一次礼物了，留点新鲜感给下次见面吧。',
      ok: false,
    };
  }
  const minWealth = tierInfo.tier === 'favorite' ? 22 : 12;
  if (state.stats.wealth < minWealth) {
    return {
      nextState: state,
      hints: [],
      giftName: tierInfo.giftName,
      reaction: '手头生活费不太够买这份心意，先攒点底气吧。',
      ok: false,
    };
  }
  const next = cloneSagaState(state);
  next.flags.push(`sem_gift_${next.semester}_${charId}`);
  const isFavorite = tierInfo.tier === 'favorite';
  const hints = applyEffectsMut(next, {
    stats: isFavorite ? { wealth: -9, charm: 3 } : { wealth: -4, charm: 1 },
    affinity: { [charId]: isFavorite ? 10 : 5 },
    trust: { [charId]: isFavorite ? 8 : 4 },
    addMemory: {
      charId,
      text: isFavorite
        ? `【专属心意】你送了她最珍惜的${pack.favoriteGift.name}，她眼底亮了很久。`
        : `【日常小礼】你顺手带了份${pack.casualGift.name}，两人的距离自然近了一步。`,
    },
  });
  next.recentHints = hints;
  return {
    nextState: next,
    hints,
    giftName: tierInfo.giftName,
    reaction: isFavorite ? pack.giftReaction : pack.casualGiftReaction,
    ok: true,
  };
}

export function applyStageChallengeResult(
  state: SagaState,
  challengeId: string,
  outcome: 'perfect' | 'partial' | 'fail',
  targetCharId?: CharacterId,
): { nextState: SagaState; hints: DirectionHint[] } {
  const next = cloneSagaState(state);
  // 清除该现场挑战旧结果再写入本次结果，便于“从现场重玩”时干净覆盖
  next.flags = next.flags.filter(
    (f) => f !== `ch_perfect_${challengeId}` && f !== `ch_partial_${challengeId}` && f !== `ch_fail_${challengeId}`,
  );
  const flag = `ch_${outcome}_${challengeId}`;
  next.flags.push(flag);

  let effects: EffectDelta;
  let summaryLabel: string;
  if (outcome === 'perfect') {
    summaryLabel = '现场完美应对';
    effects = {
      stats: { career: 5, academic: 4, charm: 3 },
      ...(targetCharId ? { affinity: { [targetCharId]: 6 }, trust: { [targetCharId]: 8 } } : {}),
    };
  } else if (outcome === 'partial') {
    summaryLabel = '险胜过关';
    effects = {
      stats: { career: 2, energy: -4 },
      ...(targetCharId ? { trust: { [targetCharId]: 2 } } : {}),
    };
  } else {
    summaryLabel = '现场受挫（另辟蹊径）';
    effects = {
      stats: { energy: -8, network: -3 },
      ...(targetCharId ? { affinity: { [targetCharId]: -5 }, trust: { [targetCharId]: -6 } } : {}),
    };
  }
  const hints = applyEffectsMut(next, effects);
  next.recentHints = hints;

  // 保存「只改抉择」快照：回溯至此可直接保留当时 3/3 或受挫的现场结果！
  const meta = EPISODE_META[next.semester];
  captureNodeSnapshot(
    next,
    'choice',
    meta ? `${meta.title} · 已完成现场（${summaryLabel}）` : `第${next.semester}学期抉择点`,
    summaryLabel,
  );
  if (next.phase === 'scene') {
    next.activeScene = rebuildSceneForState(next);
  }
  return { nextState: next, hints };
}

export function getConfidanteFriends(
  state: SagaState,
  excludePartnerId?: CharacterId | null,
): { charId: CharacterId; name: string; stageLabel: string; note: string }[] {
  const list: { charId: CharacterId; name: string; stageLabel: string; note: string }[] = [];
  const skipId = excludePartnerId !== undefined ? excludePartnerId : state.endingPartnerId;
  for (const def of CHARACTER_REGISTRY) {
    if (def.id === skipId) continue;
    const cs = state.characters[def.id];
    if (cs && cs.unlocked && !cs.alienated && cs.windowStatus !== 'missed' && cs.affinity >= 50) {
      const pack = getHangoutPack(def.id);
      list.push({
        charId: def.id,
        name: def.name,
        stageLabel: cs.windowStatus === 'saved' ? '生死知己' : '华清挚友',
        note: pack.confidanteEndingNote,
      });
    }
  }
  return list;
}

function invalidateHearingSnapshotsMut(state: SagaState, kinds: SnapshotNodeKind[]): void {
  state.treeSnapshots = state.treeSnapshots.filter(
    (s) => !(s.semester === state.semester && s.kind && kinds.includes(s.kind)),
  );
}

/**
 * 启动「大一听证 · 3~5 分钟可玩样段」：
 * 与信息流卡面钩子“队友抢先交了她的署名。明早九点的复核会，和你答应过的老街拍摄撞在了一起。”严丝合缝衔接！
 */
export function startHearingSlice(playerName = '林晨'): SagaState {
  const base = createInitialSagaState(playerName.trim().slice(0, 8) || '林晨');
  base.semester = 2;
  base.turnInSemester = 3;
  base.maxTurnsThisSemester = 3;
  base.stats = {
    academic: 54,
    career: 34,
    charm: 46,
    wealth: 36,
    network: 34,
    energy: 82,
  };
  base.initialStatsSnapshot = { ...base.stats };
  base.characters.su.unlocked = true;
  base.characters.su.affinity = 36;
  base.characters.su.trust = 34;
  base.characters.lin.unlocked = true;
  base.characters.lin.affinity = 32;
  base.characters.lin.trust = 30;
  base.characters.lin.promisedSemester = 2;
  base.characters.gu.unlocked = true;

  base.hearing = createDefaultHearingRuntimeState(true);
  base.phase = 'scene';
  base.activeNodeId = 'hearing_cold_open';

  captureSemesterSnapshot(base, '大一下 · 复核会与老街拍摄撞期前夜');

  // 预先固化一份干净的周五夜书桌基准快照，方便随时回到书桌重选核验材料
  const deskSeed = toPureSerializableSagaState(base);
  deskSeed.activeNodeId = 'hearing_s1_desk';
  captureNodeSnapshot(deskSeed, 'hearing_desk', '周五夜 22:10 · 自习桌核验三份材料');
  base.treeSnapshots = deskSeed.treeSnapshots;

  base.activeScene = rebuildSceneForState(base);
  return base;
}

/**
 * 周五夜在书桌核验单份原始材料：
 * 严格遵循 V3.2 零预填铁律——只登记 verifiedEvidence，绝不自动预填复核席的材料或说明口径！
 */
export function verifyHearingDeskEvidence(
  state: SagaState,
  evidenceId: HearingEvidenceId,
): { nextState: SagaState; hints: DirectionHint[]; firstTime: boolean } {
  const next = cloneSagaState(state);
  const h = ensureHearingState(next);
  const firstTime = !h.verifiedEvidence.includes(evidenceId);
  let hints: DirectionHint[] = [];

  if (firstTime) {
    h.verifiedEvidence.push(evidenceId);
    const compatFlag =
      evidenceId === 'git_log'
        ? 'hs_ev_git_log'
        : evidenceId === 'lab_keycard'
          ? 'hs_ev_keycard'
          : 'hs_ev_draft';
    if (!next.flags.includes(compatFlag)) next.flags.push(compatFlag);

    const doc = HEARING_EVIDENCE_DOCS[evidenceId];
    hints = [
      {
        id: `hv_${evidenceId}`,
        label: `已核验 · ${doc.shortTitle}`,
        dir: 'up',
        category: 'stat',
      },
    ];
    next.recentHints = hints;
  }

  next.activeScene = next.phase === 'scene' ? rebuildSceneForState(next) : null;
  return { nextState: next, hints, firstTime };
}

/**
 * 持久化复核席当前查看的轮次索引（0..2），确保退后台切回不重置页签
 */
export function setHearingActiveFocusIdx(state: SagaState, idx: number): SagaState {
  const next = cloneSagaState(state);
  const h = ensureHearingState(next);
  h.activeFocusIdx = Math.max(0, Math.min(2, idx));
  next.activeScene = next.phase === 'scene' ? rebuildSceneForState(next) : null;
  return next;
}

/**
 * 切换两拍余波阶段：'aftermath'（全屏实景看苏晚晴回应） ↔ 'compare'（三项独立结算、差异高亮与回溯）
 */
export function setHearingResponseStage(
  state: SagaState,
  stage: 'aftermath' | 'compare',
): SagaState {
  const next = cloneSagaState(state);
  const h = ensureHearingState(next);
  h.responseStage = stage;
  next.activeScene = next.phase === 'scene' ? rebuildSceneForState(next) : null;
  return next;
}

/**
 * 更新复核席某轮焦点的「呈交材料 / 说明口径」配对草稿（实时纯数据落盘，未核验材料禁止呈交）
 */
export function updateHearingDraftSubmission(
  state: SagaState,
  focusId: HearingFocusId,
  patch: Partial<{
    evidenceId: HearingEvidenceId | 'oral_only' | null;
    purposeId: HearingPurposeId | null;
  }>,
): SagaState {
  const next = cloneSagaState(state);
  const h = ensureHearingState(next);
  const cur = h.draftSubmissions[focusId];
  let nextEv = patch.evidenceId !== undefined ? patch.evidenceId : cur.evidenceId;
  if (nextEv !== null && nextEv !== 'oral_only' && !h.verifiedEvidence.includes(nextEv)) {
    nextEv = 'oral_only';
  }
  h.draftSubmissions[focusId] = {
    evidenceId: nextEv,
    purposeId: patch.purposeId !== undefined ? patch.purposeId : cur.purposeId,
  };
  next.activeScene = next.phase === 'scene' ? rebuildSceneForState(next) : null;
  return next;
}

/**
 * 提交复核席三轮配对并进入裁决：
 * - 硬校验：三轮均必须显式选择「呈交材料」与「说明口径」，否则拒绝提交原样返回！
 * - 0 份有效支撑：进入 hearing_s4_zero_review（72h 复核抉择，署名绝不自动赢）
 * - >=1 份有效支撑：按「署名争议是否当场说清」三项独立结算，进入两拍余波第一拍
 */
export function submitHearingPanel(state: SagaState): SagaState {
  const next = cloneSagaState(state);
  const h = ensureHearingState(next);
  if (!isHearingPanelComplete(h)) {
    return state;
  }
  const hasLinPromise = h.sliceMode || next.characters.lin?.promisedSemester === 2;
  const submissions: HearingSubmission[] = HEARING_FOCUSES.map((f) => {
    const entry = h.draftSubmissions[f.id];
    const safeEv =
      entry.evidenceId &&
      entry.evidenceId !== 'oral_only' &&
      h.verifiedEvidence.includes(entry.evidenceId)
        ? entry.evidenceId
        : 'oral_only';
    return {
      focusId: f.id,
      evidenceId: safeEv,
      purposeId: entry.purposeId!,
    };
  });

  const result = adjudicateHearingPanel(h.verifiedEvidence, submissions, hasLinPromise);
  if (result.needsZeroValidReviewChoice) {
    h.pendingZeroValidEvals = result.focusEvals;
    h.currentVerdict = null;
    next.activeNodeId = 'hearing_s4_zero_review';
    next.phase = 'scene';
    next.activeScene = rebuildSceneForState(next);
    return next;
  }

  if ('verdict' in result) {
    finalizeHearingVerdictOnStateMut(next, result.verdict);
  }
  return next;
}

/**
 * 样段内一键非破坏性回溯（原结果永久保留在 branchHistory 中，且严格执行下游快照级联清理防串证物！）：
 * - 'desk'：回到周五夜书桌 → 清理旧的 hearing_fork 与 hearing_panel 下游快照，清空已核验证物与配对草稿
 * - 'fork'：回到周六清晨分岔口 → 清理旧的 hearing_panel 快照，保留本分支已核验证物并重置零预填草稿
 * - 'panel'：仅当当前分支存在有效 hearing_panel 快照时回到复核席重配（绝不复活上一轮已失效分支的旧证物）
 */
export function rollbackHearingSlice(
  state: SagaState,
  target: 'desk' | 'fork' | 'panel',
): SagaState {
  const kind: SnapshotNodeKind =
    target === 'desk' ? 'hearing_desk' : target === 'fork' ? 'hearing_fork' : 'hearing_panel';
  const hasSnap = state.treeSnapshots.some((s) => s.kind === kind && s.semester === state.semester);

  if (hasSnap) {
    const { nextState } = rollbackToNode(state, state.semester, kind);
    const h = ensureHearingState(nextState);
    h.activeFocusIdx = 0;
    h.responseStage = 'aftermath';
    h.currentVerdict = null;
    h.pendingZeroValidEvals = null;
    h.draftSubmissions = createDefaultHearingRuntimeState(h.sliceMode).draftSubmissions;

    if (target === 'desk') {
      // 上游回溯级联清理下游快照：杜绝后续分支串读旧分岔口或旧复核席证物！
      invalidateHearingSnapshotsMut(nextState, ['hearing_fork', 'hearing_panel']);
      h.verifiedEvidence = [];
      nextState.flags = nextState.flags.filter(
        (f) => f !== 'hs_ev_git_log' && f !== 'hs_ev_keycard' && f !== 'hs_ev_draft',
      );
    } else if (target === 'fork') {
      invalidateHearingSnapshotsMut(nextState, ['hearing_panel']);
    }

    nextState.activeScene = rebuildSceneForState(nextState);
    return nextState;
  }

  // 若当前分支未进过复核席（例如 4A/4B 缺席），绝不复活旧分支面板，安全回落到分岔口
  if (target === 'panel') {
    return rollbackHearingSlice(state, 'fork');
  }
  const fallback = startHearingSlice(state.playerName);
  ensureHearingState(fallback).branchHistory = ensureHearingState(state).branchHistory.map((b) => ({
    ...b,
  }));
  fallback.branchIndex = (state.branchIndex ?? 1) + 1;
  fallback.activeNodeId = target === 'fork' ? 'hearing_s2_fork' : 'hearing_s1_desk';
  fallback.activeScene = rebuildSceneForState(fallback);
  return fallback;
}

/**
 * 从复核样段结算页（hearing_s5_su_response）带着当前分支的真实结果继续推入大二上学期
 */
export function continueFromHearingSliceToNextSemester(state: SagaState): SagaState {
  const next = cloneSagaState(state);
  advanceToNextSemesterMut(next);
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'hub';
  return next;
}

/** 创建空的标题主页全局角色档案（跨存档永久收录） */
export function createEmptyCharacterArchive(): GlobalCharacterArchive {
  const res = {} as GlobalCharacterArchive;
  for (const def of CHARACTER_REGISTRY) {
    res[def.id] = {
      id: def.id,
      unlocked: false,
      secretRevealed: false,
      maxAffinity: 0,
      keepsakes: [],
      keepsakeNotes: {},
      bestStageLabel: '尚未相遇',
      everSaved: false,
      everPartner: false,
    };
  }
  return res;
}

/** 将单份存档状态合并进全局角色档案（仅向上累加；无实际变更时原样返回 base 引用，零重绘零落盘） */
export function mergeStateIntoCharacterArchive(
  base: GlobalCharacterArchive,
  state: SagaState | null | undefined,
): GlobalCharacterArchive {
  if (!state || !state.characters || state.phase === 'setup') return base;
  let anyChanged = false;
  let next: GlobalCharacterArchive | null = null;

  for (const def of CHARACTER_REGISTRY) {
    const prev = base[def.id];
    const cs = state.characters[def.id];
    if (!prev) {
      if (!next) next = { ...base };
      const empty = createEmptyCharacterArchive()[def.id];
      next[def.id] = empty;
      anyChanged = true;
    }
    const baseEntry: GlobalCharacterArchiveEntry = (next ? next[def.id] : prev) ?? createEmptyCharacterArchive()[def.id];
    if (!cs || !cs.unlocked) continue;

    let entryChanged = false;
    const unlocked = true;
    if (!baseEntry.unlocked) entryChanged = true;

    const secretHit =
      cs.windowStatus !== 'pending' ||
      cs.affinity >= 45 ||
      (def.id === 'su' && Boolean(state.flags?.includes('su_secret_seen')));
    const secretRevealed = baseEntry.secretRevealed || secretHit;
    if (secretRevealed !== baseEntry.secretRevealed) entryChanged = true;

    const everSaved = baseEntry.everSaved || cs.windowStatus === 'saved';
    if (everSaved !== baseEntry.everSaved) entryChanged = true;

    const everPartner =
      baseEntry.everPartner ||
      state.committedPartnerId === def.id ||
      state.endingPartnerId === def.id;
    if (everPartner !== baseEntry.everPartner) entryChanged = true;

    let maxAffinity = baseEntry.maxAffinity;
    let bestStageLabel = baseEntry.bestStageLabel;
    if (cs.affinity > maxAffinity) {
      maxAffinity = cs.affinity;
      bestStageLabel = everPartner ? '唯一挚爱' : getRelationStage(cs).label;
      entryChanged = true;
    } else if (everPartner && bestStageLabel !== '唯一挚爱') {
      bestStageLabel = '唯一挚爱';
      entryChanged = true;
    } else if (cs.affinity === maxAffinity && !baseEntry.unlocked) {
      bestStageLabel = everPartner ? '唯一挚爱' : getRelationStage(cs).label;
      entryChanged = true;
    }

    let keepsakes = baseEntry.keepsakes;
    let keepsakeNotes = baseEntry.keepsakeNotes;
    for (const kId of cs.keepsakes ?? []) {
      if (!keepsakes.includes(kId)) {
        if (keepsakes === baseEntry.keepsakes) keepsakes = keepsakes.slice();
        keepsakes.push(kId);
        entryChanged = true;
      }
      if (cs.keepsakeNotes?.[kId] && !keepsakeNotes[kId]) {
        if (keepsakeNotes === baseEntry.keepsakeNotes) keepsakeNotes = { ...keepsakeNotes };
        keepsakeNotes[kId] = cs.keepsakeNotes[kId];
        entryChanged = true;
      }
    }

    if (entryChanged) {
      anyChanged = true;
      if (!next) next = { ...base };
      next[def.id] = {
        ...baseEntry,
        unlocked,
        secretRevealed,
        everSaved,
        everPartner,
        maxAffinity,
        bestStageLabel,
        keepsakes,
        keepsakeNotes,
      };
    }
  }

  return anyChanged && next ? next : base;
}

/** 从历史存档槽位、当前最新存档与既有图鉴中汇总出完整全局角色档案 */
export function buildGlobalCharacterArchiveFromSlots(
  stored: Partial<GlobalCharacterArchive> | null | undefined,
  slots: SavedArchiveSlot[],
  latestRun: SagaState | null,
): GlobalCharacterArchive {
  let acc = createEmptyCharacterArchive();
  if (stored) {
    for (const def of CHARACTER_REGISTRY) {
      const s = stored[def.id];
      if (s) {
        acc[def.id] = {
          ...acc[def.id],
          ...s,
          keepsakes: Array.isArray(s.keepsakes) ? [...s.keepsakes] : [],
          keepsakeNotes: s.keepsakeNotes ? { ...s.keepsakeNotes } : {},
        };
      }
    }
  }
  if (latestRun) {
    acc = mergeStateIntoCharacterArchive(acc, latestRun);
  }
  for (const slot of slots) {
    try {
      const parsed = JSON.parse(slot.latestStateJson) as SagaState;
      acc = mergeStateIntoCharacterArchive(acc, parsed);
    } catch {
      // ignore corrupted slot
    }
  }
  return acc;
}

// ============================================================================
// v27.1 权威闭环引擎接口（Phase D 善后 / Phase B 调档 / EP.04 48h 调度器 /
// S7 联合核查听证会 / EP.08 五阶段毕业 / 单次事务幂等提交）
// ============================================================================

/** 大一下完整周目复核会余波后，进入 S2 Phase D（2 点善后点：可补拍向林致歉 + 合法取 L2_IP_AUDIT） */
export function enterS2PhaseDAfterHearing(state: SagaState): SagaState {
  const next = cloneSagaState(state);
  recordS2HearingPostEffects(next);
  const v27 = ensureV27State(next);
  v27.phase = 'D';
  v27.aftermathPoints = v27.maxAftermathPoints;
  syncLegacyCharactersFromV27(v27, next.characters);
  syncVerifiedL3AndCosigners(v27);
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'hub';
  captureNodeSnapshot(next, 'choice', '大一下 · 复核会后善后与调档窗口', '进入 S2 善后窗口');
  return next;
}

/** 执行一项 Phase D 善后行动（防重复提交、真实消耗善后点/精力/资金） */
export function performPhaseDAction(
  state: SagaState,
  actionId: string,
  explicitTxId?: string,
): { nextState: SagaState; message: string; ok: boolean } {
  const res = executePhaseDAftermathAction(state, actionId, explicitTxId);
  if (!res.ok) return res;
  const next = cloneSagaState(res.nextState);
  next.historyLog.unshift(`【${SEMESTER_LABELS[next.semester]} · 善后】${res.message}`);
  if (next.historyLog.length > 28) next.historyLog.length = 28;
  return { nextState: next, message: res.message, ok: true };
}

/** 在 S5–S7 Phase B 自由日程中执行合规公开调档（真实消耗 1 个日程回合 + 精力/资金） */
export function performPhaseBEvidenceAction(
  state: SagaState,
  l2Id: string,
  explicitTxId?: string,
): { nextState: SagaState; message: string; ok: boolean } {
  const res = executePhaseBEvidenceAction(state, l2Id, explicitTxId);
  if (!res.ok) return { nextState: state, message: res.message, ok: false };
  const next = cloneSagaState(res.nextState);
  next.historyLog.unshift(`【${SEMESTER_LABELS[next.semester]} · 调档】${res.message}`);
  if (next.historyLog.length > 28) next.historyLog.length = 28;
  if (res.shouldEnterMilestone) {
    const meta = EPISODE_META[next.semester];
    next.phase = 'scene';
    ensureV27State(next).phase = 'C';
    next.activeNodeId = next.semester === 2 ? 'hearing_cold_open' : `ms_sem${next.semester}`;
    captureNodeSnapshot(
      next,
      'milestone',
      meta ? `${meta.title} · 关键抉择` : `第${next.semester}学期关键节点`,
    );
    next.activeScene = rebuildSceneForState(next);
  }
  return { nextState: next, message: res.message, ok: true };
}

/** 结束本学期 Phase D，执行 Phase E（挂科/奖学金/生活费/住院校验）并跨入下一学期 */
export function finishPhaseDAndAdvanceSemester(state: SagaState): {
  nextState: SagaState;
  semesterAlert?: string;
} {
  const next = cloneSagaState(state);
  const v27 = ensureV27State(next);
  v27.phase = 'E';
  const semesterAlert = advanceToNextSemesterMut(next);
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'hub';
  return { nextState: next, semesterAlert };
}

/** 获取 EP.04 48h 调度器的上下文配置（游戏 UI 与 DFS 求解器严格共用同一套外援门禁！） */
export function buildSchedule48Context(state: SagaState): Schedule48ContextConfig {
  const v27 = ensureV27State(state);
  const avail = getHelperAvailability48(v27);
  const linRel = v27.relations.lin;
  const linRepaired =
    linRel.quality === 'REPAIRED' ||
    (linRel.quality === 'HARMONIOUS' && linRel.role !== 'STRANGER');
  const guRel = v27.relations.gu;
  return {
    hasSu: avail.hasSu,
    hasJiang: avail.hasJiang,
    hasZhou: avail.hasZhou,
    linRepaired,
    canInvTrace: v27.ep4GuNoAlert,
    guNotEstranged: guRel.role !== 'ESTRANGED',
  };
}

/** 启动 EP.04 48 小时连续时间轴调度器（含顾知微反向诱饵选择：guSynced=true 先对表不惊动买家；false 冲动公屏曝光将丢直接 L2_BANK_TRACE） */
export function startEp4Scheduler48(state: SagaState, guSyncedBeforeG1 = true): SagaState {
  const next = cloneSagaState(state);
  const v27 = ensureV27State(next);
  v27.phase = 'C';
  v27.ep4GuNoAlert = guSyncedBeforeG1;
  recordL1Anomaly(v27, 'L1_FIN_8842', 4, 'EP.04 商赛与老街危机');
  v27.schedule48 = createInitialSchedule48State({
    startEnergy: next.stats.energy,
    startWealth: next.stats.wealth,
    guSyncedBeforeG1,
  });
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'hub';
  return next;
}

/** 在 EP.04 48 小时连续时间轴调度器中推进一步任务 */
export function stepEp4Scheduler48(
  state: SagaState,
  taskId: Schedule48TaskId,
): { nextState: SagaState; ok: boolean; error?: string } {
  const v27Cur = ensureV27State(state);
  if (!v27Cur.schedule48 || v27Cur.schedule48.completed) {
    return { nextState: state, ok: false, error: '当前未处于 48 小时调度中。' };
  }
  const cfg = buildSchedule48Context(state);
  const avail = getAvailableSchedule48Actions(v27Cur.schedule48, cfg);
  const act = avail.find((a) => a.taskId === taskId);
  if (!act) {
    return { nextState: state, ok: false, error: `当前时刻无法执行任务 ${taskId}（前置未满足、超时或资金不足）。` };
  }
  const nextSched = applySchedule48Action(v27Cur.schedule48, act);
  const next = cloneSagaState(state);
  ensureV27State(next).schedule48 = nextSched;
  return { nextState: next, ok: true };
}

/** 结算 EP.04 48 小时连续时间轴调度器，写回真实关系、精力、资金、L2 证据，并进入 S4 Phase D */
export function completeEp4Scheduler48(state: SagaState): {
  nextState: SagaState;
  guOutcome: 'NONE' | 'GOLD' | 'PASS' | 'FAILED';
  linOutcome: 'NONE' | 'HIT' | 'SAVED' | 'FAILED';
  invTraceLocked: boolean;
} {
  const next = cloneSagaState(state);
  const v27 = ensureV27State(next);
  if (!v27.schedule48) {
    return { nextState: state, guOutcome: 'NONE', linOutcome: 'NONE', invTraceLocked: false };
  }

  const finalSched = finalizeSchedule48(v27.schedule48);
  const { guOutcome, linOutcome } = computeSchedule48Outcomes(finalSched);
  v27.schedule48 = finalSched;

  // 写回精力与资金（若 48h 内严重过劳昏倒，真实计入 1 次住院！）
  next.stats.wealth = clamp(finalSched.wealth, 0, 100);
  if (finalSched.blackout) {
    next.hospitalCount += 1;
    next.stats.energy = 48;
  } else {
    next.stats.energy = clamp(finalSched.energy, 0, 100);
  }

  recordL1Anomaly(v27, 'L1_FIN_8842', 4, 'EP.04 48小时调度现场');

  // 顾知微线结算
  if (guOutcome === 'GOLD' || guOutcome === 'PASS') {
    v27.relations.gu.windowOutcome = 'SAVED_WITH_MC';
    v27.relations.gu.affection = clamp(v27.relations.gu.affection + (guOutcome === 'GOLD' ? 22 : 16), 0, 100);
    v27.relations.gu.trust = clamp(v27.relations.gu.trust + (guOutcome === 'GOLD' ? 24 : 18), 0, 100);
    v27.relations.gu.respect = clamp(v27.relations.gu.respect + 14, 0, 100);
    next.stats.career = clamp(next.stats.career + (guOutcome === 'GOLD' ? 14 : 9), 0, 100);
    next.stats.network = clamp(next.stats.network + 8, 0, 100);
    if (!next.flags.includes('gu_window_saved')) next.flags.push('gu_window_saved');
    if (finalSched.delegatedTasks.G2 === 'su' && !next.flags.includes('assist_su_to_gu')) {
      next.flags.push('assist_su_to_gu');
    }
  } else {
    v27.relations.gu.windowOutcome = 'MISSED_DAMAGED';
    if (!next.flags.includes('gu_window_missed')) next.flags.push('gu_window_missed');
  }

  // 林鹿鸣线结算（完成 L1 即在 Phase C 产出 L2_ART_TIMELINE，不额外占用 S4 Phase D 善后点！）
  if (finalSched.completedTasks.includes('L1')) {
    acquireL2Evidence(v27, 'L2_ART_TIMELINE', 4, { handlers: ['lin'] });
  }
  if (linOutcome === 'HIT' || linOutcome === 'SAVED') {
    v27.relations.lin.windowOutcome = 'SAVED_WITH_MC';
    v27.relations.lin.affection = clamp(v27.relations.lin.affection + (linOutcome === 'HIT' ? 22 : 16), 0, 100);
    v27.relations.lin.trust = clamp(v27.relations.lin.trust + (linOutcome === 'HIT' ? 24 : 18), 0, 100);
    v27.relations.lin.respect = clamp(v27.relations.lin.respect + 14, 0, 100);
    next.stats.charm = clamp(next.stats.charm + (linOutcome === 'HIT' ? 12 : 8), 0, 100);
    if (!next.flags.includes('lin_window_saved')) next.flags.push('lin_window_saved');
    if (finalSched.delegatedTasks.L2 === 'jiang' && !next.flags.includes('assist_jiang_to_lin')) {
      next.flags.push('assist_jiang_to_lin');
    }
  } else {
    v27.relations.lin.windowOutcome = 'MISSED_DAMAGED';
    if (!next.flags.includes('lin_window_missed')) next.flags.push('lin_window_missed');
  }

  // 若在 H14–26 空档完成了 INV_TRACE，锁定大二商赛对公转账回单 L2_BANK_TRACE；
  // 若本局已持有 L1_SU_IP，顾知微同步比对铭盛系学术外包交付时间戳与代码哈希，合法锁定专属 L2_OUTSOURCE_MATCH（绝不跨案混用商赛流水！）
  if (finalSched.invTraceLocked) {
    const handlers: HelperNpcId[] = ['gu'];
    if (finalSched.delegatedTasks.G2 === 'su') handlers.push('su');
    acquireL2Evidence(v27, 'L2_BANK_TRACE', 4, { handlers });
    if (v27.evidenceBag.some((e) => e.id === 'L1_SU_IP')) {
      const acadHandlers: HelperNpcId[] = ['gu'];
      if (v27.relations.su.role !== 'STRANGER' && v27.relations.su.role !== 'ESTRANGED') {
        acadHandlers.push('su');
      }
      acquireL2Evidence(v27, 'L2_OUTSOURCE_MATCH', 4, { useAlt: true, handlers: acadHandlers });
    }
  }

  // 双救奖励记录
  if (
    (guOutcome === 'GOLD' || guOutcome === 'PASS') &&
    (linOutcome === 'HIT' || linOutcome === 'SAVED') &&
    !next.flags.includes('ep4_dual_saved')
  ) {
    next.flags.push('ep4_dual_saved');
  }

  syncLegacyCharactersFromV27(v27, next.characters);
  syncVerifiedL3AndCosigners(v27);

  // 转入 S4 Phase D（2 点善后点）
  v27.phase = 'D';
  v27.aftermathPoints = v27.maxAftermathPoints;
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'hub';
  next.historyLog.unshift(
    `【大二下 · 48小时】商赛：${guOutcome} / 画展：${linOutcome}${finalSched.invTraceLocked ? ' / 锁定对公与外包溯源' : ''}`,
  );
  captureNodeSnapshot(next, 'choice', '大二下 · 48 小时危机结束，进入善后窗口', `商赛:${guOutcome} 画展:${linOutcome}`);

  return {
    nextState: next,
    guOutcome,
    linOutcome,
    invTraceLocked: finalSched.invTraceLocked,
  };
}

/** 大四上 S7 四轮实景质询听证会提交（4 轮举证核验 + 红鲱鱼拦截 + 5 选 1 风险抉择白名单 + 幂等事务） */
export function submitS7JointHearingAction(
  state: SagaState,
  submittedEvidenceIds: string[],
  riskChoice: Ep7RiskChoice,
  explicitTxId?: string,
  roundAnswers?: S7HearingRoundAnswers,
): {
  nextState: SagaState;
  hearingPassed: boolean;
  investigationOutcome: string;
  roundsLog: ReturnType<typeof adjudicateS7JointHearing>['roundsLog'];
  reason: string;
} {
  let out: ReturnType<typeof adjudicateS7JointHearing> = {
    hearingPassed: false,
    investigationOutcome: 'NONE',
    roundsLog: [],
    reason: '已提交过听证卷宗。',
  };
  const txRes = commitEventTransaction(
    state,
    (s) => cloneSagaState(s),
    {
      onceEventId: 'EP07_JOINT_HEARING_SUBMIT',
      txId: explicitTxId,
      choiceId: riskChoice ?? 'NONE',
      semester: Math.max(7, state.semester),
      phase: 'C',
      affectedCharacters: ensureV27State(state).cosigners,
      tags: riskChoice === 'CORRUPT_DEAL' ? ['CORRUPT_DEAL'] : [],
    },
    (draft) => {
      const v27 = ensureV27State(draft);
      out = adjudicateS7JointHearing(v27, {
        submittedEvidenceIds,
        riskChoice,
        roundAnswers,
      });
      if (riskChoice === 'CORRUPT_DEAL') {
        draft.stats.wealth = clamp(draft.stats.wealth + 18, 0, 100);
        for (const cid of CORE_HEROINE_IDS) {
          if (v27.relations[cid].knowsEvidenceIds.length > 0) {
            applyEstrangement(v27.relations, cid);
          }
        }
      }
      syncLegacyCharactersFromV27(v27, draft.characters);
      syncVerifiedL3AndCosigners(v27);
      draft.historyLog.unshift(`【大四上 · 联合核查】${out.reason.slice(0, 36)}`);
    },
  );

  return {
    nextState: txRes.nextState,
    ...out,
  };
}

/** 推进 EP.08 五阶段毕业流程（论文答辩 / 职业与创业终审 / 校园告别 / 404 夜宵 / 伴侣同城·异地·和平分手 / 星澜合影） */
export function performEp8GraduationStep(
  state: SagaState,
  step:
    | 'thesis_defend'
    | 'career_confirm'
    | 'campus_farewell'
    | 'dorm_farewell'
    | 'partner_stay'
    | 'partner_long_distance'
    | 'partner_amicable_breakup'
    | 'starwave_photo',
  opts?: { signAngelTermSheet?: boolean },
): SagaState {
  const next = executeEp8GraduationStep(state, step, opts);
  if (step === 'partner_amicable_breakup') {
    const pid = getActivePartnerId(ensureV27State(state).relations);
    if (pid) {
      next.committedPartnerId = null;
      next.relationshipLogs = next.relationshipLogs ?? [];
      next.relationshipLogs.push({
        semester: 8,
        semesterLabel: SEMESTER_LABELS[8],
        charId: pid,
        event: 'solo_vow',
        summary: `毕业前夕与${getCharacterDef(pid).name}坦诚长谈后选择体面和平分手，彼此祝愿前程似锦`,
      });
    }
  }
  return next;
}

/** EP.08 最终四轨独立毕业结算（强约束 ep8Completed === true，产出全部 28 种结局之一） */
export function finalizeGraduationV27(state: SagaState): SagaState {
  const next = cloneSagaState(state);
  const v27 = ensureV27State(next);
  v27.ep8Progress.photoTaken = true;
  v27.ep8Completed = true;
  v27.phase = 'E';
  syncVerifiedL3AndCosigners(v27);

  const endId = resolveV27Ending(next);
  next.endingId = endId;
  next.careerEndingId = resolveCareerEnding(next);
  next.endingPartnerId = resolvePartnerAtGraduation(next);
  next.carryover = buildGraduationCarryover(next, endId);
  next.activeFeedback = null;
  next.activeNodeId = null;
  next.activeScene = null;
  next.phase = 'ending';
  return next;
}

/** 带显式事务 ID 的幂等场景抉择封装（防连点重放，同时允许正常重复活动跨回合执行） */
export function commitSceneActionWithTx(
  state: SagaState,
  optionOrId: ChoiceOption | string,
  txId: string,
): { nextState: SagaState; committed: boolean } {
  const curV27 = ensureV27State(state);
  if (curV27.committedTxIds.includes(txId)) {
    return { nextState: state, committed: false };
  }
  const next = executeSceneChoice(state, optionOrId);
  if (next === state) {
    return { nextState: state, committed: false };
  }
  const nextV27 = ensureV27State(next);
  nextV27.committedTxIds.push(txId);
  if (nextV27.committedTxIds.length > 400) {
    nextV27.committedTxIds = nextV27.committedTxIds.slice(-300);
  }
  return { nextState: next, committed: true };
}




