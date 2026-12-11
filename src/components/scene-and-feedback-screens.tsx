import { ScrollView, Text, View } from '@/platform/ui';
import Taro from '@/platform/runtime';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Lock,
  MessageCircle,
  RotateCcw,
  Settings,
  Sparkles,
} from 'lucide-react';
import { memo, useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  HearingCrossExamPanel,
  HearingDeskPanel,
  HearingSuResponseAndComparePanel,
  HearingZeroReviewNotes,
} from '@/components/hearing-slice-panels';
import { DirectionGlassPill } from '@/components/stage-atmosphere';
import { StageChallengePanel } from '@/components/stage-challenge-panel';
import { TypewriterText } from '@/components/typewriter-text';
import { getCharacterDef } from '@/game/characters';
import {
  continueFromFeedback,
  continueFromHearingSliceToNextSemester,
  enterS2PhaseDAfterHearing,
  executeSceneChoice,
  setHearingActiveFocusIdx,
  setHearingResponseStage,
  startEp4Scheduler48,
  submitHearingPanel,
  updateHearingDraftSubmission,
} from '@/game/engine';
import { ensureHearingState } from '@/game/hearing';
import type { MotionMode } from '@/game/motion';
import type {
  DirectionHint,
  FeedbackState,
  HearingEvidenceId,
  SagaState,
  SceneBeat,
  SceneCard,
  SceneHotspot,
} from '@/game/types';

function isNarratorLabel(name?: string): boolean {
  if (!name) return false;
  return name.trim().startsWith('旁白');
}

function cleanSpeakerLabel(name?: string): string {
  if (!name) return '';
  return name.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}

/**
 * 隔离式对白字幕框（React.memo）：
 * 将 beatTypingDone 与 beatForceCompleteSeq 严格局部化在本组件内，
 * 每句对白打字开始/结束时完全不会触发父级 IndexPage、背景舞台或立绘的任何重渲染！
 */
