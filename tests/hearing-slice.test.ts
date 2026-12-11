import assert from 'node:assert/strict';
import test from 'node:test';
import {
  continueFromHearingSliceToNextSemester,
  createInitialSagaState,
  executeSceneChoice,
  hydrateSagaState,
  rollbackHearingSlice,
  setHearingActiveFocusIdx,
  setHearingResponseStage,
  startHearingSlice,
  submitHearingPanel,
  toPureSerializableSagaState,
  updateHearingDraftSubmission,
  verifyHearingDeskEvidence,
} from '../src/game/engine';
import {
  adjudicateHearingPanel,
  archiveHearingBranchMut,
  buildHearingBranchKey,
  buildHearingDiffPills,
  ensureHearingState,
  HEARING_EVIDENCE_DOCS,
  HEARING_EVIDENCE_ORDER,
  HEARING_FOCUSES,
  HEARING_PURPOSES_BY_FOCUS,
  isHearingPanelComplete,
} from '../src/game/hearing';
import type {
  HearingEvidenceId,
  HearingFocusId,
  HearingPurposeId,
  SagaState,
} from '../src/game/types';

function pickOption(state: SagaState, optionId: string): SagaState {
  assert.ok(state.activeScene, `Expected activeScene when picking ${optionId}`);
  const opt = state.activeScene.options.find((o) => o.id === optionId);
  assert.ok(
    opt,
    `Option ${optionId} not found in scene ${state.activeScene.id}; available: ${state.activeScene.options
      .map((o) => o.id)
      .join(', ')}`,
  );
  return executeSceneChoice(state, opt);
}

function advanceToDesk(state: SagaState): SagaState {
  return pickOption(state, 'hcold_enter_desk');
}

function verifyDocs(state: SagaState, docs: HearingEvidenceId[]): SagaState {
  let cur = state;
  for (const id of docs) {
    cur = verifyHearingDeskEvidence(cur, id).nextState;
  }
  return cur;
}

function fillPanel(
  state: SagaState,
  entries: Record<
    HearingFocusId,
    { evidenceId: HearingEvidenceId | 'oral_only'; purposeId: HearingPurposeId }
  >,
): SagaState {
  let cur = state;
  for (const f of HEARING_FOCUSES) {
    cur = updateHearingDraftSubmission(cur, f.id, entries[f.id]);
  }
  return cur;
}

const IDEAL_SUBMISSIONS: Record<
  HearingFocusId,
  { evidenceId: HearingEvidenceId; purposeId: HearingPurposeId }
> = {
  focus_origin: { evidenceId: 'git_log', purposeId: 'origin_timeline_valid' },
  focus_presence: { evidenceId: 'lab_keycard', purposeId: 'presence_verify_valid' },
  focus_mechanism: { evidenceId: 'hand_draft', purposeId: 'mech_derivation_valid' },
};

const ALL_WRONG_SUBMISSIONS: Record<
  HearingFocusId,
  { evidenceId: HearingEvidenceId | 'oral_only'; purposeId: HearingPurposeId }
> = {
  focus_origin: { evidenceId: 'oral_only', purposeId: 'origin_sympathy' },
  focus_presence: { evidenceId: 'oral_only', purposeId: 'presence_overclaim_authorship' },
  focus_mechanism: { evidenceId: 'oral_only', purposeId: 'mech_sympathy' },
};

function roundTripStorage(state: SagaState): SagaState {
  const pure = toPureSerializableSagaState(state);
  const raw = JSON.parse(JSON.stringify(pure));
  const hydrated = hydrateSagaState(raw);
  assert.ok(hydrated, 'hydrateSagaState must succeed on serialized state');
  return hydrated;
}

function assertNoFunctions(value: unknown, path = 'root'): void {
  assert.notEqual(typeof value, 'function', `Found non-serializable function at ${path}`);
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertNoFunctions(item, `${path}[${idx}]`));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      assertNoFunctions(v, `${path}.${k}`);
    }
  }
}

