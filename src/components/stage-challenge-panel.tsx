import { ScrollView, Text, View } from '@/platform/ui';
import { Check, ChevronRight, X } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import { applyStageChallengeResult, formatDirArrow } from '@/game/engine';
import type { DirectionHint, SagaState, StageChallenge } from '@/game/types';

interface EvaluatedPick {
  id: string;
  label: string;
  ok: boolean;
  feedback: string;
  stepNum?: number;
}

function ChallengeHintPill({ hint }: { hint: DirectionHint }) {
  const isDown = hint.dir === 'down' || hint.dir === 'down2';
  const cls = isDown
    ? 'border-rose-300/60 bg-rose-500/22 text-rose-100'
    : 'border-emerald-300/60 bg-emerald-500/22 text-emerald-100';
  return (
    <View className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${cls}`}>
      <Text className="text-xs font-semibold">
        {hint.label} {formatDirArrow(hint.dir)}
      </Text>
    </View>
  );
}

/**
 * 批量选定 → 统一提交判定的现场挑战面板（React.memo）：
 * - 玩家可自由勾选/取消选项（顺序题显示 ①②③ 步骤序号，随时可点选重排）
 * - 选齐目标数量后点击「确认提交」一次性统一揭示全部反应与最终评定，避免误触一格即触发惩罚
 */
export const StageChallengePanel = memo(function StageChallengePanel({
  state,
  challenge,
  onEnsureBgm,
  onApplied,
  onContinue,
}: {
  state: SagaState;
  challenge: StageChallenge;
  onEnsureBgm: () => void;
  onApplied: (nextState: SagaState) => void;
  onContinue: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [evaluated, setEvaluated] = useState<EvaluatedPick[] | null>(null);
  const [outcome, setOutcome] = useState<'perfect' | 'partial' | 'fail' | null>(null);
  const [outcomeHints, setOutcomeHints] = useState<DirectionHint[]>([]);

  useEffect(() => {
    setSelectedIds([]);
    setEvaluated(null);
    setOutcome(null);
    setOutcomeHints([]);
  }, [challenge.id]);

  const targets = challenge.items.filter((it) => it.isTarget);
  const requiredCount = Math.min(challenge.maxAttempts, targets.length || challenge.maxAttempts);
  const isSequence = challenge.mode === 'sequence';
  const finished = outcome !== null && evaluated !== null;
  const remainingCount = Math.max(0, requiredCount - selectedIds.length);
  const readyToSubmit = selectedIds.length === requiredCount;

  const submitLabel = !readyToSubmit
    ? `还差 ${remainingCount} 项待定`
    : challenge.id === 'ch_ep1_ppt'
      ? '确认发问'
      : isSequence
        ? '按此顺序执行抢修'
        : '确认提交';

  const handleToggleItem = (itemId: string) => {
    onEnsureBgm();
    if (finished) return;
    setSelectedIds((prev) => {
      if (prev.includes(itemId)) {
        return prev.filter((id) => id !== itemId);
      }
      if (prev.length >= requiredCount) {
        return prev;
      }
      return [...prev, itemId];
    });
  };

  const handleConfirmSubmit = () => {
    onEnsureBgm();
    if (!readyToSubmit || finished) return;

    const results: EvaluatedPick[] = [];
    let expectedTargetIdx = 0;

    selectedIds.forEach((id, idx) => {
      const item = challenge.items.find((it) => it.id === id);
      if (!item) return;

      let ok = item.isTarget;
      let fb = item.feedback;

      if (isSequence && item.isTarget) {
        const expectedTarget = targets[expectedTargetIdx];
        if (expectedTarget && expectedTarget.id === item.id) {
          expectedTargetIdx += 1;
        } else {
          ok = false;
          fb = '前级步骤还没到位，这一步直接被保护回路弹了回来，指示灯闪得更急了。';
        }
      }

      results.push({
        id: item.id,
        label: item.label,
        ok,
        feedback: fb,
        stepNum: isSequence ? idx + 1 : undefined,
      });
    });

    const hits = results.filter((r) => r.ok).length;
    const out: 'perfect' | 'partial' | 'fail' =
      hits >= targets.length ? 'perfect' : hits >= 2 ? 'partial' : 'fail';

    const applied = applyStageChallengeResult(state, challenge.id, out, challenge.targetCharId);
    onApplied(applied.nextState);
    setEvaluated(results);
    setOutcome(out);
    setOutcomeHints(applied.hints);
  };

  const stepGlyph = (idx: number) => ['①', '②', '③', '④', '⑤'][idx] ?? `${idx + 1}`;

  return (
    <View className="vn-panel-in space-y-2.5">
      <View className="rounded-2xl border border-amber-300/60 bg-[#0b1020]/92 p-3.5">
        <View className="flex items-center justify-between gap-2">
          <Text className="text-sm font-bold text-amber-100">{challenge.title}</Text>
          {finished ? (
            <View
              className={`rounded-full border px-2.5 py-0.5 ${
                outcome === 'fail'
                  ? 'border-rose-300/65 bg-rose-500/25'
                  : 'border-emerald-300/65 bg-emerald-500/25'
              }`}
            >
              <Text className="text-xs font-bold text-amber-100">
                {outcome === 'perfect' ? '应对完美' : outcome === 'partial' ? '险象环生' : '现场受挫'}
              </Text>
            </View>
          ) : readyToSubmit ? (
            <View className="rounded-full border border-emerald-300/65 bg-emerald-500/20 px-2.5 py-0.5">
              <Text className="text-xs font-bold text-emerald-100">可以提交</Text>
            </View>
          ) : null}
        </View>
        <Text className="mt-1.5 block text-xs leading-relaxed text-white/85">
          {challenge.instruction}
        </Text>
        {!finished ? (
          <Text className="mt-1 block text-xs text-amber-200/75">
            {isSequence
              ? `按先后顺序依次勾选 ${requiredCount} 项，再次点击可取消调整`
              : `选定 ${requiredCount} 项后统一提交，再次点击可取消`}
          </Text>
        ) : null}

        {finished && outcomeHints.length > 0 ? (
          <View className="mt-2 flex flex-wrap gap-1.5">
            {outcomeHints.map((h) => (
              <ChallengeHintPill key={h.id} hint={h} />
            ))}
          </View>
        ) : null}
      </View>

      {finished && evaluated ? (
        <View className="space-y-2.5">
          <ScrollView scrollY className="max-h-[34vh]">
            <View className="space-y-2 pb-1">
              {evaluated.map((ev) => (
                <View
                  key={ev.id}
                  className={`rounded-xl border px-3.5 py-2.5 ${
                    ev.ok
                      ? 'border-emerald-300/65 bg-emerald-950/75'
                      : 'border-rose-300/60 bg-rose-950/75'
                  }`}
                >
                  <View className="flex items-start justify-between gap-2">
                    <Text
                      className={`flex-1 text-xs font-bold ${
                        ev.ok ? 'text-emerald-100' : 'text-rose-100'
                      }`}
                    >
                      {ev.stepNum ? `${stepGlyph(ev.stepNum - 1)} ` : ''}
                      {ev.ok ? '✓ ' : '× '}
                      {ev.label}
                    </Text>
                    {ev.ok ? <Check size={14} color="#6ee7b7" /> : <X size={14} color="#fda4af" />}
                  </View>
                  <Text className="mt-1 block text-xs leading-relaxed text-white/85">
                    {ev.feedback}
                  </Text>
                </View>
              ))}

              <View
                className={`vn-assist-glow rounded-2xl border p-3.5 ${
                  outcome === 'perfect'
                    ? 'border-emerald-300/75 bg-emerald-950/90'
                    : outcome === 'partial'
                      ? 'border-amber-300/70 bg-[#2a1f0e]/92'
                      : 'border-rose-300/75 bg-rose-950/90'
                }`}
              >
                <Text
                  className={`block text-sm font-bold ${
                    outcome === 'perfect'
                      ? 'text-emerald-100'
                      : outcome === 'partial'
                        ? 'text-amber-100'
                        : 'text-rose-100'
                  }`}
                >
                  {outcome === 'perfect'
                    ? challenge.perfectBanner
                    : outcome === 'partial'
                      ? challenge.partialBanner
                      : challenge.failBanner}
                </Text>
              </View>
            </View>
          </ScrollView>

          <View
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-3"
            style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
            onClick={(e) => {
              e.stopPropagation();
              onEnsureBgm();
              onContinue();
            }}
          >
            <Text className="text-sm font-bold text-[#1c1306]">带着现场结果继续抉择</Text>
            <ChevronRight size={15} color="#1c1306" />
          </View>
        </View>
      ) : (
        <>
          {challenge.items.length >= 5 ? (
            <View className="flex items-center justify-between px-1">
              <Text className="text-xs text-white/60">上下滑动查看全部选项</Text>
            </View>
          ) : null}
          <ScrollView scrollY className="max-h-[42vh]">
            <View className="space-y-2 pb-4">
              {challenge.items.map((item, idx) => {
                const selIdx = selectedIds.indexOf(item.id);
                const selected = selIdx >= 0;
                const fullAndUnselected = !selected && selectedIds.length >= requiredCount;
                return (
                  <View
                    key={item.id}
                    className={`vn-opt-${Math.min(idx, 3)} flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                      selected
                        ? 'border-amber-300 bg-amber-400/22'
                        : fullAndUnselected
                          ? 'border-white/12 bg-[#0c1222]/65 opacity-55'
                          : 'border-white/18 bg-[#10172b]/90'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleItem(item.id);
                    }}
                  >
                    <View className="flex flex-1 items-center gap-2.5 pr-2">
                      <View
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-amber-200 bg-amber-400'
                            : 'border-white/30 bg-black/30'
                        }`}
                      >
                        {selected ? (
                          isSequence ? (
                            <Text className="text-xs font-black text-[#1c1306]">{selIdx + 1}</Text>
                          ) : (
                            <Check size={13} color="#1c1306" />
                          )
                        ) : (
                          <View />
                        )}
                      </View>
                      <Text
                        className={`flex-1 text-sm font-bold leading-snug ${
                          selected ? 'text-amber-100' : 'text-white'
                        }`}
                      >
                        {item.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <View
            className={`flex items-center justify-center gap-1.5 rounded-xl py-3 ${
              readyToSubmit
                ? 'bg-amber-400'
                : 'border border-white/18 bg-white/10 opacity-60'
            }`}
            style={
              readyToSubmit
                ? { background: 'linear-gradient(90deg, #fde68a 0%, #f59e0b 100%)' }
                : undefined
            }
            onClick={(e) => {
              e.stopPropagation();
              handleConfirmSubmit();
            }}
          >
            <Text
              className={`text-sm font-black ${
                readyToSubmit ? 'text-[#1c1306]' : 'text-white/75'
              }`}
            >
              {submitLabel}
            </Text>
            {readyToSubmit ? <ChevronRight size={15} color="#1c1306" /> : null}
          </View>
        </>
      )}
    </View>
  );
});
