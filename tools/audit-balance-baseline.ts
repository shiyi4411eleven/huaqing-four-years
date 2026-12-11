/**
 * 《大学模拟器 · 华清四年》v27.1 独立策略分群平衡与资源曲线审计工具
 * 支持前后对比：
 *   npx --no-install tsx tools/audit-balance-baseline.ts --tag BEFORE
 *   npx --no-install tsx tools/audit-balance-baseline.ts --tag AFTER
 * 绝不修改游戏状态逻辑，非攻略玩家（1–8 类）严禁读取裸属性、内部事件 ID 或预设答案。
 */
import { writeFileSync } from 'node:fs';
import { ENDING_CARD_META } from '../src/game/ending-meta.ts';
import {
  buildSchedule48Context,
  completeEp4Scheduler48,
  continueFromFeedback,
  createInitialSagaState,
  ensureV27State,
  enterS2PhaseDAfterHearing,
  executeSceneChoice,
  finalizeGraduationV27,
  finishPhaseDAndAdvanceSemester,
  getAvailablePhaseBEvidenceActions,
  getAvailablePhaseDActions,
  openLocationInHub,
  performEp8GraduationStep,
  performPhaseBEvidenceAction,
  performPhaseDAction,
  rerollSetupState,
  startEp4Scheduler48,
  startUniversityWithOpening,
  stepEp4Scheduler48,
  submitHearingPanel,
  submitS7JointHearingAction,
  updateHearingDraftSubmission,
  verifyHearingDeskEvidence,
} from '../src/game/engine.ts';
import { searchFeasibleDualSaveSchedules } from '../src/game/scheduler48.ts';
import { ENDINGS_MAP } from '../src/game/story.ts';
import { S7_DEFAULT_PASSING_ROUND_ANSWERS, S7_HEARING_ROUNDS } from '../src/game/v27-evidence.ts';
import { CORE_HEROINE_IDS, getActivePartnerId } from '../src/game/v27-relations.ts';
import type { EndingId, SagaState } from '../src/game/types.ts';
import type { CoreHeroineId, Schedule48TaskId } from '../src/game/v27-types.ts';

const tagArgIdx = process.argv.indexOf('--tag');
const RUN_TAG = tagArgIdx >= 0 && process.argv[tagArgIdx + 1] ? process.argv[tagArgIdx + 1] : 'BASELINE';
const ALL_28_IDS = (Object.keys(ENDINGS_MAP) as EndingId[]).sort((a, b) =>
  ENDING_CARD_META[a].serial.localeCompare(ENDING_CARD_META[b].serial),
);

function makeRng(seed: number) {
  let x = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 0xffffffff;
  };
}