test('1. 零预填铁律与未选齐提交硬拦截 + 已核验材料可复引 + 未核验材料禁止呈交', () => {
  let s = startHearingSlice('林晨');
  assert.equal(s.activeNodeId, 'hearing_cold_open');

  // 冷启动进入书桌后初始三轮均为 null
  s = advanceToDesk(s);
  assert.equal(s.activeNodeId, 'hearing_s1_desk');
  let h = ensureHearingState(s);
  assert.equal(h.activeFocusIdx, 0);
  assert.equal(h.responseStage, 'aftermath');
  for (const f of HEARING_FOCUSES) {
    assert.equal(h.draftSubmissions[f.id].evidenceId, null);
    assert.equal(h.draftSubmissions[f.id].purposeId, null);
  }

  // 核验全部 3 份材料后，draftSubmissions 仍必须严格保持零预填
  s = verifyDocs(s, ['git_log', 'lab_keycard', 'hand_draft']);
  h = ensureHearingState(s);
  assert.deepEqual(h.verifiedEvidence, ['git_log', 'lab_keycard', 'hand_draft']);
  for (const f of HEARING_FOCUSES) {
    assert.equal(h.draftSubmissions[f.id].evidenceId, null, 'verifyHearingDeskEvidence 绝不能代填 evidenceId');
    assert.equal(h.draftSubmissions[f.id].purposeId, null, 'verifyHearingDeskEvidence 绝不能代填 purposeId');
  }
  assert.equal(isHearingPanelComplete(h), false);

  // 进入分岔口与复核席
  s = pickOption(s, 'hdesk_to_fork');
  s = pickOption(s, 'hfork_attend_hearing');
  assert.equal(s.activeNodeId, 'hearing_s3_panel');

  // 0 轮填写禁止提交
  const blocked0 = submitHearingPanel(s);
  assert.equal(blocked0.activeNodeId, 'hearing_s3_panel');

  // 仅填 2 轮仍禁止提交
  s = updateHearingDraftSubmission(s, 'focus_origin', IDEAL_SUBMISSIONS.focus_origin);
  s = updateHearingDraftSubmission(s, 'focus_presence', IDEAL_SUBMISSIONS.focus_presence);
  assert.equal(isHearingPanelComplete(ensureHearingState(s)), false);
  const blocked2 = submitHearingPanel(s);
  assert.equal(blocked2.activeNodeId, 'hearing_s3_panel');

  // 验证：已核验材料允许在多轮重复呈交（例如第 3 轮再次呈交 git_log）
  const reused = updateHearingDraftSubmission(s, 'focus_mechanism', {
    evidenceId: 'git_log',
    purposeId: 'mech_commit_bluff',
  });
  assert.equal(ensureHearingState(reused).draftSubmissions.focus_mechanism.evidenceId, 'git_log');
  assert.equal(isHearingPanelComplete(ensureHearingState(reused)), true);

  // 验证：未核验材料即使强行传入 updateHearingDraftSubmission，也会被降级为 oral_only
  let emptyDesk = advanceToDesk(startHearingSlice('林晨'));
  emptyDesk = pickOption(emptyDesk, 'hdesk_to_fork');
  emptyDesk = pickOption(emptyDesk, 'hfork_attend_hearing');
  emptyDesk = updateHearingDraftSubmission(emptyDesk, 'focus_origin', {
    evidenceId: 'git_log',
    purposeId: 'origin_timeline_valid',
  });
  assert.equal(ensureHearingState(emptyDesk).draftSubmissions.focus_origin.evidenceId, 'oral_only');
});

