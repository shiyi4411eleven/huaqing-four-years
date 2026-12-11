import { ensureHearingState } from './hearing';
import {
  acquireL2Evidence,
  canAcquireL2Evidence,
  hasEvidenceId,
  L2_EVIDENCE_CATALOG,
  recordL1Anomaly,
  syncVerifiedL3AndCosigners,
} from './v27-evidence';
import { cloneV27Extension, commitEventTransaction, ensureV27State } from './v27-ledger';
import {
  applyAmicableBreakup,
  applyRelationshipRift,
  CORE_HEROINE_IDS,
  getActivePartnerId,
  recordDailyBonding,
  repairRelationshipRift,
  syncLegacyCharactersFromV27,
} from './v27-relations';
import {
  applyHelperStartupUpgrade,
  deriveStartupSnapshotFromRun,
  evaluateStartupOutcome,
} from './v27-startup';
import type { SagaState } from './types';
import type { CoreHeroineId, HelperNpcId } from './v27-types';

function cloneStateForV27(state: SagaState): SagaState {
  const nextCharacters: SagaState['characters'] = {};
  for (const [k, cs] of Object.entries(state.characters)) {
    nextCharacters[k] = {
      ...cs,
      keepsakes: cs.keepsakes.slice(),
      keepsakeNotes: cs.keepsakeNotes ? { ...cs.keepsakeNotes } : undefined,
      memories: cs.memories.slice(),
    };
  }
  return {
    ...state,
    bioTags: state.bioTags.slice(),
    initialStatsSnapshot: { ...state.initialStatsSnapshot },
    stats: { ...state.stats },
    flags: state.flags.slice(),
    characters: nextCharacters,
    recentHints: state.recentHints.slice(),
    historyLog: state.historyLog.slice(),
    chronicle: state.chronicle ? state.chronicle.slice() : [],
    optionCounts: state.optionCounts ? { ...state.optionCounts } : {},
    treeSnapshots: state.treeSnapshots.slice(),
    locationVisits: { ...(state.locationVisits ?? {}) },
    relationshipLogs: (state.relationshipLogs ?? []).slice(),
    v27: state.v27 ? cloneV27Extension(state.v27) : undefined,
  };
}

export interface PhaseDAftermathAction {
  id: string;
  title: string;
  sub: string;
  category: 'repair' | 'evidence' | 'rest' | 'startup' | 'daily';
  energyDelta: number;
  wealthDelta: number;
  costAftermathPoint: number;
  available: boolean;
  lockReason?: string;
  targetCharId?: HelperNpcId;
  l2Id?: string;
  useAlt?: boolean;
}

/**
 * 列出当前学期 Phase D（善后窗口，默认 2 点善后点）全部合法可用行动：
 * - 修复关系裂痕（如 EP.02 后去老街向林鹿鸣补拍致歉，或修复任意 STRAINED 角色）
 * - 合法调取本局已触发前置 L1 的 L2 证据（支持主路径与校内替代路径，含 S2/S4/S5/S6 全部 3 条 NO.00 路径）
 * - 创业四支柱真实打磨 / 外援黄升绿 / 经营验证与融资路演
 * - 卧床休养（精力 +22，绝不免费赠送额外点数）
 */
