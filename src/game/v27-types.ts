import type { CharacterId, EndingId } from './types';

export type HelperNpcId = 'su' | 'lin' | 'gu' | 'jiang' | 'xia' | 'zhou';
export type CoreHeroineId = 'su' | 'lin' | 'gu' | 'jiang' | 'xia';

export type SemesterPhase = 'A' | 'B' | 'C' | 'D' | 'E';

/** 跨周目元档案（仅作玩家笔记与图鉴对照，单局主角绝不可读取跳过取证） */
export interface GlobalMetaV27_1 {
  schemaVersion: '27.1';
  metaAnomalyNotes: string[];
  unlockedEndings: string[];
  archiveBoardEnabled: boolean;
}

/** 关系身份与关系质量严格解耦（伴侣出现裂痕时不自动取消伴侣身份） */
export type RelationshipRole =
  | 'STRANGER'
  | 'ACQUAINTANCE'
  | 'FRIEND'
  | 'CONFIDANT'
  | 'PARTNER'
  | 'EX_AMICABLE'
  | 'ESTRANGED';

export type RelationshipQuality = 'HARMONIOUS' | 'STRAINED' | 'REPAIRED';

/** 规格书对外展示的统一关系状态枚举 */
export type RelationshipState =
  | 'STRANGER'
  | 'ACQUAINTANCE'
  | 'FRIEND'
  | 'CONFIDANT'
  | 'PARTNER'
  | 'STRAINED'
  | 'REPAIRED'
  | 'AMICABLE_BREAKUP'
  | 'ESTRANGED';

export type WindowOutcomeV27 =
  | 'PENDING'
  | 'SAVED_WITH_MC'
  | 'AUTONOMOUS_SOLVED'
  | 'MISSED_DAMAGED';

export interface CharacterRelationRecord {
  id: CoreHeroineId;
  role: RelationshipRole;
  quality: RelationshipQuality;
  /** 派生兼容状态（与 role + quality 同步更新） */
  state: RelationshipState;
  affection: number;
  trust: number;
  respect: number;
  dailyBondCount: number;
  windowOutcome: WindowOutcomeV27;
  knowsEvidenceIds: string[];
  willingToCosign: boolean;
  overInterventionCount: number;
  hadRift: boolean;
}

/** 非女主核心协助人物（周子昂）独立关系与联署档案 */
export interface HelperNpcRecord {
  id: 'zhou';
  name: '周子昂';
  role: 'FRIEND' | 'CONFIDANT' | 'ESTRANGED';
  quality: RelationshipQuality;
  trust: number;
  respect: number;
  knowsEvidenceIds: string[];
  willingToCosign: boolean;
  assistedEvents: string[];
}

export type ConsequenceTag =
  | 'INTENTIONAL_BETRAYAL'
  | 'CORRUPT_DEAL'
  | 'UTILITARIAN_EXPLOIT'
  | 'OVER_INTERVENTION'
  | 'RATIONAL_SELF_PROTECT'
  | 'WINDOW_SAVED'
  | 'WINDOW_AUTONOMOUS'
  | 'RELATION_REPAIRED'
  | 'DAILY_BONDING';

export interface DecisionRecord {
  /** 单次行动事务 ID：防连点/重复提交 */
  txId: string;
  /** 一次性事件 ID（若为可重复日常活动则留空或仅用于统计） */
  onceEventId?: string;
  /** 可重复活动 ID（允许不同回合重复学习/运动/游戏/社交） */
  activityId?: string;
  /** 兼容规格书字段：一次性事件取 onceEventId，日常活动取 txId */
  eventId: string;
  choiceId: string;
  semester: number;
  phase: SemesterPhase;
  affectedCharacters: HelperNpcId[];
  tags: ConsequenceTag[];
  timestamp: number;
}

export type EvidenceTier = 'L1_ANOMALY' | 'L2_CORROBORATED' | 'L3_CHAIN';
export type ProofDimension = 'ENTITY' | 'FINANCE' | 'ACTION' | 'TIMELINE' | 'LEGAL_SOURCE';

export interface EvidenceRecord {
  id: string;
  tier: EvidenceTier;
  dimensions: ProofDimension[];
  isRedHerring: boolean;
  obtainedSemester: number;
  obtainedSource: string;
  legalityValid: boolean;
}

export type PillarLevel = 'RED' | 'YELLOW' | 'GREEN';

export interface StartupPillars {
  product: PillarLevel;
  team: PillarLevel;
  capital: PillarLevel;
  market: PillarLevel;
}

/** 真实经营与融资指标（把准备程度、实际经营表现和融资结果明确分开） */
export interface StartupMetrics {
  monthlyRevenue: number;
  monthlyBurn: number;
  cashReserve: number;
  validatedUsers: number;
  investorTermSheetSigned: boolean;
  launched: boolean;
  helperUpgrades: string[];
}

export type StartupOutcome =
  | 'NONE'
  | 'BANKRUPT'
  | 'DELAYED_LAUNCH'
  | 'DOWNSIZED_STUDIO'
  | 'PIVOT_SERVICES'
  | 'PROFITABLE_MICRO'
  | 'ANGEL_FUNDED';