test('2. 全部 8 种书桌核验子集（2^3）× 核心配对矩阵与差异化缺环评议', () => {
  const subsets: HearingEvidenceId[][] = [];
  for (let mask = 0; mask < 8; mask += 1) {
    const subset: HearingEvidenceId[] = [];
    if (mask & 1) subset.push('git_log');
    if (mask & 2) subset.push('lab_keycard');
    if (mask & 4) subset.push('hand_draft');
    subsets.push(subset);
  }
  assert.equal(subsets.length, 8);

  for (const subset of subsets) {
    let s = advanceToDesk(startHearingSlice('林晨'));
    s = verifyDocs(s, subset);
    s = pickOption(s, 'hdesk_to_fork');
    s = pickOption(s, 'hfork_attend_hearing');

    // 即使每轮都尝试提交理想材料，未在 subset 内的材料必须被安全拦截为 oral_only
    s = fillPanel(s, IDEAL_SUBMISSIONS);
    s = submitHearingPanel(s);

    const hasGit = subset.includes('git_log');
    const hasKeycard = subset.includes('lab_keycard');
    const hasDraft = subset.includes('hand_draft');

    if (hasGit && hasKeycard && hasDraft) {
      assert.equal(s.activeNodeId, 'hearing_s5_su_response');
      const v = ensureHearingState(s).currentVerdict!;
      assert.equal(v.code, 'full_clear_award');
      assert.equal(v.authorshipFinal, 'confirmed');
      assert.equal(v.scholarshipWon, true);
      assert.equal(v.keepsakeGranted, true);
      assert.equal(s.characters.su.keepsakes.includes('su_k2'), true);
      assert.ok(s.characters.su.keepsakeNotes?.su_k2?.includes('保住了一作'));
      assert.equal(v.suNextCgKey, 'suLibSoymilk');
    } else if (hasGit && !hasKeycard && hasDraft) {
      assert.equal(s.activeNodeId, 'hearing_s5_su_response');
      const v = ensureHearingState(s).currentVerdict!;
      assert.equal(v.code, 'authorship_clear_no_award');
      assert.equal(v.authorshipFinal, 'confirmed');
      assert.equal(v.scholarshipWon, false);
      assert.equal(v.keepsakeGranted, true);
      assert.ok(v.unresolvedQuestion.includes('308'));
      assert.ok(s.characters.su.keepsakeNotes?.su_k2?.includes('便利店'));
    } else if (!hasGit && !hasKeycard && !hasDraft) {
      assert.equal(s.activeNodeId, 'hearing_s4_zero_review');
      const h = ensureHearingState(s);
      assert.equal(h.currentVerdict, null);
      assert.equal(h.pendingZeroValidEvals?.length, 3);
      assert.ok(h.pendingZeroValidEvals?.every((e) => !e.valid));
    } else {
      // 其余 5 种（门禁+草稿缺Git / Git+门禁缺草稿 / 3种单证）均进入 2B，且按缺环输出差异化遗留疑问
      assert.equal(s.activeNodeId, 'hearing_s5_su_response');
      const v = ensureHearingState(s).currentVerdict!;
      assert.equal(v.code, 'disputed_saved_by_draft');
      assert.equal(v.authorshipFinal, 'recovered_after_review');
      assert.equal(v.scholarshipWon, false);
      assert.equal(v.keepsakeGranted, true);
      if (!hasGit && hasKeycard && hasDraft) {
        assert.ok(v.unresolvedQuestion.includes('仓库版本时间线'));
      } else if (hasGit && hasKeycard && !hasDraft) {
        assert.ok(v.unresolvedQuestion.includes('0.015'));
      } else {
        assert.equal(v.validFocusIds.length, 1);
        assert.ok(v.unresolvedQuestion.includes('其余两环论证缺口过大'));
        if (hasGit) assert.ok(v.unresolvedQuestion.includes('仓库 0 提交记录'));
        if (hasKeycard) assert.ok(v.unresolvedQuestion.includes('308 机房 0 刷卡记录'));
        if (hasDraft) assert.ok(v.unresolvedQuestion.includes('0.015'));
      }
    }
  }
});