export function getAvailablePhaseDActions(state: SagaState): PhaseDAftermathAction[] {
  const v27 = ensureV27State(state);
  const sem = state.semester;
  const actions: PhaseDAftermathAction[] = [];

  // 1. 关系修复行动（优先支持 EP.02 后向林鹿鸣补拍致歉，以及任意 STRAINED 裂痕修复）
  for (const cid of CORE_HEROINE_IDS) {
    const rel = v27.relations[cid];
    if (rel.quality === 'STRAINED' && rel.role !== 'ESTRANGED') {
      const names: Record<CoreHeroineId, string> = {
        su: '苏晚晴',
        lin: '林鹿鸣',
        gu: '顾知微',
        jiang: '江映月',
        xia: '夏柠',
      };
      const isLinS2 = cid === 'lin' && sem === 2;
      actions.push({
        id: `pd_repair_${cid}_s${sem}`,
        title: isLinS2 ? '去红砖老街陪林鹿鸣补拍胶片致歉' : `找${names[cid]}诚恳沟通修复裂痕`,
        sub: isLinS2
          ? '守住承诺的余温：修复 S2 爽约裂痕，大二下暗房公证可省 2 小时'
          : '尊重对方边界、当面说明原委，将关系状态从裂痕恢复为已修复',
        category: 'repair',
        energyDelta: -6,
        wealthDelta: isLinS2 ? -4 : 0,
        costAftermathPoint: 1,
        available: state.stats.energy >= 8 && (!isLinS2 || state.stats.wealth >= 4),
        lockReason: state.stats.energy < 8 ? '精力过低，先休养' : '生活费不足以分摊底片冲扫',
        targetCharId: cid,
      });
    }
  }

  // 2. 合法调取二级关联证据（L2）—— 仅当本局已发现前置 L1 且在有效学期窗内才展示！
  const l2Order = [
    'L2_IP_AUDIT',
    'L2_OUTSOURCE_MATCH',
    'L2_CORP_EQUITY',
    'L2_BANK_TRACE',
    'L2_ART_TIMELINE',
    'L2_ART_PAYMENT',
    'L2_TECH_AUDIT',
    'L2_PROCUREMENT_FLOW',
    'L2_CONTRACT_AUDIT',
    'L2_COERCION_LOG',
  ];

  for (const l2Id of l2Order) {
    const def = L2_EVIDENCE_CATALOG[l2Id];
    if (!def || hasEvidenceId(v27, l2Id)) continue;
    const check = canAcquireL2Evidence(v27, l2Id, sem);
    if (!check.ok) continue;

    // 自动判断是否走校内/公开替代路径（例如 EP.05 走 308 机房而非大厂线 → 周子昂经办；未助苏 → 助研与周子昂/顾知微）
    const primaryRel = def.primaryHandler === 'zhou' ? null : v27.relations[def.primaryHandler];
    const tookCampusLab308 =
      state.flags.includes('ep5_campus_308_lab') ||
      state.flags.includes('lab308_debug_done') ||
      v27.zhouRelation.assistedEvents.includes('EP05_LAB308_DEBUG');
    const forceCampusTechAlt =
      (l2Id === 'L2_TECH_AUDIT' || l2Id === 'L2_PROCUREMENT_FLOW') && tookCampusLab308;
    const useAlt =
      Boolean(def.altHandler) &&
      (forceCampusTechAlt ||
        !primaryRel ||
        primaryRel.role === 'STRANGER' ||
        primaryRel.role === 'ESTRANGED' ||
        primaryRel.windowOutcome === 'MISSED_DAMAGED');

    const canAfford =
      state.stats.energy > def.energyCost && state.stats.wealth >= def.wealthCost;

    actions.push({
      id: `pd_ev_${l2Id}`,
      title: `合规调取「${def.title}」`,
      sub: useAlt && def.altLegalSource ? def.altLegalSource : def.legalSource,
      category: 'evidence',
      energyDelta: -def.energyCost,
      wealthDelta: -def.wealthCost,
      costAftermathPoint: 1,
      available: canAfford,
      lockReason: !canAfford
        ? state.stats.wealth < def.wealthCost
          ? '手头生活费不足以支付查询/公证费'
          : '精力吃紧，先卧床休养以免晕倒'
        : undefined,
      targetCharId: useAlt && def.altHandler ? def.altHandler : def.primaryHandler,
      l2Id,
      useAlt,
    });
  }

  // 3. 创业四支柱准备与外援协作（大三下 S6 / 大四上 S7 Phase D）
  if (sem >= 6 && sem <= 7) {
    const helperPairs: { id: HelperNpcId; name: string; pillar: 'product' | 'team' | 'market'; label: string }[] = [
      { id: 'xia', name: '夏柠', pillar: 'product', label: '请夏柠做高并发压测（产品 黄→绿）' },
      { id: 'gu', name: '顾知微', pillar: 'team', label: '请顾知微梳理团队股权治理（团队 黄→绿）' },
      { id: 'lin', name: '林鹿鸣', pillar: 'market', label: '请林鹿鸣打造视觉与口碑传播（市场 黄→绿）' },
    ];
    for (const hp of helperPairs) {
      const rel = hp.id === 'zhou' ? null : v27.relations[hp.id];
      const eligible = rel && rel.role !== 'STRANGER' && rel.role !== 'ESTRANGED' && rel.trust >= 45;
      if (eligible && v27.startupPillars[hp.pillar] === 'YELLOW') {
        actions.push({
          id: `pd_startup_help_${hp.id}_${hp.pillar}`,
          title: hp.label,
          sub: '外援仅可将对应支柱从黄灯打磨至绿灯，无法凭空弥补红灯或替代现金流',
          category: 'startup',
          energyDelta: -8,
          wealthDelta: -4,
          costAftermathPoint: 1,
          available: state.stats.energy > 10 && state.stats.wealth >= 4,
          lockReason: '精力或资金不足',
          targetCharId: hp.id,
        });
      }
    }

    // 自主跑通真实营收与用户验证（增加真实月营收、用户数与资金储备）
    actions.push({
      id: `pd_startup_ops_s${sem}`,
      title: '推进真实付费内测与客户回款',
      sub: '直接提升真实月营收、验证用户数与资金储备（拒绝纸上谈兵）',
      category: 'startup',
      energyDelta: -10,
      wealthDelta: 6,
      costAftermathPoint: 1,
      available: state.stats.energy > 12,
      lockReason: '精力偏低，先休息',
    });
  }

  // 4. 零阴谋纯粹日常：与已解锁角色自然相处（性格反差日常，不靠英雄救美也能自然升温）
  const activeBondTargets = CORE_HEROINE_IDS.filter(
    (id) => v27.relations[id].role !== 'STRANGER' && v27.relations[id].role !== 'ESTRANGED',
  );
  const dailyMeta: Record<CoreHeroineId, { title: string; sub: string }> = {
    su: {
      title: '陪苏晚晴去南门甜品摊买双皮奶散步',
      sub: '高冷学委私下超爱甜食：放下高数与风波，纯粹聊会儿天自然升温',
    },
    lin: {
      title: '陪林鹿鸣在银杏林蹲点给胖橘猫拍照',
      sub: '胶片与猫粮的慢节奏午后：日常相处也能稳步积累信任与默契',
    },
    gu: {
      title: '约顾知微在校园咖啡角闲聊行业趣闻',
      sub: '卸下创协会长气场的难得片刻：不谈项目指标，纯粹交流视野',
    },
    jiang: {
      title: '和江映月去黑胶店淘老唱片、喝润喉雪梨茶',
      sub: '台下细心护嗓的反差一面：轻松听歌聊编曲，不依赖危机拯救',
    },
    xia: {
      title: '和夏柠在开源仓库互审 PR 后碰一罐冰可乐',
      sub: '毒舌宿敌下班后的松弛日常：聊技术吐槽与各自的目标',
    },
  };
  for (const pick of activeBondTargets.slice(0, 2)) {
    actions.push({
      id: `pd_daily_bond_${pick}_s${sem}`,
      title: dailyMeta[pick].title,
      sub: dailyMeta[pick].sub,
      category: 'daily',
      energyDelta: 2,
      wealthDelta: -2,
      costAftermathPoint: 1,
      available: state.stats.wealth >= 2,
      lockReason: '生活费不足',
      targetCharId: pick,
    });
  }

  // 4.5 男主林晨独立成长主线 + 404 宿舍互动（不依赖女主的个人沉淀）
  actions.push({
    id: `pd_solo_growth_s${sem}`,
    title: '和周子昂在梧桐 404 复盘本学期作品与规划',
    sub: '专注男主独立成长：夯实学业与履历硬底牌，顺带增进 404 室友信任',
    category: 'daily',
    energyDelta: -6,
    wealthDelta: 2,
    costAftermathPoint: 1,
    available: state.stats.energy > 8,
    lockReason: '精力偏低，先补觉休养',
    targetCharId: 'zhou',
  });

  // 5. 卧床休养（精力 +16）
  actions.push({
    id: `pd_rest_s${sem}`,
    title: '回梧桐 404 踏实补觉休养',
    sub: '稳步恢复精力（+16），避免期末与下一学期过劳住院',
    category: 'rest',
    energyDelta: 16,
    wealthDelta: 0,
    costAftermathPoint: 1,
    available: true,
  });

  return actions;
}