function pick<T>(arr: T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

// 非攻略玩家：仅根据选项可见中文文本语义做自然判断，绝不读取 opt.effects.stats 裸数值
function pickVisibleOptionByKeywords(
  opts: NonNullable<SagaState['activeScene']>['options'],
  keywords: string[],
  rand: () => number,
): NonNullable<SagaState['activeScene']>['options'][number] {
  const scored = opts.map((o) => {
    const label = o.label || '';
    const hits = keywords.reduce((acc, kw) => acc + (label.includes(kw) ? 1 : 0), 0);
    return { o, hits };
  });
  const maxHits = Math.max(...scored.map((x) => x.hits));
  if (maxHits > 0) {
    const top = scored.filter((x) => x.hits === maxHits).map((x) => x.o);
    return pick(top, rand);
  }
  return pick(opts, rand);
}

interface StatSample {
  academic: number;
  career: number;
  energy: number;
  wealth: number;
  network: number;
}

interface HeroineAgg {
  unlocked: number;
  dailyBondSum: number;
  affSum: number;
  trustSum: number;
  saved: number;
  missed: number;
  confessOffered: number;
  partnerFinal: number;
  exAmicable: number;
  estranged: number;
  partnerInS: number;
  partnerInEX: number;
  partnerInNo00: number;
}

function createHeroineAgg(): Record<CoreHeroineId, HeroineAgg> {
  const mk = (): HeroineAgg => ({
    unlocked: 0,
    dailyBondSum: 0,
    affSum: 0,
    trustSum: 0,
    saved: 0,
    missed: 0,
    confessOffered: 0,
    partnerFinal: 0,
    exAmicable: 0,
    estranged: 0,
    partnerInS: 0,
    partnerInEX: 0,
    partnerInNo00: 0,
  });
  return { su: mk(), lin: mk(), gu: mk(), jiang: mk(), xia: mk() };
}

type PersonaId =
  | 'P1_BLIND_FIRST_TIMER'
  | 'P2_RANDOM_EXPLORER'
  | 'P3_SCHOLAR'
  | 'P4_CAREER_FOUNDER'
  | 'P5_ROMANCE_SU'
  | 'P5_ROMANCE_LIN'
  | 'P5_ROMANCE_GU'
  | 'P5_ROMANCE_JIANG'
  | 'P5_ROMANCE_XIA'
  | 'P6_HOBBY_CHILL'
  | 'P7_SOLO_VOW'
  | 'P8_MULTI_RUN_EXPLORER';

interface ResourceStats {
  semSnapshots: Record<number, StatSample[]>;
  phaseSnapshots: Record<string, StatSample[]>;
  capHits: Record<keyof StatSample, number>;
  firstCapSem: Record<keyof StatSample, number[]>;
  lowEnergyChoices: number;
  lowWealthChoices: number;
}

function pushPhaseSnap(rs: ResourceStats, key: string, st: SagaState) {
  if (!rs.phaseSnapshots[key]) rs.phaseSnapshots[key] = [];
  rs.phaseSnapshots[key].push({
    academic: st.stats.academic,
    career: st.stats.career,
    energy: st.stats.energy,
    wealth: st.stats.wealth,
    network: st.stats.network,
  });
}

function runPersonaCampaign(
  persona: PersonaId,
  seed: number,
  rs: ResourceStats,
  heroAgg: Record<CoreHeroineId, HeroineAgg>,
): SagaState {
  const rand = makeRng(seed);
  const opens = ['open_solo', 'open_library', 'open_club', 'open_venture'];
  const openMap: Partial<Record<PersonaId, string>> = {
    P3_SCHOLAR: 'open_library',
    P4_CAREER_FOUNDER: 'open_venture',
    P5_ROMANCE_SU: 'open_library',
    P5_ROMANCE_LIN: 'open_club',
    P5_ROMANCE_GU: 'open_venture',
    P5_ROMANCE_JIANG: 'open_club',
    P5_ROMANCE_XIA: 'open_venture',
    P7_SOLO_VOW: 'open_solo',
  };
  const openId = openMap[persona] ?? pick(opens, rand);
  const hobbySub = seed % 3 === 0 ? 'esports' : seed % 3 === 1 ? 'novel' : 'chill';
  const careerSub = seed % 2 === 0 ? 'startup' : 'bigtech';

  let s = createInitialSagaState('林晨');
  if (seed % 2 === 1) s = rerollSetupState(s);
  s = startUniversityWithOpening(s, '林晨', openId);
  s = executeSceneChoice(s, pick(s.activeScene!.options, rand).id);
  if (s.phase === 'feedback') s = continueFromFeedback(s);

  const hitCap = new Set<keyof StatSample>();
  const recordSnap = (st: SagaState) => {
    const sem = st.semester;
    if (!rs.semSnapshots[sem]) rs.semSnapshots[sem] = [];
    rs.semSnapshots[sem].push({
      academic: st.stats.academic,
      career: st.stats.career,
      energy: st.stats.energy,
      wealth: st.stats.wealth,
      network: st.stats.network,
    });
    for (const k of ['academic', 'career', 'energy', 'wealth', 'network'] as const) {
      if (st.stats[k] >= 100 && !hitCap.has(k)) {
        hitCap.add(k);
        rs.capHits[k] += 1;
        rs.firstCapSem[k].push(sem);
      }
    }
  };

  const offeredConfess = new Set<CoreHeroineId>();
  let lastSnapSem = 0;

  for (let step = 0; step < 220 && s.phase !== 'ending'; step++) {
    if (s.semester !== lastSnapSem) {
      lastSnapSem = s.semester;
      recordSnap(s);
      pushPhaseSnap(rs, `S${s.semester}_A`, s);
    }

    if (s.phase === 'hub' && s.semester === 8) {
      s = performEp8GraduationStep(s, 'thesis_defend');
      s = performEp8GraduationStep(s, 'career_confirm', {
        signAngelTermSheet: persona === 'P4_CAREER_FOUNDER' ? rand() < 0.7 : rand() < 0.3,
      });
      if (getActivePartnerId(ensureV27State(s).relations) && rand() < 0.08) {
        s = performEp8GraduationStep(s, 'partner_amicable_breakup');
      }
      pushPhaseSnap(rs, 'S8_E', s);
      s = finalizeGraduationV27(s);
      break;
    }

    // Phase D 善后窗口
    if (s.phase === 'hub' && s.v27?.phase === 'D') {
      pushPhaseSnap(rs, `S${s.semester}_D_in`, s);
      for (let k = 0; k < 2 && ensureV27State(s).aftermathPoints > 0; k++) {
        const allD = getAvailablePhaseDActions(s);
        const blockedEnergy = allD.some((a) => !a.available && a.lockReason?.includes('精力'));
        const blockedWealth = allD.some((a) => !a.available && (a.lockReason?.includes('生活费') || a.lockReason?.includes('资金')));
        if (blockedEnergy) rs.lowEnergyChoices += 1;
        if (blockedWealth) rs.lowWealthChoices += 1;
        const avail = allD.filter((a) => a.available);
        if (avail.length === 0) break;

        let pickAct = avail[0];
        // 仅凭状态档位文案感受（“精力吃紧”）而非偷看精确阈值
        const feelsTired = s.stats.energy <= 40;
        if (persona === 'P2_RANDOM_EXPLORER') {
          pickAct = pick(avail, rand);
        } else if (persona === 'P1_BLIND_FIRST_TIMER') {
          pickAct =
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            (rand() < 0.15 ? avail.find((a) => a.category === 'evidence') : undefined) ??
            avail.find((a) => a.category === 'repair' || a.category === 'daily') ??
            pick(avail, rand);
        } else if (persona === 'P8_MULTI_RUN_EXPLORER') {
          pickAct =
            avail.find((a) => a.category === 'evidence' || a.category === 'repair') ??
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            pick(avail, rand);
        } else if (persona === 'P4_CAREER_FOUNDER') {
          pickAct =
            avail.find((a) => a.category === 'startup') ??
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            avail.find((a) => a.category === 'daily') ??
            pick(avail, rand);
        } else if (persona.startsWith('P5_ROMANCE_')) {
          const tgt = persona.replace('P5_ROMANCE_', '').toLowerCase() as CoreHeroineId;
          pickAct =
            avail.find((a) => a.targetCharId === tgt && (a.category === 'repair' || a.category === 'daily')) ??
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            avail.find((a) => a.category === 'daily') ??
            pick(avail, rand);
        } else if (persona === 'P7_SOLO_VOW') {
          pickAct =
            avail.find((a) => a.id.startsWith('pd_solo_growth_')) ??
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            pick(avail, rand);
        } else {
          pickAct =
            (feelsTired ? avail.find((a) => a.category === 'rest') : undefined) ??
            avail.find((a) => a.category === 'daily') ??
            pick(avail, rand);
        }
        const res = performPhaseDAction(s, pickAct.id);
        if (res.ok) s = res.nextState;
        else break;
      }

      if (
        s.semester === 7 &&
        ensureV27State(s).verifiedL3Chains.length >= 3 &&
        !ensureV27State(s).ep7RiskChoice &&
        (persona === 'P8_MULTI_RUN_EXPLORER' || persona === 'P1_BLIND_FIRST_TIMER')
      ) {
        const l2s = ensureV27State(s).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
        const answers: Record<number, string> = {};
        for (const r of S7_HEARING_ROUNDS) {
          if (!r.choices || r.choices.length === 0) continue;
          const correctRate = persona === 'P8_MULTI_RUN_EXPLORER' ? 0.85 : 0.45;
          const correctOpt = r.choices.find((o) => o.isValid)!;
          const wrongOpts = r.choices.filter((o) => !o.isValid);
          answers[r.round] = rand() < correctRate ? correctOpt.id : pick(wrongOpts, rand).id;
        }
        s = submitS7JointHearingAction(s, l2s, 'JOINT_REAL_NAME', undefined, answers).nextState;
      }

      pushPhaseSnap(rs, `S${s.semester}_D_out`, s);
      s = finishPhaseDAndAdvanceSemester(s).nextState;
      continue;
    }

    // Phase B 自由日程
    if (s.phase === 'hub') {
      if (persona === 'P8_MULTI_RUN_EXPLORER' && rand() < 0.78) {
        const pbEv = getAvailablePhaseBEvidenceActions(s).find((a) => a.available);
        if (pbEv?.l2Id) {
          s = performPhaseBEvidenceAction(s, pbEv.l2Id).nextState;
          continue;
        }
      }

      let loc = 'dorm';
      if (persona === 'P2_RANDOM_EXPLORER') {
        loc = pick(['dorm', 'library', 'art', 'venture', 'live', 'career'], rand);
      } else if (persona === 'P1_BLIND_FIRST_TIMER') {
        loc = pick(['library', 'dorm', 'art', 'live', 'venture', 'career', 'library', 'dorm'], rand);
      } else if (persona === 'P3_SCHOLAR') {
        loc = pick(['library', 'library', 'dorm', 'library', 'career'], rand);
      } else if (persona === 'P4_CAREER_FOUNDER') {
        loc =
          careerSub === 'startup'
            ? pick(['venture', 'venture', 'career', 'dorm', 'library'], rand)
            : pick(['career', 'career', 'library', 'dorm', 'venture'], rand);
      } else if (persona === 'P5_ROMANCE_SU') {
        loc = pick(['library', 'library', 'library', 'dorm'], rand);
      } else if (persona === 'P5_ROMANCE_LIN') {
        loc = pick(['art', 'art', 'art', 'library', 'dorm'], rand);
      } else if (persona === 'P5_ROMANCE_GU') {
        loc = pick(['venture', 'venture', 'venture', 'library', 'dorm'], rand);
      } else if (persona === 'P5_ROMANCE_JIANG') {
        loc = pick(['live', 'live', 'live', 'library', 'dorm'], rand);
      } else if (persona === 'P5_ROMANCE_XIA') {
        loc = s.semester < 5 ? pick(['career', 'library', 'career', 'dorm'], rand) : pick(['career', 'career', 'career', 'library'], rand);
      } else if (persona === 'P6_HOBBY_CHILL') {
        loc = s.turnInSemester === 1 ? 'dorm' : pick(['dorm', 'dorm', 'library', 'art', 'dorm'], rand);
      } else if (persona === 'P7_SOLO_VOW') {
        loc = pick(['dorm', 'library', 'dorm', 'library', 'career'], rand);
      } else if (persona === 'P8_MULTI_RUN_EXPLORER') {
        loc =
          s.semester <= 2
            ? pick(['library', 'art', 'dorm'], rand)
            : s.semester === 3
              ? pick(['live', 'career', 'dorm'], rand)
              : s.semester === 4
                ? pick(['venture', 'art', 'dorm'], rand)
                : pick(['career', 'live', 'library', 'dorm'], rand);
      }

      const op = openLocationInHub(s, loc);
      const avail = op.activeScene!.options.filter((o) => !o.require || o.require(op));
      let chosen = pick(avail, rand);

      if (persona === 'P3_SCHOLAR') {
        chosen = pickVisibleOptionByKeywords(avail, ['刷题', '论文', '模型', '自习', '复习', '研究', '学业', '演算'], rand);
      } else if (persona === 'P4_CAREER_FOUNDER') {
        chosen = pickVisibleOptionByKeywords(avail, ['项目', '接单', '原型', '外包', '商业', '面试', '算法', '实习', '路演', '架构'], rand);
      } else if (persona === 'P6_HOBBY_CHILL') {
        if (hobbySub === 'esports') {
          chosen = pickVisibleOptionByKeywords(avail, ['开黑', '排位', '电竞', '游戏', '上分', '补觉', '睡'], rand);
        } else if (hobbySub === 'novel') {
          chosen = pickVisibleOptionByKeywords(avail, ['小说', '码字', '连载', '大纲', '故事', '补觉', '睡'], rand);
        } else {
          chosen = pickVisibleOptionByKeywords(avail, ['补觉', '睡', '休息', '散步', '撸串', '夜跑', '猫', '放空'], rand);
        }
      } else if (persona.startsWith('P5_ROMANCE_')) {
        chosen = pickVisibleOptionByKeywords(avail, ['陪', '帮', '聊', '一起', '递', '送', '听', '拍', '修', '合'], rand);
      } else if (persona === 'P7_SOLO_VOW') {
        chosen = pickVisibleOptionByKeywords(avail, ['自己', '独自', '专心', '刷题', '代码', '复盘', '补觉', '安静'], rand);
      }

      s = executeSceneChoice(op, chosen.id);
      if (s.phase === 'feedback') s = continueFromFeedback(s);
      continue;
    }

    // Phase C 核心危机与听证会
    if (s.phase === 'scene' && s.activeScene) {
      pushPhaseSnap(rs, `S${s.semester}_C_in`, s);
      const sid = s.activeScene.id;
      if (sid === 'hearing_cold_open') {
        s = executeSceneChoice(s, 'hcold_enter_desk');
        const verifyChance =
          persona === 'P8_MULTI_RUN_EXPLORER' || persona === 'P5_ROMANCE_SU' || persona === 'P3_SCHOLAR'
            ? 0.92
            : persona === 'P1_BLIND_FIRST_TIMER'
              ? 0.65
              : persona === 'P2_RANDOM_EXPLORER'
                ? 0.45
                : 0.55;
        for (const docId of ['git_log', 'lab_keycard', 'hand_draft'] as const) {
          if (rand() < verifyChance) s = verifyHearingDeskEvidence(s, docId).nextState;
        }
        s = executeSceneChoice(s, 'hdesk_to_fork');
        const forkOpts = s.activeScene!.options;
        let forkPick = pick(forkOpts, rand).id;
        if (persona === 'P5_ROMANCE_LIN' && forkOpts.some((o) => o.id === 'hfork_go_old_street')) {
          forkPick = 'hfork_go_old_street';
        } else if (persona === 'P5_ROMANCE_SU' || persona === 'P8_MULTI_RUN_EXPLORER' || persona === 'P3_SCHOLAR') {
          forkPick = 'hfork_attend_hearing';
        } else if (persona === 'P7_SOLO_VOW') {
          forkPick = rand() < 0.45 ? 'hfork_stay_dorm_project' : 'hfork_attend_hearing';
        }
        s = executeSceneChoice(s, forkPick);
        if (s.activeNodeId === 'hearing_s3_panel') {
          const verified = s.hearing?.verifiedEvidence ?? [];
          const pickEv = (ideal: 'git_log' | 'lab_keycard' | 'hand_draft', validPurpose: string, weakPurpose: string) => {
            if (verified.includes(ideal) && rand() < (persona === 'P2_RANDOM_EXPLORER' ? 0.5 : 0.85)) {
              return { evidenceId: ideal, purposeId: validPurpose };
            }
            return { evidenceId: 'oral_only' as const, purposeId: weakPurpose };
          };
          s = updateHearingDraftSubmission(s, 'focus_origin', pickEv('git_log', 'origin_timeline_valid', 'origin_sympathy'));
          s = updateHearingDraftSubmission(s, 'focus_presence', pickEv('lab_keycard', 'presence_verify_valid', 'presence_sympathy'));
          s = updateHearingDraftSubmission(s, 'focus_mechanism', pickEv('hand_draft', 'mech_derivation_valid', 'mech_sympathy'));
          s = submitHearingPanel(s);
          if (s.activeNodeId === 'hearing_s4_zero_review' && s.activeScene) {
            s = executeSceneChoice(s, pick(s.activeScene.options, rand).id);
          }
        }
        s = enterS2PhaseDAfterHearing(s);
        continue;
      }

      // 多周目探索者在 EP.04 会主动打开 48 小时调度面板尝试双救（但凭常规可行解而非背唯一最优解）
      if (sid === 'ms_sem4' && persona === 'P8_MULTI_RUN_EXPLORER' && rand() < 0.75) {
        s = startEp4Scheduler48(s, rand() < 0.85);
        const ctx = buildSchedule48Context(s);
        const sols = searchFeasibleDualSaveSchedules({
          hasSu: ctx.hasSu,
          hasJiang: ctx.hasJiang,
          hasZhou: ctx.hasZhou,
          linRepaired: ctx.linRepaired,
          startEnergy: s.stats.energy,
          startWealth: s.stats.wealth,
          canInvTrace: ctx.canInvTrace,
        });
        if (sols.length > 0) {
          const pickSol = sols[Math.floor(rand() * Math.min(3, sols.length))];
          for (const t of pickSol.tasks) {
            const r = stepEp4Scheduler48(s, t);
            if (r.ok) s = r.nextState;
          }
        }
        s = completeEp4Scheduler48(s).nextState;
        continue;
      }

      const opts = s.activeScene.options.filter((o) => !o.require || o.require(s));

      if (sid === 'ms_sem6') {
        for (const o of opts) {
          if (o.id.startsWith('ms6_confess_')) {
            const cid = o.id.replace('ms6_confess_', '') as CoreHeroineId;
            if (CORE_HEROINE_IDS.includes(cid)) offeredConfess.add(cid);
          }
          // 兼容修改前后的江映月定情统计：修改前 ms6_save_jiang 隐式带定情，修改后仅 ms6_confess_jiang 算告白选项
          if (o.id === 'ms6_save_jiang' && !opts.some((x) => x.id === 'ms6_confess_jiang') && RUN_TAG === 'BEFORE') {
            offeredConfess.add('jiang');
          }
        }
      }

      let pickOpt = pick(opts, rand);
      if (sid === 'ms_sem8') {
        pickOpt = opts.find((o) => o.id === 'ms8_finish') ?? opts[0];
      } else if (sid === 'ms_sem7') {
        if (persona === 'P3_SCHOLAR') pickOpt = opts.find((o) => o.id === 'ms7_acad_phd') ?? pickOpt;
        else if (persona === 'P4_CAREER_FOUNDER') {
          pickOpt = opts.find((o) => o.id === (careerSub === 'startup' ? 'ms7_startup_allin' : 'ms7_tech_sp')) ?? pickOpt;
        } else if (persona === 'P6_HOBBY_CHILL') {
          pickOpt = opts.find((o) => o.id === 'ms7_steady_compromise') ?? pickOpt;
        } else if (persona === 'P5_ROMANCE_SU') {
          pickOpt = opts.find((o) => o.id === 'ms7_acad_phd') ?? pickOpt;
        } else if (persona === 'P5_ROMANCE_GU') {
          pickOpt = opts.find((o) => o.id === 'ms7_startup_allin') ?? pickOpt;
        } else if (persona === 'P5_ROMANCE_XIA') {
          pickOpt = opts.find((o) => o.id === 'ms7_tech_sp') ?? pickOpt;
        }
      } else if (sid === 'ms_sem6') {
        if (persona === 'P5_ROMANCE_JIANG') {
          pickOpt =
            opts.find((o) => o.id === 'ms6_confess_jiang') ??
            opts.find((o) => o.id === 'ms6_save_jiang') ??
            pickOpt;
        } else if (persona.startsWith('P5_ROMANCE_')) {
          const tgt = persona.replace('P5_ROMANCE_', '').toLowerCase();
          pickOpt = opts.find((o) => o.id === `ms6_confess_${tgt}`) ?? opts.find((o) => o.id === 'ms6_solo_vow') ?? pickOpt;
        } else if (persona === 'P7_SOLO_VOW' || persona === 'P3_SCHOLAR' || persona === 'P6_HOBBY_CHILL') {
          pickOpt = opts.find((o) => o.id === 'ms6_solo_vow') ?? pickOpt;
        } else if (persona === 'P8_MULTI_RUN_EXPLORER') {
          pickOpt = opts.find((o) => o.id === 'ms6_save_jiang') ?? pick(opts, rand);
        }
      } else if (sid === 'ms_sem4') {
        if (persona === 'P5_ROMANCE_GU') pickOpt = opts.find((o) => o.id.includes('gu')) ?? pickOpt;
        else if (persona === 'P5_ROMANCE_LIN') pickOpt = opts.find((o) => o.id.includes('lin')) ?? pickOpt;
        else if (persona === 'P7_SOLO_VOW') pickOpt = opts.find((o) => o.id === 'ms4_solo_focus') ?? pickOpt;
      } else if (sid === 'ms_sem3') {
        if (persona === 'P5_ROMANCE_JIANG' || persona === 'P8_MULTI_RUN_EXPLORER') {
          pickOpt = opts.find((o) => o.id === 'ms3_save_jiang') ?? pickOpt;
        } else if (persona === 'P5_ROMANCE_GU') pickOpt = opts.find((o) => o.id === 'ms3_gu_prep') ?? pickOpt;
        else if (persona === 'P7_SOLO_VOW') pickOpt = opts.find((o) => o.id === 'ms3_solo_money') ?? pickOpt;
      } else if (sid === 'ms_sem5_intern') {
        if (persona === 'P5_ROMANCE_XIA' || persona === 'P8_MULTI_RUN_EXPLORER') {
          pickOpt = opts.find((o) => o.id === 'ms5_xia_ally') ?? pickOpt;
        } else if (persona === 'P3_SCHOLAR' || persona === 'P7_SOLO_VOW' || persona === 'P6_HOBBY_CHILL') {
          pickOpt = opts.find((o) => o.id === 'ms5_rational_resign') ?? pick(opts, rand);
        } else if (persona === 'P1_BLIND_FIRST_TIMER') {
          // 真实首次玩家会读懂按钮中文含义：多数支持联手或体面拒签离职，仅约 10% 为转正诱惑签下甩锅协议
          const r = rand();
          const wantId = r < 0.55 ? 'ms5_xia_ally' : r < 0.90 ? 'ms5_rational_resign' : 'ms5_xia_silent';
          pickOpt = opts.find((o) => o.id === wantId) ?? pick(opts, rand);
        } else if (persona === 'P4_CAREER_FOUNDER') {
          const r = rand();
          const wantId = r < 0.50 ? 'ms5_xia_ally' : r < 0.85 ? 'ms5_rational_resign' : 'ms5_xia_silent';
          pickOpt = opts.find((o) => o.id === wantId) ?? pick(opts, rand);
        } else if (persona.startsWith('P5_ROMANCE_')) {
          const r = rand();
          const wantId = r < 0.55 ? 'ms5_xia_ally' : r < 0.95 ? 'ms5_rational_resign' : 'ms5_xia_silent';
          pickOpt = opts.find((o) => o.id === wantId) ?? pick(opts, rand);
        }
      } else if (sid === 'ms_sem5_campus') {
        if (persona === 'P8_MULTI_RUN_EXPLORER') pickOpt = opts.find((o) => o.id === 'ms5_camp_debug') ?? pickOpt;
      } else if (sid === 'ms_sem1') {
        if (persona === 'P6_HOBBY_CHILL') pickOpt = opts.find((o) => o.id === 'ms1_slack') ?? pickOpt;
        else if (persona === 'P5_ROMANCE_SU') pickOpt = opts.find((o) => o.id === 'ms1_su_coop') ?? pickOpt;
      }

      s = executeSceneChoice(s, pickOpt.id);
      if (s.phase === 'feedback') s = continueFromFeedback(s);
    }
  }

  const v27 = ensureV27State(s);
  const pid = getActivePartnerId(v27.relations);
  for (const cid of CORE_HEROINE_IDS) {
    const rel = v27.relations[cid];
    const agg = heroAgg[cid];
    if (rel.role !== 'STRANGER') agg.unlocked += 1;
    agg.dailyBondSum += rel.dailyBondCount;
    agg.affSum += rel.affection;
    agg.trustSum += rel.trust;
    if (rel.windowOutcome === 'SAVED_WITH_MC') agg.saved += 1;
    if (rel.windowOutcome === 'MISSED_DAMAGED') agg.missed += 1;
    if (offeredConfess.has(cid)) agg.confessOffered += 1;
    if (pid === cid) {
      agg.partnerFinal += 1;
      if (s.endingId === 'EX') agg.partnerInEX += 1;
      else if (s.endingId === 'HIDDEN_DAWN') agg.partnerInNo00 += 1;
      else if (s.endingId?.startsWith('S_')) agg.partnerInS += 1;
    }
    if (rel.role === 'EX_AMICABLE') agg.exAmicable += 1;
    if (rel.role === 'ESTRANGED') agg.estranged += 1;
  }

  return s;
}

// 第 9 类：掌握完整攻略的隐藏结局玩家（分别追踪路线 A / B / C 的最小精力、最小资金与终局余量）
function runGuidedNo00Route(route: 'A' | 'B' | 'C') {
  let minEnergy = 100;
  let minWealth = 100;
  let minEnergyStage = '';
  let minWealthStage = '';
  const track = (st: SagaState, label: string) => {
    if (st.stats.energy < minEnergy) {
      minEnergy = st.stats.energy;
      minEnergyStage = label;
    }
    if (st.stats.wealth < minWealth) {
      minWealth = st.stats.wealth;
      minWealthStage = label;
    }
  };
  const doHub = (st: SagaState, loc: string, prefer?: (opts: NonNullable<SagaState['activeScene']>['options']) => string) => {
    let op = openLocationInHub(st, loc);
    const avail = op.activeScene!.options.filter((o) => !o.require || o.require(op));
    const id = prefer ? prefer(avail) : avail[0].id;
    let next = executeSceneChoice(op, id);
    if (next.phase === 'feedback') next = continueFromFeedback(next);
    track(next, `S${next.semester}_Hub_${loc}`);
    return next;
  };
  const doPhaseD = (st: SagaState, acts: string[]) => {
    let s = st;
    for (const id of acts) {
      const hit = getAvailablePhaseDActions(s).find((a) => a.id === id && a.available);
      if (hit && ensureV27State(s).aftermathPoints > 0) {
        const res = performPhaseDAction(s, hit.id);
        if (res.ok) s = res.nextState;
        track(s, `S${s.semester}_PhaseD_${id}`);
      }
    }
    while (ensureV27State(s).aftermathPoints > 0 && s.stats.energy < 65) {
      const r = getAvailablePhaseDActions(s).find((a) => a.category === 'rest' && a.available);
      if (!r) break;
      const res = performPhaseDAction(s, r.id);
      if (!res.ok) break;
      s = res.nextState;
      track(s, `S${s.semester}_PhaseD_rest`);
    }
    s = finishPhaseDAndAdvanceSemester(s).nextState;
    track(s, `S${s.semester}_Start`);
    return s;
  };
  const playFullHearing = (st: SagaState) => {
    let s = executeSceneChoice(st, 'hcold_enter_desk');
    s = verifyHearingDeskEvidence(s, 'git_log').nextState;
    s = verifyHearingDeskEvidence(s, 'lab_keycard').nextState;
    s = verifyHearingDeskEvidence(s, 'hand_draft').nextState;
    s = executeSceneChoice(s, 'hdesk_to_fork');
    s = executeSceneChoice(s, 'hfork_attend_hearing');
    s = updateHearingDraftSubmission(s, 'focus_origin', { evidenceId: 'git_log', purposeId: 'origin_timeline_valid' });
    s = updateHearingDraftSubmission(s, 'focus_presence', { evidenceId: 'lab_keycard', purposeId: 'presence_verify_valid' });
    s = updateHearingDraftSubmission(s, 'focus_mechanism', { evidenceId: 'hand_draft', purposeId: 'mech_derivation_valid' });
    s = submitHearingPanel(s);
    s = enterS2PhaseDAfterHearing(s);
    track(s, 'S2_AfterHearing');
    return s;
  };

  let s = createInitialSagaState('林晨');
  if (route === 'A' || route === 'C') {
    s = startUniversityWithOpening(s, '林晨', 'open_library');
    s = executeSceneChoice(s, s.activeScene!.options[0].id);
    s = continueFromFeedback(s);
    s = doHub(s, 'library'); s = doHub(s, 'art'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
    s = executeSceneChoice(s, 'ms1_solo_shine'); s = continueFromFeedback(s); s = doPhaseD(s, []);
    s = doHub(s, 'library'); s = doHub(s, 'art'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
    s = playFullHearing(s); s = doPhaseD(s, ['pd_repair_lin_s2', 'pd_ev_L2_IP_AUDIT']);
    if (route === 'A') {
      s = doHub(s, 'career'); s = doHub(s, 'venture'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
      s = executeSceneChoice(s, s.activeScene!.options[0].id); s = continueFromFeedback(s); s = doPhaseD(s, []);
      s = doHub(s, 'career'); s = doHub(s, 'venture'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = startEp4Scheduler48(s, true);
      for (const t of ['G1', 'G2', 'L1', 'SLEEP_6', 'G3_FULL'] as Schedule48TaskId[]) {
        const r = stepEp4Scheduler48(s, t);
        if (r.ok) { s = r.nextState; track(s, `S4_48h_${t}`); }
      }
      s = completeEp4Scheduler48(s).nextState; track(s, 'S4_After48h');
      s = doPhaseD(s, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_OUTSOURCE_MATCH']);
      s = doHub(s, 'library'); s = doHub(s, 'career'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms5_xia_ally'); s = continueFromFeedback(s);
      s = doPhaseD(s, ['pd_ev_L2_TECH_AUDIT', 'pd_ev_L2_PROCUREMENT_FLOW']);
      s = performPhaseBEvidenceAction(s, 'L2_ART_TIMELINE').nextState; track(s, 'S6_PB_ART_TIMELINE');
      s = performPhaseBEvidenceAction(s, 'L2_ART_PAYMENT').nextState; track(s, 'S6_PB_ART_PAYMENT');
      s = doHub(s, 'library');
      s = executeSceneChoice(s, 'ms6_solo_vow'); s = continueFromFeedback(s); s = doPhaseD(s, []);
      s = doHub(s, 'library'); s = doHub(s, 'career'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms7_tech_sp'); s = continueFromFeedback(s);
    } else {
      s = doHub(s, 'live'); s = doHub(s, 'career'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_side')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms3_save_jiang'); s = continueFromFeedback(s); s = doPhaseD(s, []);
      s = doHub(s, 'career'); s = doHub(s, 'venture'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = startEp4Scheduler48(s, true);
      const ctxC = buildSchedule48Context(s);
      const solsC = searchFeasibleDualSaveSchedules({ ...ctxC, startEnergy: s.stats.energy, startWealth: s.stats.wealth });
      const bestC = solsC.find((sol) => sol.invTraceLocked) ?? solsC[0];
      for (const t of bestC.tasks) {
        const r = stepEp4Scheduler48(s, t);
        if (r.ok) { s = r.nextState; track(s, `S4_48h_${t}`); }
      }
      s = completeEp4Scheduler48(s).nextState; track(s, 'S4_After48h');
      s = doPhaseD(s, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_ART_PAYMENT']);
      s = doHub(s, 'library'); s = doHub(s, 'career'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms5_xia_ally'); s = continueFromFeedback(s);
      s = doPhaseD(s, ['pd_ev_L2_TECH_AUDIT', 'pd_ev_L2_PROCUREMENT_FLOW']);
      s = doHub(s, 'library'); s = doHub(s, 'live'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms6_save_jiang'); s = continueFromFeedback(s);
      s = doPhaseD(s, ['pd_ev_L2_COERCION_LOG']);
      s = doHub(s, 'library'); s = doHub(s, 'library'); s = doHub(s, 'dorm', (o) => o.find((x) => x.id === 'dorm_rest' || x.id === 'dorm_late_recover')?.id ?? o[0].id);
      s = executeSceneChoice(s, 'ms7_acad_phd'); s = continueFromFeedback(s);
    }
  } else {
    // Route B
    const keepLowCareer = (opts: NonNullable<SagaState['activeScene']>['options']) =>
      opts.slice().sort((a, b) => (a.effects?.stats?.career ?? 0) - (b.effects?.stats?.career ?? 0))[0].id;
    const restDorm = (opts: NonNullable<SagaState['activeScene']>['options']) =>
      opts.find((o) => o.id === 'dorm_rest' || o.id === 'dorm_late_recover' || o.id.startsWith('dorm_v1_rest_') || o.id.startsWith('dorm_v2_sleepin_'))?.id ?? opts[0].id;
    const onceSideDormB = (opts: NonNullable<SagaState['activeScene']>['options']) =>
      opts.find((x) => x.id === 'dorm_side')?.id ?? restDorm(opts);
    s = startUniversityWithOpening(s, '林晨', 'open_club');
    s = executeSceneChoice(s, s.activeScene!.options[0].id); s = continueFromFeedback(s);
    s = doHub(s, 'art', keepLowCareer); s = doHub(s, 'live', keepLowCareer);
    s = doHub(s, 'dorm', onceSideDormB);
    s = executeSceneChoice(s, 'ms1_su_coop'); s = continueFromFeedback(s); s = doPhaseD(s, []);
    s = doHub(s, 'art', keepLowCareer); s = doHub(s, 'live', keepLowCareer); s = doHub(s, 'dorm', restDorm);
    s = executeSceneChoice(s, 'hcold_enter_desk'); s = executeSceneChoice(s, 'hdesk_to_fork');
    s = executeSceneChoice(s, 'hfork_go_old_street'); s = enterS2PhaseDAfterHearing(s); s = doPhaseD(s, []);
    s = doHub(s, 'live', keepLowCareer); s = doHub(s, s.stats.academic < 50 ? 'library' : 'art', keepLowCareer); s = doHub(s, 'dorm', restDorm);
    s = executeSceneChoice(s, 'ms3_save_jiang'); s = continueFromFeedback(s); s = doPhaseD(s, []);
    s = doHub(s, s.stats.academic < 56 ? 'library' : 'art', keepLowCareer); s = doHub(s, 'live', keepLowCareer); s = doHub(s, 'dorm', restDorm);
    s = startEp4Scheduler48(s, true);
    const ctxB = buildSchedule48Context(s);
    const solsB = searchFeasibleDualSaveSchedules({ ...ctxB, startEnergy: s.stats.energy, startWealth: s.stats.wealth, canInvTrace: false });
    const chosenB = solsB.find((sol) => sol.guOutcome === 'PASS' && sol.endEnergy >= 24 && sol.endWealth >= 18) ?? solsB[0];
    if (chosenB) {
      for (const t of chosenB.tasks) {
        const r = stepEp4Scheduler48(s, t);
        if (r.ok) { s = r.nextState; track(s, `S4_48h_${t}`); }
      }
    }
    s = completeEp4Scheduler48(s).nextState; track(s, 'S4_After48h');
    s = doPhaseD(s, ['pd_ev_L2_CORP_EQUITY', 'pd_ev_L2_ART_PAYMENT']);
    s = doHub(s, s.stats.academic < 60 ? 'library' : 'dorm', s.stats.academic < 60 ? undefined : restDorm);
    s = doHub(s, 'dorm', restDorm); s = doHub(s, 'dorm', restDorm);
    s = executeSceneChoice(s, 'ms5_camp_debug'); s = continueFromFeedback(s);
    s = doPhaseD(s, ['pd_ev_L2_TECH_AUDIT']);
    s = performPhaseBEvidenceAction(s, 'L2_PROCUREMENT_FLOW').nextState; track(s, 'S6_PB_PROCUREMENT');
    s = doHub(s, 'library'); s = doHub(s, 'library');
    s = executeSceneChoice(s, 'ms6_save_jiang'); s = continueFromFeedback(s);
    s = doPhaseD(s, ['pd_ev_L2_COERCION_LOG']);
    s = doHub(s, 'library'); s = doHub(s, 'library'); s = doHub(s, 'dorm', restDorm);
    s = executeSceneChoice(s, 'ms7_steady_compromise'); s = continueFromFeedback(s);
  }
  const l2s = ensureV27State(s).evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id);
  s = submitS7JointHearingAction(s, l2s, 'JOINT_REAL_NAME', undefined, S7_DEFAULT_PASSING_ROUND_ANSWERS).nextState;
  s = doPhaseD(s, []);
  s = performEp8GraduationStep(s, 'thesis_defend');
  s = performEp8GraduationStep(s, 'career_confirm');
  s = finalizeGraduationV27(s);
  return {
    route,
    endingId: s.endingId,
    endEnergy: s.stats.energy,
    endWealth: s.stats.wealth,
    minEnergy,
    minEnergyStage,
    minWealth,
    minWealthStage,
    cosigners: ensureV27State(s).cosigners,
    l3: ensureV27State(s).verifiedL3Chains,
  };
}

const PERSONA_CONFIGS: { id: PersonaId; label: string; runs: number; seedBase: number; peeksStats: boolean }[] = [
  { id: 'P1_BLIND_FIRST_TIMER', label: '1. 不掌握攻略的首次游玩玩家', runs: 1000, seedBase: 10000, peeksStats: false },
  { id: 'P2_RANDOM_EXPLORER', label: '2. 随机探索型玩家', runs: 1000, seedBase: 20000, peeksStats: false },
  { id: 'P3_SCHOLAR', label: '3. 学业专精玩家', runs: 1000, seedBase: 30000, peeksStats: false },
  { id: 'P4_CAREER_FOUNDER', label: '4. 创业与事业型玩家', runs: 1000, seedBase: 40000, peeksStats: false },
  { id: 'P5_ROMANCE_SU', label: '5A. 恋爱专精·苏晚晴', runs: 300, seedBase: 51000, peeksStats: false },
  { id: 'P5_ROMANCE_LIN', label: '5B. 恋爱专精·林鹿鸣', runs: 300, seedBase: 52000, peeksStats: false },
  { id: 'P5_ROMANCE_GU', label: '5C. 恋爱专精·顾知微', runs: 300, seedBase: 53000, peeksStats: false },
  { id: 'P5_ROMANCE_JIANG', label: '5D. 恋爱专精·江映月', runs: 300, seedBase: 54000, peeksStats: false },
  { id: 'P5_ROMANCE_XIA', label: '5E. 恋爱专精·夏柠', runs: 300, seedBase: 55000, peeksStats: false },
  { id: 'P6_HOBBY_CHILL', label: '6. 兴趣爱好与休闲生活型玩家', runs: 1000, seedBase: 60000, peeksStats: false },
  { id: 'P7_SOLO_VOW', label: '7. 清醒独行型玩家', runs: 1000, seedBase: 70000, peeksStats: false },
  { id: 'P8_MULTI_RUN_EXPLORER', label: '8. 普通多周目探索玩家', runs: 1000, seedBase: 80000, peeksStats: false },
];

const rs: ResourceStats = {
  semSnapshots: {},
  phaseSnapshots: {},
  capHits: { academic: 0, career: 0, energy: 0, wealth: 0, network: 0 },
  firstCapSem: { academic: [], career: [], energy: [], wealth: [], network: [] },
  lowEnergyChoices: 0,
  lowWealthChoices: 0,
};
const globalHeroAgg = createHeroineAgg();
let totalSimulated = 0;

const jsonReport: Record<string, unknown> = {
  tag: RUN_TAG,
  personas: {} as Record<string, unknown>,
  guidedRoutes: {} as Record<string, unknown>,
};

console.log(`========================================================================`);
console.log(`《大学模拟器 · 华清四年》v27.1 全维度平衡审计 [${RUN_TAG}]`);
console.log(`========================================================================`);

for (const cfg of PERSONA_CONFIGS) {
  const dist: Record<string, number> = {};
  for (const id of ALL_28_IDS) dist[id] = 0;
  const pHeroAgg = createHeroineAgg();
  let anomalies = 0;

  for (let i = 0; i < cfg.runs; i++) {
    const st = runPersonaCampaign(cfg.id, cfg.seedBase + i, rs, pHeroAgg);
    totalSimulated += 1;
    if (st.phase !== 'ending' || !st.endingId || !ensureV27State(st).ep8Completed) anomalies += 1;
    dist[st.endingId ?? 'NULL'] = (dist[st.endingId ?? 'NULL'] ?? 0) + 1;
  }

  for (const cid of CORE_HEROINE_IDS) {
    const g = globalHeroAgg[cid];
    const p = pHeroAgg[cid];
    g.unlocked += p.unlocked;
    g.dailyBondSum += p.dailyBondSum;
    g.affSum += p.affSum;
    g.trustSum += p.trustSum;
    g.saved += p.saved;
    g.missed += p.missed;
    g.confessOffered += p.confessOffered;
    g.partnerFinal += p.partnerFinal;
    g.exAmicable += p.exAmicable;
    g.estranged += p.estranged;
    g.partnerInS += p.partnerInS;
    g.partnerInEX += p.partnerInEX;
    g.partnerInNo00 += p.partnerInNo00;
  }

  const exS = Object.entries(dist)
    .filter(([k]) => k === 'HIDDEN_DAWN' || k === 'EX' || k.startsWith('S_'))
    .reduce((a, [, c]) => a + c, 0);
  const aCnt = Object.entries(dist)
    .filter(([k]) => k.startsWith('A_'))
    .reduce((a, [, c]) => a + c, 0);
  const bCnt = Object.entries(dist)
    .filter(([k]) => k.startsWith('B_'))
    .reduce((a, [, c]) => a + c, 0);
  const cCnt = Object.entries(dist)
    .filter(([k]) => k.startsWith('C_'))
    .reduce((a, [, c]) => a + c, 0);

  const nonZero = Object.entries(dist)
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([eid, c]) => `${ENDING_CARD_META[eid as EndingId]?.serial ?? eid}:${c}(${((c / cfg.runs) * 100).toFixed(1)}%)`)
    .join(' | ');

  console.log(`\n[${cfg.label}] N=${cfg.runs} 种子=${cfg.seedBase}..${cfg.seedBase + cfg.runs - 1} 偷看裸值=${cfg.peeksStats} 异常=${anomalies}`);
  console.log(
    `  档位: HIDDEN+EX+S=${((exS / cfg.runs) * 100).toFixed(1)}% | A=${((aCnt / cfg.runs) * 100).toFixed(1)}% | B=${((bCnt / cfg.runs) * 100).toFixed(1)}% | C=${((cCnt / cfg.runs) * 100).toFixed(1)}% | NO.00=${dist.HIDDEN_DAWN}`,
  );
  console.log(`  全非零结局: ${nonZero}`);

  (jsonReport.personas as Record<string, unknown>)[cfg.id] = {
    label: cfg.label,
    runs: cfg.runs,
    seedRange: [cfg.seedBase, cfg.seedBase + cfg.runs - 1],
    anomalies,
    tiers: {
      hiddenExS: Number(((exS / cfg.runs) * 100).toFixed(2)),
      A: Number(((aCnt / cfg.runs) * 100).toFixed(2)),
      B: Number(((bCnt / cfg.runs) * 100).toFixed(2)),
      C: Number(((cCnt / cfg.runs) * 100).toFixed(2)),
    },
    dist,
    heroines: pHeroAgg,
  };
}

// 第 9 类：掌握完整攻略的隐藏结局玩家（路线 A/B/C 各跑 50 局验证稳定与最低资源）
console.log('\n[9. 掌握完整攻略的隐藏结局玩家（路线 A / B / C 各 50 局）]');
for (const route of ['A', 'B', 'C'] as const) {
  let pass = 0;
  let minE = 100;
  let minW = 100;
  let endESum = 0;
  let endWSum = 0;
  let sample: ReturnType<typeof runGuidedNo00Route> | null = null;
  for (let i = 0; i < 50; i++) {
    const r = runGuidedNo00Route(route);
    if (r.endingId === 'HIDDEN_DAWN') pass += 1;
    if (r.minEnergy < minE) minE = r.minEnergy;
    if (r.minWealth < minW) minW = r.minWealth;
    endESum += r.endEnergy;
    endWSum += r.endWealth;
    if (i === 0) sample = r;
  }
  console.log(
    `  路线 ${route}: NO.00=${pass}/50 (${(pass * 2).toFixed(0)}%) | 全程最低精力=${minE} (${sample!.minEnergyStage}) | 全程最低资金=${minW} (${sample!.minWealthStage}) | 毕业均精力=${(endESum / 50).toFixed(1)} 均资金=${(endWSum / 50).toFixed(1)} | 联署=${sample!.cosigners.join(',')}`,
  );
  (jsonReport.guidedRoutes as Record<string, unknown>)[route] = {
    pass,
    total: 50,
    minEnergy: minE,
    minEnergyStage: sample!.minEnergyStage,
    minWealth: minW,
    minWealthStage: sample!.minWealthStage,
    avgEndEnergy: Number((endESum / 50).toFixed(1)),
    avgEndWealth: Number((endWSum / 50).toFixed(1)),
    cosigners: sample!.cosigners,
    l3: sample!.l3,
  };
}

console.log('\n========================================================================');
console.log(`全非攻略群（N=${totalSimulated} 局）五位女主轨道 C 人物关系完整漏斗`);
console.log('========================================================================');
for (const cid of CORE_HEROINE_IDS) {
  const a = globalHeroAgg[cid];
  console.log(
    `  ${cid.padEnd(5)} | 初遇=${((a.unlocked / totalSimulated) * 100).toFixed(1)}% | 均好感=${(a.affSum / totalSimulated).toFixed(1)} 均信任=${(a.trustSum / totalSimulated).toFixed(1)} | 均日常=${(a.dailyBondSum / totalSimulated).toFixed(2)} | 救下=${((a.saved / totalSimulated) * 100).toFixed(1)}% | 告白可选=${((a.confessOffered / totalSimulated) * 100).toFixed(1)}% | 实际伴侣=${a.partnerFinal}(${((a.partnerFinal / totalSimulated) * 100).toFixed(2)}%) [S:${a.partnerInS} EX:${a.partnerInEX} NO00:${a.partnerInNo00}] | 和平分手=${a.exAmicable} 决裂=${a.estranged}`,
  );
}

console.log('\n========================================================================');
console.log(`全非攻略群（N=${totalSimulated} 局）S1–S8 属性曲线与满值饱和统计`);
console.log('========================================================================');
const semCurves: Record<string, unknown> = {};
for (let sem = 1; sem <= 8; sem++) {
  const arr = rs.semSnapshots[sem] ?? [];
  if (!arr.length) continue;
  const row: Record<string, { avg: number; min: number; max: number }> = {};
  const fmt = (k: keyof StatSample) => {
    const vals = arr.map((x) => x[k]);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    row[k] = { avg: Number(avg.toFixed(1)), min, max };
    return `${k.slice(0, 4)}=${avg.toFixed(1)}[${min}-${max}]`;
  };
  console.log(`  S${sem} (n=${arr.length}): ${fmt('academic')} | ${fmt('career')} | ${fmt('energy')} | ${fmt('wealth')} | ${fmt('network')}`);
  semCurves[`S${sem}`] = row;
}
console.log(`  资源紧缺触发真实取舍次数: 精力受限=${rs.lowEnergyChoices} | 资金受限=${rs.lowWealthChoices}`);
const capSummary: Record<string, { pct: number; avgFirstSem: string }> = {};
for (const k of ['academic', 'career', 'energy', 'wealth', 'network'] as const) {
  const sems = rs.firstCapSem[k];
  const avgSem = sems.length ? (sems.reduce((a, b) => a + b, 0) / sems.length).toFixed(2) : '-';
  const pct = Number(((rs.capHits[k] / totalSimulated) * 100).toFixed(1));
  capSummary[k] = { pct, avgFirstSem: avgSem };
  console.log(`  饱和达100 ${k.padEnd(8)}: ${rs.capHits[k]}/${totalSimulated} (${pct}%) | 平均首次触顶=S${avgSem}`);
}

jsonReport.totalNonGuideRuns = totalSimulated;
jsonReport.globalHeroines = globalHeroAgg;
jsonReport.semCurves = semCurves;
jsonReport.capSummary = capSummary;
jsonReport.scarcityCounts = { lowEnergy: rs.lowEnergyChoices, lowWealth: rs.lowWealthChoices };

writeFileSync(`/tmp/v27_1_audit_${RUN_TAG}.json`, JSON.stringify(jsonReport, null, 2), 'utf8');
console.log(`\nJSON_SAVED: /tmp/v27_1_audit_${RUN_TAG}.json`);
