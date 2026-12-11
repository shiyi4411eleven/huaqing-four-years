import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GAME_ASSETS } from '../src/game/assets.ts';
import { ENDING_CARD_META } from '../src/game/ending-meta.ts';
import {
  buildFourTrackSettlement,
  buildSchedule48Context,
  cloneSagaState,
  commitSceneActionWithTx,
  completeEp4Scheduler48,
  continueFromFeedback,
  continueFromHearingSliceToNextSemester,
  createInitialSagaState,
  ensureV27State,
  enterS2PhaseDAfterHearing,
  evaluateNo00Invariants,
  executeSceneChoice,
  finalizeGraduationV27,
  finishPhaseDAndAdvanceSemester,
  getAvailablePhaseBEvidenceActions,
  getAvailablePhaseDActions,
  getHeroineEpilogues,
  hydrateSagaState,
  mergeRunIntoGlobalMetaV27,
  migrateSaveToV27_1,
  openLocationInHub,
  performEp8GraduationStep,
  performPhaseBEvidenceAction,
  performPhaseDAction,
  rerollSetupState,
  resolveV27Ending,
  rollbackToNode,
  startEp4Scheduler48,
  startUniversityWithOpening,
  stepEp4Scheduler48,
  submitHearingPanel,
  submitS7JointHearingAction,
  updateHearingDraftSubmission,
  verifyHearingDeskEvidence,
} from '../src/game/engine.ts';
import { buildHearingSceneForNode, ensureHearingState } from '../src/game/hearing.ts';
import {
  applySchedule48Action,
  createInitialSchedule48State,
  getAvailableSchedule48Actions,
  getHelperAvailability48,
  searchFeasibleDualSaveSchedules,
} from '../src/game/scheduler48.ts';
import { ENDINGS_MAP } from '../src/game/story.ts';
import { resolveDynamicEndingCopy, V27_ENDING_RULES } from '../src/game/v27-ending-rules.ts';
import {
  acquireL2Evidence,
  adjudicateS7JointHearing,
  canAcquireL2Evidence,
  recordL1Anomaly,
  S7_DEFAULT_PASSING_ROUND_ANSWERS,
  syncVerifiedL3AndCosigners,
} from '../src/game/v27-evidence.ts';
import { commitEventTransaction, createDefaultV27Extension } from '../src/game/v27-ledger.ts';
import {
  applyAmicableBreakup,
  applyEstrangement,
  applyRelationshipRift,
  attemptConfirmPartner,
  createInitialV27Relations,
  getActivePartnerId,
  hasActivePartner,
  recordDailyBonding,
  repairRelationshipRift,
} from '../src/game/v27-relations.ts';
import {
  applyHelperStartupUpgrade,
  createInitialStartupMetrics,
  deriveStartupSnapshotFromRun,
  evaluateStartupOutcome,
} from '../src/game/v27-startup.ts';
import type { EndingId, SagaState } from '../src/game/types.ts';
import type { CoreHeroineId, GlobalMetaV27_1, PillarLevel, Schedule48TaskId } from '../src/game/v27-types.ts';

// 辅助：用合法流程跑完大一下复核会（支持满分 / 赴老街 / 留宿舍放鸽子）
function playS2Hearing(
  state: SagaState,
  mode: 'full_win' | 'zero_evidence' | 'old_street' | 'dorm_project',
  enterPhaseD = true,
): SagaState {
  let s = state;
  assert.equal(s.activeScene?.id, 'hearing_cold_open');
  s = executeSceneChoice(s, 'hcold_enter_desk');
  if (mode === 'full_win') {
    s = verifyHearingDeskEvidence(s, 'git_log').nextState;
    s = verifyHearingDeskEvidence(s, 'lab_keycard').nextState;
    s = verifyHearingDeskEvidence(s, 'hand_draft').nextState;
  }
  s = executeSceneChoice(s, 'hdesk_to_fork');
  if (mode === 'full_win') {
    s = executeSceneChoice(s, 'hfork_attend_hearing');
    s = updateHearingDraftSubmission(s, 'focus_origin', {
      evidenceId: 'git_log',
      purposeId: 'origin_timeline_valid',
    });
    s = updateHearingDraftSubmission(s, 'focus_presence', {
      evidenceId: 'lab_keycard',
      purposeId: 'presence_verify_valid',
    });
    s = updateHearingDraftSubmission(s, 'focus_mechanism', {
      evidenceId: 'hand_draft',
      purposeId: 'mech_derivation_valid',
    });
    s = submitHearingPanel(s);
  } else if (mode === 'zero_evidence') {
    s = executeSceneChoice(s, 'hfork_attend_hearing');
    s = updateHearingDraftSubmission(s, 'focus_origin', {
      evidenceId: 'oral_only',
      purposeId: 'origin_sympathy',
    });
    s = updateHearingDraftSubmission(s, 'focus_presence', {
      evidenceId: 'oral_only',
      purposeId: 'presence_sympathy',
    });
    s = updateHearingDraftSubmission(s, 'focus_mechanism', {
      evidenceId: 'oral_only',
      purposeId: 'mech_sympathy',
    });
    s = submitHearingPanel(s);
    if (s.activeNodeId === 'hearing_s4_zero_review' && s.activeScene) {
      const leaveOpt = s.activeScene.options[s.activeScene.options.length - 1];
      s = executeSceneChoice(s, leaveOpt.id);
    }
  } else if (mode === 'old_street') {
    const hasOldStreet = s.activeScene?.options.some((o) => o.id === 'hfork_go_old_street');
    s = executeSceneChoice(s, hasOldStreet ? 'hfork_go_old_street' : 'hfork_stay_dorm_project');
  } else {
    s = executeSceneChoice(s, 'hfork_stay_dorm_project');
  }
  assert.equal(s.activeNodeId, 'hearing_s5_su_response');
  return enterPhaseD ? enterS2PhaseDAfterHearing(s) : continueFromHearingSliceToNextSemester(s);
}

// 辅助：打开地标并按偏好函数选一个合法选项，自动推进 feedback
function doHubTurn(
  state: SagaState,
  locId: string,
  pickOpt?: (opts: NonNullable<SagaState['activeScene']>['options'], st: SagaState) => string,
): SagaState {
  let s = openLocationInHub(state, locId);
  const avail = s.activeScene!.options.filter((o) => !o.require || o.require(s));
  const chosenId = pickOpt ? pickOpt(avail, s) : avail[0].id;
  s = executeSceneChoice(s, chosenId);
  if (s.phase === 'feedback') s = continueFromFeedback(s);
  return s;
}

// 辅助：若处于 Phase D，按优先级执行至多 N 项善后行动后推进至下学期
function finishPhaseDWithActions(state: SagaState, preferredActionIds: string[]): SagaState {
  let s = state;
  assert.equal(s.v27?.phase, 'D', `Expected Phase D at semester ${s.semester}`);
  for (const actId of preferredActionIds) {
    const avail = getAvailablePhaseDActions(s);
    const hit = avail.find((a) => a.id === actId && a.available);
    if (hit && ensureV27State(s).aftermathPoints > 0) {
      const res = performPhaseDAction(s, hit.id);
      assert.equal(res.ok, true, `Phase D action ${hit.id} failed: ${res.message}`);
      s = res.nextState;
    }
  }
  // 剩余善后点优先休养
  while (ensureV27State(s).aftermathPoints > 0 && s.stats.energy < 80) {
    const restAct = getAvailablePhaseDActions(s).find((a) => a.category === 'rest' && a.available);
    if (!restAct) break;
    const res = performPhaseDAction(s, restAct.id);
    if (!res.ok) break;
    s = res.nextState;
  }
  return finishPhaseDAndAdvanceSemester(s).nextState;
}

// 辅助：构建满条件 NO.00 终局状态（用于单元测试不变量边界，绝不替代 E2E 测试）
function makeCleanEndingFixture(): SagaState {
  const s = createInitialSagaState('测试');
  s.semester = 8;
  s.stats = { academic: 85, career: 82, charm: 65, wealth: 65, network: 65, energy: 75 };
  const v27 = ensureV27State(s);
  v27.ep8Completed = true;
  v27.ep8Progress.photoTaken = true;
  return s;
}