export type Ep6Commitment = 'PARTNER' | 'SOLO_VOW' | 'UNCOMMITTED' | null;
export type Ep7Track = 'startup' | 'bigtech' | 'phd' | 'stable' | null;
export type Ep7RiskChoice =
  | 'JOINT_REAL_NAME'
  | 'ANONYMOUS_TIP'
  | 'DEFER_INVESTIGATION'
  | 'RATIONAL_SELF_PROTECT'
  | 'CORRUPT_DEAL'
  | null;

export type InvestigationOutcome =
  | 'NONE'
  | 'REJECTED'
  | 'PARTIAL_AUDIT'
  | 'FORMAL_INVESTIGATION';

export type Schedule48Area = 'CAMPUS' | 'OLD_STREET' | 'OFF_CAMPUS';

export type Schedule48TaskId =
  | 'G1'
  | 'G2'
  | 'G2_LITE'
  | 'G3_FULL'
  | 'G3_RELAY'
  | 'G3_GU_SOLO'
  | 'L1'
  | 'L2'
  | 'L2_TECH'
  | 'L3'
  | 'SLEEP_4'
  | 'SLEEP_6'
  | 'WAIT_2'
  | 'INV_TRACE';

export interface Schedule48LogEntry {
  taskId: Schedule48TaskId;
  label: string;
  startH: number;
  endH: number;
  travelH: number;
  area: Schedule48Area;
  delegatedTo?: HelperNpcId;
  energyDelta: number;
  wealthDelta: number;
  fatigued: boolean;
}

export interface Schedule48State {
  active: boolean;
  completed: boolean;
  blackout: boolean;
  timeH: number;
  location: Schedule48Area;
  energy: number;
  wealth: number;
  awakeHours: number;
  completedTasks: Schedule48TaskId[];
  delegatedTasks: Partial<Record<Schedule48TaskId, HelperNpcId>>;
  guSyncedBeforeG1: boolean;
  alertedBuyer: boolean;
  guOutcome: 'NONE' | 'GOLD' | 'PASS' | 'FAILED';
  linOutcome: 'NONE' | 'HIT' | 'SAVED' | 'FAILED';
  invTraceLocked: boolean;
  log: Schedule48LogEntry[];
}

export interface Ep8ProgressState {
  thesisDefended: boolean;
  careerConfirmed: boolean;
  farewellDone: boolean;
  dormNightDone: boolean;
  photoTaken: boolean;
  partnerResolution: 'NONE' | 'STAY_TOGETHER' | 'LONG_DISTANCE' | 'AMICABLE_BREAKUP';
}

export interface S7HearingRoundResult {
  round: number;
  title: string;
  passed: boolean;
  choiceId: string;
  feedback: string;
}

export interface V27ExtensionState {
  schemaVersion: '27.1';
  phase: SemesterPhase;
  aftermathPoints: number;
  maxAftermathPoints: number;
  /** 一次性事件幂等集合 */
  executedOnceEventIds: string[];
  /** 单次行动事务 ID 幂等集合（兼容 executedEventIds 检查） */
  committedTxIds: string[];
  /** 兼容规格书字段名（包含 executedOnceEventIds） */
  executedEventIds: string[];
  txSeq: number;
  ledger: DecisionRecord[];
  relations: Record<CoreHeroineId, CharacterRelationRecord>;
  zhouRelation: HelperNpcRecord;
  evidenceBag: EvidenceRecord[];
  verifiedL3Chains: string[];
  cosigners: HelperNpcId[];
  ep3JiangSaved: boolean;
  ep4GuNoAlert: boolean;
  ep6Commitment: Ep6Commitment;
  ep7Track: Ep7Track;
  startupPillars: StartupPillars;
  startupMetrics: StartupMetrics;
  startupOutcome: StartupOutcome;
  ep7RiskChoice: Ep7RiskChoice;
  hearingSubmittedIds: string[];
  hearingPassed: boolean;
  /** S7 四轮实景质询举证记录与通过状态 */
  s7HearingRoundsLog: S7HearingRoundResult[];
  s7HearingRoundsPassed: boolean;
  investigationOutcome: InvestigationOutcome;
  ep8Progress: Ep8ProgressState;
  ep8Completed: boolean;
  dormCounters: {
    esports: number;
    writing: number;
    chill: number;
    sideHustle: number;
  };
  schedule48: Schedule48State | null;
  migrationNotes: string[];
}

export interface FourTrackSettlement {
  trackAEndingId: EndingId;
  trackACode: string;
  trackATitle: string;
  trackAQuote: string;
  trackADesc: string;
  trackAAdversityVariant: 'NONE' | 'DELAY_TOGETHER' | 'STARTUP_FAIL_TOGETHER';
  trackARarityNote: string;
  trackBCareerTitle: string;
  trackBStartupOutcome: StartupOutcome;
  trackCPartnerId: CoreHeroineId | null;
  trackCAmicableBreakups: CoreHeroineId[];
  trackDOutcome: InvestigationOutcome;
  trackDTitle: string;
  trackDFollowupBrief: string;
  trackDWhistleblowerBadge: boolean;
}

export function isCoreHeroineId(id: CharacterId | string | null | undefined): id is CoreHeroineId {
  return id === 'su' || id === 'lin' || id === 'gu' || id === 'jiang' || id === 'xia';
}