/**
 * 执行一项 Phase D 善后行动（走原子事务 commitEventTransaction 防连点重放）
 */
export function executePhaseDAftermathAction(
  state: SagaState,
  actionId: string,
  explicitTxId?: string,
): { nextState: SagaState; message: string; ok: boolean } {
  const v27Cur = ensureV27State(state);
  if (v27Cur.aftermathPoints <= 0) {
    return { nextState: state, message: '本学期善后时间已用完。', ok: false };
  }

  const actions = getAvailablePhaseDActions(state);
  const act = actions.find((a) => a.id === actionId);
  if (!act || !act.available) {
    return { nextState: state, message: act?.lockReason ?? '当前无法执行该善后项。', ok: false };
  }

  const isOnce = act.category === 'evidence' || act.category === 'repair' || act.category === 'startup';
  let resultMsg = `已完成「${act.title}」。`;

  const txRes = commitEventTransaction(
    state,
    (s) => cloneStateForV27(s),
    {
      onceEventId: isOnce ? act.id : undefined,
      activityId: isOnce ? undefined : act.id,
      txId: explicitTxId,
      choiceId: act.id,
      semester: state.semester,
      phase: 'D',
      affectedCharacters: act.targetCharId ? [act.targetCharId] : ['zhou'],
      tags:
        act.category === 'repair'
          ? ['RELATION_REPAIRED']
          : act.category === 'daily'
            ? ['DAILY_BONDING']
            : [],
    },
    (draft) => {
      const v27 = ensureV27State(draft);
      v27.aftermathPoints = Math.max(0, v27.aftermathPoints - act.costAftermathPoint);
      draft.stats.energy = Math.max(0, Math.min(100, draft.stats.energy + act.energyDelta));
      draft.stats.wealth = Math.max(0, Math.min(100, draft.stats.wealth + act.wealthDelta));

      if (act.category === 'repair' && act.targetCharId && act.targetCharId !== 'zhou') {
        repairRelationshipRift(v27.relations, act.targetCharId);
        resultMsg = `真诚的沟通融化了隔阂，关系裂痕已修复。`;
      } else if (act.category === 'evidence' && act.l2Id) {
        const handlers: HelperNpcId[] = [];
        if (act.targetCharId) handlers.push(act.targetCharId);
        // 精确记录核心 L2 原件的真实经办人（L2_OUTSOURCE_MATCH 由苏/顾协作核对；L2_CONTRACT_AUDIT 若顾知微协助法务核验则同步知情）
        if (act.l2Id === 'L2_OUTSOURCE_MATCH' && v27.relations.gu.role !== 'STRANGER' && !handlers.includes('gu')) {
          handlers.push('gu');
        }
        if (act.l2Id === 'L2_BANK_TRACE' && v27.relations.gu.role !== 'STRANGER' && !handlers.includes('gu')) {
          handlers.push('gu');
        }
        if (act.l2Id === 'L2_CONTRACT_AUDIT' && v27.relations.gu.windowOutcome === 'SAVED_WITH_MC' && !handlers.includes('gu')) {
          handlers.push('gu');
        }
        const evRes = acquireL2Evidence(v27, act.l2Id, draft.semester, {
          useAlt: act.useAlt,
          handlers,
        });
        if (evRes.ok) {
          resultMsg =
            evRes.newlyVerifiedChains.length > 0
              ? `已合法归档「${L2_EVIDENCE_CATALOG[act.l2Id].title}」，并成功闭环三级证据链（${evRes.newlyVerifiedChains.join(' / ')}）！`
              : `已合法归档「${L2_EVIDENCE_CATALOG[act.l2Id].title}」，对应经办人已确认掌握原件。`;
        }
      } else if (act.category === 'startup') {
        if (act.id.startsWith('pd_startup_help_') && act.targetCharId) {
          const up = applyHelperStartupUpgrade(v27.startupPillars, act.targetCharId);
          v27.startupPillars = up.nextPillars;
          if (up.upgradedPillar && !v27.startupMetrics.helperUpgrades.includes(act.id)) {
            v27.startupMetrics.helperUpgrades.push(act.id);
          }
          resultMsg = up.reason;
        } else {
          v27.startupMetrics.monthlyRevenue += 14;
          v27.startupMetrics.validatedUsers += 140;
          v27.startupMetrics.cashReserve += 14;
          v27.startupMetrics.launched = true;
          const snap = deriveStartupSnapshotFromRun({
            academic: draft.stats.academic,
            career: draft.stats.career,
            wealth: draft.stats.wealth,
            network: draft.stats.network,
            charm: draft.stats.charm,
            sideIncomeActive: draft.sideIncomeActive,
            sideHustleCount: v27.dormCounters.sideHustle,
            currentPillars: v27.startupPillars,
            currentMetrics: v27.startupMetrics,
          });
          v27.startupPillars = snap.pillars;
          v27.startupMetrics = snap.metrics;
          resultMsg = '真实付费用户与回款入账，创业经营基本面更加扎实。';
        }
      } else if (act.category === 'daily' && act.targetCharId === 'zhou') {
        draft.stats.academic = Math.min(100, draft.stats.academic + 3);
        draft.stats.career = Math.min(100, draft.stats.career + 3);
        v27.zhouRelation.trust = Math.min(100, v27.zhouRelation.trust + 4);
        v27.zhouRelation.respect = Math.min(100, v27.zhouRelation.respect + 3);
        resultMsg = '在梧桐 404 和周子昂把本学期的笔记与项目复盘了一遍，脚下的路更稳了。';
      } else if (act.category === 'daily' && act.targetCharId && act.targetCharId !== 'zhou') {
        recordDailyBonding(v27.relations, act.targetCharId);
        resultMsg = '没有风波和压力的傍晚散步，让彼此多了几分松弛与默契。';
      } else if (act.category === 'rest') {
        resultMsg = '在梧桐 404 踏实睡了一整天，精气神彻底缓了回来。';
      }

      syncLegacyCharactersFromV27(v27, draft.characters);
      syncVerifiedL3AndCosigners(v27);
    },
  );

  if (!txRes.committed) {
    return { nextState: state, message: '该行动已执行过，无需重复提交。', ok: false };
  }
  return { nextState: txRes.nextState, message: resultMsg, ok: true };
}