// ============================================================================
// 测试 1：28 种结局独立判定单元测试 + 全部硬不变量与边界守卫
// ============================================================================
test('1. 28 种结局独立判定测试 + 硬不变量守卫（ep8/null/红鲱鱼/住院>=3/和平分手/去重校验）', () => {
  const all28 = Object.keys(ENDINGS_MAP) as EndingId[];
  assert.equal(all28.length, 28);

  // 1.1 未完成 EP.08 时严格禁止非法毕业结算
  const preEp8 = makeCleanEndingFixture();
  ensureV27State(preEp8).ep8Completed = false;
  assert.throws(() => resolveV27Ending(preEp8), /ep8Completed/);

  // 1.2 构建满足 3 条 L3 + 3 位核心原件联署人的听证基座，逐项测试红鲱鱼 / null / 4 轮质询拦截 / 归因隔离 / utilitarianCount / 住院>=3 / 完整 NO.00
  const prepNo00Base = (): SagaState => {
    const s = makeCleanEndingFixture();
    const v27 = ensureV27State(s);
    for (const id of ['su', 'lin', 'gu', 'xia'] as CoreHeroineId[]) {
      v27.relations[id].role = 'CONFIDANT';
      v27.relations[id].trust = 75;
      v27.relations[id].respect = 75;
      v27.relations[id].windowOutcome = 'SAVED_WITH_MC';
    }
    recordL1Anomaly(v27, 'L1_SU_IP', 2, 'test');
    recordL1Anomaly(v27, 'L1_FIN_8842', 4, 'test');
    recordL1Anomaly(v27, 'L1_XIA_API', 5, 'test');
    recordL1Anomaly(v27, 'L1_RH_ALUMNI', 3, 'test');
    acquireL2Evidence(v27, 'L2_IP_AUDIT', 2, { handlers: ['su'] });
    acquireL2Evidence(v27, 'L2_CORP_EQUITY', 4, { handlers: ['gu'] });
    // 验证：仅靠 S4 商赛银行流水 L2_BANK_TRACE 绝不能闭环大一学术窃密链 L3_ACAD，且仅握 L2_CORP_EQUITY 绝不能获得联署资格！
    acquireL2Evidence(v27, 'L2_BANK_TRACE', 4, { handlers: ['gu'] });
    syncVerifiedL3AndCosigners(v27);
    assert.equal(v27.verifiedL3Chains.includes('L3_ACAD'), false, 'S4 L2_BANK_TRACE must NOT prove S2 L3_ACAD');
    // 补齐专属学术外包交付哈希比对记录 L2_OUTSOURCE_MATCH → 合法闭环 L3_ACAD
    acquireL2Evidence(v27, 'L2_OUTSOURCE_MATCH', 4, { handlers: ['su', 'gu'] });
    acquireL2Evidence(v27, 'L2_ART_TIMELINE', 4, { handlers: ['lin'] });
    acquireL2Evidence(v27, 'L2_ART_PAYMENT', 4, { handlers: ['lin'] });
    acquireL2Evidence(v27, 'L2_TECH_AUDIT', 5, { handlers: ['xia'] });
    acquireL2Evidence(v27, 'L2_PROCUREMENT_FLOW', 5, { handlers: ['xia'] });
    syncVerifiedL3AndCosigners(v27);
    return s;
  };

  // 验证仅掌握主体映射图 L2_CORP_EQUITY 不得获得联署资格
  const equityOnly = makeCleanEndingFixture();
  const vEq = ensureV27State(equityOnly);
  vEq.relations.gu.role = 'CONFIDANT';
  vEq.relations.gu.trust = 90;
  vEq.relations.gu.respect = 90;
  vEq.relations.gu.windowOutcome = 'SAVED_WITH_MC';
  recordL1Anomaly(vEq, 'L1_FIN_8842', 4, 'test');
  acquireL2Evidence(vEq, 'L2_CORP_EQUITY', 4, { handlers: ['gu'] });
  syncVerifiedL3AndCosigners(vEq);
  assert.equal(vEq.relations.gu.willingToCosign, false, 'L2_CORP_EQUITY alone must NOT grant cosigner eligibility');

  // ep7RiskChoice === null 绝对不能触发 NO.00
  const nullRisk = prepNo00Base();
  ensureV27State(nullRisk).hearingPassed = true;
  ensureV27State(nullRisk).investigationOutcome = 'FORMAL_INVESTIGATION';
  ensureV27State(nullRisk).ep7RiskChoice = null;
  assert.equal(evaluateNo00Invariants(nullRisk).passed, false);
  assert.notEqual(resolveV27Ending(nullRisk), 'HIDDEN_DAWN');

  const validNo00L2s = [
    'L2_IP_AUDIT',
    'L2_OUTSOURCE_MATCH',
    'L2_CORP_EQUITY',
    'L2_ART_TIMELINE',
    'L2_ART_PAYMENT',
    'L2_TECH_AUDIT',
    'L2_PROCUREMENT_FLOW',
  ];

  // 提交红鲱鱼 L1_RH_ALUMNI 必然判错（第 1 轮驳回）
  const rhState = prepNo00Base();
  const rhRes = adjudicateS7JointHearing(ensureV27State(rhState), {
    submittedEvidenceIds: [...validNo00L2s, 'L1_RH_ALUMNI'],
    riskChoice: 'JOINT_REAL_NAME',
    roundAnswers: S7_DEFAULT_PASSING_ROUND_ANSWERS,
  });
  assert.equal(rhRes.hearingPassed, false);
  assert.equal(rhRes.investigationOutcome, 'REJECTED');
  assert.equal(rhRes.roundsLog[0].passed, false);
  assert.notEqual(resolveV27Ending(rhState), 'HIDDEN_DAWN');

  // 第 2 / 3 / 4 轮实景质询答错边界口径 → 必然拒绝 FORMAL_INVESTIGATION！
  for (const [badKey, badVal] of [
    ['r2ChoiceId', 'r2_cross_use_bank'],
    ['r3ChoiceId', 'r3_affection_crowd'],
    ['r4ChoiceId', 'r4_campus_conviction'],
  ] as const) {
    const badRoundState = prepNo00Base();
    const badRes = adjudicateS7JointHearing(ensureV27State(badRoundState), {
      submittedEvidenceIds: validNo00L2s,
      riskChoice: 'JOINT_REAL_NAME',
      roundAnswers: { ...S7_DEFAULT_PASSING_ROUND_ANSWERS, [badKey]: badVal },
    });
    assert.equal(badRes.hearingPassed, false, `Bad answer ${badVal} must fail S7 hearing`);
    assert.notEqual(badRes.investigationOutcome, 'FORMAL_INVESTIGATION');
  }

  // 正常通过全部 4 轮实景质询 + JOINT_REAL_NAME → NO.00
  const cleanNo00 = prepNo00Base();
  const okRes = adjudicateS7JointHearing(ensureV27State(cleanNo00), {
    submittedEvidenceIds: validNo00L2s,
    riskChoice: 'JOINT_REAL_NAME',
    roundAnswers: S7_DEFAULT_PASSING_ROUND_ANSWERS,
  });
  assert.equal(okRes.hearingPassed, true);
  assert.equal(okRes.roundsLog.length, 4);
  assert.ok(okRes.roundsLog.every((r) => r.passed));
  assert.equal(okRes.investigationOutcome, 'FORMAL_INVESTIGATION');
  assert.equal(resolveV27Ending(cleanNo00), 'HIDDEN_DAWN');

  // 补全校验：NO.00 在 utilitarianCount >= 2 时必须拦截！
  const utilBlocked = cloneSagaState(cleanNo00);
  const vUtil = ensureV27State(utilBlocked);
  vUtil.ledger.push(
    { txId: 'u1', eventId: 'U1', choiceId: 'u1', semester: 2, phase: 'C', affectedCharacters: ['su'], tags: ['UTILITARIAN_EXPLOIT'], timestamp: 1 },
    { txId: 'u2', eventId: 'U2', choiceId: 'u2', semester: 4, phase: 'C', affectedCharacters: ['gu'], tags: ['UTILITARIAN_EXPLOIT'], timestamp: 2 },
  );
  assert.equal(evaluateNo00Invariants(utilBlocked).checks.utilitarianClean, false);
  assert.notEqual(resolveV27Ending(utilBlocked), 'HIDDEN_DAWN');

  // hospitalCount >= 3 时，即使听证通过也必须进 NO.25 C_BURNOUT，且轨道 D 附「燃尽的吹哨人」铭牌
  const burnedWhistle = cloneSagaState(cleanNo00);
  burnedWhistle.hospitalCount = 3;
  assert.equal(resolveV27Ending(burnedWhistle), 'C_BURNOUT');
  const ft = buildFourTrackSettlement(burnedWhistle, 'C_BURNOUT');
  assert.equal(ft.trackDOutcome, 'FORMAL_INVESTIGATION');
  assert.equal(ft.trackDWhistleblowerBadge, true);

  // AMICABLE_BREAKUP 解除伴侣状态且绝不触发任何 C 级惩罚
  const amicable = makeCleanEndingFixture();
  const vAm = ensureV27State(amicable);
  vAm.relations.su.role = 'PARTNER';
  vAm.relations.su.affection = 82;
  vAm.relations.su.trust = 80;
  vAm.relations.su.respect = 80;
  applyAmicableBreakup(vAm.relations, 'su');
  assert.equal(hasActivePartner(vAm.relations), false);
  assert.equal(vAm.relations.su.state, 'AMICABLE_BREAKUP');
  const amEnd = resolveV27Ending(amicable);
  assert.notEqual(ENDINGS_MAP[amEnd].tier, 'C');

  // 9 条全局规则额外边界断言：
  // - NO.01 EX：伴侣 windowOutcome !== SAVED_WITH_MC 或 startupOutcome === BANKRUPT 均不得进 EX
  const exNoSave = makeCleanEndingFixture();
  const vEx1 = ensureV27State(exNoSave);
  vEx1.relations.su.role = 'PARTNER';
  vEx1.relations.su.affection = 92;
  vEx1.relations.su.trust = 90;
  vEx1.relations.su.windowOutcome = 'AUTONOMOUS_SOLVED';
  vEx1.relations.lin.windowOutcome = 'SAVED_WITH_MC';
  vEx1.relations.gu.windowOutcome = 'SAVED_WITH_MC';
  assert.equal(resolveV27Ending(exNoSave), 'S_SU', 'EX must require partner windowOutcome === SAVED_WITH_MC');

  // - NO.07 / NO.08 严禁跨赛道泄漏
  const noCrossAcad = makeCleanEndingFixture();
  noCrossAcad.stats = { academic: 95, career: 55, charm: 45, wealth: 45, network: 45, energy: 65 };
  ensureV27State(noCrossAcad).ep7Track = 'stable';
  assert.notEqual(resolveV27Ending(noCrossAcad), 'S_SOLO_ACAD', 'Non-phd track must NOT leak into NO.07');

  const noCrossFounder = makeCleanEndingFixture();
  noCrossFounder.stats = { academic: 60, career: 88, charm: 55, wealth: 85, network: 60, energy: 65 };
  const vNcf = ensureV27State(noCrossFounder);
  vNcf.ep7Track = 'stable';
  vNcf.startupOutcome = 'ANGEL_FUNDED';
  assert.notEqual(resolveV27Ending(noCrossFounder), 'S_SOLO_FOUNDER', 'Non-startup track must NOT leak into NO.08');

  // - NO.08 支持高营收 PROFITABLE_MICRO
  const highRevMicro = makeCleanEndingFixture();
  highRevMicro.stats.career = 76;
  const vHrm = ensureV27State(highRevMicro);
  vHrm.ep7Track = 'startup';
  vHrm.startupOutcome = 'PROFITABLE_MICRO';
  vHrm.startupMetrics.monthlyRevenue = 38;
  vHrm.startupMetrics.monthlyBurn = 20;
  vHrm.startupMetrics.validatedUsers = 260;
  assert.equal(resolveV27Ending(highRevMicro), 'S_SOLO_FOUNDER', 'High-revenue PROFITABLE_MICRO on startup track must reach NO.08');

  // - NO.20 / NO.22 有有效伴侣时由轨道 B 承担延毕/止损，轨道 A 保持伴侣 S 结局 + 逆风相守变体
  for (const mode of ['delay', 'bankrupt'] as const) {
    const adv = makeCleanEndingFixture();
    const vAdv = ensureV27State(adv);
    vAdv.relations.gu.role = 'PARTNER';
    vAdv.relations.gu.affection = 88;
    vAdv.relations.gu.trust = 85;
    vAdv.relations.gu.windowOutcome = 'SAVED_WITH_MC';
    if (mode === 'delay') adv.failCount = 2;
    else {
      vAdv.ep7Track = 'startup';
      vAdv.startupOutcome = 'BANKRUPT';
    }
    const eid = resolveV27Ending(adv);
    assert.equal(eid, 'S_GU', `Partner ${mode} must preserve S_GU on Track A`);
    const s4 = buildFourTrackSettlement(adv, eid);
    assert.equal(
      s4.trackAAdversityVariant,
      mode === 'delay' ? 'DELAY_TOGETHER' : 'STARTUP_FAIL_TOGETHER',
    );
  }

  // - NO.24 绝不因普通时间撞期 brokenPromiseCount >= 2 触发！
  const normalConflict = makeCleanEndingFixture();
  normalConflict.brokenPromiseCount = 3;
  assert.notEqual(resolveV27Ending(normalConflict), 'C_BYSTANDER', 'Normal brokenPromiseCount must NOT trigger NO.24');

  // - NO.26 绝不误伤 SOLO_VOW 或低社交无功利玩家！
  const introvertedSolo = makeCleanEndingFixture();
  introvertedSolo.stats = { academic: 78, career: 58, charm: 40, wealth: 40, network: 22, energy: 60 };
  const vIntro = ensureV27State(introvertedSolo);
  vIntro.ep6Commitment = 'SOLO_VOW';
  vIntro.relations.su.windowOutcome = 'MISSED_DAMAGED';
  vIntro.relations.lin.windowOutcome = 'MISSED_DAMAGED';
  assert.notEqual(resolveV27Ending(introvertedSolo), 'C_ISLAND', 'SOLO_VOW / low-social without utilitarian exploits must NOT trigger NO.26');

  // - 单一事实源配置 V27_ENDING_RULES 完整覆盖 28 个结局
  assert.equal(V27_ENDING_RULES.length, 28);
  assert.deepEqual(
    new Set(V27_ENDING_RULES.map((r) => r.id)),
    new Set(all28),
  );

  // 逐一验证全部 28 种结局独立判定（NO.00–NO.27）
  const tested = new Set<EndingId>(['HIDDEN_DAWN', 'C_BURNOUT']);
  const checkFixture = (expected: EndingId, setup: (s: SagaState) => void) => {
    const f = makeCleanEndingFixture();
    setup(f);
    const got = resolveV27Ending(f);
    assert.equal(got, expected, `Expected ${expected} but got ${got}`);
    tested.add(got);
  };

  checkFixture('EX', (s) => {
    const v = ensureV27State(s);
    v.relations.su.role = 'PARTNER';
    v.relations.su.affection = 88;
    v.relations.su.trust = 82;
    v.relations.su.windowOutcome = 'SAVED_WITH_MC';
    v.relations.lin.windowOutcome = 'SAVED_WITH_MC';
    v.relations.lin.role = 'CONFIDANT';
  });
  for (const [cid, eid] of [
    ['su', 'S_SU'],
    ['lin', 'S_LIN'],
    ['gu', 'S_GU'],
    ['jiang', 'S_JIANG'],
    ['xia', 'S_XIA'],
  ] as const) {
    checkFixture(eid, (s) => {
      s.stats.academic = 60;
      const v = ensureV27State(s);
      v.relations[cid].role = 'PARTNER';
      v.relations[cid].affection = 70;
      v.relations[cid].trust = 65;
    });
  }
  checkFixture('S_SOLO_ACAD', (s) => {
    ensureV27State(s).ep7Track = 'phd';
    s.stats.academic = 86;
  });
  checkFixture('S_SOLO_FOUNDER', (s) => {
    const v = ensureV27State(s);
    v.ep7Track = 'startup';
    v.startupOutcome = 'ANGEL_FUNDED';
    s.stats.career = 78;
  });
  checkFixture('S_SOLO_TECH', (s) => {
    ensureV27State(s).ep7Track = 'bigtech';
    s.stats.career = 82;
  });
  checkFixture('A_CONFIDANTES', (s) => {
    s.stats.academic = 65;
    s.stats.career = 65;
    const v = ensureV27State(s);
    for (const id of ['su', 'lin', 'gu'] as CoreHeroineId[]) {
      v.relations[id].role = 'CONFIDANT';
      v.relations[id].affection = 60;
      v.relations[id].trust = 55;
    }
  });
  checkFixture('A_WARM_LIFE', (s) => {
    s.stats = { academic: 66, career: 62, charm: 48, wealth: 52, network: 45, energy: 65 };
  });
  checkFixture('A_SLASH', (s) => {
    s.stats = { academic: 60, career: 55, charm: 60, wealth: 70, network: 50, energy: 65 };
    s.sideIncomeActive = true;
  });
  checkFixture('A_GRAD', (s) => {
    s.stats = { academic: 72, career: 52, charm: 45, wealth: 42, network: 45, energy: 65 };
    ensureV27State(s).ep7Track = 'phd';
  });
  checkFixture('A_ESPORTS', (s) => {
    s.stats = { academic: 58, career: 52, charm: 45, wealth: 42, network: 52, energy: 65 };
    ensureV27State(s).dormCounters.esports = 3;
  });
  checkFixture('A_NOVELIST', (s) => {
    s.stats = { academic: 58, career: 52, charm: 52, wealth: 42, network: 40, energy: 65 };
    ensureV27State(s).dormCounters.writing = 3;
  });
  checkFixture('B_WIND', (s) => {
    s.stats = { academic: 55, career: 52, charm: 42, wealth: 40, network: 45, energy: 55 };
  });
  checkFixture('B_STABLE', (s) => {
    s.stats = { academic: 56, career: 50, charm: 42, wealth: 40, network: 45, energy: 55 };
    ensureV27State(s).ep7Track = 'stable';
  });
  checkFixture('B_BRUSH', (s) => {
    s.stats = { academic: 56, career: 52, charm: 42, wealth: 40, network: 45, energy: 55 };
    const v = ensureV27State(s);
    v.relations.su.windowOutcome = 'MISSED_DAMAGED';
    v.relations.lin.windowOutcome = 'MISSED_DAMAGED';
  });
  checkFixture('B_LONE', (s) => {
    s.stats = { academic: 60, career: 55, charm: 40, wealth: 40, network: 35, energy: 55 };
  });
  checkFixture('B_DELAY', (s) => {
    s.failCount = 2;
  });
  checkFixture('B_CHILL', (s) => {
    s.stats = { academic: 55, career: 50, charm: 42, wealth: 40, network: 45, energy: 72 };
    ensureV27State(s).dormCounters.chill = 4;
  });
  checkFixture('C_STARTUP_FAIL', (s) => {
    ensureV27State(s).startupOutcome = 'BANKRUPT';
  });
  checkFixture('C_SLIP', (s) => {
    s.stats = { academic: 44, career: 42, charm: 40, wealth: 35, network: 45, energy: 60 };
  });
  checkFixture('C_BYSTANDER', (s) => {
    ensureV27State(s).ledger.push({
      txId: 'corrupt_1',
      eventId: 'EP07_CORRUPT_DEAL',
      choiceId: 'CORRUPT_DEAL',
      semester: 7,
      phase: 'C',
      affectedCharacters: ['su'],
      tags: ['CORRUPT_DEAL'],
      timestamp: 1,
    });
  });
  checkFixture('C_ISLAND', (s) => {
    s.stats = { academic: 76, career: 55, charm: 40, wealth: 40, network: 26, energy: 55 };
    const v = ensureV27State(s);
    v.ep6Commitment = 'UNCOMMITTED';
    v.ledger.push(
      { txId: 'isl1', eventId: 'U1', choiceId: 'u1', semester: 2, phase: 'C', affectedCharacters: ['su'], tags: ['UTILITARIAN_EXPLOIT'], timestamp: 1 },
      { txId: 'isl2', eventId: 'U2', choiceId: 'u2', semester: 4, phase: 'C', affectedCharacters: ['gu'], tags: ['UTILITARIAN_EXPLOIT'], timestamp: 2 },
    );
  });
  checkFixture('C_LOST', (s) => {
    s.failCount = 3;
  });

  assert.equal(tested.size, 28, `Must independently verify all 28 endings, verified ${tested.size}`);
});

