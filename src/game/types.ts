/**
 * 《大学模拟器 · 华清四年》6 线群像养成引擎核心类型定义
 * - 1 男主大主线（可纯独行通关）+ 5 女主独立小主线
 * - 支持多幕连贯交互演出（SceneBeat）、不可逆时间窗好感锁定、知己跨线援手、24 全光谱结局与 5 女主三态毕业众生相
 * - 预留 ChapterRegistry 与 GraduationCarryover，便于后续无缝迭代「第二部：事业篇」
 */

import type { V27ExtensionState } from './v27-types';

export type ChapterId = 'university' | 'career';

export type StatKey = 'academic' | 'career' | 'charm' | 'wealth' | 'network' | 'energy';

export interface HiddenStats {
  academic: number;
  career: number;
  charm: number;
  wealth: number;
  network: number;
  energy: number;
}

export type DirectionLevel = 'up2' | 'up' | 'down' | 'down2';

export interface DirectionHint {
  id: string;
  label: string;
  dir: DirectionLevel;
  category: 'stat' | 'affinity' | 'trust' | 'keepsake' | 'milestone' | 'window';
}

export type CharacterId = 'su' | 'lin' | 'gu' | 'jiang' | 'xia' | (string & {});

export type SpriteMood = 'normal' | 'happy' | 'worried';

export type WindowStatus = 'pending' | 'saved' | 'missed';

export type EpilogueOutcomeType = 'partner' | 'confidante' | 'independent' | 'regret';

export interface KeepsakeDef {
  id: string;
  name: string;
  termHint: string;
  desc: string;
}

export interface CharacterDef {
  id: CharacterId;
  chapter: ChapterId;
  name: string;
  title: string;
  dept: string;
  introSemester: number; // 1..8
  windowSemester: number; // 不可逆命运时间窗所在学期
  windowLabel: string;
  requiresInternUnlock?: boolean;
  personalityTag: string;
  accentTone: 'blue' | 'amber' | 'indigo' | 'rose' | 'emerald';
  portraitKey: 'su' | 'lin' | 'gu' | 'jiang' | 'xia';
  bio: string;
  secretHook: string;
  graduationGoal: string;
  keepsakes: [KeepsakeDef, KeepsakeDef, KeepsakeDef];
}

export interface CharacterState {
  id: CharacterId;
  unlocked: boolean;
  affinity: number; // 0..100 (后台隐藏，受 affinityCap 约束)
  trust: number; // 0..100 (后台隐藏)
  affinityCap: number; // 默认 100；错过不可逆时间窗后永久锁死为 48（普通校友上限）
  windowStatus: WindowStatus;
  keepsakes: string[];
  keepsakeNotes?: Record<string, string>;
  memories: string[];
  promisedSemester: number | null;
  alienated: boolean;
}

export interface EffectDelta {
  stats?: Partial<Record<StatKey, number>>;
  affinity?: Partial<Record<CharacterId, number>>;
  trust?: Partial<Record<CharacterId, number>>;
  unlockChar?: CharacterId;
  grantKeepsake?: { charId: CharacterId; keepsakeId: string; memoryText: string };
  addMemory?: { charId: CharacterId; text: string };
  setFlags?: string[];
  promiseChar?: CharacterId;
  clearPromiseChar?: CharacterId;
  breakPromiseChar?: CharacterId;
  alienateChar?: CharacterId;
  resolveWindowChar?: CharacterId; // 关键窗口破局成功
  missWindowChar?: CharacterId; // 错过不可逆窗口 -> 锁死好感上限
  narrativeNote?: string;
}

export type SpeakerActorId = CharacterId | 'mc' | 'zhou';

/**
 * 多幕连贯对话分镜（点击画面推进，实时切换 2D 场景与人物情绪立绘）
 */
export interface SceneBeat {
  speakerName: string;
  speakerId?: SpeakerActorId;
  mood?: SpriteMood;
  location?: string;
  hideSprite?: boolean;
  sceneKey?: string;
  cgKey?: string;
  sfxTag?: string;
  text: string;
}

/**
 * 实景画面内的可点击互动热区（直接浮在 2D 原画对应物件上，点选触发特写图、隐藏对话或搜证！）
 */
export interface SceneHotspot {
  id: string;
  label: string;
  /** 在画面上的百分比定位（避开顶部状态栏与底部对话面板） */
  xPercent: number;
  yPercent: number;
  inspectTitle: string;
  inspectText: string;
  inspectSceneKey?: string;
  inspectCgKey?: string;
  speakerId?: SpeakerActorId;
  mood?: SpriteMood;
  isEvidence?: boolean;
  bonusEffects?: EffectDelta;
}