/**
 * S2 复核会结束后自动写入对应的 L1_SU_IP 疑点与林鹿鸣裂痕标记（如果爽约了林鹿鸣）
 */
export function recordS2HearingPostEffects(state: SagaState): void {
  const v27 = ensureV27State(state);
  const h = ensureHearingState(state);
  const verdict = h.currentVerdict;
  if (!verdict) return;

  // 到场或读公开通报均可发现底栏外部 IP 段 L1_SU_IP
  recordL1Anomaly(v27, 'L1_SU_IP', 2, verdict.attended ? '复核会材料底栏' : '教务公开通报');

  if (verdict.attended) {
    if (verdict.code === 'full_clear_award' || verdict.code === 'authorship_clear_no_award') {
      v27.relations.su.windowOutcome = 'SAVED_WITH_MC';
    } else if (verdict.code === 'zero_valid_accompanied') {
      v27.relations.su.windowOutcome = 'AUTONOMOUS_SOLVED';
    } else {
      v27.relations.su.windowOutcome = 'MISSED_DAMAGED';
    }
    // 爽约了林鹿鸣：进入可修复裂痕 STRAINED（可在 S2 Phase D 补拍致歉修复！）
    if (
      v27.relations.lin.role !== 'STRANGER' &&
      (state.characters.lin?.promisedSemester === 2 || state.flags.includes('lin_old_street_apologized'))
    ) {
      applyRelationshipRift(v27.relations, 'lin', 'missed_promise');
    }
  } else if (verdict.code === 'absent_old_street') {
    v27.relations.su.windowOutcome = 'MISSED_DAMAGED';
    recordDailyBonding(v27.relations, 'lin', { affection: 10, trust: 10, respect: 8 });
  } else {
    v27.relations.su.windowOutcome = 'MISSED_DAMAGED';
    if (verdict.code === 'absent_self_project' && !v27.executedOnceEventIds.includes('EP02_SELF_PROJECT_DROP')) {
      v27.executedOnceEventIds.push('EP02_SELF_PROJECT_DROP');
      v27.executedEventIds.push('EP02_SELF_PROJECT_DROP');
      v27.ledger.push({
        txId: `s2_util_${++v27.txSeq}`,
        onceEventId: 'EP02_SELF_PROJECT_DROP',
        eventId: 'EP02_SELF_PROJECT_DROP',
        choiceId: 'hfork_stay_dorm_project',
        semester: 2,
        phase: 'C',
        affectedCharacters: ['su', 'lin'],
        tags: ['UTILITARIAN_EXPLOIT'],
        timestamp: Date.now(),
      });
    }
  }
}