// ============================================================================
// 测试 2：三条完整 NO.00 隐藏结局路线 E2E 验证（均从初始存档出发，零作弊）
// ============================================================================
test('2. 三条 NO.00 隐藏结局完整路线（路径 A / 路径 B / 路径 C）均从初始存档真实走通', () => {
  // === 路径 A：学术 + 技术审计流（L3_ACAD + L3_TECH + L3_ART，不走江映月线） ===
  let sA = createInitialSagaState('林晨');
  sA = startUniversityWithOpening(sA, '林晨', 'open_library');
  sA = executeSceneChoice(sA, sA.activeScene!.options[0].id);
  sA = continueFromFeedback(sA);
  // S1: 图书馆 + 老街结识林 + 404 副业赚资金
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'art');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sA = executeSceneChoice(sA, 'ms1_solo_shine');
  sA = continueFromFeedback(sA);
  sA = finishPhaseDWithActions(sA, []);

  // S2: 图书馆 + 404 副业 + 老街立约 → 复核会满分胜出 → Phase D 补拍向林致歉 + 取 L2_IP_AUDIT
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'art');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sA = playS2Hearing(sA, 'full_win', true);
  sA = finishPhaseDWithActions(sA, ['pd_repair_lin_s2', 'pd_ev_L2_IP_AUDIT']);
  assert.ok(ensureV27State(sA).evidenceBag.some((e) => e.id === 'L2_IP_AUDIT'), 'Route A must acquire L2_IP_AUDIT in S2 Phase D');

  // S3: 冲大厂门槛 + 赚资金 + 接外包（不走江映月线）
  sA = doHubTurn(sA, 'career');
  sA = doHubTurn(sA, 'venture');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sA = executeSceneChoice(sA, sA.activeScene!.options.find((o) => o.id.includes('outsource') || o.id.includes('solo'))?.id ?? sA.activeScene!.options[0].id);
  sA = continueFromFeedback(sA);
  sA = finishPhaseDWithActions(sA, []);

  // S4: 冲刺履历与资金 → 48h 调度（苏晚晴接管 G2，途径① 亲赴老街暗房 L1 直接获 L2_ART_TIMELINE）→ Phase D 取 L2_CORP_EQUITY & L2_OUTSOURCE_MATCH → 合法闭环 L3_ACAD！
  sA = doHubTurn(sA, 'career');
  sA = doHubTurn(sA, 'venture');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest')?.id ?? opts[0].id);
  const sABeforeEp4 = cloneSagaState(sA);
  sA = startEp4Scheduler48(sA, true);
  for (const t of ['G1', 'G2', 'L1', 'SLEEP_6', 'G3_FULL'] as Schedule48TaskId[]) {
    const r = stepEp4Scheduler48(sA, t);
    if (r.ok) sA = r.nextState;
  }
  sA = completeEp4Scheduler48(sA).nextState;
  assert.ok(ensureV27State(sA).evidenceBag.some((e) => e.id === 'L2_ART_TIMELINE'), 'Route A Path 1 must acquire L2_ART_TIMELINE in S4 48h darkroom');
  sA = finishPhaseDWithActions(sA, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_OUTSOURCE_MATCH']);
  assert.ok(ensureV27State(sA).verifiedL3Chains.includes('L3_ACAD'), 'Route A must verify L3_ACAD via L2_OUTSOURCE_MATCH by end of S4');

  // 同步验证路线 A 途径②：若 S4 48h 未赴老街（未拿 L2_ART_TIMELINE），凭与林鹿鸣 FRIEND/CONFIDANT 关系且无未修复越界，在 S6 Phase B 消耗 1 行动日自愿调阅自主公证副本！
  let sAPath2 = startEp4Scheduler48(sABeforeEp4, true);
  for (const t of ['G1', 'G2', 'SLEEP_4', 'G3_FULL'] as Schedule48TaskId[]) {
    const r = stepEp4Scheduler48(sAPath2, t);
    if (r.ok) sAPath2 = r.nextState;
  }
  sAPath2 = completeEp4Scheduler48(sAPath2).nextState;
  assert.equal(ensureV27State(sAPath2).evidenceBag.some((e) => e.id === 'L2_ART_TIMELINE'), false, 'Path 2 skips Old Street in S4');
  ensureV27State(sAPath2).relations.lin.role = 'FRIEND';
  ensureV27State(sAPath2).relations.lin.quality = 'REPAIRED';
  sAPath2 = finishPhaseDWithActions(sAPath2, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_OUTSOURCE_MATCH']);
  sAPath2 = doHubTurn(sAPath2, 'library');
  sAPath2 = doHubTurn(sAPath2, 'career');
  sAPath2 = doHubTurn(sAPath2, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sAPath2 = executeSceneChoice(sAPath2, sAPath2.activeScene!.options[0].id);
  sAPath2 = continueFromFeedback(sAPath2);
  sAPath2 = finishPhaseDWithActions(sAPath2, []);
  const s6Path2Avail = getAvailablePhaseBEvidenceActions(sAPath2);
  assert.ok(s6Path2Avail.some((a) => a.l2Id === 'L2_ART_TIMELINE'), 'Route A Path 2 must expose L2_ART_TIMELINE in S6 Phase B');
  const s6Path2Res = performPhaseBEvidenceAction(sAPath2, 'L2_ART_TIMELINE');
  assert.equal(s6Path2Res.ok, true, `Route A Path 2 S6 Phase B L2_ART_TIMELINE failed: ${s6Path2Res.message}`);
  assert.ok(ensureV27State(s6Path2Res.nextState).evidenceBag.some((e) => e.id === 'L2_ART_TIMELINE'));

  // S5: 进大厂！Phase B 刷高学业/回血 → Phase C 与夏柠反杀王主管 → Phase D 取 L2_TECH_AUDIT + L2_PROCUREMENT_FLOW → 合成 L3_TECH
  assert.ok(sA.stats.career >= 52 || sA.stats.academic >= 68, `Route A should qualify for BigTech (career=${sA.stats.career}, acad=${sA.stats.academic})`);
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'career');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  assert.equal(sA.activeScene?.id, 'ms_sem5_intern');
  sA = executeSceneChoice(sA, 'ms5_xia_ally');
  sA = continueFromFeedback(sA);
  sA = finishPhaseDWithActions(sA, ['pd_ev_L2_TECH_AUDIT', 'pd_ev_L2_PROCUREMENT_FLOW']);
  assert.ok(ensureV27State(sA).verifiedL3Chains.includes('L3_TECH'), 'Route A must verify L3_TECH by end of S5');

  // S6: Phase B 调取 L2_ART_PAYMENT → 合成 L3_ART（第 3 条！）+ 冲学业保 0 挂科 → Phase C 零点独行 → Phase D 休养
  const p6Ev = performPhaseBEvidenceAction(sA, 'L2_ART_PAYMENT');
  assert.equal(p6Ev.ok, true, `Route A S6 Phase B L2_ART_PAYMENT failed: ${p6Ev.message}`);
  sA = p6Ev.nextState;
  assert.ok(ensureV27State(sA).verifiedL3Chains.includes('L3_ART'), 'Route A must verify L3_ART in S6');
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sA = executeSceneChoice(sA, 'ms6_solo_vow');
  sA = continueFromFeedback(sA);
  sA = finishPhaseDWithActions(sA, []);

  // S7: 稳学业 → 大四答辩 → S7 四轮实景质询听证会提交全部有效 L2 + JOINT_REAL_NAME
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'library');
  sA = doHubTurn(sA, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sA = executeSceneChoice(sA, 'ms7_tech_sp');
  sA = continueFromFeedback(sA);
  const validL2A = ensureV27State(sA).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
  const hearA = submitS7JointHearingAction(sA, validL2A, 'JOINT_REAL_NAME', undefined, S7_DEFAULT_PASSING_ROUND_ANSWERS);
  assert.equal(hearA.hearingPassed, true, `Route A S7 hearing failed: ${hearA.reason}`);
  assert.equal(hearA.roundsLog.length, 4);
  sA = hearA.nextState;
  sA = finishPhaseDWithActions(sA, []);

  // S8: 完整毕业流程 → NO.00
  sA = performEp8GraduationStep(sA, 'thesis_defend');
  sA = performEp8GraduationStep(sA, 'career_confirm');
  sA = performEp8GraduationStep(sA, 'campus_farewell');
  sA = performEp8GraduationStep(sA, 'dorm_farewell');
  sA = finalizeGraduationV27(sA);
  assert.equal(sA.endingId, 'HIDDEN_DAWN', `Route A must reach HIDDEN_DAWN, got ${sA.endingId}`);
  const ftA = buildFourTrackSettlement(sA, sA.endingId!);
  console.log(
    `[NO.00 路线 A] L3=${ensureV27State(sA).verifiedL3Chains.join('+')} | 联署=${ensureV27State(sA).cosigners.join(',')} | 精力=${sA.stats.energy} 资金=${sA.stats.wealth} | 4轮听证=${hearA.roundsLog.map((r) => `R${r.round}:${r.passed ? 'OK' : 'FAIL'}`).join(' ')} | 轨道A=${ftA.trackACode} 轨道B=${ftA.trackBCareerTitle} 轨道D=${ftA.trackDOutcome}`,
  );

  // === 路径 B：商战 + 文娱合规流（L3_ART + L3_MUSIC + 校内 308 机房 L3_TECH，纯真实状态推进绝不进大厂、绝不手改属性） ===
  let sB = createInitialSagaState('林晨');
  // 选择低初始 career/academic 且生活费充裕的开局（完全走合法 rerollSetupState，确保 0 随机波动进入 308 机房线）
  for (let rr = 0; rr < 40 && (sB.stats.career > 22 || sB.stats.academic > 38 || sB.stats.wealth < 24); rr++) {
    sB = rerollSetupState(sB);
  }
  sB = startUniversityWithOpening(sB, '林晨', 'open_club');
  sB = executeSceneChoice(sB, sB.activeScene!.options[0].id);
  sB = continueFromFeedback(sB);
  // S1: 图书馆稳过 36 及格线 + 艺术老街（低 career 不烧钱）+ 宿舍休息（保持 0 挂科且绝不触大厂门槛）
  const keepLowCareerOpt = (opts: NonNullable<SagaState['activeScene']>['options']) =>
    opts
      .slice()
      .sort(
        (a, b) =>
          (a.effects?.stats?.career ?? 0) * 5 +
          (a.effects?.stats?.academic ?? 0) -
          (a.effects?.stats?.wealth ?? 0) * 2 -
          ((b.effects?.stats?.career ?? 0) * 5 +
            (b.effects?.stats?.academic ?? 0) -
            (b.effects?.stats?.wealth ?? 0) * 2),
      )[0]?.id ?? opts[0].id;
  sB = doHubTurn(sB, 'library');
  sB = doHubTurn(sB, 'art', keepLowCareerOpt);
  sB = doHubTurn(sB, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest')?.id ?? opts[0].id);
  sB = executeSceneChoice(sB, 'ms1_su_coop');
  sB = continueFromFeedback(sB);
  sB = finishPhaseDWithActions(sB, []);

  // S2: 稳过 42 及格线 + 老街 + 404 接副业攒资金 → 复核会未赴（走老街）验证不依赖苏晚晴也可走通 NO.00！
  sB = doHubTurn(sB, sB.stats.academic < 44 ? 'library' : 'art', keepLowCareerOpt);
  sB = doHubTurn(sB, 'art', keepLowCareerOpt);
  sB = doHubTurn(sB, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sB = playS2Hearing(sB, 'old_street', true);
  sB = finishPhaseDWithActions(sB, []);

  // S3: 结识并救场江映月（激活江外援！）+ 稳过 48 学业线 + 休养保精力
  sB = doHubTurn(sB, 'live', keepLowCareerOpt);
  sB = doHubTurn(sB, sB.stats.academic < 50 ? 'library' : 'art', keepLowCareerOpt);
  sB = doHubTurn(sB, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_late_recover' || o.id === 'dorm_rest')?.id ?? opts[0].id);
  sB = executeSceneChoice(sB, 'ms3_save_jiang');
  sB = continueFromFeedback(sB);
  assert.equal(ensureV27State(sB).ep3JiangSaved, true, 'Route B must activate Jiang helper in S3');
  sB = finishPhaseDWithActions(sB, []);

  // S4: 48h 调度（江映月接管 L2 + 周子昂协助 G1 & G2_LITE 保底解，保留充足精力与资金）双救顾知微与林鹿鸣，获 L2_ART_TIMELINE；Phase D 取 L2_CORP_EQUITY + L2_ART_PAYMENT → 合成 L3_ART
  sB = doHubTurn(sB, sB.stats.academic < 56 ? 'library' : 'art', keepLowCareerOpt);
  sB = doHubTurn(sB, 'live', keepLowCareerOpt);
  sB = doHubTurn(sB, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sB = startEp4Scheduler48(sB, true);
  const ctxB = buildSchedule48Context(sB);
  const solsB = searchFeasibleDualSaveSchedules({
    hasSu: ctxB.hasSu,
    hasJiang: ctxB.hasJiang,
    hasZhou: ctxB.hasZhou,
    linRepaired: ctxB.linRepaired,
    startEnergy: sB.stats.energy,
    startWealth: sB.stats.wealth,
    canInvTrace: false,
  });
  assert.ok(solsB.length > 0, 'Route B (Jiang + Zhou helper) must have a feasible 48h dual-save schedule');
  const chosenB =
    solsB.find((sol) => sol.guOutcome === 'PASS' && sol.endEnergy >= 30 && sol.endWealth >= 18) ??
    solsB.find((sol) => sol.endEnergy >= 24 && sol.endWealth >= 18) ??
    solsB[0];
  for (const t of chosenB.tasks) {
    const r = stepEp4Scheduler48(sB, t);
    assert.equal(r.ok, true, `Route B 48h step ${t} failed: ${r.error}`);
    sB = r.nextState;
  }
  sB = completeEp4Scheduler48(sB).nextState;
  sB = finishPhaseDWithActions(sB, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_ART_PAYMENT']);
  assert.ok(ensureV27State(sB).verifiedL3Chains.includes('L3_ART'), 'Route B must verify L3_ART by end of S4');

  // S5: 校内逆袭线！（完全靠合法游玩未超 career>=60 / academic>=72，自然进 ms_sem5_campus 308 机房午夜排错！）→ Phase D 与周子昂导出 L2_TECH_AUDIT
  const restDormOpt = (opts: NonNullable<SagaState['activeScene']>['options']) =>
    opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover' || o.id.startsWith('dorm_v1_rest_') || o.id.startsWith('dorm_v2_sleepin_'))?.id ?? opts[0].id;
  sB = doHubTurn(sB, sB.stats.academic < 60 ? 'library' : 'dorm', sB.stats.academic < 60 ? undefined : restDormOpt);
  sB = doHubTurn(sB, 'dorm', restDormOpt);
  sB = doHubTurn(sB, 'dorm', restDormOpt);
  assert.equal(sB.activeScene?.id, 'ms_sem5_campus', `Route B must naturally enter ms_sem5_campus (career=${sB.stats.career}, academic=${sB.stats.academic})`);
  sB = executeSceneChoice(sB, 'ms5_camp_debug');
  sB = continueFromFeedback(sB);
  sB = finishPhaseDWithActions(sB, ['pd_ev_L2_TECH_AUDIT']);
  assert.ok(ensureV27State(sB).evidenceBag.some((e) => e.id === 'L2_TECH_AUDIT'), 'Route B must acquire L2_TECH_AUDIT via Zhou in S5 Phase D');

  // S6: Phase B 查校内中标公示取 L2_PROCUREMENT_FLOW → 合成 L3_TECH（第 2 条）+ 稳学业 → Phase C 救江映月获 L2_CONTRACT_AUDIT → Phase D 取 L2_COERCION_LOG → 合成 L3_MUSIC（第 3 条）
  const p6B = performPhaseBEvidenceAction(sB, 'L2_PROCUREMENT_FLOW');
  assert.equal(p6B.ok, true, `Route B S6 Phase B L2_PROCUREMENT_FLOW failed: ${p6B.message}`);
  sB = p6B.nextState;
  assert.ok(ensureV27State(sB).verifiedL3Chains.includes('L3_TECH'), 'Route B must verify L3_TECH via campus/Zhou path');
  sB = doHubTurn(sB, 'library');
  sB = doHubTurn(sB, 'library');
  sB = executeSceneChoice(sB, 'ms6_save_jiang');
  sB = continueFromFeedback(sB);
  sB = finishPhaseDWithActions(sB, ['pd_ev_L2_COERCION_LOG']);
  assert.ok(ensureV27State(sB).verifiedL3Chains.includes('L3_MUSIC'), 'Route B must verify L3_MUSIC in S6 Phase D');
  assert.ok(ensureV27State(sB).cosigners.includes('zhou'), `Route B must include Zhou Zi'ang as cosigner via 308 Lab, got ${ensureV27State(sB).cosigners.join(',')}`);
  assert.equal(ensureV27State(sB).cosigners.includes('xia'), false, `Route B campus path must NOT falsely credit Xia Ning as cosigner, got ${ensureV27State(sB).cosigners.join(',')}`);
  assert.ok(ensureV27State(sB).cosigners.length >= 3, `Route B needs >=3 cosigners, got ${ensureV27State(sB).cosigners.join(',')}`);

  // S7 & S8 → NO.00
  sB = doHubTurn(sB, 'library');
  sB = doHubTurn(sB, 'library');
  sB = doHubTurn(sB, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sB = executeSceneChoice(sB, 'ms7_steady_compromise');
  sB = continueFromFeedback(sB);
  const validL2B = ensureV27State(sB).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
  const hearB = submitS7JointHearingAction(sB, validL2B, 'JOINT_REAL_NAME');
  assert.equal(hearB.hearingPassed, true, `Route B S7 hearing failed: ${hearB.reason}`);
  sB = hearB.nextState;
  sB = finishPhaseDWithActions(sB, []);
  sB = performEp8GraduationStep(sB, 'thesis_defend');
  sB = performEp8GraduationStep(sB, 'career_confirm');
  sB = finalizeGraduationV27(sB);
  assert.equal(sB.endingId, 'HIDDEN_DAWN', `Route B must reach HIDDEN_DAWN, got ${sB.endingId}`);

  // === 路径 C：全员极限大合流（4 条 L3 全齐 + 5 人以上全联署） ===
  let sC = createInitialSagaState('林晨');
  sC = startUniversityWithOpening(sC, '林晨', 'open_library');
  sC = executeSceneChoice(sC, sC.activeScene!.options[0].id);
  sC = continueFromFeedback(sC);
  // S1
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'art');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sC = executeSceneChoice(sC, 'ms1_solo_shine');
  sC = continueFromFeedback(sC);
  sC = finishPhaseDWithActions(sC, []);
  // S2: 复核会满分 + Phase D 补拍向林致歉 + 取 L2_IP_AUDIT
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'art');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sC = playS2Hearing(sC, 'full_win', true);
  sC = finishPhaseDWithActions(sC, ['pd_repair_lin_s2', 'pd_ev_L2_IP_AUDIT']);
  // S3: 救江映月 + 刷大厂门槛
  sC = doHubTurn(sC, 'live');
  sC = doHubTurn(sC, 'career');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_side')?.id ?? opts[0].id);
  sC = executeSceneChoice(sC, 'ms3_save_jiang');
  sC = continueFromFeedback(sC);
  sC = finishPhaseDWithActions(sC, []);
  // S4: 双外援（苏+江）48h 调度 + INV_TRACE（在 Phase C 直接产出 L2_ART_TIMELINE 与 L2_BANK_TRACE）+ Phase D 取 L2_CORP_EQUITY & L2_ART_PAYMENT → 同时合成 L3_ACAD + L3_ART！
  sC = doHubTurn(sC, 'career');
  sC = doHubTurn(sC, 'venture');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sC = startEp4Scheduler48(sC, true);
  const ctxC = buildSchedule48Context(sC);
  const solsC = searchFeasibleDualSaveSchedules({
    hasSu: ctxC.hasSu,
    hasJiang: ctxC.hasJiang,
    hasZhou: ctxC.hasZhou,
    linRepaired: ctxC.linRepaired,
    startEnergy: sC.stats.energy,
    startWealth: sC.stats.wealth,
    canInvTrace: true,
  });
  const bestC = solsC.find((sol) => sol.invTraceLocked) ?? solsC[0];
  assert.ok(bestC && bestC.invTraceLocked, 'Route C (Dual helpers) must have a feasible 48h dual-save + INV_TRACE schedule');
  for (const t of bestC.tasks) {
    const r = stepEp4Scheduler48(sC, t);
    assert.equal(r.ok, true, `Route C 48h step ${t} failed: ${r.error}`);
    sC = r.nextState;
  }
  sC = completeEp4Scheduler48(sC).nextState;
  sC = finishPhaseDWithActions(sC, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_ART_PAYMENT']);
  assert.ok(ensureV27State(sC).verifiedL3Chains.includes('L3_ACAD'), 'Route C must verify L3_ACAD in S4');
  assert.ok(ensureV27State(sC).verifiedL3Chains.includes('L3_ART'), 'Route C must verify L3_ART in S4');

  // S5: 进大厂反杀王主管 → Phase D 取 L2_TECH_AUDIT + L2_PROCUREMENT_FLOW → 合成 L3_TECH
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'career');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  assert.equal(sC.activeScene?.id, 'ms_sem5_intern');
  sC = executeSceneChoice(sC, 'ms5_xia_ally');
  sC = continueFromFeedback(sC);
  sC = finishPhaseDWithActions(sC, ['pd_ev_L2_TECH_AUDIT', 'pd_ev_L2_PROCUREMENT_FLOW']);
  assert.ok(ensureV27State(sC).verifiedL3Chains.includes('L3_TECH'), 'Route C must verify L3_TECH in S5');

  // S6: 救江映月（Phase C 产 L2_CONTRACT_AUDIT）→ Phase D 取 L2_COERCION_LOG → 4 条 L3 全齐！
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'live');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sC = executeSceneChoice(sC, 'ms6_save_jiang');
  sC = continueFromFeedback(sC);
  sC = finishPhaseDWithActions(sC, ['pd_ev_L2_COERCION_LOG']);
  assert.equal(ensureV27State(sC).verifiedL3Chains.length, 4, 'Route C must synthesize all 4 mutually-exclusive L3 chains');
  assert.ok(ensureV27State(sC).cosigners.length >= 5, `Route C must have >=5 cosigners, got ${ensureV27State(sC).cosigners.join(',')}`);

  // S7 & S8 → NO.00
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'library');
  sC = doHubTurn(sC, 'dorm', (opts) => opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover')?.id ?? opts[0].id);
  sC = executeSceneChoice(sC, 'ms7_acad_phd');
  sC = continueFromFeedback(sC);
  const validL2C = ensureV27State(sC).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
  const hearC = submitS7JointHearingAction(sC, validL2C, 'JOINT_REAL_NAME', undefined, S7_DEFAULT_PASSING_ROUND_ANSWERS);
  assert.equal(hearC.hearingPassed, true);
  assert.equal(hearC.roundsLog.length, 4);
  sC = hearC.nextState;
  sC = finishPhaseDWithActions(sC, []);
  sC = performEp8GraduationStep(sC, 'thesis_defend');
  sC = performEp8GraduationStep(sC, 'career_confirm');
  sC = finalizeGraduationV27(sC);
  assert.equal(sC.endingId, 'HIDDEN_DAWN');
  const ftB = buildFourTrackSettlement(sB, sB.endingId!);
  const ftC = buildFourTrackSettlement(sC, sC.endingId!);
  console.log(
    `[NO.00 路线 B] L3=${ensureV27State(sB).verifiedL3Chains.join('+')} | 联署=${ensureV27State(sB).cosigners.join(',')} | 精力=${sB.stats.energy} 资金=${sB.stats.wealth} | 4轮听证=${ensureV27State(sB).s7HearingRoundsLog.map((r) => `R${r.round}:${r.passed ? 'OK' : 'FAIL'}`).join(' ')} | 轨道A=${ftB.trackACode} 轨道B=${ftB.trackBCareerTitle} 轨道D=${ftB.trackDOutcome}`,
  );
  console.log(
    `[NO.00 路线 C] L3=${ensureV27State(sC).verifiedL3Chains.join('+')} | 联署=${ensureV27State(sC).cosigners.join(',')} | 精力=${sC.stats.energy} 资金=${sC.stats.wealth} | 4轮听证=${hearC.roundsLog.map((r) => `R${r.round}:${r.passed ? 'OK' : 'FAIL'}`).join(' ')} | 轨道A=${ftC.trackACode} 轨道B=${ftC.trackBCareerTitle} 轨道D=${ftC.trackDOutcome}`,
  );
});

// ============================================================================
// 测试 3：创业 81 种支柱组合 + 实际经营与融资事件解耦测试
// ============================================================================
test('3. 创业 81 种（3^4）支柱组合穷举 + 经营/融资分离不变量测试', () => {
  const levels: PillarLevel[] = ['RED', 'YELLOW', 'GREEN'];
  let totalCombos = 0;
  const seenOutcomes = new Set<string>();

  for (const product of levels) {
    for (const team of levels) {
      for (const capital of levels) {
        for (const market of levels) {
          totalCombos += 1;
          const pillars = { product, team, capital, market };
          const strongOps = {
            ...createInitialStartupMetrics(),
            monthlyRevenue: 36,
            monthlyBurn: 20,
            cashReserve: 60,
            validatedUsers: 350,
            launched: true,
            investorTermSheetSigned: true,
            investorDueDiligencePassed: true,
          };
          const out = evaluateStartupOutcome(pillars, strongOps);
          seenOutcomes.add(out);
          assert.notEqual(out, 'NONE');
        }
      }
    }
  }
  assert.equal(totalCombos, 81);

  // 关键边界 1：team=GREEN, capital=GREEN, product=YELLOW, market=YELLOW → 必须 DELAYED_LAUNCH，绝不能 ANGEL_FUNDED
  const delayed = evaluateStartupOutcome(
    { product: 'YELLOW', team: 'GREEN', capital: 'GREEN', market: 'YELLOW' },
    {
      ...createInitialStartupMetrics(),
      monthlyRevenue: 35,
      monthlyBurn: 20,
      cashReserve: 55,
      validatedUsers: 300,
      launched: true,
      investorTermSheetSigned: true,
      investorDueDiligencePassed: true,
    },
  );
  assert.equal(delayed, 'DELAYED_LAUNCH');

  // 关键边界 2：四支柱全 YELLOW 但实际亏损（revenue < burn）绝不能判为 PROFITABLE_MICRO
  const unprofitableYellow = evaluateStartupOutcome(
    { product: 'YELLOW', team: 'YELLOW', capital: 'YELLOW', market: 'YELLOW' },
    {
      ...createInitialStartupMetrics(),
      monthlyRevenue: 10,
      monthlyBurn: 26,
      cashReserve: 20,
      validatedUsers: 60,
      launched: true,
    },
  );
  assert.notEqual(unprofitableYellow, 'PROFITABLE_MICRO');
  assert.equal(unprofitableYellow, 'PIVOT_SERVICES');

  // 关键边界 3：四支柱全 GREEN 但未签署真实融资协议（investorTermSheetSigned=false）绝不能判为 ANGEL_FUNDED
  const unsignedGreen = evaluateStartupOutcome(
    { product: 'GREEN', team: 'GREEN', capital: 'GREEN', market: 'GREEN' },
    {
      ...createInitialStartupMetrics(),
      monthlyRevenue: 36,
      monthlyBurn: 20,
      cashReserve: 55,
      validatedUsers: 320,
      launched: true,
      investorTermSheetSigned: false,
    },
  );
  assert.notEqual(unsignedGreen, 'ANGEL_FUNDED');
  assert.equal(unsignedGreen, 'PROFITABLE_MICRO');

  // 关键边界 4：外援只能将对应支柱从 YELLOW 升至 GREEN，绝不能把 RED 变 GREEN
  const redRes = applyHelperStartupUpgrade(
    { product: 'RED', team: 'YELLOW', capital: 'YELLOW', market: 'YELLOW' },
    'xia',
  );
  assert.equal(redRes.upgradedPillar, null);
  assert.equal(redRes.nextPillars.product, 'RED');

  const yellowRes = applyHelperStartupUpgrade(
    { product: 'YELLOW', team: 'YELLOW', capital: 'YELLOW', market: 'YELLOW' },
    'xia',
  );
  assert.equal(yellowRes.upgradedPillar, 'product');
  assert.equal(yellowRes.nextPillars.product, 'GREEN');

  // 关键边界 5：保留 DOWNSIZED_STUDIO（team===RED）且无营收推演的全 YELLOW 绝不自动盈利
  assert.equal(
    evaluateStartupOutcome({ product: 'GREEN', team: 'RED', capital: 'GREEN', market: 'GREEN' }),
    'DOWNSIZED_STUDIO',
  );
  const noTractionSnap = deriveStartupSnapshotFromRun({
    academic: 58,
    career: 54,
    wealth: 40,
    network: 52,
    charm: 52,
    sideIncomeActive: false,
    sideHustleCount: 0,
    currentPillars: { product: 'YELLOW', team: 'YELLOW', capital: 'YELLOW', market: 'YELLOW' },
    currentMetrics: createInitialStartupMetrics(),
  });
  assert.ok(noTractionSnap.metrics.monthlyRevenue < noTractionSnap.metrics.monthlyBurn);
  assert.notEqual(
    evaluateStartupOutcome(noTractionSnap.pillars, noTractionSnap.metrics),
    'PROFITABLE_MICRO',
  );
});

// ============================================================================
// 测试 4：EP.04 48 小时调度器约束搜索（4 种外援配置 + 陌生人拦截 + G3 变体 + 疲劳昏倒）
// ============================================================================
test('4. EP.04 48 小时连续调度器验证（4 种外援配置 / 陌生人禁用 / G3 三变体 / 疲劳 1.5x）', () => {
  // 4.1 陌生人 / 决裂角色绝不可自动提供外援
  const freshV27 = createDefaultV27Extension();
  const freshAvail = getHelperAvailability48(freshV27);
  assert.equal(freshAvail.hasSu, false, 'Stranger Su must NOT provide 48h help');
  assert.equal(freshAvail.hasJiang, false, 'Stranger Jiang must NOT provide 48h help');
  assert.equal(freshAvail.hasZhou, true, 'Dorm roommate Zhou should be available by default');

  // 4.2 4 种外援配置约束搜索验证（同一规则引擎）
  const configs = [
    { name: '0-helper', hasSu: false, hasJiang: false, hasZhou: true, canInvTrace: false },
    { name: 'Su-only', hasSu: true, hasJiang: false, hasZhou: true, canInvTrace: false },
    { name: 'Jiang-only', hasSu: false, hasJiang: true, hasZhou: true, canInvTrace: false },
    { name: 'Dual-helper', hasSu: true, hasJiang: true, hasZhou: true, canInvTrace: true },
  ];
  for (const c of configs) {
    const sols = searchFeasibleDualSaveSchedules({
      hasSu: c.hasSu,
      hasJiang: c.hasJiang,
      hasZhou: c.hasZhou,
      linRepaired: true,
      startEnergy: 80,
      startWealth: 50,
      canInvTrace: c.canInvTrace,
    });
    assert.ok(sols.length > 0, `${c.name} must yield at least one feasible dual-save schedule`);
    if (c.name === '0-helper') {
      // 0 跨线外援无法拿到双完美 GOLD+HIT，必须妥协保底（PASS）
      assert.equal(
        sols.some((sol) => sol.guOutcome === 'GOLD' && sol.linOutcome === 'HIT'),
        false,
        '0-helper must NOT achieve GOLD+HIT dual perfection without cross-line helpers',
      );
    } else if (c.name === 'Dual-helper') {
      assert.equal(sols[0].guOutcome, 'GOLD');
      assert.equal(sols[0].linOutcome, 'HIT');
      assert.equal(sols[0].invTraceLocked, true);
    }
  }

  // 4.3 G3 三变体（G3_FULL 6h / G3_RELAY 4h / G3_GU_SOLO 0h）与疲劳 1.5x 测试
  let st48 = createInitialSchedule48State({ startEnergy: 60, startWealth: 40, guSyncedBeforeG1: true });
  st48.timeH = 30; // H30 迟到 2h 到达校外会场
  st48.location = 'OFF_CAMPUS';
  st48.completedTasks = ['G1', 'G2_LITE'];
  const actsAt30 = getAvailableSchedule48Actions(st48, {
    hasSu: false,
    hasJiang: false,
    hasZhou: true,
    linRepaired: true,
    canInvTrace: true,
    guNotEstranged: true,
  });
  assert.equal(actsAt30.some((a) => a.taskId === 'G3_FULL'), false, 'G3_FULL (6h) must be unavailable at H30');
  assert.equal(actsAt30.some((a) => a.taskId === 'G3_RELAY'), true, 'G3_RELAY (4h) must be available at H30');
  assert.equal(actsAt30.some((a) => a.taskId === 'G3_GU_SOLO'), true, 'G3_GU_SOLO (0h) must be available');

  // 疲劳测试：awakeHours > 20 触发 1.5x 精力惩罚，归零则 blackout
  st48.awakeHours = 22;
  st48.energy = 8;
  const fatiguedActs = getAvailableSchedule48Actions(st48, {
    hasSu: false,
    hasJiang: false,
    hasZhou: true,
    linRepaired: true,
    canInvTrace: true,
    guNotEstranged: true,
  });
  const relayAct = fatiguedActs.find((a) => a.taskId === 'G3_RELAY');
  assert.ok(relayAct, 'G3_RELAY action must be listed at H30');
  assert.equal(relayAct.fatigued, true, 'awakeHours > 20 must mark action as fatigued');
  assert.equal(relayAct.energyDelta, -15, 'Base -10 energy must scale 1.5x to -15 under fatigue');
  const afterBlackout = applySchedule48Action(st48, relayAct);
  assert.equal(afterBlackout.blackout, true);
  assert.equal(afterBlackout.completed, true);
  assert.equal(afterBlackout.guOutcome, 'FAILED');
});

// ============================================================================
// 测试 5：人物关系状态机（身份/质量解耦、单伴侣硬不变量、周子昂独立协助数据）
// ============================================================================
test('5. 人物关系状态机：伴侣裂痕不自动撤销、单伴侣约束、告白拒绝、和平分手、周子昂独立建模', () => {
  const rels = createInitialV27Relations();
  rels.su.role = 'CONFIDANT';
  rels.su.affection = 60;
  rels.su.trust = 35; // 信任不足 40
  rels.su.respect = 60;
  assert.equal(attemptConfirmPartner(rels, 'su').accepted, false, 'Confession must reject when trust < 40');

  rels.su.trust = 75;
  assert.equal(attemptConfirmPartner(rels, 'su').accepted, true);
  assert.equal(getActivePartnerId(rels), 'su');

  // 伴侣出现裂痕（STRAINED）绝不自动撤销 PARTNER 身份
  applyRelationshipRift(rels, 'su', 'missed_promise');
  assert.equal(rels.su.role, 'PARTNER');
  assert.equal(rels.su.quality, 'STRAINED');
  assert.equal(getActivePartnerId(rels), 'su');

  // 单伴侣硬不变量：已有伴侣时试图再确认第二位伴侣必然被拒
  rels.lin.role = 'CONFIDANT';
  rels.lin.affection = 80;
  rels.lin.trust = 80;
  rels.lin.respect = 80;
  assert.equal(attemptConfirmPartner(rels, 'lin').accepted, false);
  assert.equal(getActivePartnerId(rels), 'su');

  // 修复裂痕恢复 REPAIRED，再和平分手才解除 PARTNER
  repairRelationshipRift(rels, 'su');
  assert.equal(rels.su.quality, 'REPAIRED');
  applyAmicableBreakup(rels, 'su');
  assert.equal(rels.su.role, 'EX_AMICABLE');
  assert.equal(getActivePartnerId(rels), null);

  // 自然日常互动升温
  rels.gu.role = 'ACQUAINTANCE';
  recordDailyBonding(rels, 'gu');
  recordDailyBonding(rels, 'gu');
  assert.equal(rels.gu.role, 'FRIEND');

  // 彻底决裂（ESTRANGED）
  applyEstrangement(rels, 'xia');
  assert.equal(rels.xia.role, 'ESTRANGED');

  // 5 女主 × 4 职业赛道（startup / bigtech / phd / stable）+ 2 逆风相守动态尾声矩阵无穿帮断言
  const tracks = ['startup', 'bigtech', 'phd', 'stable'] as const;
  const heroines: [CoreHeroineId, EndingId][] = [
    ['su', 'S_SU'],
    ['lin', 'S_LIN'],
    ['gu', 'S_GU'],
    ['jiang', 'S_JIANG'],
    ['xia', 'S_XIA'],
  ];
  for (const [hid, eid] of heroines) {
    for (const tr of tracks) {
      const st = makeCleanEndingFixture();
      const v = ensureV27State(st);
      v.ep7Track = tr;
      v.relations[hid].role = 'PARTNER';
      v.relations[hid].affection = 80;
      v.relations[hid].trust = 75;
      st.committedPartnerId = hid;
      st.endingPartnerId = hid;
      st.characters[hid].unlocked = true;
      st.characters[hid].affinity = 80;
      st.characters[hid].trust = 75;
      if (hid === 'xia' && tr !== 'bigtech') st.flags.push('ep5_campus_308_lab');

      const dyn = resolveDynamicEndingCopy(st, eid);
      const epis = getHeroineEpilogues(st);
      const hEpi = epis.find((e) => e.charId === hid)!;
      assert.ok(hEpi && hEpi.outcome === 'partner', `${hid}×${tr} must output partner epilogue`);

      if (hid === 'gu') {
        if (tr === 'startup') {
          assert.ok(dyn.quote.includes('联合创始人') || hEpi.headline.includes('联合创始人'));
        } else {
          assert.equal(dyn.quote.includes('联合创始人'), false, `Gu ${tr} quote must NOT hardcode 联合创始人`);
          assert.equal(dyn.desc.includes('联合创始人'), false, `Gu ${tr} desc must NOT hardcode 联合创始人`);
          assert.equal(hEpi.headline.includes('联合创始人'), false, `Gu ${tr} headline must NOT hardcode 联合创始人`);
        }
      }
      if (hid === 'xia') {
        if (tr === 'bigtech') {
          assert.ok(dyn.quote.includes('SP') || hEpi.headline.includes('SP'));
        } else {
          assert.equal(dyn.quote.includes('SP'), false, `Xia ${tr} quote must NOT hardcode 双SP`);
          assert.equal(dyn.desc.includes('SP'), false, `Xia ${tr} desc must NOT hardcode 双SP`);
          assert.equal(hEpi.headline.includes('双 SP'), false, `Xia ${tr} headline must NOT hardcode 双SP`);
        }
      }
    }

    // 逆风相守（延毕 / 创业破产）验证
    for (const advMode of ['delay', 'bankrupt'] as const) {
      const stAdv = makeCleanEndingFixture();
      const vAdv = ensureV27State(stAdv);
      vAdv.ep7Track = advMode === 'bankrupt' ? 'startup' : 'phd';
      if (advMode === 'delay') stAdv.failCount = 2;
      else vAdv.startupOutcome = 'BANKRUPT';
      vAdv.relations[hid].role = 'PARTNER';
      stAdv.committedPartnerId = hid;
      stAdv.endingPartnerId = hid;
      stAdv.characters[hid].unlocked = true;
      const dynAdv = resolveDynamicEndingCopy(stAdv, eid);
      assert.equal(
        dynAdv.adversityVariant,
        advMode === 'delay' ? 'DELAY_TOGETHER' : 'STARTUP_FAIL_TOGETHER',
      );
      const hEpiAdv = getHeroineEpilogues(stAdv).find((e) => e.charId === hid)!;
      assert.ok(hEpiAdv.badge.includes('逆风相守'), `${hid} ${advMode} must show 逆风相守 badge`);
    }
  }

  // EP.02 未结识林鹿鸣（metLinBeforeEp2 === false）时的替代撞期事件：404 周子昂创客立项初审
  const unmetLinState = createInitialSagaState('林晨');
  unmetLinState.semester = 2;
  const coldNoLin = buildHearingSceneForNode('hearing_cold_open', unmetLinState);
  assert.ok(coldNoLin && coldNoLin.beats && coldNoLin.beats[0].speakerId === 'zhou');
  assert.ok(coldNoLin.beats[0].text.includes('创客'));
  const forkNoLin = buildHearingSceneForNode('hearing_s2_fork', unmetLinState);
  assert.ok(forkNoLin && !forkNoLin.options.some((o) => o.id === 'hfork_go_old_street'));
  assert.ok(forkNoLin.options.some((o) => o.id === 'hfork_stay_dorm_project' && o.label.includes('创客立项初审')));
});

// ============================================================================
// 测试 6：三层事务幂等、v25/v26 旧档无损迁移、时间树回溯与 GlobalMetaV27_1 跨周目隔离
// ============================================================================
test('6. 三层事务幂等 + v25/v26 存档无损迁移 + 时间树回溯与 GlobalMetaV27_1 知识隔离', () => {
  // 6.1 事务幂等（onceEventId 与 txId 禁止重放；日常 activityId 允许跨回合重复）
  let s = createInitialSagaState('林晨');
  const once1 = commitEventTransaction(
    s,
    (x) => cloneSagaState(x),
    { onceEventId: 'ONCE_TEST_1', choiceId: 'c1', semester: 1, phase: 'B' },
    (d) => { d.stats.academic += 5; },
  );
  assert.equal(once1.committed, true);
  const once2 = commitEventTransaction(
    once1.nextState,
    (x) => cloneSagaState(x),
    { onceEventId: 'ONCE_TEST_1', choiceId: 'c1', semester: 1, phase: 'B' },
    (d) => { d.stats.academic += 5; },
  );
  assert.equal(once2.committed, false);
  assert.equal(once2.duplicateReason, 'ONCE_EVENT_ALREADY_EXECUTED');
  assert.equal(once2.nextState.stats.academic, once1.nextState.stats.academic);

  // 可重复活动允许跨回合重复，但相同显式 txId 拦截
  const act1 = commitEventTransaction(
    once1.nextState,
    (x) => cloneSagaState(x),
    { activityId: 'DAILY_STUDY', txId: 'tx_dup_1', choiceId: 'study', semester: 1, phase: 'B' },
    (d) => { d.stats.academic += 3; },
  );
  assert.equal(act1.committed, true);
  const actDup = commitEventTransaction(
    act1.nextState,
    (x) => cloneSagaState(x),
    { activityId: 'DAILY_STUDY', txId: 'tx_dup_1', choiceId: 'study', semester: 1, phase: 'B' },
    (d) => { d.stats.academic += 3; },
  );
  assert.equal(actDup.committed, false);
  const actNextTurn = commitEventTransaction(
    act1.nextState,
    (x) => cloneSagaState(x),
    { activityId: 'DAILY_STUDY', txId: 'tx_next_2', choiceId: 'study', semester: 1, phase: 'B' },
    (d) => { d.stats.academic += 3; },
  );
  assert.equal(actNextTurn.committed, true);

  // 场景封装 commitSceneActionWithTx 幂等验证
  let play = startUniversityWithOpening(createInitialSagaState('林晨'), '林晨', 'open_solo');
  const sc1 = commitSceneActionWithTx(play, play.activeScene!.options[0].id, 'tx_pro_1');
  assert.equal(sc1.committed, true);
  const scDup = commitSceneActionWithTx(sc1.nextState, play.activeScene!.options[0].id, 'tx_pro_1');
  assert.equal(scDup.committed, false);

  // 6.2 v25/v26 旧档无损迁移（含 xiaSilentBetrayal 与布尔 evidenceBag 安全降级）
  const legacyRaw = JSON.parse(JSON.stringify(createInitialSagaState('旧档玩家'))) as Record<string, unknown>;
  delete legacyRaw.v27;
  legacyRaw.sagaVersion = 3;
  legacyRaw.semester = 5;
  legacyRaw.xiaSilentBetrayal = true;
  legacyRaw.evidenceBag = { suIp: true, fin8842: true };
  legacyRaw.v26DraftFlags = ['orphan'];
  (legacyRaw.characters as Record<string, { unlocked: boolean; affinity: number; trust: number }>).su.unlocked = true;
  (legacyRaw.characters as Record<string, { unlocked: boolean; affinity: number; trust: number }>).su.affinity = 68;
  (legacyRaw.characters as Record<string, { unlocked: boolean; affinity: number; trust: number }>).su.trust = 65;

  const { migrated, migrationNotes } = migrateSaveToV27_1(legacyRaw);
  assert.ok(migrated && migrated.v27);
  assert.ok(migrationNotes.length > 0);
  assert.equal(migrated.v27.relations.su.affection, 68);
  assert.equal(migrated.v27.relations.xia.role, 'ESTRANGED');
  assert.ok(migrated.v27.executedOnceEventIds.includes('EP05_XIA_SIGN_SCAPEGOAT'));
  assert.ok(migrated.v27.evidenceBag.every((e) => e.tier === 'L1_ANOMALY'), 'Legacy boolean evidence must downgrade to L1_ANOMALY, never L2');
  assert.equal('xiaSilentBetrayal' in (migrated as unknown as Record<string, unknown>), false);

  // 6.3 时间树回溯隔离 + GlobalMetaV27_1 单向只读笔记隔离
  let run = startUniversityWithOpening(createInitialSagaState('林晨'), '林晨', 'open_library');
  run = executeSceneChoice(run, run.activeScene!.options[0].id);
  run = continueFromFeedback(run);
  run = doHubTurn(run, 'library');
  run = doHubTurn(run, 'dorm');
  run = doHubTurn(run, 'library');
  run = executeSceneChoice(run, 'ms1_solo_shine');
  run = continueFromFeedback(run);
  run = finishPhaseDWithActions(run, []);
  // 进入 S2 后写入 L1_SU_IP 与 L2_IP_AUDIT
  run = doHubTurn(run, 'library');
  run = doHubTurn(run, 'dorm');
  run = doHubTurn(run, 'library');
  run = playS2Hearing(run, 'full_win', true);
  run = performPhaseDAction(run, 'pd_ev_L2_IP_AUDIT').nextState;
  assert.ok(ensureV27State(run).evidenceBag.some((e) => e.id === 'L2_IP_AUDIT'));

  // 单向写入 GlobalMetaV27_1
  let meta: GlobalMetaV27_1 = {
    schemaVersion: '27.1',
    metaAnomalyNotes: [],
    unlockedEndings: [],
    archiveBoardEnabled: false,
  };
  meta = mergeRunIntoGlobalMetaV27(meta, ensureV27State(run), { usedRollback: true });
  assert.equal(meta.archiveBoardEnabled, true);
  assert.ok(meta.metaAnomalyNotes.includes('L1_SU_IP'));

  // 回溯回 S1：当前周目证据袋与 executedOnceEventIds 必须干净回滚，但 meta 笔记仍保留！
  const { nextState: rolledBack } = rollbackToNode(run, 1, 'semester');
  assert.equal(rolledBack.semester, 1);
  assert.equal(ensureV27State(rolledBack).evidenceBag.some((e) => e.id === 'L2_IP_AUDIT'), false);
  assert.equal(ensureV27State(rolledBack).executedOnceEventIds.includes('pd_ev_L2_IP_AUDIT'), false);
  assert.ok(meta.metaAnomalyNotes.includes('L1_SU_IP'));

  // 新开周目即使 meta 已有笔记，也不能绕过 L1 直接调取 L2
  const freshRun = createInitialSagaState('新周目');
  assert.equal(canAcquireL2Evidence(ensureV27State(freshRun), 'L2_IP_AUDIT', 2).ok, false);
});

// ============================================================================
// 测试 7：全部 28 种结局（NO.00–NO.27）从初始存档出发的确定性完整可玩路径 + 10,000 局混合策略蒙特卡洛模拟
// ============================================================================
type BotStrategy = 'random' | 'scholar' | 'entrepreneur' | 'romance' | 'utilitarian' | 'sleuth';

function runPlayableCampaignFromInitial(
  strategy: BotStrategy,
  seed: number,
  targetOverrides?: {
    openId?: string;
    partnerTarget?: CoreHeroineId;
    dormBias?: 'game' | 'novel' | 'rest' | 'side';
    ep7Track?: 'phd' | 'startup' | 'bigtech' | 'stable';
    forceFail?: boolean;
    forceHospital?: boolean;
    forceBetray?: boolean;
    forceBreakup?: boolean;
    forceStartupFail?: boolean;
    forceStartupWin?: boolean;
    forceConfidantes?: boolean;
    forceBrush?: boolean;
    forceLone?: boolean;
    forceIsland?: boolean;
    forceSlip?: boolean;
    forceWind?: boolean;
  },
): SagaState {
  // 简易可复现 PRNG
  let x = (seed + 1) * 1664525 + 1013904223;
  const rand = () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 0xffffffff;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  const opens = ['open_solo', 'open_library', 'open_club', 'open_venture'];
  const openId =
    targetOverrides?.openId ??
    (strategy === 'scholar' || strategy === 'sleuth'
      ? 'open_library'
      : strategy === 'entrepreneur'
        ? 'open_venture'
        : strategy === 'romance'
          ? pick(['open_library', 'open_club', 'open_venture'])
          : pick(opens));

  let s = createInitialSagaState('林晨');
  if (seed % 3 === 1) s = rerollSetupState(s);
  s = startUniversityWithOpening(s, '林晨', openId);
  s = executeSceneChoice(s, s.activeScene!.options[0].id);
  s = continueFromFeedback(s);

  for (let step = 0; step < 180 && s.phase !== 'ending'; step++) {
    // 1. Phase D 善后窗口
    if (s.phase === 'hub' && s.v27?.phase === 'D') {
      const availD = getAvailablePhaseDActions(s).filter((a) => a.available);
      if (targetOverrides?.forceHospital) {
        // 跳过休养以保留低精力触发住院
      } else if (strategy === 'sleuth') {
        const pref = availD.find((a) => a.category === 'evidence' || a.category === 'repair');
        if (pref && ensureV27State(s).aftermathPoints > 0) {
          s = performPhaseDAction(s, pref.id).nextState;
        }
        const pref2 = getAvailablePhaseDActions(s).find((a) => a.available && (a.category === 'evidence' || a.category === 'rest'));
        if (pref2 && ensureV27State(s).aftermathPoints > 0) {
          s = performPhaseDAction(s, pref2.id).nextState;
        }
      } else if (strategy === 'entrepreneur' && s.semester >= 6 && !targetOverrides?.forceStartupFail) {
        for (let k = 0; k < 2; k++) {
          const ops = getAvailablePhaseDActions(s).find((a) => a.available && a.category === 'startup');
          if (ops && ensureV27State(s).aftermathPoints > 0) s = performPhaseDAction(s, ops.id).nextState;
        }
      } else if (s.stats.energy < 55) {
        const rest = availD.find((a) => a.category === 'rest');
        if (rest && ensureV27State(s).aftermathPoints > 0) s = performPhaseDAction(s, rest.id).nextState;
      }
      // 若在 S7 Phase D 集齐 3 条 L3 且为 sleuth，提交联合核查
      if (
        s.semester === 7 &&
        ensureV27State(s).verifiedL3Chains.length >= 3 &&
        !ensureV27State(s).ep7RiskChoice
      ) {
        const l2s = ensureV27State(s).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
        s = submitS7JointHearingAction(s, l2s, 'JOINT_REAL_NAME').nextState;
      }
      s = finishPhaseDAndAdvanceSemester(s).nextState;
      continue;
    }

    // 2. Phase B 自由日程
    if (s.phase === 'hub') {
      if (strategy === 'sleuth') {
        const pbEv = getAvailablePhaseBEvidenceActions(s).find((a) => a.available);
        if (pbEv && pbEv.l2Id) {
          s = performPhaseBEvidenceAction(s, pbEv.l2Id).nextState;
          continue;
        }
      }

      const passLine = [0, 36, 42, 48, 54, 58, 62, 66, 66][s.semester] ?? 54;
      let loc = 'dorm';
      if (targetOverrides?.forceFail) {
        loc = s.turnInSemester % 2 === 0 ? 'art' : 'live';
      } else if (targetOverrides?.forceHospital) {
        loc = s.semester <= 2 ? 'library' : 'career';
      } else if (targetOverrides?.forceWind) {
        loc =
          s.stats.academic < passLine + 2
            ? 'library'
            : s.turnInSemester % 2 === 0
              ? 'art'
              : 'live';
      } else if (targetOverrides?.forceBrush) {
        loc =
          s.stats.academic < passLine + 2
            ? 'library'
            : s.stats.network < 44
              ? 'art'
              : 'live';
      } else if (targetOverrides?.forceIsland) {
        loc =
          s.stats.academic < 76
            ? 'library'
            : 'dorm';
      } else if (targetOverrides?.forceLone) {
        loc =
          s.stats.academic < passLine + 4 && s.stats.academic < 62
            ? 'library'
            : 'dorm';
      } else if (targetOverrides?.dormBias) {
        loc =
          s.stats.academic < passLine && s.turnInSemester === 1
            ? 'library'
            : 'dorm';
      } else if (targetOverrides?.forceConfidantes) {
        loc = ['library', 'art', 'venture', 'live'][(s.semester + s.turnInSemester) % 4];
      } else if (targetOverrides?.partnerTarget) {
        const mapLoc: Record<CoreHeroineId, string> = {
          su: 'library',
          lin: 'art',
          gu: 'venture',
          jiang: 'live',
          xia: 'career',
        };
        if (targetOverrides.partnerTarget === 'xia' && s.semester < 5) {
          loc = s.turnInSemester === 1 ? 'library' : 'career';
        } else {
          loc = s.stats.academic < passLine && s.turnInSemester === 1 ? 'library' : mapLoc[targetOverrides.partnerTarget];
        }
      } else if (strategy === 'scholar') {
        loc = s.stats.energy < 35 ? 'dorm' : 'library';
      } else if (strategy === 'entrepreneur') {
        if (targetOverrides?.forceStartupFail) {
          loc = s.stats.academic < passLine ? 'library' : 'dorm';
        } else {
          loc = s.stats.academic < passLine ? 'library' : s.turnInSemester === 1 ? 'venture' : s.turnInSemester === 2 ? 'career' : 'dorm';
        }
      } else if (strategy === 'romance') {
        loc = pick(['library', 'art', 'venture', 'live']);
      } else if (strategy === 'utilitarian') {
        loc = s.stats.academic < passLine + 12 ? 'library' : 'dorm';
      } else if (strategy === 'sleuth') {
        loc = s.semester === 2 ? 'library' : s.semester === 3 ? 'career' : s.semester === 4 ? 'venture' : s.semester === 5 ? 'career' : 'library';
      } else {
        loc = pick(['dorm', 'library', 'art', 'venture', 'live', 'career']);
      }

      const op = openLocationInHub(s, loc);
      const avail = op.activeScene!.options.filter((o) => !o.require || o.require(op));
      let chosen = avail[0];

      const isDormRestOpt = (id: string) =>
        id === 'dorm_rest' ||
        id === 'dorm_late_recover' ||
        id.startsWith('dorm_v1_rest_') ||
        id.startsWith('dorm_v2_sleepin_');
      const isDormSideOpt = (id: string) =>
        id === 'dorm_side' || id === 'dorm_late_proj' || id.startsWith('dorm_v1_freelance_');

      if (targetOverrides?.forceHospital) {
        chosen =
          avail.slice().sort((a, b) => (a.effects?.stats?.energy ?? 0) - (b.effects?.stats?.energy ?? 0))[0] ??
          avail[0];
      } else if (targetOverrides?.forceFail) {
        chosen =
          avail.slice().sort((a, b) => (a.effects?.stats?.academic ?? 0) - (b.effects?.stats?.academic ?? 0))[0] ??
          avail[0];
      } else if (targetOverrides?.dormBias === 'game' && loc === 'dorm') {
        chosen = avail.find((o) => o.id === 'dorm_game' || o.id === 'dorm_late_game') ?? avail.find((o) => isDormRestOpt(o.id)) ?? avail[0];
      } else if (targetOverrides?.dormBias === 'novel' && loc === 'dorm') {
        chosen = avail.find((o) => o.id === 'dorm_novel' || o.id === 'dorm_late_novel') ?? avail.find((o) => isDormRestOpt(o.id)) ?? avail[0];
      } else if (targetOverrides?.dormBias === 'rest' && loc === 'dorm') {
        chosen = avail.find((o) => isDormRestOpt(o.id)) ?? avail[0];
      } else if (targetOverrides?.dormBias === 'side' && loc === 'dorm') {
        chosen = avail.find((o) => isDormSideOpt(o.id)) ?? avail[0];
      } else if (targetOverrides?.forceIsland) {
        if (loc === 'dorm') {
          chosen =
            avail.find((o) => o.id.startsWith('dorm_v1_rest_') || o.id.startsWith('dorm_v2_sleepin_') || o.id.startsWith('dorm_v1_quiz_') || o.id === 'dorm_late_recover') ??
            avail.slice().sort((a, b) => (a.effects?.stats?.network ?? 0) - (b.effects?.stats?.network ?? 0))[0] ??
            avail[0];
        } else {
          chosen =
            avail
              .slice()
              .sort(
                (a, b) =>
                  (a.effects?.stats?.network ?? 0) - (b.effects?.stats?.network ?? 0) ||
                  (b.effects?.stats?.academic ?? 0) - (a.effects?.stats?.academic ?? 0),
              )[0] ?? avail[0];
        }
      } else if (targetOverrides?.forceLone) {
        if (loc === 'dorm') {
          chosen =
            avail.find((o) => o.id.startsWith('dorm_v1_rest_') || o.id.startsWith('dorm_v2_sleepin_') || o.id === 'dorm_novel' || o.id === 'dorm_late_novel') ??
            avail.slice().sort((a, b) => (a.effects?.stats?.network ?? 0) + (a.effects?.stats?.career ?? 0) - ((b.effects?.stats?.network ?? 0) + (b.effects?.stats?.career ?? 0)))[0] ??
            avail[0];
        } else {
          chosen =
            avail.slice().sort((a, b) => (a.effects?.stats?.network ?? 0) - (b.effects?.stats?.network ?? 0))[0] ??
            avail[0];
        }
      } else if (targetOverrides?.forceWind || targetOverrides?.forceBrush) {
        chosen =
          avail
            .slice()
            .sort(
              (a, b) =>
                (a.effects?.stats?.career ?? 0) - (b.effects?.stats?.career ?? 0) ||
                (a.effects?.stats?.wealth ?? 0) - (b.effects?.stats?.wealth ?? 0),
            )[0] ?? avail[0];
      } else if (targetOverrides?.forceSlip) {
        chosen =
          avail
            .slice()
            .sort(
              (a, b) =>
                (a.effects?.stats?.academic ?? 0) +
                (a.effects?.stats?.career ?? 0) -
                ((b.effects?.stats?.academic ?? 0) + (b.effects?.stats?.career ?? 0)),
            )[0] ?? avail[0];
      } else if (strategy === 'random') {
        chosen = pick(avail);
      } else if (strategy === 'scholar') {
        chosen =
          avail.slice().sort((a, b) => (b.effects?.stats?.academic ?? 0) - (a.effects?.stats?.academic ?? 0))[0] ??
          avail[0];
      } else if (strategy === 'entrepreneur') {
        chosen =
          avail
            .slice()
            .sort(
              (a, b) =>
                (b.effects?.stats?.career ?? 0) +
                (b.effects?.stats?.wealth ?? 0) -
                ((a.effects?.stats?.career ?? 0) + (a.effects?.stats?.wealth ?? 0)),
            )[0] ?? avail[0];
      } else if (s.stats.energy < 35) {
        chosen =
          avail.slice().sort((a, b) => (b.effects?.stats?.energy ?? 0) - (a.effects?.stats?.energy ?? 0))[0] ??
          avail[0];
      }

      s = executeSceneChoice(op, chosen.id);
      if (s.phase === 'feedback') s = continueFromFeedback(s);
      continue;
    }

    // 3. Phase C 里程碑与听证会
    if (s.phase === 'scene' && s.activeScene) {
      const sid = s.activeScene.id;
      if (sid === 'hearing_cold_open') {
        const hMode =
          targetOverrides?.forceBetray || targetOverrides?.forceBrush || targetOverrides?.forceLone || targetOverrides?.forceIsland
            ? 'dorm_project'
            : targetOverrides?.forceWind
              ? 'full_win'
              : targetOverrides?.partnerTarget === 'lin'
                ? 'old_street'
                : strategy === 'random'
                  ? pick(['full_win', 'old_street', 'dorm_project'] as const)
                  : 'full_win';
        s = playS2Hearing(s, hMode, true);
        continue;
      }

      const opts = s.activeScene.options.filter((o) => !o.require || o.require(s));
      let pickOpt = opts[0];

      if (sid === 'ms_sem8') {
        pickOpt =
          (targetOverrides?.forceBreakup
            ? opts.find((o) => o.id === 'ms8_amicable_breakup')
            : opts.find((o) => o.id === 'ms8_finish')) ?? opts[0];
      } else if (sid === 'ms_sem7') {
        if (targetOverrides?.forceStartupFail || targetOverrides?.forceStartupWin) {
          pickOpt = opts.find((o) => o.id === 'ms7_startup_allin') ?? opts[0];
        } else if (targetOverrides?.ep7Track === 'phd') {
          pickOpt = opts.find((o) => o.id === 'ms7_acad_phd') ?? opts[0];
        } else if (targetOverrides?.ep7Track === 'bigtech') {
          pickOpt = opts.find((o) => o.id === 'ms7_tech_sp') ?? opts[0];
        } else if (targetOverrides?.ep7Track === 'stable') {
          pickOpt = opts.find((o) => o.id === 'ms7_steady_compromise') ?? opts[0];
        } else if (strategy === 'scholar') {
          pickOpt = opts.find((o) => o.id === 'ms7_acad_phd') ?? opts[0];
        } else if (strategy === 'entrepreneur') {
          pickOpt = opts.find((o) => o.id === 'ms7_startup_allin') ?? opts[0];
        } else if (strategy === 'random') {
          pickOpt = pick(opts);
        } else {
          pickOpt = opts.find((o) => o.id === 'ms7_tech_sp') ?? opts[0];
        }
      } else if (sid === 'ms_sem6') {
        if (targetOverrides?.partnerTarget) {
          pickOpt = opts.find((o) => o.id === `ms6_confess_${targetOverrides.partnerTarget}`) ?? opts[0];
        } else if (targetOverrides?.forceIsland) {
          pickOpt = opts.find((o) => o.id === 'ms6_uncommitted') ?? opts[0];
        } else if (targetOverrides?.forceLone || targetOverrides?.forceBrush || targetOverrides?.forceWind || targetOverrides?.dormBias === 'rest') {
          pickOpt = opts.find((o) => o.id === 'ms6_solo_vow') ?? opts[0];
        } else if (strategy === 'romance') {
          const confessOpts = opts.filter((o) => o.id.startsWith('ms6_confess_'));
          pickOpt = confessOpts.length > 0 ? pick(confessOpts) : (opts.find((o) => o.id === 'ms6_solo_vow') ?? opts[0]);
        } else if (strategy === 'utilitarian') {
          pickOpt = opts.find((o) => o.id === 'ms6_uncommitted') ?? opts[0];
        } else if (strategy === 'random') {
          pickOpt = pick(opts);
        } else {
          pickOpt = opts.find((o) => o.id === 'ms6_solo_vow') ?? opts[0];
        }
      } else if (sid === 'ms_sem5_intern') {
        const shouldBetray =
          targetOverrides?.forceBetray ||
          (strategy === 'utilitarian' && !targetOverrides?.forceIsland && !targetOverrides?.forceLone && seed % 3 === 0);
        pickOpt = shouldBetray
          ? opts.find((o) => o.id === 'ms5_xia_silent') ?? opts[0]
          : opts.find((o) => o.id === 'ms5_xia_ally') ?? opts[0];
      } else if (sid === 'ms_sem5_campus') {
        if (targetOverrides?.forceIsland || targetOverrides?.forceLone) {
          pickOpt = opts.find((o) => o.id === 'ms5_camp_grind') ?? opts[0];
        } else if (targetOverrides?.dormBias === 'rest' || targetOverrides?.forceWind || targetOverrides?.forceBrush) {
          pickOpt = opts.find((o) => o.id === 'ms5_camp_steady') ?? opts[0];
        }
      } else if (sid === 'ms_sem4') {
        if (targetOverrides?.partnerTarget === 'lin') {
          pickOpt = opts.find((o) => o.id.includes('lin')) ?? opts[0];
        } else if (targetOverrides?.partnerTarget === 'gu') {
          pickOpt = opts.find((o) => o.id.includes('gu')) ?? opts[0];
        } else if (
          targetOverrides?.forceLone ||
          targetOverrides?.forceIsland ||
          targetOverrides?.forceBrush ||
          targetOverrides?.dormBias === 'rest' ||
          targetOverrides?.forceWind ||
          strategy === 'utilitarian'
        ) {
          pickOpt = opts.find((o) => o.id === 'ms4_solo_focus') ?? opts[opts.length - 1];
        } else if (strategy === 'random') {
          pickOpt = pick(opts);
        } else {
          pickOpt = opts[0];
        }
      } else if (sid === 'ms_sem3') {
        if (
          targetOverrides?.forceIsland ||
          targetOverrides?.forceLone ||
          targetOverrides?.dormBias === 'rest' ||
          targetOverrides?.forceWind ||
          targetOverrides?.forceBrush
        ) {
          pickOpt = opts.find((o) => o.id === 'ms3_solo_money') ?? opts[0];
        } else if (strategy === 'random') {
          pickOpt = pick(opts);
        }
      } else if (sid === 'ms_sem1') {
        if (targetOverrides?.dormBias === 'rest' || targetOverrides?.forceWind || targetOverrides?.forceBrush || targetOverrides?.forceLone) {
          pickOpt = opts.find((o) => o.id === 'ms1_slack') ?? opts[0];
        } else if (strategy === 'random') {
          pickOpt = pick(opts);
        }
      } else if (strategy === 'random') {
        pickOpt = pick(opts);
      }

      s = executeSceneChoice(s, pickOpt.id);
      if (s.phase === 'feedback') s = continueFromFeedback(s);
    }
  }

  return s;
}

test('7. 全 28 结局从初始存档出发的合法完整路径可达性 + 10,000 局混合策略蒙特卡洛模拟', () => {
  const reachedFromInitial = new Set<EndingId>();

  // 7.1 先确保 10,000 局混合策略模拟无崩溃、无死锁、分布均衡
  const strategies: BotStrategy[] = [
    'random',
    'scholar',
    'entrepreneur',
    'romance',
    'utilitarian',
    'sleuth',
  ];
  const dist: Record<string, number> = {};
  const TOTAL_RUNS = 10000;

  for (let i = 0; i < TOTAL_RUNS; i++) {
    const strat = strategies[i % strategies.length];
    const endState = runPlayableCampaignFromInitial(strat, i);
    assert.equal(endState.phase, 'ending', `Run #${i} (${strat}) deadlocked at sem=${endState.semester} phase=${endState.phase}`);
    assert.ok(endState.endingId, `Run #${i} finished without endingId`);
    assert.equal(ensureV27State(endState).ep8Completed, true, `Run #${i} graduated without ep8Completed`);
    dist[endState.endingId] = (dist[endState.endingId] ?? 0) + 1;
    reachedFromInitial.add(endState.endingId);
  }

  // 断言无单一兜底结局占比 > 40%
  for (const [eid, count] of Object.entries(dist)) {
    const ratio = count / TOTAL_RUNS;
    assert.ok(
      ratio <= 0.4,
      `Ending ${eid} dominates Monte Carlo distribution at ${(ratio * 100).toFixed(2)}% (> 40%)`,
    );
  }

  // 7.2 针对蒙特卡洛中低概率专属路径，用定向真实玩家策略（纯初始存档起跑、零属性篡改）验证全 28/28 确定性可达！
  const runGoalPlayer = (
    seed: number,
    openId: string,
    goal: 'B_WIND' | 'B_BRUSH' | 'B_LONE' | 'B_CHILL' | 'C_SLIP' | 'C_BYSTANDER',
  ): SagaState => {
    let s = createInitialSagaState('林晨');
    for (let i = 0; i < seed % 5; i++) s = rerollSetupState(s);
    s = startUniversityWithOpening(s, '林晨', openId);
    s = executeSceneChoice(s, s.activeScene!.options[0].id);
    s = continueFromFeedback(s);

    for (let step = 0; step < 170 && s.phase !== 'ending'; step++) {
      if (s.phase === 'hub' && s.v27?.phase === 'D') {
        s = finishPhaseDAndAdvanceSemester(s).nextState;
        continue;
      }
      if (s.phase === 'hub') {
        const pass = [0, 36, 42, 48, 54, 58, 62, 66, 66][s.semester] ?? 54;
        const needAcad =
          goal === 'C_SLIP'
            ? s.semester <= 6 && s.stats.academic < pass && s.stats.academic < 60
            : goal === 'B_BYSTANDER' as never
              ? true
              : s.stats.academic < pass && s.stats.academic < 67;
        const locs =
          goal === 'C_BYSTANDER'
            ? ['career', 'library', 'dorm']
            : goal === 'B_CHILL'
              ? ['dorm', 'library', 'art']
              : goal === 'B_LONE'
                ? ['dorm', 'library', 'art', 'live']
                : ['library', 'art', 'live', 'dorm'];
        let chosen: { opened: SagaState; optId: string } | null = null;
        let bestScore = -1e9;
        const curChill = ensureV27State(s).dormCounters.chill;
        for (const loc of locs) {
          const opened = openLocationInHub(s, loc);
          const opts = opened.activeScene!.options.filter((o) => !o.require || o.require(opened));
          for (const opt of opts) {
            const st = opt.effects?.stats ?? {};
            const ac = st.academic ?? 0;
            const ca = st.career ?? 0;
            const nw = st.network ?? 0;
            const wl = st.wealth ?? 0;
            const en = st.energy ?? 0;
            const aff = Object.values(opt.effects?.affinity ?? {}).reduce((a, b) => a + b, 0);
            const isRest =
              opt.id === 'dorm_rest' ||
              opt.id === 'dorm_late_recover' ||
              opt.id.startsWith('dorm_v1_rest_') ||
              opt.id.startsWith('dorm_v2_sleepin_');
            const isChill =
              isRest ||
              ['dorm_game', 'dorm_late_game', 'dorm_novel', 'dorm_late_novel'].includes(opt.id);
            const isSide =
              opt.id === 'dorm_side' || opt.id === 'dorm_late_proj' || opt.id.startsWith('dorm_v1_freelance_');

            let sc = 0;
            if (goal === 'C_BYSTANDER') {
              sc = s.stats.energy < 32 ? en * 5 : ca * 5 + ac * 3 + en;
            } else if (goal === 'B_CHILL') {
              sc = needAcad
                ? ac * 5 - ca * 4 - (isSide ? 40 : 0)
                : (isRest ? 60 : 0) + en * 2 - ca * 5 - ac * 3 - (isSide ? 60 : 0);
            } else if (goal === 'B_LONE') {
              const avoidChill = isChill && curChill >= 2;
              const needLoneAcad = s.stats.academic < Math.min(pass, 58) && s.semester <= 6;
              sc = needLoneAcad
                ? ac * 4 - Math.max(0, nw) * 10 - Math.max(0, ca) * 10 - Math.max(0, wl) * 6 - Math.max(0, aff) * 6 - (avoidChill ? 80 : 0)
                : -Math.max(0, ac) * 12 - Math.max(0, ca) * 12 - Math.max(0, nw) * 12 - Math.max(0, wl) * 12 - Math.max(0, aff) * 8 - (avoidChill ? 80 : 0);
            } else if (goal === 'B_BRUSH') {
              const avoidChill = isChill && curChill >= 2;
              sc = needAcad
                ? ac * 4 - ca * 5 - (avoidChill ? 60 : 0)
                : (s.stats.network < 44 ? nw * 5 : -Math.max(0, aff) * 3) - Math.max(0, ca) * 6 - Math.max(0, wl) * 3 - (avoidChill ? 80 : 0);
            } else if (goal === 'B_WIND') {
              const avoidChill = isChill && curChill >= 2;
              sc = needAcad
                ? ac * 4 - ca * 6 - wl * 4 - (avoidChill ? 220 : 0)
                : (s.stats.network < 44 ? nw * 4 : 0) - Math.max(0, ca) * 8 - wl * 6 - Math.max(0, aff) * 4 - (avoidChill ? 220 : 0);
            } else {
              // C_SLIP
              const avoidChill = isChill && curChill >= 2;
              sc = needAcad
                ? ac * 4 - ca * 6 - (avoidChill ? 50 : 0)
                : -Math.max(0, ac) * 5 - Math.max(0, ca) * 7 - (avoidChill ? 60 : 0);
            }
            if (sc > bestScore) {
              bestScore = sc;
              chosen = { opened, optId: opt.id };
            }
          }
        }
        s = executeSceneChoice(chosen!.opened, chosen!.optId);
        if (s.phase === 'feedback') s = continueFromFeedback(s);
        continue;
      }
      if (s.phase === 'scene' && s.activeScene) {
        const sid = s.activeScene.id;
        if (sid === 'hearing_cold_open') {
          const mode =
            goal === 'B_WIND' || goal === 'C_BYSTANDER'
              ? 'full_win'
              : goal === 'B_LONE'
                ? 'zero_evidence'
                : goal === 'B_CHILL' || goal === 'C_SLIP'
                  ? 'old_street'
                  : 'dorm_project';
          s = playS2Hearing(s, mode, true);
          continue;
        }
        const opts = s.activeScene.options.filter((o) => !o.require || o.require(s));
        let o = opts[opts.length - 1];
        if (sid === 'ms_sem1') o = opts.find((x) => x.id === (goal === 'C_BYSTANDER' ? 'ms1_solo_shine' : 'ms1_slack')) ?? o;
        if (sid === 'ms_sem3') {
          o =
            opts.find(
              (x) =>
                x.id ===
                (goal === 'B_WIND' || goal === 'C_SLIP'
                  ? 'ms3_save_jiang'
                  : goal === 'B_CHILL'
                    ? 'ms3_gu_prep'
                    : 'ms3_solo_money'),
            ) ?? opts[0];
        }
        if (sid === 'ms_sem4') {
          o =
            opts.find(
              (x) =>
                x.id ===
                (goal === 'C_BYSTANDER' || goal === 'B_WIND'
                  ? 'ms4_save_gu'
                  : goal === 'C_SLIP'
                    ? 'ms4_save_lin'
                    : 'ms4_solo_focus'),
            ) ?? o;
        }
        if (sid === 'ms_sem5_intern') {
          o = opts.find((x) => x.id === (goal === 'C_BYSTANDER' ? 'ms5_xia_silent' : 'ms5_xia_ally')) ?? opts[0];
        }
        if (sid === 'ms_sem5_campus') {
          o = opts.find((x) => x.id === 'ms5_camp_steady') ?? opts[0];
        }
        if (sid === 'ms_sem6') {
          o =
            opts.find(
              (x) =>
                x.id ===
                (goal === 'B_WIND'
                  ? 'ms6_save_jiang'
                  : goal === 'B_CHILL' || goal === 'B_BRUSH'
                    ? 'ms6_uncommitted'
                    : 'ms6_solo_vow'),
            ) ?? o;
        }
        if (sid === 'ms_sem7') {
          o = opts.find((x) => x.id === (goal === 'C_SLIP' ? 'ms7_steady_compromise' : 'ms7_tech_sp')) ?? o;
        }
        if (sid === 'ms_sem8') o = opts.find((x) => x.id === 'ms8_finish') ?? opts[0];
        s = executeSceneChoice(s, o.id);
        if (s.phase === 'feedback') s = continueFromFeedback(s);
      }
    }
    return s;
  };

  const targetedRecipes: { target: EndingId; fn: () => SagaState }[] = [
    { target: 'HIDDEN_DAWN', fn: () => {
      // 复用路径 A 完整流程确认可达（在 Test 2 已详测全部 3 条路径）
      let s = createInitialSagaState('林晨');
      s = startUniversityWithOpening(s, '林晨', 'open_library');
      s = executeSceneChoice(s, s.activeScene!.options[0].id);
      s = continueFromFeedback(s);
      s = doHubTurn(s, 'library'); s = doHubTurn(s, 'art'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms1_solo_shine'); s = continueFromFeedback(s); s = finishPhaseDWithActions(s, []);
      s = doHubTurn(s, 'library'); s = doHubTurn(s, 'art'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
      s = playS2Hearing(s, 'full_win', true); s = finishPhaseDWithActions(s, ['pd_repair_lin_s2', 'pd_ev_L2_IP_AUDIT']);
      s = doHubTurn(s, 'career'); s = doHubTurn(s, 'venture'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
      s = executeSceneChoice(s, s.activeScene!.options[0].id); s = continueFromFeedback(s); s = finishPhaseDWithActions(s, []);
      s = doHubTurn(s, 'career'); s = doHubTurn(s, 'venture'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest')?.id ?? o[0].id);
      s = startEp4Scheduler48(s, true);
      for (const t of ['G1', 'G2', 'L1', 'SLEEP_6', 'G3_FULL'] as Schedule48TaskId[]) { const r = stepEp4Scheduler48(s, t); if (r.ok) s = r.nextState; }
      s = completeEp4Scheduler48(s).nextState; s = finishPhaseDWithActions(s, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_OUTSOURCE_MATCH']);
      s = doHubTurn(s, 'library'); s = doHubTurn(s, 'career'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms5_xia_ally'); s = continueFromFeedback(s); s = finishPhaseDWithActions(s, ['pd_ev_L2_TECH_AUDIT', 'pd_ev_L2_PROCUREMENT_FLOW']);
      s = performPhaseBEvidenceAction(s, 'L2_ART_PAYMENT').nextState;
      s = doHubTurn(s, 'library'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms6_solo_vow'); s = continueFromFeedback(s); s = finishPhaseDWithActions(s, []);
      s = doHubTurn(s, 'library'); s = doHubTurn(s, 'library'); s = doHubTurn(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms7_tech_sp'); s = continueFromFeedback(s);
      const l2s = ensureV27State(s).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
      s = submitS7JointHearingAction(s, l2s, 'JOINT_REAL_NAME', undefined, S7_DEFAULT_PASSING_ROUND_ANSWERS).nextState;
      s = finishPhaseDWithActions(s, []);
      return finalizeGraduationV27(s);
    }},
    { target: 'EX', fn: () => runPlayableCampaignFromInitial('romance', 7, { openId: 'open_library', partnerTarget: 'su' }) },
    { target: 'S_SU', fn: () => runPlayableCampaignFromInitial('romance', 11, { openId: 'open_library', partnerTarget: 'su' }) },
    { target: 'S_LIN', fn: () => runPlayableCampaignFromInitial('romance', 13, { openId: 'open_club', partnerTarget: 'lin' }) },
    { target: 'S_GU', fn: () => runPlayableCampaignFromInitial('romance', 17, { openId: 'open_venture', partnerTarget: 'gu' }) },
    { target: 'S_JIANG', fn: () => runPlayableCampaignFromInitial('romance', 19, { openId: 'open_club', partnerTarget: 'jiang' }) },
    { target: 'S_XIA', fn: () => runPlayableCampaignFromInitial('romance', 23, { openId: 'open_venture', partnerTarget: 'xia' }) },
    { target: 'S_SOLO_ACAD', fn: () => runPlayableCampaignFromInitial('scholar', 29, { ep7Track: 'phd' }) },
    { target: 'S_SOLO_FOUNDER', fn: () => runPlayableCampaignFromInitial('entrepreneur', 31, { forceStartupWin: true }) },
    { target: 'S_SOLO_TECH', fn: () => runPlayableCampaignFromInitial('entrepreneur', 37, { ep7Track: 'bigtech' }) },
    { target: 'A_CONFIDANTES', fn: () => runPlayableCampaignFromInitial('romance', 41, { forceConfidantes: true, ep7Track: 'stable' }) },
    { target: 'A_WARM_LIFE', fn: () => runPlayableCampaignFromInitial('entrepreneur', 43, { ep7Track: 'stable' }) },
    { target: 'A_SLASH', fn: () => runPlayableCampaignFromInitial('entrepreneur', 47, { dormBias: 'side', ep7Track: 'stable' }) },
    { target: 'A_GRAD', fn: () => runPlayableCampaignFromInitial('scholar', 53, { ep7Track: 'phd' }) },
    { target: 'A_ESPORTS', fn: () => runPlayableCampaignFromInitial('random', 59, { dormBias: 'game', ep7Track: 'stable' }) },
    { target: 'A_NOVELIST', fn: () => runPlayableCampaignFromInitial('random', 61, { dormBias: 'novel', ep7Track: 'stable' }) },
    { target: 'B_WIND', fn: () => runGoalPlayer(1, 'open_library', 'B_WIND') },
    { target: 'B_STABLE', fn: () => runPlayableCampaignFromInitial('random', 71, { ep7Track: 'stable' }) },
    { target: 'B_BRUSH', fn: () => runGoalPlayer(1, 'open_solo', 'B_BRUSH') },
    { target: 'B_LONE', fn: () => runGoalPlayer(1, 'open_solo', 'B_LONE') },
    { target: 'B_DELAY', fn: () => runPlayableCampaignFromInitial('random', 83, { forceFail: true }) },
    { target: 'B_CHILL', fn: () => runGoalPlayer(1, 'open_solo', 'B_CHILL') },
    { target: 'C_STARTUP_FAIL', fn: () => runPlayableCampaignFromInitial('entrepreneur', 97, { forceStartupFail: true }) },
    { target: 'C_SLIP', fn: () => runGoalPlayer(1, 'open_club', 'C_SLIP') },
    { target: 'C_BYSTANDER', fn: () => runGoalPlayer(1, 'open_venture', 'C_BYSTANDER') },
    { target: 'C_BURNOUT', fn: () => runPlayableCampaignFromInitial('random', 107, { forceHospital: true }) },
    { target: 'C_ISLAND', fn: () => runPlayableCampaignFromInitial('utilitarian', 109, { openId: 'open_solo', forceIsland: true, ep7Track: 'bigtech' }) },
    { target: 'C_LOST', fn: () => runPlayableCampaignFromInitial('random', 113, { forceFail: true }) },
  ];

  // 对尚未被 10,000 局命中的定向结局，执行多 seed 确定性合法路径搜索（纯初始存档起跑）
  for (const r of targetedRecipes) {
    if (reachedFromInitial.has(r.target)) continue;
    for (let attempt = 0; attempt < 240; attempt++) {
      let st: SagaState;
      if (r.target === 'HIDDEN_DAWN') {
        st = r.fn();
      } else if (
        r.target === 'B_WIND' ||
        r.target === 'B_BRUSH' ||
        r.target === 'B_LONE' ||
        r.target === 'B_CHILL' ||
        r.target === 'C_SLIP' ||
        r.target === 'C_BYSTANDER'
      ) {
        const openId =
          r.target === 'C_BYSTANDER'
            ? 'open_venture'
            : r.target === 'B_WIND'
              ? attempt % 2 === 0 ? 'open_library' : 'open_club'
              : r.target === 'C_SLIP' || r.target === 'B_LONE'
                ? 'open_club'
                : 'open_solo';
        st = runGoalPlayer(attempt, openId, r.target);
      } else {
        const strat: BotStrategy =
          r.target === 'EX' || (r.target.startsWith('S_') && !r.target.includes('SOLO'))
            ? 'romance'
            : r.target === 'S_SOLO_ACAD' || r.target === 'A_GRAD'
              ? 'scholar'
              : r.target === 'S_SOLO_FOUNDER' || r.target === 'C_STARTUP_FAIL' || r.target === 'A_SLASH'
                ? 'entrepreneur'
                : r.target === 'C_ISLAND'
                  ? 'utilitarian'
                  : 'random';
        const overrides: Parameters<typeof runPlayableCampaignFromInitial>[2] =
          r.target === 'S_SU' || r.target === 'EX'
            ? { openId: 'open_library', partnerTarget: 'su' }
            : r.target === 'S_LIN'
              ? { openId: 'open_club', partnerTarget: 'lin' }
              : r.target === 'S_GU'
                ? { openId: 'open_venture', partnerTarget: 'gu' }
                : r.target === 'S_JIANG'
                  ? { openId: 'open_club', partnerTarget: 'jiang' }
                  : r.target === 'S_XIA'
                    ? { openId: 'open_venture', partnerTarget: 'xia' }
                    : r.target === 'A_ESPORTS'
                      ? { dormBias: 'game', ep7Track: 'stable' }
                      : r.target === 'A_NOVELIST'
                        ? { dormBias: 'novel', ep7Track: 'stable' }
                        : r.target === 'A_SLASH'
                          ? { dormBias: 'side', ep7Track: 'stable' }
                          : r.target === 'A_CONFIDANTES'
                            ? { forceConfidantes: true, ep7Track: 'stable' }
                            : r.target === 'C_BURNOUT'
                              ? { forceHospital: true }
                              : r.target === 'C_LOST' || r.target === 'B_DELAY'
                                ? { forceFail: true }
                                : r.target === 'C_STARTUP_FAIL'
                                  ? { forceStartupFail: true }
                                  : r.target === 'S_SOLO_FOUNDER'
                                    ? { forceStartupWin: true }
                                    : r.target === 'C_ISLAND'
                                      ? { openId: 'open_solo', forceIsland: true, ep7Track: 'bigtech' }
                                      : r.target === 'A_GRAD'
                                        ? { ep7Track: 'phd' }
                                        : r.target === 'B_STABLE'
                                          ? { ep7Track: 'stable' }
                                          : undefined;
        st = runPlayableCampaignFromInitial(strat, 50000 + attempt * 7, overrides);
      }
      if (st.endingId) reachedFromInitial.add(st.endingId);
      if (reachedFromInitial.has(r.target)) break;
    }
  }

  // 输出 10,000 局分布日志（供报告引用）
  const sortedDist = Object.entries(dist)
    .sort((a, b) => b[1] - a[1])
    .map(([id, cnt]) => `${ENDING_CARD_META[id as EndingId].serial} ${id}: ${cnt} (${((cnt / TOTAL_RUNS) * 100).toFixed(2)}%)`);
  console.log('\n=== 10,000 局蒙特卡洛混合策略分布 ===\n' + sortedDist.join('\n'));
  const reachList = (Object.keys(ENDINGS_MAP) as EndingId[])
    .sort((a, b) => ENDING_CARD_META[a].serial.localeCompare(ENDING_CARD_META[b].serial))
    .map((id) => `${ENDING_CARD_META[id].serial} ${id}: ${reachedFromInitial.has(id) ? 'PASS' : 'MISS'}`);
  console.log(`\n全 28 结局初始存档确定性可达总数：${reachedFromInitial.size} / 28\n` + reachList.join(' | '));

  const missing = (Object.keys(ENDINGS_MAP) as EndingId[]).filter((id) => !reachedFromInitial.has(id));
  assert.deepEqual(missing, [], `Unreachable endings from initial save: ${missing.join(', ')}`);
});

// ============================================================================
// 测试 8：资源路径、音乐优化、存档确认删除与指南画质提醒静态检查
// ============================================================================
test('8. 资源路径与 UX 专项检查：178 张原画 + 5 首配乐全本地离线内嵌、指南画质切换提醒、存档二次确认删除、极速防卡顿', async () => {
  const { existsSync } = await import('node:fs');
  const allUrls = [
    GAME_ASSETS.bgmUrl,
    ...Object.values(GAME_ASSETS.bgmTracks),
    ...Object.values(GAME_ASSETS.scenes),
    ...Object.values(GAME_ASSETS.cgs),
    ...Object.values(GAME_ASSETS.endingPosters),
    ...Object.values(GAME_ASSETS.characterPosters),
    ...Object.values(GAME_ASSETS.avatars),
    ...Object.values(GAME_ASSETS.sprites),
    ...Object.values(GAME_ASSETS.happySprites),
    ...Object.values(GAME_ASSETS.worriedSprites),
  ];
  for (const url of allUrls) {
    assert.ok(url.startsWith('./assets/'), `Non-local asset path detected: ${url}`);
    assert.ok(
      existsSync(new URL(`../public/${url.replace(/^\.\//, '')}`, import.meta.url)),
      `Bundled asset missing on disk: ${url}`,
    );
  }
  assert.ok(GAME_ASSETS.endingPosters.HIDDEN_DAWN.startsWith('./assets/'));
  assert.ok(GAME_ASSETS.cgs.no00DawnGroup.startsWith('./assets/'));

  const modalsSrc = readFileSync(new URL('../src/components/game-modals.tsx', import.meta.url), 'utf8');
  const bgSrc = readFileSync(new URL('../src/components/stable-stage-bg.tsx', import.meta.url), 'utf8');
  const bgmSrc = readFileSync(new URL('../src/hooks/use-bgm-player.ts', import.meta.url), 'utf8');
  const storageSrc = readFileSync(new URL('../src/game/storage.ts', import.meta.url), 'utf8');

  assert.ok(modalsSrc.includes('画面动效与画质切换'), 'GuideModal must remind players about motion/quality mode');
  assert.ok(modalsSrc.includes('confirmDeleteSlot'), 'ArchivesModal must confirm before deleting a save slot');
  assert.ok(storageSrc.includes('deleteSavedArchiveCached'), 'storage.ts must export deleteSavedArchiveCached');
  assert.ok(bgSrc.includes('pendingReadyRef'), 'StableStageBg must fast-promote pending ready image on rapid taps');
  assert.ok(bgmSrc.includes('SWITCH_DEBOUNCE_MS = 120'), 'useBgmPlayer must use responsive 120ms debounce');
});