export interface ChoiceOption {
  id: string;
  label: string;
  sub?: string;
  badge?: string;
  isMythic?: boolean;
  isAssist?: boolean;
  isSolo?: boolean;
  require?: (state: SagaState) => boolean;
  lockHint?: string;
  effects?: EffectDelta;
  resolve?: (state: SagaState) => {
    title: string;
    story: string;
    location?: string;
    speakerId?: SpeakerActorId;
    mood?: SpriteMood;
    sceneKey?: string;
    cgKey?: string;
    assistBanner?: string;
    effects?: EffectDelta;
    endingId?: EndingId;
  };
}

export interface StageChallengeItem {
  id: string;
  label: string;
  sub?: string;
  isTarget: boolean;
  feedback: string;
}

export interface StageChallenge {
  id: string;
  mode: 'evidence' | 'sequence' | 'spot';
  title: string;
  instruction: string;
  maxAttempts: number;
  targetCharId?: CharacterId;
  perfectBanner: string;
  partialBanner: string;
  failBanner: string;
  items: StageChallengeItem[];
}

export interface SceneCard {
  id: string;
  tag: string;
  title: string;
  location: string;
  sceneKey?: string;
  cgKey?: string;
  speakerId?: SpeakerActorId;
  mood?: SpriteMood;
  isWindowEvent?: boolean;
  hotspots?: SceneHotspot[];
  beats?: SceneBeat[];
  challenge?: StageChallenge;
  story: string;
  quote?: string;
  options: ChoiceOption[];
}

export interface FeedbackState {
  chosenLabel: string;
  location?: string;
  title: string;
  story: string;
  speakerId?: SpeakerActorId;
  mood?: SpriteMood;
  sceneKey?: string;
  cgKey?: string;
  assistBanner?: string;
  hints: DirectionHint[];
  softAlert?: string;
  nextPhase: 'hub' | 'milestone' | 'aftermath' | 'ending';
  pendingEndingId?: EndingId;
}

export interface PhoneMoment {
  id: string;
  semester: number;
  authorId: CharacterId;
  content: string;
  location: string;
  handled: boolean;
  options: {
    id: string;
    label: string;
    replyPreview: string;
    effects: EffectDelta;
  }[];
}

export interface PhoneMessage {
  id: string;
  semester: number;
  fromId: CharacterId;
  preview: string;
  handled: boolean;
  options: {
    id: string;
    label: string;
    replyText: string;
    effects: EffectDelta;
  }[];
}

export type LifestyleTier = 'frugal' | 'balanced' | 'refined';

export type EndingTier = 'HIDDEN' | 'EX' | 'S' | 'A' | 'B' | 'C';

export type EndingId =
  | 'HIDDEN_DAWN'
  | 'EX'
  | 'S_SU'
  | 'S_LIN'
  | 'S_GU'
  | 'S_JIANG'
  | 'S_XIA'
  | 'S_SOLO_ACAD'
  | 'S_SOLO_FOUNDER'
  | 'S_SOLO_TECH'
  | 'A_CONFIDANTES'
  | 'A_WARM_LIFE'
  | 'A_SLASH'
  | 'A_GRAD'
  | 'A_ESPORTS'
  | 'A_NOVELIST'
  | 'B_WIND'
  | 'B_STABLE'
  | 'B_BRUSH'
  | 'B_LONE'
  | 'B_DELAY'
  | 'B_CHILL'
  | 'C_STARTUP_FAIL'
  | 'C_SLIP'
  | 'C_BYSTANDER'
  | 'C_BURNOUT'
  | 'C_ISLAND'
  | 'C_LOST';

export interface EndingDef {
  id: EndingId;
  tier: EndingTier;
  badge: string;
  title: string;
  partnerId?: CharacterId;
  sceneKey?: string;
  cgKey?: string;
  quote: string;
  desc: string;
  hint: string;
}

export interface HeroineEpilogueCard {
  charId: CharacterId;
  name: string;
  outcome: EpilogueOutcomeType;
  badge: string;
  headline: string;
  story: string;
  mood: SpriteMood;
}

export type CareerEndingId =
  | 'CAREER_PHD'
  | 'CAREER_FOUNDER'
  | 'CAREER_TECH_SSP'
  | 'CAREER_SLASH'
  | 'CAREER_GRAD'
  | 'CAREER_ESPORTS'
  | 'CAREER_NOVELIST'
  | 'CAREER_OFFER'
  | 'CAREER_STABLE'
  | 'CAREER_DELAY'
  | 'CAREER_STARTUP_STOP'
  | 'CAREER_REST'
  | 'CAREER_REBUILD';