/**
 * EP.08（大四下）完整五阶段毕业流程推进器：
 * - Phase B1: 本科毕业论文终稿与盲审答辩
 * - Phase B2: 最终职业 / 创业经营核验与融资签约确认
 * - Phase B3: 校园告别日常
 * - Phase C: 404 宿舍告别夜 & 伴侣终态确认（含甜蜜相守 / 商定异地 / 理性 AMICABLE_BREAKUP）
 * - Phase D: 星澜剧场毕业合影 → 标记 ep8Completed = true 进入四轨独立结算！
 */
export function executeEp8GraduationStep(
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
  const txRes = commitEventTransaction(
    state,
    (s) => cloneStateForV27(s),
    {
      onceEventId: `EP08_STEP_${step}`,
      choiceId: step,
      semester: 8,
      phase:
        step === 'thesis_defend' || step === 'career_confirm' || step === 'campus_farewell'
          ? 'B'
          : step === 'starwave_photo'
            ? 'D'
            : 'C',
      affectedCharacters: getActivePartnerId(ensureV27State(state).relations)
        ? [getActivePartnerId(ensureV27State(state).relations)!, 'zhou']
        : ['zhou'],
      tags: step === 'campus_farewell' ? ['DAILY_BONDING'] : [],
    },
    (draft) => {
      const v27 = ensureV27State(draft);
      if (step === 'thesis_defend') {
        v27.ep8Progress.thesisDefended = true;
        draft.stats.academic = Math.min(100, draft.stats.academic + 3);
      } else if (step === 'career_confirm') {
        v27.ep8Progress.careerConfirmed = true;
        if (v27.ep7Track === 'startup') {
          if (opts?.signAngelTermSheet !== undefined) {
            v27.startupMetrics.investorTermSheetSigned = opts.signAngelTermSheet;
          }
          const snap = deriveStartupSnapshotFromRun({
            academic: draft.stats.academic,
            career: draft.stats.career,
            wealth: draft.stats.wealth,
            network: draft.stats.network,
            charm: draft.stats.charm,
            sideIncomeActive: draft.sideIncomeActive,
            sideHustleCount: v27.dormCounters.sideHustle,
            currentPillars: v27.startupPillars,
            currentMetrics: v27.startupMetrics,
          });
          v27.startupPillars = snap.pillars;
          v27.startupMetrics = snap.metrics;
          v27.startupOutcome = evaluateStartupOutcome(v27.startupPillars, v27.startupMetrics);
          if (v27.startupOutcome === 'ANGEL_FUNDED' && !draft.flags.includes('startup_succeeded')) {
            draft.flags.push('startup_succeeded');
          } else if (v27.startupOutcome === 'BANKRUPT' && !draft.flags.includes('startup_failed')) {
            draft.flags.push('startup_failed');
          }
        }
      } else if (step === 'campus_farewell') {
        v27.ep8Progress.farewellDone = true;
        draft.stats.energy = Math.min(100, draft.stats.energy + 8);
      } else if (step === 'dorm_farewell') {
        v27.ep8Progress.dormNightDone = true;
        v27.zhouRelation.trust = Math.min(100, v27.zhouRelation.trust + 6);
      } else if (step === 'partner_stay') {
        v27.ep8Progress.partnerResolution = 'STAY_TOGETHER';
      } else if (step === 'partner_long_distance') {
        v27.ep8Progress.partnerResolution = 'LONG_DISTANCE';
      } else if (step === 'partner_amicable_breakup') {
        const pid = getActivePartnerId(v27.relations);
        if (pid) {
          applyAmicableBreakup(v27.relations, pid);
        }
        v27.ep8Progress.partnerResolution = 'AMICABLE_BREAKUP';
      } else if (step === 'starwave_photo') {
        v27.ep8Progress.photoTaken = true;
        v27.ep8Completed = true;
        v27.phase = 'E';
      }
      syncLegacyCharactersFromV27(v27, draft.characters);
    },
  );
  return txRes.nextState;
}

