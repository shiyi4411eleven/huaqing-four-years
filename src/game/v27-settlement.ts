import { ENDING_CARD_META } from './ending-meta';
import { CAREER_ENDINGS_MAP, ENDINGS_MAP, resolveCareerEnding } from './endings-data';
import { resolveDynamicEndingCopy } from './v27-ending-rules';
import { countLedgerTag, ensureV27State, hasLedgerEvent } from './v27-ledger';
import {
  CORE_HEROINE_IDS,
  getActivePartnerRecord,
  hasActivePartner,
  syncV27RelationsFromLegacy,
} from './v27-relations';
import { syncVerifiedL3AndCosigners } from './v27-evidence';
import type { EndingId, SagaState } from './types';
import type { CoreHeroineId, FourTrackSettlement, V27ExtensionState } from './v27-types';

export interface No00InvariantCheck {
  passed: boolean;
  checks: {
    ep8Completed: boolean;
    l3ChainsEnough: boolean;
    cosignersEnough: boolean;
    hearingPassed: boolean;
    explicitJointRealName: boolean;
    formalInvestigation: boolean;
    integrityClean: boolean;
    utilitarianClean: boolean;
  };
  uniqueValidL3Count: number;
  uniqueValidCosignerCount: number;
}

/**
 * 严格校验 NO.00《群星无名 · 华清破晓》全部 8 条不变量：
 * 1) ep8Completed === true
 * 2) verifiedL3Chains 唯一有效数 >= 3
 * 3) cosigners 唯一合法数 >= 3
 * 4) S7 四轮听证零红鲱鱼通过（hearingPassed === true）
 * 5) ep7RiskChoice === 'JOINT_REAL_NAME'（严禁 null 穿透）
 * 6) investigationOutcome === 'FORMAL_INVESTIGATION'
 * 7) 人生底线清白（failCount === 0、hospitalCount < 3、intentionalBetrayals === 0、corruptDeals === 0、未签夏柠甩锅）
 * 8) 功利利用限制（utilitarianCount < 2）
 */
export function evaluateNo00Invariants(state: SagaState): No00InvariantCheck {
  const v27 = ensureV27State(state);
  syncVerifiedL3AndCosigners(v27);

  const uniqueL3 = Array.from(new Set(v27.verifiedL3Chains));
  const uniqueCosigners = Array.from(new Set(v27.cosigners));

  const intentionalBetrayals = countLedgerTag(v27, 'INTENTIONAL_BETRAYAL');
  const corruptDeals = countLedgerTag(v27, 'CORRUPT_DEAL');
  const utilitarianCount = countLedgerTag(v27, 'UTILITARIAN_EXPLOIT');

  const checks = {
    ep8Completed: v27.ep8Completed === true,
    l3ChainsEnough: uniqueL3.length >= 3,
    cosignersEnough: uniqueCosigners.length >= 3,
    hearingPassed: v27.hearingPassed === true,
    explicitJointRealName: v27.ep7RiskChoice === 'JOINT_REAL_NAME',
    formalInvestigation: v27.investigationOutcome === 'FORMAL_INVESTIGATION',
    integrityClean:
      state.failCount === 0 &&
      state.hospitalCount < 3 &&
      intentionalBetrayals === 0 &&
      corruptDeals === 0 &&
      !hasLedgerEvent(v27, 'EP05_XIA_SIGN_SCAPEGOAT'),
    utilitarianClean: utilitarianCount < 2,
  };

  const passed = Object.values(checks).every(Boolean);
  return {
    passed,
    checks,
    uniqueValidL3Count: uniqueL3.length,
    uniqueValidCosignerCount: uniqueCosigners.length,
  };
}

/**
 * v27.1 全 28 结局（NO.00 + NO.01–NO.27）单一事实优先级判定器（自上而下命中即止）：
 * - 统一要求完成 EP.08 毕业阶段（未完成时拒绝非法结算）
 * - 严格贯彻 9 项全局一致性条款：
 *   1) NO.00 八不变量（含 utilitarianCount < 2）
 *   2) NO.01 EX（含伴侣 role===PARTNER、windowSaved、startupOutcome !== BANKRUPT）
 *   3) NO.07 严格绑定 phd 赛道，绝不跨赛道触发
 *   4) NO.08 严格绑定 startup 赛道 + ANGEL_FUNDED 或高营收 PROFITABLE_MICRO
 *   5) NO.10 校验无伴侣且至少 3 位明确 FRIEND/CONFIDANT 且质量达标
 *   6) NO.20/NO.22 有伴侣时走轨道 B 延毕/止损 + 轨道 A 伴侣逆风相守
 *   7) NO.24 绝不计入正常时间撞期失约与理性自保
 *   8) NO.26 严格要求 UNCOMMITTED + utilitarianCount >= 2 + (学业/事业>=72) + 人脉<32，绝不误伤 SOLO_VOW 或低社交玩家
 */