export interface CareerEndingDef {
  id: CareerEndingId;
  badge: string;
  title: string;
  summary: string;
}

export interface RelationshipLogEntry {
  semester: number;
  semesterLabel: string;
  charId: CharacterId;
  event: 'confess' | 'window_save' | 'window_miss' | 'hurt' | 'break' | 'solo_vow';
  summary: string;
}

export interface ChronicleEntry {
  id: string;
  semester: number;
  semesterLabel: string;
  location: string;
  title: string;
  summary: string;
  sceneKey?: string;
}

export interface HeroineCauseReport {
  charId: CharacterId;
  name: string;
  outcomeLabel: string;
  turningSemester: number;
  turningLabel: string;
  reason: string;
  recommendedKind: 'semester' | 'milestone' | 'choice';
}

export interface CompletedTimeline {
  id: string;
  branchLabel: string;
  completedAt: string;
  playerName: string;
  endingId: EndingId;
  endingTitle: string;
  endingTier: EndingTier;
  careerEndingId: CareerEndingId;
  careerTitle: string;
  partnerId: CharacterId | null;
  partnerName: string;
  heroineSummary: {
    charId: CharacterId;
    name: string;
    badge: string;
    headline: string;
    outcome: EpilogueOutcomeType;
  }[];
}

export type HearingEvidenceId = 'git_log' | 'lab_keycard' | 'hand_draft';

export type HearingFocusId = 'focus_origin' | 'focus_presence' | 'focus_mechanism';

export type HearingPurposeId =
  | 'origin_timeline_valid'
  | 'origin_overclaim'
  | 'origin_sympathy'
  | 'presence_verify_valid'
  | 'presence_overclaim_authorship'
  | 'presence_logic_leap'
  | 'presence_sympathy'
  | 'mech_derivation_valid'
  | 'mech_overclaim_authorship'
  | 'mech_commit_bluff'
  | 'mech_sympathy';

export interface HearingSubmission {
  focusId: HearingFocusId;
  evidenceId: HearingEvidenceId | 'oral_only';
  purposeId: HearingPurposeId;
}

export interface HearingFocusEval {
  focusId: HearingFocusId;
  evidenceId: HearingEvidenceId | 'oral_only';
  purposeId: HearingPurposeId;
  valid: boolean;
  chairComment: string;
}

export type HearingVerdictCode =
  | 'full_clear_award'
  | 'authorship_clear_no_award'
  | 'disputed_saved_by_draft'
  | 'zero_valid_accompanied'
  | 'zero_valid_left_early'
  | 'absent_old_street'
  | 'absent_self_project';

export interface HearingVerdictRecord {
  code: HearingVerdictCode;
  title: string;
  badge: string;
  attended: boolean;
  verifiedEvidence: HearingEvidenceId[];
  submissions: HearingSubmission[];
  focusEvals: HearingFocusEval[];
  validFocusIds: HearingFocusId[];
  authorshipProvenInCourt: boolean;
  authorshipFinal: 'confirmed' | 'recovered_after_review' | 'unresolved';
  authorshipLabel: string;
  authorshipShort: string;
  scholarshipWon: boolean;
  scholarshipLabel: string;
  scholarshipShort: string;
  keepsakeGranted: boolean;
  keepsakeLabel: string;
  keepsakeShort: string;
  keepsakeInscription?: string;
  reviewAccompanied?: boolean;
  courtSummary: string;
  unresolvedQuestion: string;
  whatChanged: string;
  costPaid: string;
  suNextSceneTitle: string;
  suNextSceneLocation: string;
  suNextSceneKey: string;
  suNextCgKey?: string;
  suNextMood: SpriteMood;
  suNextContext: string;
  suNextLine: string;
  counterpartNote: string;
}

export interface HearingBranchSnapshot {
  branchId: string;
  branchKey: string;
  branchLabel: string;
  routeSummary: string;
  verdict: HearingVerdictRecord;
}

export interface HearingDraftEntry {
  evidenceId: HearingEvidenceId | 'oral_only' | null;
  purposeId: HearingPurposeId | null;
}

export interface HearingRuntimeState {
  sliceMode: boolean;
  verifiedEvidence: HearingEvidenceId[];
  activeFocusIdx: number;
  draftSubmissions: Record<HearingFocusId, HearingDraftEntry>;
  pendingZeroValidEvals: HearingFocusEval[] | null;
  currentVerdict: HearingVerdictRecord | null;
  responseStage: 'aftermath' | 'compare';
  branchHistory: HearingBranchSnapshot[];
}