const SceneBeatSubtitleBox = memo(function SceneBeatSubtitleBox({
  sceneId,
  beatIndex,
  beatsLen,
  curBeat,
  hasChallenge,
  challengeCleared,
  hasHotspots,
  motionMode,
  stageAnimPaused,
  stageTapHandlerRef,
  onEnsureBgm,
  onPrevBeat,
  onNextBeat,
}: {
  sceneId: string;
  beatIndex: number;
  beatsLen: number;
  curBeat: SceneBeat;
  hasChallenge: boolean;
  challengeCleared: boolean;
  hasHotspots: boolean;
  motionMode: MotionMode;
  stageAnimPaused: boolean;
  stageTapHandlerRef: MutableRefObject<(() => void) | null>;
  onEnsureBgm: () => void;
  onPrevBeat: () => void;
  onNextBeat: () => void;
}) {
  const isStatic = motionMode === 'static';
  const [typingDone, setTypingDone] = useState<boolean>(isStatic);
  const [forceSeq, setForceSeq] = useState<number>(0);
  const lastTapAtRef = useRef<number>(0);
  const typingDoneRef = useRef<boolean>(typingDone);
  typingDoneRef.current = typingDone;

  useEffect(() => {
    setTypingDone(isStatic);
    setForceSeq(0);
  }, [sceneId, beatIndex, curBeat.text, isStatic]);

  useEffect(() => {
    stageTapHandlerRef.current = () => {
      onEnsureBgm();
      const now = Date.now();
      if (!typingDoneRef.current) {
        lastTapAtRef.current = now;
        setForceSeq((n) => n + 1);
        return;
      }
      if (now - lastTapAtRef.current < 240) {
        return;
      }
      lastTapAtRef.current = now;
      onNextBeat();
    };
    return () => {
      stageTapHandlerRef.current = null;
    };
  }, [stageTapHandlerRef, onEnsureBgm, onNextBeat]);

  const isNarrator = isNarratorLabel(curBeat.speakerName);
  const displaySpeakerName = cleanSpeakerLabel(curBeat.speakerName);
  const isWechatPhotoBeat =
    Boolean(curBeat.speakerName?.includes('微信消息')) ||
    Boolean(curBeat.sfxTag?.includes('微信'));

  return (
    <View key={`beat_sub_${sceneId}_${beatIndex}`} className="px-1 pb-2 pt-14">
      <View className={isStatic ? '' : 'vn-sub-in'}>
        {!isNarrator && displaySpeakerName ? (
          <View className="mb-2 flex items-center gap-2">
            <View className="h-4 w-[3px] rounded-full bg-amber-300" />
            <Text className="text-base font-bold tracking-wider text-amber-200">
              {displaySpeakerName}
            </Text>
            {isWechatPhotoBeat ? (
              <View className="rounded-full border border-emerald-300/50 bg-emerald-500/20 px-2 py-0.5">
                <Text className="text-xs font-semibold text-emerald-100">微信来信 · 附照</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <TypewriterText
          text={curBeat.text}
          motionMode={motionMode}
          forceCompleteSeq={forceSeq}
          onDoneChange={setTypingDone}
          className="block text-base leading-relaxed text-white/95"
        />

        <View className="mt-4 flex items-center justify-between">
          <View className="flex items-center gap-2">
            {beatIndex > 0 ? (
              <View
                className="inline-flex items-center gap-0.5 rounded-full border border-white/18 bg-white/8 px-3 py-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onEnsureBgm();
                  lastTapAtRef.current = Date.now();
                  onPrevBeat();
                }}
              >
                <ChevronLeft size={12} color="#fde68a" />
                <Text className="text-xs text-white/80">上一句</Text>
              </View>
            ) : hasHotspots ? (
              <Text className="text-xs text-amber-200/75">轻点画面光点可查看细节</Text>
            ) : (
              <View />
            )}
          </View>

          <View className="flex items-center gap-1.5">
            {typingDone ? (
              <Text className="text-xs font-medium tracking-wider text-amber-200/85">
                {beatIndex + 1 >= beatsLen
                  ? hasChallenge && !challengeCleared
                    ? '轻触进入现场'
                    : '轻触继续'
                  : '轻触继续'}
              </Text>
            ) : null}
            <Text
              className={`text-sm font-bold text-amber-300 ${
                !isStatic && !stageAnimPaused && typingDone ? 'vn-cursor-pulse' : ''
              }`}
            >
              ▾
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

/** 剧情实景前景交互层（React.memo） */
export const SceneStageForeground = memo(function SceneStageForeground({
  state,
  scene,
  displayLocation,
  beats,
  beatIndex,
  inBeatMode,
  curBeat,
  hasHotspots,
  isHearingScene,
  isMilestone,
  challengeCleared,
  preservedChallengeNote,
  activeInspect,
  motionMode,
  stageAnimPaused,
  stageTapHandlerRef,
  onEnsureBgm,
  onSetState,
  onSetBeatIndex,
  onSetChallengeCleared,
  onCloseInspect,
  onInspectHearingDoc,
  onOpenBacklog,
  onOpenTree,
  onOpenSettings,
  onRollbackHearing,
  onStartFresh,
}: {
  state: SagaState;
  scene: SceneCard;
  displayLocation: string;
  beats: SceneBeat[];
  beatIndex: number;
  inBeatMode: boolean;
  curBeat: SceneBeat | null;
  hasHotspots: boolean;
  isHearingScene: boolean;
  isMilestone: boolean;
  challengeCleared: boolean;
  preservedChallengeNote: string | null;
  activeInspect: { hotspot: SceneHotspot; hints: DirectionHint[] } | null;
  motionMode: MotionMode;
  stageAnimPaused: boolean;
  stageTapHandlerRef: MutableRefObject<(() => void) | null>;
  onEnsureBgm: () => void;
  onSetState: (updater: SagaState | ((prev: SagaState) => SagaState)) => void;
  onSetBeatIndex: (updater: number | ((prev: number) => number)) => void;
  onSetChallengeCleared: (v: boolean) => void;
  onCloseInspect: () => void;
  onInspectHearingDoc: (docId: HearingEvidenceId) => void;
  onOpenBacklog: () => void;
  onOpenTree: () => void;
  onOpenSettings: () => void;
  onRollbackHearing: (target: 'desk' | 'fork' | 'panel') => void;
  onStartFresh: () => void;
}) {
  const isStatic = motionMode === 'static';

  return (
    <View className="pointer-events-none flex h-full flex-col justify-between gap-2 px-4 pb-5">
      <View className="pointer-events-auto shrink-0" onClick={(e) => e.stopPropagation()}>
        <View className="mt-1 flex items-center justify-between gap-1.5">
          <View className="inline-flex min-w-0 flex-1 items-center gap-1 rounded-full border border-white/18 bg-[#080d1a]/60 px-2.5 py-1">
            <View className="shrink-0">
              <Sparkles size={11} color="#fde68a" />
            </View>
            <Text className="truncate text-xs font-medium text-amber-100/95">{displayLocation}</Text>
          </View>
          <View className="flex shrink-0 items-center gap-1">
            {beats.length > 0 && !activeInspect ? (
              <View
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-white/20 bg-[#080d1a]/60 px-2 py-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBacklog();
                }}
              >
                <MessageCircle size={11} color="#fde68a" />
                <Text className="whitespace-nowrap text-xs font-medium text-white/90">记录</Text>
              </View>
            ) : null}
            {!inBeatMode && beats.length > 0 && !activeInspect ? (
              <View
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-white/20 bg-[#080d1a]/60 px-2 py-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onSetBeatIndex(Math.max(0, beats.length - 1));
                }}
              >
                <RotateCcw size={11} color="#fde68a" />
                <Text className="whitespace-nowrap text-xs font-medium text-amber-100">回看</Text>
              </View>
            ) : null}
            {isHearingScene ? (
              <View
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-amber-200/40 bg-[#080d1a]/65 px-2 py-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenTree();
                }}
              >
                <GitBranch size={12} color="#fde68a" />
                <Text className="whitespace-nowrap text-xs font-semibold text-amber-100">回溯</Text>
              </View>
            ) : null}
            {!inBeatMode && !isMilestone && !activeInspect ? (
              <View
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-0.5 rounded-full border border-white/20 bg-[#080d1a]/60 px-2 py-1"
                onClick={() =>
                  onSetState((prev) => ({ ...prev, phase: 'hub', activeNodeId: null, activeScene: null }))
                }
              >
                <ChevronLeft size={12} color="#ffffff" />
                <Text className="whitespace-nowrap text-xs text-white">离开</Text>
              </View>
            ) : null}
            <View
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/45 bg-[#0c1122]/82"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSettings();
              }}
            >
              <Settings size={15} color="#fde68a" />
            </View>
          </View>
        </View>
      </View>

      <View className="pointer-events-none flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
        <View className="pointer-events-auto flex max-h-full flex-col overflow-hidden space-y-2.5">
          {activeInspect ? (
            <View className="vn-sub-in space-y-2 px-1 pb-2">
              {activeInspect.hints.length > 0 ? (
                <View className="flex flex-wrap gap-1.5">
                  {activeInspect.hints.map((h) => (
                    <DirectionGlassPill key={h.id} hint={h} />
                  ))}
                </View>
              ) : null}
              <View className="pt-2">
                <View className="mb-1.5 flex items-center justify-between gap-2">
                  <View className="flex items-center gap-2">
                    <View className="h-4 w-[3px] rounded-full bg-amber-300" />
                    <Text className="text-base font-bold text-amber-200">
                      {activeInspect.hotspot.inspectTitle}
                    </Text>
                  </View>
                  {activeInspect.hotspot.isEvidence ? (
                    <View className="rounded-full bg-emerald-500/25 px-2.5 py-0.5">
                      <Text className="text-xs font-bold text-emerald-200">✓ 已记下</Text>
                    </View>
                  ) : null}
                </View>
                <TypewriterText
                  text={activeInspect.hotspot.inspectText}
                  motionMode={motionMode}
                  className="block text-base leading-relaxed text-white/95"
                />
                <View className="mt-4 flex justify-end">
                  <View
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200/60 bg-amber-400/20 px-4 py-1.5"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseInspect();
                    }}
                  >
                    <Text className="text-xs font-bold text-amber-100">回到现场</Text>
                    <ChevronRight size={13} color="#fde68a" />
                  </View>
                </View>
              </View>
            </View>
          ) : inBeatMode && curBeat ? (
            <SceneBeatSubtitleBox
              key={`beat_box_${scene.id}_${beatIndex}`}
              sceneId={scene.id}
              beatIndex={beatIndex}
              beatsLen={beats.length}
              curBeat={curBeat}
              hasChallenge={Boolean(scene.challenge)}
              challengeCleared={challengeCleared}
              hasHotspots={hasHotspots}
              motionMode={motionMode}
              stageAnimPaused={stageAnimPaused}
              stageTapHandlerRef={stageTapHandlerRef}
              onEnsureBgm={onEnsureBgm}
              onPrevBeat={() => onSetBeatIndex((n) => Math.max(0, n - 1))}
              onNextBeat={() => onSetBeatIndex((n) => n + 1)}
            />
          ) : scene.challenge && !challengeCleared ? (
            <StageChallengePanel
              state={state}
              challenge={scene.challenge}
              onEnsureBgm={onEnsureBgm}
              onApplied={onSetState}
              onContinue={() => onSetChallengeCleared(true)}
            />
          ) : scene.id === 'hearing_s1_desk' ? (
            <HearingDeskPanel
              state={state}
              reducedMotion={isStatic}
              onInspectDoc={(docId) => {
                onEnsureBgm();
                onInspectHearingDoc(docId);
              }}
              onProceedFork={(opt) => {
                onEnsureBgm();
                onSetState((prev) => executeSceneChoice(prev, opt));
              }}
            />
          ) : scene.id === 'hearing_s3_panel' ? (
            <HearingCrossExamPanel
              state={state}
              reducedMotion={isStatic}
              onInspectVerifiedDoc={(docId) => {
                onEnsureBgm();
                onInspectHearingDoc(docId);
              }}
              onChangeFocusIdx={(idx) => {
                onEnsureBgm();
                onSetState((prev) => setHearingActiveFocusIdx(prev, idx));
              }}
              onUpdateDraft={(focusId, patch) => {
                onEnsureBgm();
                onSetState((prev) => updateHearingDraftSubmission(prev, focusId, patch));
              }}
              onSubmitPanel={() => {
                onEnsureBgm();
                onSetState((prev) => submitHearingPanel(prev));
              }}
            />
          ) : scene.id === 'hearing_s5_su_response' ? (
            <HearingSuResponseAndComparePanel
              state={state}
              reducedMotion={isStatic}
              onSetStage={(stage) => {
                onEnsureBgm();
                onSetState((prev) => setHearingResponseStage(prev, stage));
              }}
              onRollback={onRollbackHearing}
              onStartFullGame={onStartFresh}
              onContinueNextSemester={() => {
                onEnsureBgm();
                onSetState((prev) =>
                  ensureHearingState(prev).sliceMode
                    ? continueFromHearingSliceToNextSemester(prev)
                    : enterS2PhaseDAfterHearing(prev),
                );
              }}
            />
          ) : (
            <>
              {scene.id === 'hearing_s4_zero_review' ? (
                <HearingZeroReviewNotes state={state} />
              ) : null}

              <View className={`${isStatic ? '' : 'vn-sub-in '}px-1 pb-1`}>
                {preservedChallengeNote ? (
                  <View className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-300/60 bg-emerald-500/20 px-2.5 py-0.5">
                    <Check size={11} color="#a7f3d0" />
                    <Text className="text-xs font-semibold text-emerald-100">
                      只改抉择模式 · 已保留现场结果：{preservedChallengeNote}
                    </Text>
                  </View>
                ) : null}
                <Text className="block text-sm leading-relaxed text-amber-100/95">{scene.story}</Text>
              </View>

              <ScrollView scrollY className="max-h-[42vh]">
                <View className="space-y-2 pb-1">
                  {scene.id === 'ms_sem4' ? (
                    <View className="space-y-1.5 pb-1">
                      <View
                        className="flex items-center justify-between rounded-2xl border border-amber-300/65 bg-amber-500/18 px-4 py-3"
                        onClick={() => {
                          onEnsureBgm();
                          onSetState((prev) => startEp4Scheduler48(prev, true));
                        }}
                      >
                        <View className="flex-1 pr-2">
                          <Text className="block text-sm font-bold text-amber-100">
                            先和顾知微私下对表，开启 48 小时连续调度作战板
                          </Text>
                          <Text className="mt-0.5 block text-xs text-amber-50/75">
                            先核实双方手上缺口，再亲自排布四十八小时路途、精力与外援
                          </Text>
                        </View>
                        <ChevronRight size={16} color="#fde68a" />
                      </View>
                      <View
                        className="flex items-center justify-between rounded-2xl border border-white/18 bg-[#0a1020]/82 px-4 py-2.5"
                        onClick={() => {
                          onEnsureBgm();
                          onSetState((prev) => startEp4Scheduler48(prev, false));
                        }}
                      >
                        <View className="flex-1 pr-2">
                          <Text className="block text-xs font-bold text-white/90">
                            直接公屏贴出云盘记录抢舆论先手，再进 48 小时调度
                          </Text>
                        </View>
                        <ChevronRight size={15} color="#fde68a" />
                      </View>
                    </View>
                  ) : null}
                  {scene.options.map((opt, idx) => {
                    const locked = opt.require ? !opt.require(state) : false;
                    const staggerCls = isStatic ? '' : `vn-opt-${Math.min(idx, 3)}`;
                    const cardCls = locked
                      ? 'border-white/12 bg-[#0a0f1d]/55 opacity-55'
                      : 'border-y border-r border-white/18 border-l-2 border-l-amber-300/90 bg-[#0a1020]/76';
                    return (
                      <View
                        key={opt.id}
                        className={`${staggerCls} flex items-center justify-between rounded-2xl border px-4 py-3 ${cardCls}`}
                        onClick={() => {
                          onEnsureBgm();
                          if (locked) {
                            Taro.showToast({ title: opt.lockHint || '眼下还难以兼顾', icon: 'none' });
                            return;
                          }
                          onSetState((prev) => executeSceneChoice(prev, opt));
                        }}
                      >
                        <View className="flex-1 pr-2">
                          <View className="flex items-center gap-1.5">
                            {locked ? <Lock size={12} color="#cbd5e1" /> : null}
                            <Text className="text-sm font-bold text-white">{opt.label}</Text>
                          </View>
                          {locked && opt.lockHint ? (
                            <Text className="mt-0.5 block text-xs text-white/65">{opt.lockHint}</Text>
                          ) : null}
                        </View>
                        <ChevronRight size={16} color="#fde68a" />
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </View>
  );
});

/** 剧情回响前景层（React.memo，局部托管流式打字完成状态，绝不触动主舞台重渲染） */
export const FeedbackStageForeground = memo(function FeedbackStageForeground({
  fb,
  motionMode,
  stageTapHandlerRef,
  onEnsureBgm,
  onOpenSettings,
  onContinue,
}: {
  fb: FeedbackState;
  motionMode: MotionMode;
  stageTapHandlerRef: MutableRefObject<(() => void) | null>;
  onEnsureBgm: () => void;
  onOpenSettings: () => void;
  onContinue: () => void;
}) {
  const isStatic = motionMode === 'static';
  const [typingDone, setTypingDone] = useState<boolean>(isStatic);
  const [forceSeq, setForceSeq] = useState<number>(0);
  const lastTapAtRef = useRef<number>(0);
  const typingDoneRef = useRef<boolean>(typingDone);
  typingDoneRef.current = typingDone;

  useEffect(() => {
    setTypingDone(isStatic);
    setForceSeq(0);
  }, [fb.title, fb.story, isStatic]);

  useEffect(() => {
    stageTapHandlerRef.current = () => {
      onEnsureBgm();
      const now = Date.now();
      if (!typingDoneRef.current) {
        lastTapAtRef.current = now;
        setForceSeq((n) => n + 1);
        return;
      }
      if (now - lastTapAtRef.current < 240) {
        return;
      }
      lastTapAtRef.current = now;
      onContinue();
    };
    return () => {
      stageTapHandlerRef.current = null;
    };
  }, [stageTapHandlerRef, onEnsureBgm, onContinue]);

  const speakerDef =
    fb.speakerId && fb.speakerId !== 'mc' && fb.speakerId !== 'zhou'
      ? getCharacterDef(fb.speakerId)
      : null;
  const fbSpeakerName =
    fb.speakerId === 'zhou' ? '周子昂' : speakerDef ? speakerDef.name : '';

  return (
    <View className="pointer-events-auto flex h-full flex-col justify-between px-5 pb-8">
      <View className="shrink-0" onClick={(e) => e.stopPropagation()}>
        <View className="mt-2 flex items-center justify-between gap-2">
          <View className="inline-flex max-w-[78%] items-center gap-1.5 rounded-full border border-white/18 bg-[#080d1a]/55 px-3 py-1">
            <Text className="truncate text-xs font-medium text-amber-100/95">
              {fb.location || '华清校园'}
            </Text>
          </View>
          <View
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-200/45 bg-[#0c1122]/82"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSettings();
            }}
          >
            <Settings size={15} color="#fde68a" />
          </View>
        </View>
      </View>

      <View className="vn-sub-in space-y-3">
        {fb.assistBanner ? (
          <View className="vn-assist-glow rounded-xl border border-emerald-300/75 bg-[#0b3325]/88 px-3 py-2.5">
            <Text className="text-xs font-bold text-emerald-100">{fb.assistBanner}</Text>
          </View>
        ) : null}

        {fb.hints.length > 0 ? (
          <View className="flex flex-wrap gap-1.5">
            {fb.hints.map((h) => (
              <DirectionGlassPill key={h.id} hint={h} />
            ))}
          </View>
        ) : null}

        {fb.softAlert ? (
          <View className="rounded-xl border border-rose-300/55 bg-rose-500/25 px-3 py-2">
            <Text className="text-xs font-semibold text-rose-100">{fb.softAlert}</Text>
          </View>
        ) : null}

        <View className="pt-1">
          {fbSpeakerName ? (
            <View className="mb-2 flex items-center gap-2">
              <View className="h-4 w-[3px] rounded-full bg-amber-300" />
              <Text className="text-base font-bold tracking-wider text-amber-200">
                {fbSpeakerName}
              </Text>
            </View>
          ) : null}
          <TypewriterText
            text={fb.story}
            motionMode={motionMode}
            forceCompleteSeq={forceSeq}
            onDoneChange={setTypingDone}
            className="block text-base leading-relaxed text-white/95"
          />
        </View>

        <View
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-amber-200/55 bg-amber-400 py-3"
          style={{
            background: 'linear-gradient(90deg, rgba(251,191,36,0.95) 0%, rgba(245,158,11,0.95) 100%)',
          }}
          onClick={(e) => {
            e.stopPropagation();
            onEnsureBgm();
            onContinue();
          }}
        >
          <Text className="text-sm font-black tracking-widest text-[#1c1306]">
            {fb.nextPhase === 'ending'
              ? '步入毕业之夜'
              : fb.nextPhase === 'milestone'
                ? '迎接关键时刻'
                : '继续'}
          </Text>
          <ChevronRight size={16} color="#1c1306" />
        </View>
      </View>
    </View>
  );
});

export { continueFromFeedback };