export function resolveV27Ending(
  state: SagaState,
  opts?: { allowPreEp8Preview?: boolean },
): EndingId {
  const v27: V27ExtensionState = ensureV27State(state);
  if (!v27.ep8Completed && !opts?.allowPreEp8Preview) {
    throw new Error('Graduation ending requires ep8Completed === true');
  }

  // 兼容旧版直接改写 characters 但未刷新 v27 的场景
  if (v27.ledger.length === 0 && !getActivePartnerRecord(v27.relations) && state.committedPartnerId) {
    syncV27RelationsFromLegacy(v27, state.characters, state.committedPartnerId);
  }

  const academic = state.stats.academic;
  const business = state.stats.career;
  const wealth = state.stats.wealth;
  const charm = state.stats.charm;
  const network = state.stats.network;
  const energy = state.stats.energy;

  const activePartner = getActivePartnerRecord(v27.relations);
  const partnerExists = hasActivePartner(v27.relations);

  const intentionalBetrayals = countLedgerTag(v27, 'INTENTIONAL_BETRAYAL');
  const corruptDeals = countLedgerTag(v27, 'CORRUPT_DEAL');
  const utilitarianCount = countLedgerTag(v27, 'UTILITARIAN_EXPLOIT');
  const hasXiaScapegoat =
    hasLedgerEvent(v27, 'EP05_XIA_SIGN_SCAPEGOAT') || state.flags.includes('silent_bystander');

  const savedHeroinesCount = CORE_HEROINE_IDS.filter(
    (id) => v27.relations[id].windowOutcome === 'SAVED_WITH_MC' && v27.relations[id].role !== 'ESTRANGED',
  ).length;
  const missedWindowCount = CORE_HEROINE_IDS.filter(
    (id) => v27.relations[id].windowOutcome === 'MISSED_DAMAGED',
  ).length;
  const confidantOrFriendHighCount = CORE_HEROINE_IDS.filter((id) => {
    const r = v27.relations[id];
    return (
      (r.role === 'CONFIDANT' || r.role === 'FRIEND') &&
      r.quality !== 'STRAINED' &&
      r.affection >= 50 &&
      r.trust >= 45
    );
  }).length;

  const dormEsports = Math.max(
    v27.dormCounters.esports,
    (state.optionCounts?.dorm_game ?? 0) + (state.optionCounts?.dorm_late_game ?? 0),
  );
  const dormWriting = Math.max(
    v27.dormCounters.writing,
    (state.optionCounts?.dorm_novel ?? 0) + (state.optionCounts?.dorm_late_novel ?? 0),
  );
  const dormChill = Math.max(
    v27.dormCounters.chill,
    (state.optionCounts?.dorm_rest ?? 0) +
      (state.optionCounts?.dorm_late_recover ?? 0) +
      (state.optionCounts?.dorm_game ?? 0) +
      (state.optionCounts?.dorm_novel ?? 0),
  );
  const dormSide = Math.max(
    v27.dormCounters.sideHustle,
    (state.optionCounts?.dorm_side ?? 0) + (state.optionCounts?.dorm_late_proj ?? 0),
  );

  // ==================== P0：硬底线失守 ====================
  if (state.failCount >= 3) return 'C_LOST'; // NO.27
  if (state.hospitalCount >= 3) return 'C_BURNOUT'; // NO.25（同期公开吹哨在轨道 D 保留燃尽吹哨人铭牌）
  // NO.24 严格排除普通时间撞期失约（brokenPromiseCount）与理性自保
  if (intentionalBetrayals >= 2 || corruptDeals >= 1 || hasXiaScapegoat) {
    return 'C_BYSTANDER'; // NO.24
  }

  // ==================== P1：NO.00 唯一隐藏真结局 ====================
  const no00 = evaluateNo00Invariants(state);
  if (no00.passed) {
    return 'HIDDEN_DAWN'; // NO.00《群星无名 · 华清破晓》
  }

  // ==================== P2：无伴侣时的延毕 / 实际创业破产 ====================
  if (!partnerExists && state.failCount === 2) return 'B_DELAY'; // NO.20
  if (!partnerExists && (v27.startupOutcome === 'BANKRUPT' || state.flags.includes('startup_failed'))) {
    return 'C_STARTUP_FAIL'; // NO.22
  }

  // ==================== P3：孤岛之冬（严格功利条件，绝不误伤 SOLO_VOW 或低社交玩家） ====================
  if (
    !partnerExists &&
    v27.ep6Commitment === 'UNCOMMITTED' &&
    utilitarianCount >= 2 &&
    (academic >= 72 || business >= 72) &&
    network < 32
  ) {
    return 'C_ISLAND'; // NO.26
  }

  // ==================== P4：NO.01 EX 黑金传世 ====================
  if (
    partnerExists &&
    activePartner &&
    activePartner.role === 'PARTNER' &&
    activePartner.windowOutcome === 'SAVED_WITH_MC' &&
    state.failCount === 0 &&
    v27.startupOutcome !== 'BANKRUPT' &&
    !state.flags.includes('startup_failed') &&
    activePartner.affection >= 80 &&
    activePartner.trust >= 72 &&
    academic >= 78 &&
    business >= 76 &&
    wealth >= 55 &&
    savedHeroinesCount >= 2
  ) {
    return 'EX'; // NO.01
  }

  // ==================== P5：NO.02–06 五大唯一挚爱（延毕/破产时由轨道 B 承担并触发逆风相守变体） ====================
  if (partnerExists && activePartner) {
    const mapPartnerEnding: Record<CoreHeroineId, EndingId> = {
      su: 'S_SU',
      lin: 'S_LIN',
      gu: 'S_GU',
      jiang: 'S_JIANG',
      xia: 'S_XIA',
    };
    return mapPartnerEnding[activePartner.id];
  }

  // ==================== P6：NO.07–09 三大独行传奇（严格绑定对应赛道，杜绝跨赛道泄漏） ====================
  const track = v27.ep7Track;
  const isPhdTrack = track === 'phd' || (track === null && state.flags.includes('route_acad'));
  const isStartupTrack =
    track === 'startup' ||
    (track === null && (state.flags.includes('startup_succeeded') || state.flags.includes('startup_failed')));
  const isBigTechTrack = track === 'bigtech' || (track === null && state.flags.includes('route_tech'));

  if (isPhdTrack && academic >= 82 && state.failCount === 0) {
    return 'S_SOLO_ACAD'; // NO.07
  }
  const highRevProfitableMicro =
    v27.startupOutcome === 'PROFITABLE_MICRO' &&
    v27.startupMetrics.monthlyRevenue >= Math.max(18, v27.startupMetrics.monthlyBurn * 1.5) &&
    v27.startupMetrics.validatedUsers >= 200;
  if (
    isStartupTrack &&
    (v27.startupOutcome === 'ANGEL_FUNDED' || highRevProfitableMicro || (track === null && state.flags.includes('startup_succeeded'))) &&
    business >= 72
  ) {
    return 'S_SOLO_FOUNDER'; // NO.08
  }
  if (isBigTechTrack && business >= 78) {
    return 'S_SOLO_TECH'; // NO.09
  }

  // ==================== P7：NO.10–15 A 级群像与多元成就 ====================
  if (confidantOrFriendHighCount >= 3) return 'A_CONFIDANTES'; // NO.10
  if (dormEsports >= 3 && network >= 44) return 'A_ESPORTS'; // NO.14
  if (dormWriting >= 3 && charm >= 44) return 'A_NOVELIST'; // NO.15
  if (
    (v27.startupOutcome === 'PROFITABLE_MICRO' || dormSide >= 2 || state.sideIncomeActive) &&
    wealth >= 66 &&
    (charm >= 55 || network >= 55)
  ) {
    return 'A_SLASH'; // NO.12
  }
  if (isPhdTrack && academic >= 68) {
    return 'A_GRAD'; // NO.13
  }
  if (academic >= 62 && business >= 58 && wealth >= 48) {
    return 'A_WARM_LIFE'; // NO.11
  }

  // ==================== P8：NO.16–21 B 级人间与余韵 ====================
  const isClearlySlipping =
    (academic < 48 && business < 48) ||
    (academic < 68 && business < 46 && state.failCount >= 1);
  if (isClearlySlipping) return 'C_SLIP'; // NO.23

  const isStableTrack = track === 'stable' || (track === null && state.flags.includes('route_steady'));
  if (dormChill >= 4 && energy >= 58 && state.failCount < 2) return 'B_CHILL'; // NO.21
  if (isStableTrack) return 'B_STABLE'; // NO.17
  if (network < 42 && savedHeroinesCount === 0 && (academic >= 56 || business >= 56)) {
    return 'B_LONE'; // NO.19
  }
  if (missedWindowCount >= 2 && (academic >= 52 || business >= 52)) return 'B_BRUSH'; // NO.18
  if (academic >= 48 || business >= 48) return 'B_WIND'; // NO.16

  // ==================== P9：兜底默认 ====================
  return 'C_SLIP'; // NO.23
}