export type SnapshotNodeKind =
  | 'semester'
  | 'turn'
  | 'milestone'
  | 'choice'
  | 'hearing_desk'
  | 'hearing_fork'
  | 'hearing_panel';

export interface TreeNodeSnapshot {
  nodeId?: string;
  kind?: SnapshotNodeKind;
  semester: number;
  semesterLabel: string;
  turnInSemester?: number;
  episodeTitle: string;
  highlight: string;
  choiceLabel?: string;
  location?: string;
  sceneKey?: string;
  challengeSummary?: string;
  windowNotes: string[];
  stateJson: string;
}

/** 标题主页全局人物档案（只要任一存档解锁即永久收录，严格独立于本轮存档实时数值） */
export interface GlobalCharacterArchiveEntry {
  id: CharacterId;
  unlocked: boolean;
  secretRevealed: boolean;
  maxAffinity: number;
  keepsakes: string[];
  keepsakeNotes: Record<string, string>;
  bestStageLabel: string;
  everSaved: boolean;
  everPartner: boolean;
}

export type GlobalCharacterArchive = Record<CharacterId, GlobalCharacterArchiveEntry>;

export interface SavedArchiveSlot {
  runId: string;
  playerName: string;
  updatedAt: string;
  semester: number;
  semesterLabel: string;
  turnInSemester: number;
  endingId: EndingId | null;
  endingTitle?: string;
  latestHighlight: string;
  latestSceneKey?: string;
  latestStateJson: string;
  checkpoints: TreeNodeSnapshot[];
}

export interface GraduationCarryover {
  sagaVersion: number;
  fromChapter: 'university';
  nextChapter: 'career';
  playerName: string;
  graduatedAt: string;
  endingId: EndingId;
  endingTitle: string;
  careerEndingId?: CareerEndingId;
  careerTitle?: string;
  finalStats: HiddenStats;
  partnerId: CharacterId | null;
  characterBonds: Record<
    string,
    { affinity: number; trust: number; keepsakes: string[]; windowStatus: WindowStatus }
  >;
  flags: string[];
  readyForCareerArc: true;
}

export interface SagaState {
  sagaVersion: number;
  runId?: string;
  activeChapter: ChapterId;
  phase: 'setup' | 'hub' | 'scene' | 'feedback' | 'ending';
  activeNodeId?: string | null;
  openingChoiceId?: string;
  playerName: string;
  rerollLeft: number;
  bioSummary: string;
  bioTags: string[];
  initialStatsSnapshot: HiddenStats;
  stats: HiddenStats;
  semester: number; // 1..8
  turnInSemester: number; // 1..4
  maxTurnsThisSemester: number;
  lifestyle: LifestyleTier;
  sideIncomeActive: boolean;
  failCount: number;
  hospitalCount: number;
  brokenPromiseCount: number;
  clashTriggered: boolean;
  clashFailed: boolean;
  internUnlocked: boolean;
  flags: string[];
  characters: Record<string, CharacterState>;
  activeScene: SceneCard | null;
  activeFeedback: FeedbackState | null;
  phoneMoments: PhoneMoment[];
  phoneMessages: PhoneMessage[];
  roommateTip: string;
  recentHints: DirectionHint[];
  historyLog: string[];
  chronicle?: ChronicleEntry[];
  optionCounts?: Record<string, number>;
  treeSnapshots: TreeNodeSnapshot[];
  locationVisits: Record<string, number>;
  committedPartnerId: CharacterId | null;
  careerEndingId: CareerEndingId | null;
  relationshipLogs: RelationshipLogEntry[];
  branchIndex: number;
  endingId: EndingId | null;
  endingPartnerId: CharacterId | null;
  carryover: GraduationCarryover | null;
  hearing?: HearingRuntimeState;
  v27?: V27ExtensionState;
}

export interface ChapterMeta {
  id: ChapterId;
  indexLabel: string;
  title: string;
  subtitle: string;
  status: 'active' | 'coming_soon';
  description: string;
}

export const CHAPTER_REGISTRY: ChapterMeta[] = [
  {
    id: 'university',
    indexLabel: '第一部',
    title: '华清四年',
    subtitle: '九月梧桐 · 星澜剧场',
    status: 'active',
    description: '从压线踏入华清南校门的九月起，走过属于你的四年青春。',
  },
  {
    id: 'career',
    indexLabel: '第二部',
    title: '事业篇',
    subtitle: '毕业之后 · 敬请期待',
    status: 'coming_soon',
    description: '承接华清毕业档案，步入更广阔的都市与职场风云。',
  },
];