test('3. 全 7 类裁决终态、越界口径拦截、三项独立结算、致歉 vs 放鸽子与完整周目未立约兜底', () => {
  // 3.1 越界口径拦截：哪怕核验了全部 3 份并呈交正确材料，越界口径仍判无效
  const overclaimRes = adjudicateHearingPanel(
    ['git_log', 'lab_keycard', 'hand_draft'],
    [
      { focusId: 'focus_origin', evidenceId: 'git_log', purposeId: 'origin_overclaim' },
      { focusId: 'focus_presence', evidenceId: 'lab_keycard', purposeId: 'presence_overclaim_authorship' },
      { focusId: 'focus_mechanism', evidenceId: 'hand_draft', purposeId: 'mech_overclaim_authorship' },
    ],
    true,
  );
  assert.equal(overclaimRes.needsZeroValidReviewChoice, true);
  assert.equal(overclaimRes.focusEvals.filter((e) => e.valid).length, 0);

  // 3.2 在同一个存档里顺畅走通 3A / 3B / 4A / 4B，校验苏晚晴定稿台词、动态铭文与失约计数
  let s = advanceToDesk(startHearingSlice('林晨'));
  s = verifyDocs(s, ['git_log', 'lab_keycard', 'hand_draft']);
  s = pickOption(s, 'hdesk_to_fork');
  s = pickOption(s, 'hfork_attend_hearing');

  // 到场但 0 有效 -> 3A 陪跑 72h
  s = fillPanel(s, ALL_WRONG_SUBMISSIONS);
  s = submitHearingPanel(s);
  assert.equal(s.activeNodeId, 'hearing_s4_zero_review');
  const s3A = pickOption(s, 'hzero_accompany_review');
  assert.equal(s3A.activeNodeId, 'hearing_s5_su_response');
  const v3A = ensureHearingState(s3A).currentVerdict!;
  assert.equal(v3A.code, 'zero_valid_accompanied');
  assert.equal(v3A.authorshipFinal, 'recovered_after_review');
  assert.equal(v3A.scholarshipWon, false);
  assert.equal(v3A.keepsakeGranted, true);
  assert.equal(s3A.characters.su.keepsakes.includes('su_k2'), true);
  assert.ok(s3A.characters.su.keepsakeNotes?.su_k2?.includes('七十二小时'));
  assert.ok(v3A.suNextLine.includes('共同一作'));
  assert.equal(s3A.brokenPromiseCount, 0, '提前向林鹿鸣致歉不应记为恶意放鸽子');

  // 同一存档进入 3B 先行离开
  const s3B = pickOption(s, 'hzero_leave_early');
  const v3B = ensureHearingState(s3B).currentVerdict!;
  assert.equal(v3B.code, 'zero_valid_left_early');
  assert.equal(v3B.authorshipFinal, 'unresolved');
  assert.equal(v3B.scholarshipWon, false);
  assert.equal(v3B.keepsakeGranted, false);
  assert.equal(s3B.characters.su.keepsakes.includes('su_k2'), false);
  assert.ok(v3B.suNextLine.includes('办了撤项'));

  // 回分岔口走 4A（赴老街守约）
  let sFork = rollbackHearingSlice(s3A, 'fork');
  const s4A = pickOption(sFork, 'hfork_go_old_street');
  const v4A = ensureHearingState(s4A).currentVerdict!;
  assert.equal(v4A.code, 'absent_old_street');
  assert.equal(v4A.attended, false);
  assert.equal(v4A.keepsakeGranted, false);
  assert.equal(s4A.characters.su.keepsakes.includes('su_k2'), false);
  assert.equal(s4A.characters.lin.keepsakes.includes('lin_k1'), true);
  assert.equal(s4A.brokenPromiseCount, 0);
  assert.ok(v4A.suNextLine.includes('三块五'));

  // 回分岔口走 4B（留 404 手机静音两边放鸽子）
  sFork = rollbackHearingSlice(s4A, 'fork');
  const s4B = pickOption(sFork, 'hfork_stay_dorm_project');
  const v4B = ensureHearingState(s4B).currentVerdict!;
  assert.equal(v4B.code, 'absent_self_project');
  assert.equal(v4B.attended, false);
  assert.equal(s4B.characters.su.keepsakes.includes('su_k2'), false);
  assert.equal(s4B.characters.lin.keepsakes.includes('lin_k1'), false);
  assert.equal(s4B.brokenPromiseCount, 1, '手机静音放林鹿鸣鸽子必须计入失约惩罚');
  assert.ok(v4B.suNextLine.includes('创客种子过初审'));

  // 3.3 完整周目未与林鹿鸣立约兜底：不强行说“上周答应过”也不扣失约惩罚
  const fullRun = createInitialSagaState('林晨');
  fullRun.semester = 2;
  fullRun.phase = 'scene';
  fullRun.activeNodeId = 'hearing_cold_open';
  fullRun.hearing = ensureHearingState(fullRun);
  fullRun.hearing.sliceMode = false;
  fullRun.flags.push('met_lin_before_ep2');
  fullRun.characters.lin.promisedSemester = null;
  const fullHydrated = roundTripStorage(fullRun);
  assert.ok(fullHydrated.activeScene?.beats?.[0]?.text.includes('举下反光板'));
  assert.ok(!fullHydrated.activeScene?.beats?.[0]?.text.includes('上周说好'));
  let full4B = pickOption(advanceToDesk(fullHydrated), 'hdesk_to_fork');
  full4B = pickOption(full4B, 'hfork_stay_dorm_project');
  assert.equal(full4B.brokenPromiseCount, 0, '完整周目未立约时不应触发失约惩罚');
});