/**
 * 构建毕业四轨独立结算摘要（轨道 A 典藏结局与动态尾声 / 轨道 B 独立职业与创业六态 / 轨道 C 五女主关系与和平分手 / 轨道 D 暗线追踪简报）
 */
export function buildFourTrackSettlement(
  state: SagaState,
  endingId: EndingId,
): FourTrackSettlement {
  const v27 = ensureV27State(state);
  const endDef = ENDINGS_MAP[endingId];
  const cardMeta = ENDING_CARD_META[endingId];
  const dynamicCopy = resolveDynamicEndingCopy(state, endingId);
  const careerId = state.careerEndingId ?? resolveCareerEnding(state);
  const careerDef = CAREER_ENDINGS_MAP[careerId];
  const activePartner = getActivePartnerRecord(v27.relations);
  const amicableBreakups = CORE_HEROINE_IDS.filter(
    (id) => v27.relations[id].role === 'EX_AMICABLE',
  );

  const whistleblowerBadge =
    state.hospitalCount >= 3 && v27.investigationOutcome === 'FORMAL_INVESTIGATION';

  let trackDTitle = '校园风波归于日常';
  let trackDFollowupBrief =
    '本局未发起跨部门暗线联合核查，你把大学四年的重心留给了学业、生活与身边人的冷暖。';

  if (v27.investigationOutcome === 'FORMAL_INVESTIGATION') {
    trackDTitle = whistleblowerBadge
      ? '华清破晓 · 燃尽的吹哨人'
      : '华清破晓 · 跨部门联合立案追踪';
    trackDFollowupBrief =
      '毕业后第八个月，联合核查组移交的完整卷宗落地：涉事的铭盛系空壳咨询、水军外包与违规外包采购链条被正式清退并进入经侦立案程序，陈思远、陆明哲与王主管均被依规追责。没有惊天动地的当庭喧哗，只有一纸冷静的合规公告照亮了下一届华清人的路。';
  } else if (v27.investigationOutcome === 'PARTIAL_AUDIT') {
    trackDTitle = '合规匿名线索 · 局部清查落地';
    trackDFollowupBrief =
      '毕业后半年，你依法提交的合规材料推动了校内招采与赛事评审的局部审计整改：两家空壳外包商被清出校企白名单，虽未触及幕后全链条，却已实打实堵住了最危险的漏洞。';
  } else if (v27.investigationOutcome === 'REJECTED') {
    trackDTitle = '听证卷宗未采信 · 留档备查';
    trackDFollowupBrief =
      '因材料混入无关干扰项或证明边界质询未通过，联合核查组未予采信并退回申请。这也让你明白，真正站得住脚的公义从来需要严守每一寸事实边界。';
  }

  return {
    trackAEndingId: endingId,
    trackACode: cardMeta.serial,
    trackATitle: endDef.title,
    trackAQuote: dynamicCopy.quote,
    trackADesc: dynamicCopy.desc,
    trackAAdversityVariant: dynamicCopy.adversityVariant,
    trackARarityNote: '结局稀有度仅代表达成路径复杂度，不作为人生价值高低评判。',
    trackBCareerTitle: careerDef.title,
    trackBStartupOutcome: v27.startupOutcome,
    trackCPartnerId: activePartner?.id ?? null,
    trackCAmicableBreakups: amicableBreakups,
    trackDOutcome: v27.investigationOutcome,
    trackDTitle,
    trackDFollowupBrief,
    trackDWhistleblowerBadge: whistleblowerBadge,
  };
}