/**
 * 列出当前学期 Phase B（自由日程回合内）可执行的合规公开调档项（消耗 1 个真实自由日程回合 + 真实精力与资金）
 * - 支持路径 A：S5 Phase B 引用公开版权公证取 L2_ART_TIMELINE，S6 Phase B 核对老街发票取 L2_ART_PAYMENT；
 * - 支持路径 B：S6 Phase B 校内公示查取 L2_PROCUREMENT_FLOW；
 * - 绝不免费赠送行动，且严守 L1/L2 前置与学期窗约束！
 */
export function getAvailablePhaseBEvidenceActions(state: SagaState): PhaseDAftermathAction[] {
  const v27 = ensureV27State(state);
  const sem = state.semester;
  if (sem < 4 || sem > 7 || state.turnInSemester > state.maxTurnsThisSemester) {
    return [];
  }
  const candidates =
    sem === 4
      ? ['L2_OUTSOURCE_MATCH']
      : sem === 5
        ? ['L2_ART_TIMELINE', 'L2_BANK_TRACE']
        : sem === 6
          ? ['L2_ART_TIMELINE', 'L2_ART_PAYMENT', 'L2_PROCUREMENT_FLOW', 'L2_CORP_EQUITY']
          : ['L2_CONTRACT_AUDIT', 'L2_COERCION_LOG'];

  const list: PhaseDAftermathAction[] = [];
  for (const l2Id of candidates) {
    const def = L2_EVIDENCE_CATALOG[l2Id];
    if (!def || hasEvidenceId(v27, l2Id)) continue;
    const check = canAcquireL2Evidence(v27, l2Id, sem);
    if (!check.ok) continue;
    const primaryRel = def.primaryHandler === 'zhou' ? null : v27.relations[def.primaryHandler];
    const tookCampusLab308 =
      state.flags.includes('ep5_campus_308_lab') ||
      state.flags.includes('lab308_debug_done') ||
      v27.zhouRelation.assistedEvents.includes('EP05_LAB308_DEBUG');
    const forceCampusTechAlt =
      (l2Id === 'L2_TECH_AUDIT' || l2Id === 'L2_PROCUREMENT_FLOW') && tookCampusLab308;
    const useAlt =
      Boolean(def.altHandler) &&
      (forceCampusTechAlt ||
        !primaryRel ||
        primaryRel.role === 'STRANGER' ||
        primaryRel.role === 'ESTRANGED' ||
        primaryRel.windowOutcome === 'MISSED_DAMAGED');
    const canAfford = state.stats.energy > def.energyCost && state.stats.wealth >= def.wealthCost;
    list.push({
      id: `pb_ev_${l2Id}`,
      title: `合规调档「${def.title}」（占 1 日程）`,
      sub: useAlt && def.altLegalSource ? def.altLegalSource : def.legalSource,
      category: 'evidence',
      energyDelta: -def.energyCost,
      wealthDelta: -def.wealthCost,
      costAftermathPoint: 0,
      available: canAfford,
      lockReason: !canAfford ? '精力或资金不足，先调整作息或攒点生活费' : undefined,
      targetCharId: useAlt && def.altHandler ? def.altHandler : def.primaryHandler,
      l2Id,
      useAlt,
    });
  }
  return list;
}

