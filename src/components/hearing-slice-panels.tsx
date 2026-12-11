import { View, Text, ScrollView } from '@/platform/ui';
import Taro from '@/platform/runtime';
import { memo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronRight,
  GitBranch,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  buildHearingBranchKey,
  buildHearingDiffPills,
  ensureHearingState,
  getIncompleteHearingFocusIndices,
  HEARING_EVIDENCE_DOCS,
  HEARING_EVIDENCE_ORDER,
  HEARING_FOCUSES,
  HEARING_PURPOSES_BY_FOCUS,
  isHearingFocusFilled,
  isHearingPanelComplete,
} from '@/game/hearing';
import type {
  ChoiceOption,
  HearingEvidenceId,
  HearingFocusId,
  HearingPurposeId,
  SagaState,
} from '@/game/types';

export const HearingDocZoomModal = memo(function HearingDocZoomModal({
  docId,
  largeFont,
  onToggleLargeFont,
  isAlreadyVerified,
  canVerifyOnClose,
  onConfirm,
  onClose,
}: {
  docId: HearingEvidenceId;
  largeFont: boolean;
  onToggleLargeFont: () => void;
  isAlreadyVerified: boolean;
  canVerifyOnClose: boolean;
  onConfirm: (id: HearingEvidenceId) => void;
  onClose: () => void;
}) {
  const doc = HEARING_EVIDENCE_DOCS[docId];
  const bodySize = largeFont ? 'text-base' : 'text-sm';

  return (
    <View
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/80"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <View
        className="flex max-h-[82vh] flex-col rounded-t-3xl border-t border-amber-300/45 bg-[#0c1224] px-4 pb-6 pt-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <View className="flex items-center justify-between gap-2">
          <View className="min-w-0 flex-1">
            <Text className="block text-xs font-semibold text-amber-200">{doc.tag}</Text>
            <Text className="mt-0.5 block truncate text-base font-bold text-white">
              {doc.shortTitle}
            </Text>
          </View>

          <View className="flex shrink-0 items-center gap-2">
            <View
              className={`rounded-full border px-3 py-1 ${
                largeFont
                  ? 'border-amber-300 bg-amber-400/25'
                  : 'border-white/25 bg-white/10'
              }`}
              onClick={onToggleLargeFont}
            >
              <Text className="text-xs font-bold text-amber-100">
                {largeFont ? '大字' : '放大字号'}
              </Text>
            </View>
            <View
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10"
              onClick={onClose}
            >
              <X size={16} color="#ffffff" />
            </View>
          </View>
        </View>

        <ScrollView scrollY className="mt-3 max-h-[55vh]">
          <View className="space-y-3 pb-2">
            <View className="rounded-2xl border border-white/18 bg-[#070b16] p-3.5">
              <Text className="block text-sm font-bold text-amber-200">
                {doc.rawDocumentTitle}
              </Text>
              <View className="mt-2.5 space-y-2.5">
                {doc.rawDocumentLines.map((line, idx) => (
                  <Text
                    key={`${doc.id}_line_${idx}`}
                    className={`block ${bodySize} leading-relaxed text-white/95`}
                  >
                    {line}
                  </Text>
                ))}
              </View>
            </View>

            {doc.documentNote ? (
              <View className="rounded-xl border border-white/12 bg-white/5 px-3 py-2.5">
                <Text className={`block ${bodySize} leading-relaxed text-white/75`}>
                  {doc.documentNote}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View
          className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-3"
          style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
          onClick={() => {
            if (canVerifyOnClose) {
              onConfirm(doc.id);
            } else {
              onClose();
            }
          }}
        >
          <Check size={15} color="#1c1306" />
          <Text className="text-sm font-bold text-[#1c1306]">
            {canVerifyOnClose
              ? isAlreadyVerified
                ? '已收进包里 · 返回书桌'
                : '看明白了 · 收进文件袋'
              : '收起'}
          </Text>
        </View>
      </View>
    </View>
  );
});

/**
 * 书桌实景浮空探索光点：直接锚定在书桌原画的电脑、门禁卡、蓝墨草稿本上，像真正的探索游戏一样点物件查原件！
 */
export const HearingDeskHotspotOverlay = memo(function HearingDeskHotspotOverlay({
  state,
  reducedMotion,
  onInspectDoc,
}: {
  state: SagaState;
  reducedMotion: boolean;
  onInspectDoc: (id: HearingEvidenceId) => void;
}) {
  const h = ensureHearingState(state);

  return (
    <View className="pointer-events-none absolute inset-0 z-20">
      {HEARING_EVIDENCE_ORDER.map((evId) => {
        const doc = HEARING_EVIDENCE_DOCS[evId];
        const verified = h.verifiedEvidence.includes(evId);
        return (
          <View
            key={`desk_pin_${evId}`}
            style={{ left: `${doc.xPercent}%`, top: `${doc.yPercent}%` }}
            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 ${
              verified
                ? 'border-emerald-300/85 bg-[#092920]/88'
                : `${reducedMotion ? '' : 'vn-hotspot-pulse '}border-amber-300 bg-[#0d1426]/90`
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onInspectDoc(evId);
            }}
          >
            <Text
              className={`whitespace-nowrap text-xs font-bold ${
                verified ? 'text-emerald-200' : 'text-amber-100'
              }`}
            >
              {verified ? `✓ ${doc.shortTitle}` : doc.deskLabel}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

/**
 * 底部精简书桌条：把绝大部分画面留给书桌实景原画与浮空物件光点，仅保留轻量快捷栏与下一步按钮
 */
export const HearingDeskPanel = memo(function HearingDeskPanel({
  state,
  reducedMotion,
  onInspectDoc,
  onProceedFork,
}: {
  state: SagaState;
  reducedMotion: boolean;
  onInspectDoc: (id: HearingEvidenceId) => void;
  onProceedFork: (opt: ChoiceOption) => void;
}) {
  const h = ensureHearingState(state);
  const proceedOpt = state.activeScene?.options[0];
  const panelAnim = reducedMotion ? '' : 'vn-panel-in';

  return (
    <View className={`${panelAnim} space-y-2`}>
      <View className="rounded-2xl border border-amber-200/35 bg-[#0b1020]/86 px-3.5 py-2.5">
        <View className="flex items-center justify-between gap-2">
          <Text className="text-xs font-bold text-amber-100">点画面上的物件翻看原件</Text>
          <Text className="text-xs text-white/55">看过的明早才能用</Text>
        </View>

        <View className="mt-2 flex gap-1.5">
          {HEARING_EVIDENCE_ORDER.map((evId) => {
            const verified = h.verifiedEvidence.includes(evId);
            const miniName =
              evId === 'git_log' ? '代码记录' : evId === 'lab_keycard' ? '门禁单' : '草稿本';
            return (
              <View
                key={`desk_chip_${evId}`}
                className={`flex-1 rounded-xl border py-2 text-center ${
                  verified
                    ? 'border-emerald-300/70 bg-emerald-500/20'
                    : 'border-white/20 bg-white/8'
                }`}
                onClick={() => onInspectDoc(evId)}
              >
                <Text
                  className={`text-xs font-bold ${
                    verified ? 'text-emerald-100' : 'text-white/90'
                  }`}
                >
                  {verified ? `✓ ${miniName}` : miniName}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {proceedOpt ? (
        <View
          className="flex items-center justify-between rounded-xl bg-amber-400 px-4 py-3"
          style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
          onClick={() => onProceedFork(proceedOpt)}
        >
          <Text className="text-sm font-bold text-[#1c1306]">{proceedOpt.label}</Text>
          <ChevronRight size={17} color="#1c1306" />
        </View>
      ) : null}
    </View>
  );
});

/**
 * 复核室当面核对面板：严格约束在安全区下方剩余视口高度内，小屏绝不顶挤状态栏
 */
export const HearingCrossExamPanel = memo(function HearingCrossExamPanel({
  state,
  reducedMotion,
  onInspectVerifiedDoc,
  onChangeFocusIdx,
  onUpdateDraft,
  onSubmitPanel,
}: {
  state: SagaState;
  reducedMotion: boolean;
  onInspectVerifiedDoc: (id: HearingEvidenceId) => void;
  onChangeFocusIdx: (idx: number) => void;
  onUpdateDraft: (
    focusId: HearingFocusId,
    patch: Partial<{
      evidenceId: HearingEvidenceId | 'oral_only' | null;
      purposeId: HearingPurposeId | null;
    }>,
  ) => void;
  onSubmitPanel: () => void;
}) {
  const h = ensureHearingState(state);
  const focusIdx = Math.max(0, Math.min(HEARING_FOCUSES.length - 1, h.activeFocusIdx ?? 0));
  const curFocus = HEARING_FOCUSES[focusIdx] ?? HEARING_FOCUSES[0];
  const curDraft = h.draftSubmissions[curFocus.id];
  const purposes = HEARING_PURPOSES_BY_FOCUS[curFocus.id];
  const missingIndices = getIncompleteHearingFocusIndices(h);
  const allComplete = isHearingPanelComplete(h);
  const panelAnim = reducedMotion ? '' : 'vn-panel-in';

  const shortDocName = (evId: HearingEvidenceId) =>
    evId === 'git_log' ? '代码记录' : evId === 'lab_keycard' ? '门禁单' : '蓝墨草稿本';

  return (
    <View className={`${panelAnim} flex max-h-full flex-col overflow-hidden`}>
      <View className="flex max-h-full flex-col overflow-hidden rounded-2xl border border-amber-300/50 bg-[#0b1020]/94 p-2.5">
        {/* 顶部三问切换条 */}
        <View className="flex shrink-0 gap-1.5">
          {HEARING_FOCUSES.map((f, idx) => {
            const active = idx === focusIdx;
            const filled = isHearingFocusFilled(h, f.id);
            return (
              <View
                key={f.id}
                className={`flex-1 rounded-lg border py-1.5 text-center ${
                  active
                    ? 'border-amber-300 bg-amber-400/25'
                    : filled
                      ? 'border-emerald-300/55 bg-emerald-500/18'
                      : 'border-white/18 bg-white/6'
                }`}
                onClick={() => onChangeFocusIdx(idx)}
              >
                <Text
                  className={`whitespace-nowrap text-xs font-bold ${
                    active ? 'text-amber-100' : filled ? 'text-emerald-100' : 'text-white/75'
                  }`}
                >
                  {`${f.shortTab}${filled ? ' ✓' : ''}`}
                </Text>
              </View>
            );
          })}
        </View>

        {/* 对方/老师的当面发问 */}
        <View className="mt-1.5 shrink-0 rounded-xl border border-white/15 bg-[#070b16]/90 px-2.5 py-2">
          <View className="flex flex-wrap items-center justify-between gap-1.5">
            <Text className="shrink-0 text-xs font-bold text-amber-200">{curFocus.speaker}</Text>
            {h.verifiedEvidence.length > 0 ? (
              <View className="flex flex-wrap items-center gap-1">
                <BookOpen size={11} color="#fde68a" />
                {h.verifiedEvidence.map((evId) => (
                  <View
                    key={`peek_${evId}`}
                    className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5"
                    onClick={() => onInspectVerifiedDoc(evId)}
                  >
                    <Text className="whitespace-nowrap text-xs text-white/90">{shortDocName(evId)}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          <Text className="mt-1 block text-xs leading-relaxed text-white/95">
            {curFocus.claimText}
          </Text>
        </View>

        <ScrollView scrollY className="mt-2 min-h-0 flex-1 max-h-[34vh]">
          <View className="space-y-2 pb-2 pr-0.5">
            {/* ① 递出哪份材料（2x2 紧凑卡片，零预填） */}
            <View>
              <Text className="block text-xs font-semibold text-amber-200/90">
                {`递出材料${curDraft.evidenceId === null ? '（待选）' : ''}`}
              </Text>
              <View className="mt-1.5 grid grid-cols-2 gap-1.5">
                {HEARING_EVIDENCE_ORDER.map((evId) => {
                  const verified = h.verifiedEvidence.includes(evId);
                  const selected = curDraft.evidenceId === evId;
                  return (
                    <View
                      key={`pick_ev_${evId}`}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-2 ${
                        !verified
                          ? 'border-white/10 bg-white/5 opacity-50'
                          : selected
                            ? 'border-emerald-300 bg-emerald-500/25'
                            : 'border-white/20 bg-[#121a30]'
                      }`}
                      onClick={() => {
                        if (!verified) {
                          Taro.showToast({ title: '昨晚没看过这份材料', icon: 'none' });
                          return;
                        }
                        onUpdateDraft(curFocus.id, { evidenceId: evId });
                      }}
                    >
                      <View className="flex min-w-0 items-center gap-1 pr-1">
                        {!verified ? <Lock size={11} color="#94a3b8" /> : null}
                        <Text className="truncate text-xs font-bold text-white">
                          {verified ? shortDocName(evId) : `${shortDocName(evId)}·未看`}
                        </Text>
                      </View>
                      {selected ? <Check size={13} color="#6ee7b7" /> : null}
                    </View>
                  );
                })}

                <View
                  className={`flex items-center justify-between rounded-xl border px-2.5 py-2 ${
                    curDraft.evidenceId === 'oral_only'
                      ? 'border-amber-300 bg-amber-400/22'
                      : 'border-white/20 bg-[#121a30]'
                  }`}
                  onClick={() => onUpdateDraft(curFocus.id, { evidenceId: 'oral_only' })}
                >
                  <Text className="truncate text-xs font-bold text-white">只口头说</Text>
                  {curDraft.evidenceId === 'oral_only' ? (
                    <Check size={13} color="#fde68a" />
                  ) : null}
                </View>
              </View>
            </View>

            {/* ② 怎么跟老师说（自然短句口语） */}
            <View>
              <Text className="block text-xs font-semibold text-amber-200/90">
                {`你怎么说？${curDraft.purposeId === null ? '（待选）' : ''}`}
              </Text>
              <View className="mt-1.5 space-y-1.5">
                {purposes.map((p) => {
                  const selected = curDraft.purposeId === p.id;
                  return (
                    <View
                      key={`pick_p_${p.id}`}
                      className={`rounded-xl border px-2.5 py-2 ${
                        selected
                          ? 'border-amber-300 bg-amber-400/22'
                          : 'border-white/18 bg-[#121a30]'
                      }`}
                      onClick={() => onUpdateDraft(curFocus.id, { purposeId: p.id })}
                    >
                      <View className="flex items-start justify-between gap-2">
                        <Text className="flex-1 text-xs leading-snug text-white">{p.label}</Text>
                        {selected ? <Check size={14} color="#fde68a" /> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </ScrollView>

        <View className="mt-2 flex shrink-0 gap-2">
          {focusIdx > 0 ? (
            <View
              className="flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5"
              onClick={() => onChangeFocusIdx(Math.max(0, focusIdx - 1))}
            >
              <Text className="text-xs font-bold text-white">上一问</Text>
            </View>
          ) : null}

          {focusIdx < HEARING_FOCUSES.length - 1 ? (
            <View
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 py-2.5"
              style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
              onClick={() => onChangeFocusIdx(Math.min(HEARING_FOCUSES.length - 1, focusIdx + 1))}
            >
              <Text className="text-xs font-bold text-[#1c1306]">下一问</Text>
              <ChevronRight size={14} color="#1c1306" />
            </View>
          ) : (
            <View
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-2.5 ${
                allComplete ? 'bg-amber-400' : 'border border-white/20 bg-white/10 opacity-80'
              }`}
              style={
                allComplete
                  ? { background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }
                  : undefined
              }
              onClick={() => {
                if (!allComplete) {
                  const firstMissing = missingIndices[0] ?? 0;
                  onChangeFocusIdx(firstMissing);
                  Taro.showToast({
                    title: `第 ${firstMissing + 1} 问还没选完`,
                    icon: 'none',
                  });
                  return;
                }
                onSubmitPanel();
              }}
            >
              <Text
                className={`text-xs font-bold ${
                  allComplete ? 'text-[#1c1306]' : 'text-white/80'
                }`}
              >
                {allComplete
                  ? '说完了，听老师决定'
                  : `还有 ${missingIndices.length} 问没选（去补选）`}
              </Text>
              {allComplete ? <ChevronRight size={14} color="#1c1306" /> : null}
            </View>
          )}
        </View>
      </View>
    </View>
  );
});

export const HearingZeroReviewNotes = memo(function HearingZeroReviewNotes({
  state,
}: {
  state: SagaState;
}) {
  const evals = ensureHearingState(state).pendingZeroValidEvals;
  if (!evals || evals.length === 0) return null;

  return (
    <View className="rounded-2xl border border-rose-300/45 bg-[#1a0f1c]/88 px-3.5 py-2.5">
      <Text className="block text-xs font-bold text-rose-200">老师刚才的回应</Text>
      <View className="mt-1 space-y-1">
        {evals.map((ev, i) => (
          <Text key={`zero_ev_${ev.focusId}`} className="block text-xs leading-relaxed text-white/85">
            {`${i + 1}. ${ev.chairComment}`}
          </Text>
        ))}
      </View>
    </View>
  );
});

/**
 * 两拍余波面板：
 * - 第一拍（aftermath）：把画面留给全屏剧情 CG / 实景 + 苏晚晴的一句真实回应
 * - 第二拍（compare）：只展示与当前剧情直接相关的 3 个结果标签、简短代价与改选对比，彻底去掉报表臃肿感
 */
export const HearingSuResponseAndComparePanel = memo(function HearingSuResponseAndComparePanel({
  state,
  reducedMotion,
  onSetStage,
  onRollback,
  onStartFullGame,
  onContinueNextSemester,
}: {
  state: SagaState;
  reducedMotion: boolean;
  onSetStage: (stage: 'aftermath' | 'compare') => void;
  onRollback: (target: 'fork' | 'panel' | 'desk') => void;
  onStartFullGame: () => void;
  onContinueNextSemester: () => void;
}) {
  const [showCourtDetail, setShowCourtDetail] = useState<boolean>(false);
  const h = ensureHearingState(state);
  const v = h.currentVerdict;
  if (!v) return null;

  const branches = h.branchHistory;
  const originBranch = branches[0];
  const currentBranchKey = buildHearingBranchKey(v);
  const diffPills =
    originBranch && originBranch.branchKey !== currentBranchKey
      ? buildHearingDiffPills(originBranch.verdict, v)
      : [];
  const canRollbackPanel =
    v.attended &&
    state.treeSnapshots.some((s) => s.kind === 'hearing_panel' && s.semester === state.semester);
  const panelAnim = reducedMotion ? '' : 'vn-panel-in';

  // === 第一拍：纯粹剧情画面 + 苏晚晴回应 ===
  if (h.responseStage === 'aftermath') {
    return (
      <View className={`${panelAnim} space-y-2.5`}>
        <View className="rounded-2xl border border-amber-200/40 bg-[#0b1020]/86 p-4">
          <View className="flex items-center justify-between gap-2">
            <View className="rounded-full border border-sky-300/60 bg-sky-500/20 px-2.5 py-0.5">
              <Text className="text-xs font-bold text-sky-100">苏晚晴</Text>
            </View>
            <Text className="text-xs text-amber-200/85">{v.suNextSceneTitle}</Text>
          </View>

          <Text className="mt-2 block text-xs leading-relaxed text-white/80">
            {v.suNextContext}
          </Text>

          <Text className="mt-2 block text-base font-semibold leading-relaxed text-white">
            {v.suNextLine}
          </Text>

          <Text className="mt-2 block text-xs leading-relaxed text-amber-100/80">
            {v.counterpartNote}
          </Text>
        </View>

        <View
          className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-3"
          style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
          onClick={() => onSetStage('compare')}
        >
          <Text className="text-sm font-bold text-[#1c1306]">继续 · 查看本段纪要</Text>
          <ChevronRight size={16} color="#1c1306" />
        </View>
      </View>
    );
  }

  // === 第二拍：客观纪要 + 顺畅迈入下一学期（不审判、不暗示重来） ===
  return (
    <View className={`${panelAnim} rounded-2xl border border-amber-200/40 bg-[#0b1020]/94 p-3.5`}>
      <View className="mb-2 flex items-center justify-between gap-2">
        <Text className="truncate text-sm font-bold text-amber-100">{v.title}</Text>
        <View
          className="shrink-0 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5"
          onClick={() => onSetStage('aftermath')}
        >
          <Text className="text-xs text-white">回看画面</Text>
        </View>
      </View>

      <ScrollView scrollY className="max-h-[58vh]">
        <View className="space-y-2.5 pr-0.5">
          {/* 3 个客观平实的本段记录（无审判红字） */}
          <View className="grid grid-cols-3 gap-1.5">
            <View className="rounded-xl border border-white/15 bg-white/6 p-2 text-center">
              <Text className="block text-xs text-white/55">课题</Text>
              <Text className="mt-0.5 block text-xs font-bold text-white">{v.authorshipShort}</Text>
            </View>
            <View className="rounded-xl border border-white/15 bg-white/6 p-2 text-center">
              <Text className="block text-xs text-white/55">专项奖</Text>
              <Text
                className={`mt-0.5 block text-xs font-bold ${
                  v.scholarshipWon ? 'text-emerald-200' : 'text-white/85'
                }`}
              >
                {v.scholarshipShort}
              </Text>
            </View>
            <View className="rounded-xl border border-white/15 bg-white/6 p-2 text-center">
              <Text className="block text-xs text-white/55">收获</Text>
              <Text className="mt-0.5 block text-xs font-bold text-amber-100">
                {v.keepsakeShort}
              </Text>
            </View>
          </View>

          {/* 相对原结果的变动高亮（仅走过不同分支后出现） */}
          {diffPills.length > 0 ? (
            <View className="flex flex-wrap gap-1.5">
              {diffPills
                .filter((dp) => dp.changed)
                .map((dp) => (
                  <View
                    key={dp.label}
                    className="rounded-full border border-amber-300/65 bg-amber-400/18 px-2.5 py-0.5"
                  >
                    <Text className="text-xs font-semibold text-amber-100">{dp.label}</Text>
                  </View>
                ))}
            </View>
          ) : null}

          {/* 客观平实的事件纪要，不做道德审判 */}
          <View className="rounded-xl border border-white/12 bg-black/30 p-3">
            <Text className="block text-xs leading-relaxed text-white/90">
              {v.whatChanged}
            </Text>
            <Text className="mt-1.5 block text-xs leading-relaxed text-white/70">
              {v.costPaid}
            </Text>

            {v.focusEvals.length > 0 ? (
              <View className="mt-2">
                <View
                  className="inline-flex rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5"
                  onClick={() => setShowCourtDetail((s) => !s)}
                >
                  <Text className="text-xs text-amber-100">
                    {showCourtDetail ? '收起老师评语' : '查看老师评语'}
                  </Text>
                </View>
                {showCourtDetail ? (
                  <View className="mt-2 space-y-1">
                    {v.focusEvals.map((fe, idx) => (
                      <Text
                        key={`fe_${fe.focusId}`}
                        className="block text-xs leading-relaxed text-white/80"
                      >
                        {`${fe.valid ? '✓' : '·'} 第${idx + 1}问：${fe.chairComment}`}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* 走法对照（仅走出多条时展开对照） */}
          {branches.length >= 2 ? (
            <View className="rounded-xl border border-amber-300/35 bg-[#0f162b] p-2.5">
              <View className="flex items-center gap-1.5">
                <GitBranch size={12} color="#fde68a" />
                <Text className="text-xs font-bold text-amber-200">
                  已记录的走法（{branches.length} 条 · 原人生已保留）
                </Text>
              </View>
              <View className="mt-1.5 space-y-1.5">
                {branches.map((b, idx) => {
                  const isCurrent = b.branchKey === currentBranchKey;
                  return (
                    <View
                      key={b.branchId}
                      className={`rounded-lg border px-2.5 py-1.5 ${
                        isCurrent
                          ? 'border-amber-300/70 bg-amber-400/14'
                          : 'border-white/12 bg-white/5'
                      }`}
                    >
                      <Text className="block text-xs font-bold text-amber-100">
                        {`${idx === 0 ? '原结果' : b.branchLabel} · ${b.routeSummary}`}
                      </Text>
                      <Text className="mt-0.5 block text-xs text-white/80">
                        {`${b.verdict.authorshipShort} ｜ ${b.verdict.scholarshipShort} ｜ ${b.verdict.keepsakeShort}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* 主行动：顺畅向前走入大二；回溯退居低存在感次级入口，绝不催促重来 */}
          <View className="space-y-2.5 pt-1">
            {h.sliceMode ? (
              <View className="flex gap-2">
                <View
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 py-3"
                  style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                  onClick={onContinueNextSemester}
                >
                  <Text className="text-sm font-bold text-[#1c1306]">继续进入大二上学期</Text>
                  <ChevronRight size={15} color="#1c1306" />
                </View>
                <View
                  className="flex items-center justify-center rounded-xl border border-white/20 bg-white/8 px-3 py-3"
                  onClick={onStartFullGame}
                >
                  <Text className="text-xs text-white/85">重开四年</Text>
                </View>
              </View>
            ) : (
              <View
                className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-3"
                style={{ background: 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)' }}
                onClick={onContinueNextSemester}
              >
                <Text className="text-sm font-bold text-[#1c1306]">继续进入大二上学期</Text>
                <ChevronRight size={16} color="#1c1306" />
              </View>
            )}

            <View className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
              <View
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"
                onClick={() => onRollback('fork')}
              >
                <GitBranch size={11} color="#94a3b8" />
                <Text className="text-xs text-white/65">回周六清晨</Text>
              </View>
              {canRollbackPanel ? (
                <View
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"
                  onClick={() => onRollback('panel')}
                >
                  <RotateCcw size={11} color="#94a3b8" />
                  <Text className="text-xs text-white/65">回复核室</Text>
                </View>
              ) : null}
              <View
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1"
                onClick={() => onRollback('desk')}
              >
                <RotateCcw size={11} color="#94a3b8" />
                <Text className="text-xs text-white/65">回昨晚书桌</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
});