test('4. 三路径序列化恢复等价性 + 快照瘦身（剥离 branchHistory 与闭包函数）', () => {
  // 路径 A：正常连续游玩（Git + 草稿，缺门禁 -> 2A）
  let pathA = advanceToDesk(startHearingSlice('林晨'));
  pathA = verifyDocs(pathA, ['git_log', 'hand_draft']);
  pathA = pickOption(pathA, 'hdesk_to_fork');
  pathA = pickOption(pathA, 'hfork_attend_hearing');
  pathA = setHearingActiveFocusIdx(pathA, 2);
  pathA = fillPanel(pathA, {
    focus_origin: IDEAL_SUBMISSIONS.focus_origin,
    focus_presence: { evidenceId: 'oral_only', purposeId: 'presence_verify_valid' },
    focus_mechanism: IDEAL_SUBMISSIONS.focus_mechanism,
  });
  pathA = submitHearingPanel(pathA);

  // 路径 B：每一步都经由 JSON 持久化与 hydrateSagaState 恢复（模拟多次退后台杀进程）
  let pathB = roundTripStorage(startHearingSlice('林晨'));
  pathB = roundTripStorage(advanceToDesk(pathB));
  pathB = roundTripStorage(verifyHearingDeskEvidence(pathB, 'git_log').nextState);
  pathB = roundTripStorage(verifyHearingDeskEvidence(pathB, 'hand_draft').nextState);
  pathB = roundTripStorage(pickOption(pathB, 'hdesk_to_fork'));
  pathB = roundTripStorage(pickOption(pathB, 'hfork_attend_hearing'));
  pathB = roundTripStorage(setHearingActiveFocusIdx(pathB, 2));
  assert.equal(ensureHearingState(pathB).activeFocusIdx, 2, '退后台切回须保留当前复核轮次');
  pathB = roundTripStorage(
    updateHearingDraftSubmission(pathB, 'focus_origin', IDEAL_SUBMISSIONS.focus_origin),
  );
  pathB = roundTripStorage(
    updateHearingDraftSubmission(pathB, 'focus_presence', {
      evidenceId: 'oral_only',
      purposeId: 'presence_verify_valid',
    }),
  );
  pathB = roundTripStorage(
    updateHearingDraftSubmission(pathB, 'focus_mechanism', IDEAL_SUBMISSIONS.focus_mechanism),
  );
  pathB = roundTripStorage(submitHearingPanel(pathB));
  assert.equal(ensureHearingState(pathB).responseStage, 'aftermath');
  pathB = roundTripStorage(setHearingResponseStage(pathB, 'compare'));
  assert.equal(ensureHearingState(pathB).responseStage, 'compare', '两拍余波阶段须持久化');

  // 路径 C：从已结算档回溯到复核席重配
  let pathC = rollbackHearingSlice(pathA, 'panel');
  pathC = fillPanel(pathC, {
    focus_origin: IDEAL_SUBMISSIONS.focus_origin,
    focus_presence: { evidenceId: 'oral_only', purposeId: 'presence_verify_valid' },
    focus_mechanism: IDEAL_SUBMISSIONS.focus_mechanism,
  });
  pathC = submitHearingPanel(pathC);

  const vA = ensureHearingState(pathA).currentVerdict!;
  const vB = ensureHearingState(pathB).currentVerdict!;
  const vC = ensureHearingState(pathC).currentVerdict!;

  for (const [label, vOther] of [
    ['退后台恢复', vB],
    ['回溯重进', vC],
  ] as const) {
    assert.equal(vOther.code, vA.code, `${label} 裁决码必须一致`);
    assert.equal(vOther.authorshipFinal, vA.authorshipFinal, `${label} 署名结论必须一致`);
    assert.equal(vOther.scholarshipWon, vA.scholarshipWon, `${label} 专项奖结果必须一致`);
    assert.equal(vOther.keepsakeGranted, vA.keepsakeGranted, `${label} 信物结果必须一致`);
    assert.deepEqual(vOther.validFocusIds, vA.validFocusIds, `${label} 有效焦点必须一致`);
    assert.equal(vOther.unresolvedQuestion, vA.unresolvedQuestion, `${label} 遗留疑问必须一致`);
    assert.equal(vOther.suNextLine, vA.suNextLine, `${label} 苏晚晴台词必须一致`);
  }

  // 验证纯数据持久化与快照瘦身：不含任何函数，且所有快照内部 branchHistory 必须已被剥离
  const pureB = toPureSerializableSagaState(pathB);
  assertNoFunctions(pureB);
  assert.ok(pathB.treeSnapshots.length > 0);
  for (const snap of pathB.treeSnapshots) {
    const parsed = JSON.parse(snap.stateJson) as SagaState;
    assert.deepEqual(parsed.treeSnapshots, [], '快照内禁止嵌套 treeSnapshots');
    assert.deepEqual(
      parsed.hearing?.branchHistory ?? [],
      [],
      '快照内必须剥离 hearing.branchHistory 防存储膨胀',
    );
  }
});