export function executePhaseBEvidenceAction(
  state: SagaState,
  l2Id: string,
  explicitTxId?: string,
): { nextState: SagaState; message: string; ok: boolean; shouldEnterMilestone: boolean } {
  const list = getAvailablePhaseBEvidenceActions(state);
  const act = list.find((a) => a.l2Id === l2Id);
  if (!act || !act.available) {
    return {
      nextState: state,
      message: act?.lockReason ?? '当前日程无法调取该证据。',
      ok: false,
      shouldEnterMilestone: false,
    };
  }
  let shouldEnterMilestone = false;
  let msg = `已完成「${act.title}」。`;
  const txRes = commitEventTransaction(
    state,
    cloneStateForV27,
    {
      onceEventId: `pb_ev_${l2Id}`,
      txId: explicitTxId,
      choiceId: `pb_ev_${l2Id}`,
      semester: state.semester,
      phase: 'B',
      affectedCharacters: act.targetCharId ? [act.targetCharId] : ['zhou'],
    },
    (draft) => {
      const v27 = ensureV27State(draft);
      draft.stats.energy = Math.max(0, Math.min(100, draft.stats.energy + act.energyDelta));
      draft.stats.wealth = Math.max(0, Math.min(100, draft.stats.wealth + act.wealthDelta));
      const handlers: HelperNpcId[] = [];
      if (act.targetCharId) handlers.push(act.targetCharId);
      const res = acquireL2Evidence(v27, l2Id, draft.semester, {
        useAlt: act.useAlt,
        handlers,
      });
      if (res.ok && res.newlyVerifiedChains.length > 0) {
        msg = `已归档「${L2_EVIDENCE_CATALOG[l2Id].title}」，闭环三级证据链：${res.newlyVerifiedChains.join(' / ')}！`;
      }
      if (draft.turnInSemester >= draft.maxTurnsThisSemester) {
        shouldEnterMilestone = true;
      } else {
        draft.turnInSemester += 1;
      }
      syncLegacyCharactersFromV27(v27, draft.characters);
      syncVerifiedL3AndCosigners(v27);
    },
  );
  if (!txRes.committed) {
    return {
      nextState: state,
      message: '该证据已在当前周目调取完毕。',
      ok: false,
      shouldEnterMilestone: false,
    };
  }
  return { nextState: txRes.nextState, message: msg, ok: true, shouldEnterMilestone };
}
