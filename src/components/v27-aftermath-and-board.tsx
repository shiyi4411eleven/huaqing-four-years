import { ScrollView, Text, View } from '@/platform/ui';
import { BookOpen, Check, FileSearch, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { getAvailablePhaseDActions, getVitalStatus } from '@/game/engine';
import { SEMESTER_LABELS } from '@/game/story';
import {
  L1_ANOMALIES,
  L2_EVIDENCE_CATALOG,
  L3_CHAIN_CATALOG,
  S7_HEARING_ROUNDS,
  type S7HearingRoundAnswers,
} from '@/game/v27-evidence';
import { ensureV27State } from '@/game/v27-ledger';
import { STARTUP_OUTCOME_META } from '@/game/v27-startup';
import type { SagaState } from '@/game/types';
import type { Ep7RiskChoice, GlobalMetaV27_1, InvestigationOutcome } from '@/game/v27-types';

const OUTCOME_LABELS: Record<InvestigationOutcome, string> = {
  NONE: '暂未提交正式核查',
  REJECTED: '材料未采信退回',
  PARTIAL_AUDIT: '触发校内局部审计整改',
  FORMAL_INVESTIGATION: '移交跨部门联合立案追踪',
};

const HELPER_NAMES: Record<string, string> = {
  su: '苏晚晴',
  lin: '林鹿鸣',
  gu: '顾知微',
  jiang: '江映月',
  xia: '夏柠',
  zhou: '周子昂',
};

const RISK_CHOICES: {
  id: Exclude<Ep7RiskChoice, null>;
  title: string;
  desc: string;
}[] = [
  {
    id: 'JOINT_REAL_NAME',
    title: '多方实名联署 · 移交跨部门联合核查',
    desc: '承受正面舆论与关系压力，推动完整卷宗进入正式合规清查与经侦立案追踪。',
  },
  {
    id: 'ANONYMOUS_TIP',
    title: '合规匿名提交材料',
    desc: '不公开个人实名，推动校内局部招采与赛事审计整改。',
  },
  {
    id: 'RATIONAL_SELF_PROTECT',
    title: '暂保当下前程 · 不强行出头',
    desc: '理性保护学业与求职节奏，绝不构成任何道德污点。',
  },
  {
    id: 'DEFER_INVESTIGATION',
    title: '封存卷宗 · 待毕业后再从长计议',
    desc: '暂时保留完整材料，不在本届答辩季正面交锋。',
  },
  {
    id: 'CORRUPT_DEAL',
    title: '接受对方的私下封口条件',
    desc: '换取短期金钱补偿，但将彻底失去知情伙伴的信任。',
  },
];

/**
 * 学期 Phase D（善后与核查窗口）面板：
 * 极简书卷风，清晰展现剩余善后点、关系修复、合法调档、创业打磨与休养选项。
 */
export const PhaseDAftermathScreen = memo(function PhaseDAftermathScreen({
  state,
  onPerformAction,
  onOpenEvidenceBoard,
  onFinishSemester,
}: {
  state: SagaState;
  onPerformAction: (actionId: string) => void;
  onOpenEvidenceBoard: () => void;
  onFinishSemester: () => void;
}) {
  const v27 = ensureV27State(state);
  const actions = useMemo(() => getAvailablePhaseDActions(state), [state]);
  const vitals = useMemo(() => getVitalStatus(state), [state]);
  const pts = v27.aftermathPoints;
  const canOpenJointHearing =
    state.semester === 7 && v27.verifiedL3Chains.length >= 3 && !v27.ep7RiskChoice;

  return (
    <View className="pointer-events-auto flex h-full flex-col justify-between px-4 pb-5 pt-2">
      <View className="shrink-0 rounded-2xl border border-amber-200/28 bg-[#0b1020]/92 p-3.5">
        <View className="flex items-center justify-between gap-2">
          <View>
            <Text className="block text-sm font-bold text-amber-100">
              {SEMESTER_LABELS[state.semester]} · 善后与核查窗口
            </Text>
            <Text className="mt-0.5 block text-xs text-white/62">
              风波暂歇，期末收尾前还可以妥善安排几件紧要事
            </Text>
          </View>
          <View
            className="inline-flex items-center gap-1 rounded-full border border-white/18 bg-white/8 px-2.5 py-1"
            onClick={onOpenEvidenceBoard}
          >
            <FileSearch size={12} color="#fde68a" />
            <Text className="text-xs font-semibold text-amber-100">卷宗</Text>
          </View>
        </View>

        <View className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
          <View className="flex items-center gap-1.5">
            <Text className="text-white/65">剩余善后精力槽</Text>
            <View className="flex items-center gap-1">
              {Array.from({ length: v27.maxAftermathPoints }).map((_, idx) => (
                <View
                  key={`pt_${idx}`}
                  className={`h-2.5 w-2.5 rounded-full ${
                    idx < pts ? 'bg-amber-300' : 'border border-white/25 bg-transparent'
                  }`}
                />
              ))}
            </View>
          </View>
          <Text className="text-white/75">
            精力 {vitals.energyLabel} · 生活费 {vitals.wealthLabel}
          </Text>
        </View>
      </View>

      <ScrollView scrollY className="my-2.5 min-h-0 flex-1">
        <View className="space-y-2 pb-2">
          {canOpenJointHearing ? (
            <View
              className="rounded-2xl border border-amber-300/65 bg-amber-500/18 p-3.5"
              onClick={onOpenEvidenceBoard}
            >
              <View className="flex items-center gap-1.5">
                <ShieldCheck size={15} color="#fde68a" />
                <Text className="text-sm font-bold text-amber-100">
                  已具备多条独立证据链 · 开启大四联合核查听证会 ›
                </Text>
              </View>
              <Text className="mt-1 block text-xs leading-relaxed text-amber-50/80">
                在卷宗面板核对有效证据、剔除干扰项，并决定是否发起多方实名联署。
              </Text>
            </View>
          ) : null}

          {pts <= 0 ? (
            <View className="rounded-2xl border border-white/14 bg-[#0b1020]/86 p-4 text-center">
              <Text className="block text-sm font-bold text-white">本学期善后时间已用完</Text>
              <Text className="mt-1 block text-xs text-white/65">
                收拾好行囊与笔记，迎接期末结算与下一学期吧。
              </Text>
            </View>
          ) : (
            actions.map((act) => (
              <View
                key={act.id}
                className={`rounded-2xl border px-3.5 py-3 ${
                  act.available
                    ? 'border-white/18 bg-[#0c1224]/92 active:bg-white/12'
                    : 'border-white/10 bg-black/40 opacity-55'
                }`}
                onClick={() => {
                  if (act.available) onPerformAction(act.id);
                }}
              >
                <View className="flex items-center justify-between gap-2">
                  <Text className="text-xs font-bold text-white">{act.title}</Text>
                  <Text className="shrink-0 text-xs text-amber-200/90">
                    精力 {act.energyDelta >= 0 ? `+${act.energyDelta}` : act.energyDelta}
                    {act.wealthDelta !== 0
                      ? ` · 资金 ${act.wealthDelta > 0 ? `+${act.wealthDelta}` : act.wealthDelta}`
                      : ''}
                  </Text>
                </View>
                <Text className="mt-1 block text-xs leading-relaxed text-white/68">
                  {act.available ? act.sub : act.lockReason ?? act.sub}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View className="shrink-0">
        <View
          className="flex items-center justify-center rounded-2xl bg-amber-300 py-3"
          style={{ background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }}
          onClick={onFinishSemester}
        >
          <Text className="text-sm font-bold text-[#1c1306]">
            {pts > 0 ? '直接结束本学期 · 进入下一学期' : '完成期末结算 · 迈入下一学期'}
          </Text>
        </View>
      </View>
    </View>
  );
});

/**
 * 证据卷宗、S7 联合核查听证提交与跨周目对照笔记浮层（严格隔离本局证物与跨周目只读笔记）
 */
export const V27EvidenceAndHearingModal = memo(function V27EvidenceAndHearingModal({
  state,
  globalMeta,
  onSubmitS7Hearing,
  onClose,
}: {
  state: SagaState;
  globalMeta: GlobalMetaV27_1;
  onSubmitS7Hearing: (
    submittedIds: string[],
    riskChoice: Ep7RiskChoice,
    roundAnswers?: S7HearingRoundAnswers,
  ) => void;
  onClose: () => void;
}) {
  const v27 = ensureV27State(state);
  const canHearing = state.semester >= 7 && v27.verifiedL3Chains.length >= 3 && !v27.ep7RiskChoice;
  const [tab, setTab] = useState<'bag' | 'hearing' | 'meta'>(canHearing ? 'hearing' : 'bag');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    v27.evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED').map((e) => e.id),
  );
  const [hearingStep, setHearingStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [r2ChoiceId, setR2ChoiceId] = useState<string>('');
  const [r3ChoiceId, setR3ChoiceId] = useState<string>('');
  const [r4ChoiceId, setR4ChoiceId] = useState<string>('');
  const [riskChoice, setRiskChoice] = useState<Ep7RiskChoice>('JOINT_REAL_NAME');

  const l1Items = v27.evidenceBag.filter((e) => e.tier === 'L1_ANOMALY');
  const l2Items = v27.evidenceBag.filter((e) => e.tier === 'L2_CORROBORATED');
  const startupMeta = STARTUP_OUTCOME_META[v27.startupOutcome];

  const toggleSubmitId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <View className="fixed inset-0 z-50 flex flex-col justify-end bg-black/78" onClick={onClose}>
      <View
        className="flex max-h-[86vh] flex-col rounded-t-3xl border-t border-white/18 bg-[#0d1222]/96 px-4 pb-6 pt-4"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <FileSearch size={17} color="#fde68a" />
            <Text className="text-base font-bold text-white">核查卷宗与进度</Text>
          </View>
          <View
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/18 bg-white/10"
            onClick={onClose}
          >
            <X size={16} color="#ffffff" />
          </View>
        </View>

        <View className="mt-3 flex gap-2">
          <View
            className={`rounded-full px-3 py-1 ${
              tab === 'bag' ? 'bg-amber-300 text-[#1c1306]' : 'bg-white/10 text-white/75'
            }`}
            onClick={() => setTab('bag')}
          >
            <Text className="text-xs font-bold">本局卷宗</Text>
          </View>
          {state.semester >= 7 ? (
            <View
              className={`rounded-full px-3 py-1 ${
                tab === 'hearing' ? 'bg-amber-300 text-[#1c1306]' : 'bg-white/10 text-white/75'
              }`}
              onClick={() => setTab('hearing')}
            >
              <Text className="text-xs font-bold">大四联合核查</Text>
            </View>
          ) : null}
          {globalMeta.archiveBoardEnabled ? (
            <View
              className={`rounded-full px-3 py-1 ${
                tab === 'meta' ? 'bg-amber-300 text-[#1c1306]' : 'bg-white/10 text-white/75'
              }`}
              onClick={() => setTab('meta')}
            >
              <Text className="text-xs font-bold">多周目笔记</Text>
            </View>
          ) : null}
        </View>

        <ScrollView scrollY className="mt-3 max-h-[66vh]">
          {tab === 'bag' ? (
            <View className="space-y-3 pb-4">
              <View className="rounded-2xl border border-white/12 bg-white/5 p-3">
                <Text className="block text-xs font-bold text-amber-200">
                  已闭环证据链（{v27.verifiedL3Chains.length} 条） · 可实名联署人（{v27.cosigners.length} 位）
                </Text>
                <Text className="mt-1 block text-xs text-white/75">
                  {v27.verifiedL3Chains.length > 0
                    ? L3_CHAIN_CATALOG.filter((c) => v27.verifiedL3Chains.includes(c.id))
                        .map((c) => c.title)
                        .join('、')
                    : '尚未形成完整闭环证据链；请先观察校园日常疑点，并在善后窗口合规调取实证。'}
                </Text>
                {v27.cosigners.length > 0 ? (
                  <Text className="mt-1 block text-xs text-emerald-200/90">
                    掌握核心原件且愿联署：{v27.cosigners.map((id) => HELPER_NAMES[id] ?? id).join('、')}
                  </Text>
                ) : null}
              </View>

              {v27.ep7Track === 'startup' || state.semester >= 6 ? (
                <View className="rounded-2xl border border-white/12 bg-white/5 p-3">
                  <Text className="block text-xs font-bold text-amber-200">
                    创业四支柱现状 · {startupMeta.label}
                  </Text>
                  <View className="mt-1.5 grid grid-cols-4 gap-1.5 text-center text-xs">
                    {(
                      [
                        ['产品', v27.startupPillars.product],
                        ['团队', v27.startupPillars.team],
                        ['资金', v27.startupPillars.capital],
                        ['市场', v27.startupPillars.market],
                      ] as const
                    ).map(([label, lv]) => (
                      <View key={label} className="rounded-lg bg-black/35 py-1.5">
                        <Text className="block text-white/60">{label}</Text>
                        <Text
                          className={`mt-0.5 block font-bold ${
                            lv === 'GREEN'
                              ? 'text-emerald-300'
                              : lv === 'YELLOW'
                                ? 'text-amber-200'
                                : 'text-rose-300'
                          }`}
                        >
                          {lv === 'GREEN' ? '扎实' : lv === 'YELLOW' ? '待补' : '偏弱'}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <View className="space-y-1.5">
                <Text className="block text-xs font-bold text-white/75">
                  已合规调取的实证（{l2Items.length} 份）
                </Text>
                {l2Items.length === 0 ? (
                  <Text className="block text-xs text-white/48">暂无二级实证。</Text>
                ) : (
                  l2Items.map((ev) => {
                    const def = L2_EVIDENCE_CATALOG[ev.id];
                    return (
                      <View key={ev.id} className="rounded-xl border border-emerald-300/25 bg-emerald-950/25 p-2.5">
                        <Text className="block text-xs font-bold text-emerald-100">{def?.title ?? ev.id}</Text>
                        <Text className="mt-0.5 block text-xs text-white/68">
                          {def?.summary ?? ev.obtainedSource}
                        </Text>
                      </View>
                    );
                  })
                )}
              </View>

              <View className="space-y-1.5">
                <Text className="block text-xs font-bold text-white/75">
                  本局记录的疑点线索（{l1Items.length} 条）
                </Text>
                {l1Items.length === 0 ? (
                  <Text className="block text-xs text-white/48">暂无异常疑点记录。</Text>
                ) : (
                  l1Items.map((ev) => {
                    const def = L1_ANOMALIES[ev.id];
                    return (
                      <View key={ev.id} className="rounded-xl border border-white/12 bg-white/5 p-2.5">
                        <Text className="block text-xs font-semibold text-white">{def?.title ?? ev.id}</Text>
                        <Text className="mt-0.5 block text-xs text-white/60">
                          {def?.summary ?? ev.obtainedSource}
                        </Text>
                        {def?.boundaryNote ? (
                          <Text className="mt-0.5 block text-xs text-amber-200/70">
                            证明边界：{def.boundaryNote}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })
                )}
              </View>
            </View>
          ) : null}

          {tab === 'hearing' ? (
            <View className="space-y-3 pb-4">
              {v27.ep7RiskChoice ? (
                <View className="space-y-2">
                  <View className="rounded-2xl border border-emerald-300/35 bg-emerald-950/35 p-3.5">
                    <Text className="block text-sm font-bold text-emerald-100">
                      大四联合核查听证已结案
                    </Text>
                    <Text className="mt-1 block text-xs text-white/78">
                      当前核查结论：{OUTCOME_LABELS[v27.investigationOutcome]}（将在毕业后追踪简报中呈现后续进展）
                    </Text>
                  </View>
                  {v27.s7HearingRoundsLog && v27.s7HearingRoundsLog.length > 0 ? (
                    <View className="space-y-1.5">
                      <Text className="block text-xs font-bold text-amber-200">四轮质询笔录</Text>
                      {v27.s7HearingRoundsLog.map((r) => (
                        <View
                          key={`s7log_${r.round}`}
                          className={`rounded-xl border p-2.5 ${
                            r.passed
                              ? 'border-emerald-300/30 bg-emerald-950/20'
                              : 'border-rose-300/35 bg-rose-950/25'
                          }`}
                        >
                          <Text className="block text-xs font-bold text-white">
                            {r.title} · {r.passed ? '采信' : '未通过'}
                          </Text>
                          <Text className="mt-0.5 block text-xs text-white/70">{r.feedback}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : (
                <>
                  {/* 四轮质询进度指示 */}
                  <View className="flex items-center justify-between rounded-xl border border-white/12 bg-white/5 px-3 py-2">
                    <Text className="text-xs font-bold text-amber-200">
                      {hearingStep <= 4 ? `实景听证质询 · 第 ${hearingStep} / 4 轮` : '终局立场与风险承担'}
                    </Text>
                    {hearingStep > 1 ? (
                      <Text
                        className="text-xs text-white/65"
                        onClick={() => setHearingStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4 | 5) : 1))}
                      >
                        ‹ 返回上一轮
                      </Text>
                    ) : null}
                  </View>

                  {hearingStep === 1 ? (
                    <View className="space-y-3">
                      <View className="rounded-2xl border border-amber-200/30 bg-amber-500/10 p-3">
                        <View className="flex items-center gap-1.5">
                          <ShieldAlert size={14} color="#fde68a" />
                          <Text className="text-xs font-bold text-amber-100">
                            {S7_HEARING_ROUNDS[0].title}
                          </Text>
                        </View>
                        <Text className="mt-1.5 block text-xs leading-relaxed text-white/80">
                          {S7_HEARING_ROUNDS[0].chairQuestion}
                        </Text>
                        <View className="mt-2.5 space-y-1.5">
                          {v27.evidenceBag.map((ev) => {
                            const checked = selectedIds.includes(ev.id);
                            const l2Def = L2_EVIDENCE_CATALOG[ev.id];
                            const l1Def = L1_ANOMALIES[ev.id];
                            const title = l2Def?.title ?? l1Def?.title ?? ev.id;
                            const note = l2Def?.summary ?? l1Def?.boundaryNote ?? ev.obtainedSource;
                            return (
                              <View
                                key={ev.id}
                                className={`flex items-start gap-2 rounded-xl border p-2 ${
                                  checked
                                    ? 'border-amber-300/60 bg-amber-400/15'
                                    : 'border-white/12 bg-black/30'
                                }`}
                                onClick={() => toggleSubmitId(ev.id)}
                              >
                                <View
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    checked ? 'border-amber-300 bg-amber-300' : 'border-white/30'
                                  }`}
                                >
                                  {checked ? <Check size={11} color="#1c1306" /> : null}
                                </View>
                                <View className="flex-1">
                                  <Text className="block text-xs font-semibold text-white">{title}</Text>
                                  <Text className="block text-xs text-white/55">{note}</Text>
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      </View>
                      <View
                        className="flex items-center justify-center rounded-2xl bg-amber-300 py-3"
                        style={{ background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }}
                        onClick={() => setHearingStep(2)}
                      >
                        <Text className="text-sm font-bold text-[#1c1306]">确认卷宗清单 · 进入第 2 轮质询</Text>
                      </View>
                    </View>
                  ) : null}

                  {hearingStep >= 2 && hearingStep <= 4 ? (() => {
                    const roundDef = S7_HEARING_ROUNDS[hearingStep - 1];
                    const curChoice =
                      hearingStep === 2 ? r2ChoiceId : hearingStep === 3 ? r3ChoiceId : r4ChoiceId;
                    const setCurChoice =
                      hearingStep === 2 ? setR2ChoiceId : hearingStep === 3 ? setR3ChoiceId : setR4ChoiceId;
                    return (
                      <View className="space-y-3">
                        <View className="rounded-2xl border border-amber-200/28 bg-white/5 p-3">
                          <Text className="block text-xs font-bold text-amber-200">{roundDef.title}</Text>
                          <Text className="mt-1.5 block text-xs leading-relaxed text-white/85">
                            {roundDef.chairQuestion}
                          </Text>
                        </View>
                        <View className="space-y-1.5">
                          {(roundDef.choices ?? []).map((ch) => {
                            const active = curChoice === ch.id;
                            return (
                              <View
                                key={ch.id}
                                className={`rounded-xl border p-2.5 ${
                                  active
                                    ? 'border-amber-300/75 bg-amber-400/18'
                                    : 'border-white/12 bg-black/30'
                                }`}
                                onClick={() => setCurChoice(ch.id)}
                              >
                                <Text className="block text-xs font-bold text-white">{ch.label}</Text>
                                <Text className="mt-0.5 block text-xs text-white/62">{ch.detail}</Text>
                              </View>
                            );
                          })}
                        </View>
                        <View
                          className={`flex items-center justify-center rounded-2xl py-3 ${
                            curChoice ? 'bg-amber-300' : 'bg-white/15 opacity-55'
                          }`}
                          style={
                            curChoice
                              ? { background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }
                              : undefined
                          }
                          onClick={() => {
                            if (!curChoice) return;
                            setHearingStep((hearingStep + 1) as 3 | 4 | 5);
                          }}
                        >
                          <Text className={`text-sm font-bold ${curChoice ? 'text-[#1c1306]' : 'text-white/70'}`}>
                            {hearingStep < 4 ? `提交本轮陈述 · 进入第 ${hearingStep + 1} 轮` : '完成四轮质询 · 选择终局立场'}
                          </Text>
                        </View>
                      </View>
                    );
                  })() : null}

                  {hearingStep === 5 ? (
                    <View className="space-y-3">
                      <View className="space-y-1.5">
                        <Text className="block text-xs font-bold text-amber-200">
                          四轮陈述已备齐 · 选择你的终局立场与风险承担方式
                        </Text>
                        {RISK_CHOICES.map((rc) => {
                          const active = riskChoice === rc.id;
                          return (
                            <View
                              key={rc.id}
                              className={`rounded-xl border p-2.5 ${
                                active
                                  ? 'border-amber-300/75 bg-amber-400/18'
                                  : 'border-white/12 bg-white/5'
                              }`}
                              onClick={() => setRiskChoice(rc.id)}
                            >
                              <Text className="block text-xs font-bold text-white">{rc.title}</Text>
                              <Text className="mt-0.5 block text-xs text-white/65">{rc.desc}</Text>
                            </View>
                          );
                        })}
                      </View>

                      <View
                        className="flex items-center justify-center rounded-2xl bg-amber-300 py-3"
                        style={{ background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }}
                        onClick={() => {
                          onSubmitS7Hearing(selectedIds, riskChoice, {
                            r2ChoiceId: r2ChoiceId || 'r2_strict_boundary',
                            r3ChoiceId: r3ChoiceId || 'r3_core_handlers',
                            r4ChoiceId: r4ChoiceId || 'r4_lawful_transfer',
                          });
                          onClose();
                        }}
                      >
                        <Text className="text-sm font-bold text-[#1c1306]">签署递交 · 听取核查裁决</Text>
                      </View>
                    </View>
                  ) : null}
                </>
              )}
            </View>
          ) : null}

          {tab === 'meta' ? (
            <View className="space-y-2 pb-4">
              <View className="rounded-xl border border-white/12 bg-white/5 p-3">
                <View className="flex items-center gap-1.5">
                  <BookOpen size={13} color="#fde68a" />
                  <Text className="text-xs font-bold text-amber-200">跨周目只读对照笔记</Text>
                </View>
                <Text className="mt-1 block text-xs leading-relaxed text-white/65">
                  此处仅记录你在往期人生中亲眼留意过的疑点线索，不会自动带入新周目的本局证物，新周目仍需亲历合规取证。
                </Text>
              </View>
              {globalMeta.metaAnomalyNotes.length === 0 ? (
                <Text className="block text-xs text-white/50">暂未记录过跨周目疑点笔记。</Text>
              ) : (
                globalMeta.metaAnomalyNotes.map((id) => {
                  const def = L1_ANOMALIES[id];
                  return (
                    <View key={id} className="rounded-xl border border-white/12 bg-black/30 p-2.5">
                      <Text className="block text-xs font-semibold text-white">
                        {def?.title ?? id}
                      </Text>
                      {def ? (
                        <Text className="mt-0.5 block text-xs text-white/60">{def.summary}</Text>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
});