test('5. 上游回溯级联清理下游快照（绝不串证物）+ 原结果永久保留与去重封顶', () => {
  // 第 1 支线：核验全部 3 份 -> 进复核席 -> 满分通关（写入原结果与 hearing_panel 快照）
  let s = advanceToDesk(startHearingSlice('林晨'));
  s = verifyDocs(s, ['git_log', 'lab_keycard', 'hand_draft']);
  s = pickOption(s, 'hdesk_to_fork');
  s = pickOption(s, 'hfork_attend_hearing');
  s = fillPanel(s, IDEAL_SUBMISSIONS);
  s = submitHearingPanel(s);
  assert.equal(ensureHearingState(s).currentVerdict?.code, 'full_clear_award');
  assert.equal(ensureHearingState(s).branchHistory.length, 1);
  assert.equal(ensureHearingState(s).branchHistory[0].branchLabel, '原结果');
  assert.equal(
    s.treeSnapshots.some((sn) => sn.kind === 'hearing_panel'),
    true,
  );

  // 回溯到周五夜书桌重查：必须清空已核验证物并级联清理旧的 fork 与 panel 下游快照
  s = rollbackHearingSlice(s, 'desk');
  assert.equal(s.activeNodeId, 'hearing_s1_desk');
  assert.deepEqual(ensureHearingState(s).verifiedEvidence, []);
  assert.equal(
    s.treeSnapshots.some((sn) => sn.kind === 'hearing_fork' || sn.kind === 'hearing_panel'),
    false,
    '回书桌后旧分岔口与旧复核席快照必须全部清理',
  );
  // 原结果必须依然保留
  assert.equal(ensureHearingState(s).branchHistory.length, 1);
  assert.equal(ensureHearingState(s).branchHistory[0].verdict.code, 'full_clear_award');

  // 第 2 支线：0 核验直接进分岔口并选 4A 赴老街（未进复核席）
  s = pickOption(s, 'hdesk_to_fork');
  s = pickOption(s, 'hfork_go_old_street');
  assert.equal(ensureHearingState(s).currentVerdict?.code, 'absent_old_street');
  assert.equal(
    s.treeSnapshots.some((sn) => sn.kind === 'hearing_panel'),
    false,
    '4A 未进复核席，不得残留第 1 支线的 hearing_panel 快照',
  );
  assert.equal(ensureHearingState(s).branchHistory.length, 2);
  assert.equal(ensureHearingState(s).branchHistory[0].branchLabel, '原结果');
  assert.equal(ensureHearingState(s).branchHistory[0].verdict.code, 'full_clear_award');

  // 差异标签验证
  const pills = buildHearingDiffPills(
    ensureHearingState(s).branchHistory[0].verdict,
    ensureHearingState(s).branchHistory[1].verdict,
  );
  assert.equal(pills.filter((p) => p.changed).length, 3);

  // 防御性调用 rollbackHearingSlice(s, 'panel')：绝不能复活第 1 支线的 3 份证物！
  const safeFallback = rollbackHearingSlice(s, 'panel');
  assert.equal(safeFallback.activeNodeId, 'hearing_s2_fork');
  assert.deepEqual(
    ensureHearingState(safeFallback).verifiedEvidence,
    [],
    '防串证物校验失败：严禁复活上一支线的 3 份材料',
  );

  // 重复走完全相同的 4A 不应制造重复历史项
  const repeat4A = pickOption(safeFallback, 'hfork_go_old_street');
  assert.equal(ensureHearingState(repeat4A).branchHistory.length, 2);

  // 归档超 8 条不同分支时，总长封顶 8 条且 index 0 原结果永不被挤掉
  const capState = hydrateSagaState(toPureSerializableSagaState(repeat4A))!;
  const baseVerdict = ensureHearingState(capState).branchHistory[1].verdict;
  for (let i = 0; i < 12; i += 1) {
    archiveHearingBranchMut(capState, {
      ...baseVerdict,
      code: i % 2 === 0 ? 'absent_old_street' : 'absent_self_project',
      verifiedEvidence: HEARING_EVIDENCE_ORDER.slice(0, i % 4),
      validFocusIds: i % 3 === 0 ? ['focus_origin'] : [],
    });
  }
  assert.ok(ensureHearingState(capState).branchHistory.length <= 8);
  assert.equal(ensureHearingState(capState).branchHistory[0].branchLabel, '原结果');
  assert.equal(
    buildHearingBranchKey(ensureHearingState(capState).branchHistory[0].verdict),
    buildHearingBranchKey(ensureHearingState(s).branchHistory[0].verdict),
  );

  // 顺带验证前瞻试看大二接口不抛错且正常推进到第 3 学期
  const nextSem = continueFromHearingSliceToNextSemester(repeat4A);
  assert.equal(nextSem.semester, 3);
  assert.equal(nextSem.phase, 'hub');
});

test('6. 文案规范静态断言：无四月金色银杏穿帮、无法庭爽剧词、无答案剧透提示', () => {
  const banned = ['金色银杏夕阳', '当庭采信', '精准击穿', '一口气锤死', '绝杀一击'];
  const corpusParts: string[] = [];

  for (const evId of HEARING_EVIDENCE_ORDER) {
    const d = HEARING_EVIDENCE_DOCS[evId];
    corpusParts.push(d.shortTitle, d.rawDocumentTitle, d.documentNote, ...d.rawDocumentLines);
  }
  for (const f of HEARING_FOCUSES) {
    corpusParts.push(f.claimText, f.prompt);
    for (const p of HEARING_PURPOSES_BY_FOCUS[f.id]) {
      corpusParts.push(p.label);
    }
  }
  const corpus = corpusParts.join('\n');
  for (const word of banned) {
    assert.equal(corpus.includes(word), false, `发现禁用穿帮/剧透词：${word}`);
  }
});
