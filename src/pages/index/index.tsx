// 大学模拟器 · 华清四年 2D 视觉互动剧（v24 轻量化低功耗架构版）
import { Text, View } from '@/platform/ui';
import Taro, { useDidHide, useDidShow } from '@/platform/runtime';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CharacterCodexModal } from '@/components/character-codex-modal';
import { EndingsGalleryModal } from '@/components/collector-ending-card';
import { CustomNavSpace } from '@/components/custom-nav-space';
import { EndingScreen } from '@/components/ending-screen';
import {
  ArchivesModal,
  EncountersModal,
  GuideModal,
  SettingsModal,
  TimeTreeModal,
} from '@/components/game-modals';
import { HangoutOverlay } from '@/components/hangout-overlay';
import {
  HearingDeskHotspotOverlay,
  HearingDocZoomModal,
} from '@/components/hearing-slice-panels';
import { HubScreen } from '@/components/hub-screen';
import {
  BacklogModal,
  PhoneModal,
  PrivacyAuthModal,
  StatsModal,
} from '@/components/overlay-sheets';
import {
  FeedbackStageForeground,
  SceneStageForeground,
} from '@/components/scene-and-feedback-screens';
import { Scheduler48hPanel } from '@/components/scheduler-48h-panel';
import { StableStageBg } from '@/components/stable-stage-bg';
import { LiveStageSprite, SceneAtmosphere } from '@/components/stage-atmosphere';
import { SetupScreen, TitleScreen } from '@/components/title-setup-screens';
import {
  PhaseDAftermathScreen,
  V27EvidenceAndHearingModal,
} from '@/components/v27-aftermath-and-board';
import {
  GAME_ASSETS,
  getCgByKey,
  getCharacterPosterUrl,
  getEndingPosterUrl,
  getHeroineEventCgUrl,
  getHeroineSpriteUrl,
  isBoysDormScene,
  resolveSceneByKey,
  resolveSceneImage,
} from '@/game/assets';
import { BGM_TRACK_META, resolveActiveBgmTrack, type BgmTrackId } from '@/game/audio';
import { CHARACTER_REGISTRY, getCharacterDef } from '@/game/characters';
import { ENDING_CARD_META } from '@/game/ending-meta';
import {
  buildCompletedTimeline,
  completeEp4Scheduler48,
  continueFromFeedback,
  createInitialSagaState,
  ensureV27State,
  finishPhaseDAndAdvanceSemester,
  hydrateSagaState,
  inspectSceneHotspot,
  mergeRunIntoGlobalMetaV27,
  mergeStateIntoCharacterArchive,
  openLocationInHub,
  performPhaseBEvidenceAction,
  performPhaseDAction,
  rerollSetupState,
  restoreArchiveLatest,
  rollbackHearingSlice,
  rollbackToNode,
  rollbackToSnapshot,
  startUniversityWithOpening,
  stepEp4Scheduler48,
  submitS7JointHearingAction,
  verifyHearingDeskEvidence,
} from '@/game/engine';
import { ensureHearingState } from '@/game/hearing';
import { getHotspotsForScene } from '@/game/hotspots';
import {
  loadMotionMode,
  nextMotionMode,
  saveMotionMode,
  type MotionMode,
} from '@/game/motion';
import { sanitizeSafePlayerName } from '@/game/name-picker';
import { previewCollectorPoster, saveCollectorPosterToAlbum } from '@/game/poster-export';
import { prefetchStageImage } from '@/game/preload';
import {
  bootstrapStorageSnapshot,
  deleteSavedArchiveCached,
  flushPendingPersistence,
  getCachedSavedArchives,
  loadStoredGlobalMetaV27,
  saveCompletedTimelines,
  saveDocLargeFont,
  saveStoredCharacterArchive,
  saveStoredEndings,
  saveStoredGlobalMetaV27,
  schedulePersistRun,
  upsertSavedArchiveCached,
} from '@/game/storage';
import {
  CAREER_ENDINGS_MAP,
  DAY1_OPENING_CHOICES,
  ENDINGS_MAP,
  resolveCareerEnding,
  SEMESTER_LABELS,
} from '@/game/story';
import type {
  CharacterId,
  CompletedTimeline,
  DirectionHint,
  EndingId,
  GlobalCharacterArchive,
  HearingEvidenceId,
  SagaState,
  SavedArchiveSlot,
  SceneHotspot,
  SnapshotNodeKind,
  SpriteMood,
  TreeNodeSnapshot,
} from '@/game/types';
import type { Ep7RiskChoice, GlobalMetaV27_1, Schedule48TaskId } from '@/game/v27-types';
import { useBgmPlayer } from '@/hooks/use-bgm-player';

type ViewMode = 'title' | 'play';
type OverlayModal =
  | 'none'
  | 'archives'
  | 'encounters'
  | 'hangout'
  | 'phone'
  | 'relations'
  | 'tree'
  | 'stats'
  | 'endings'
  | 'guide'
  | 'settings'
  | 'backlog'
  | 'evidence';

type PrivacyResult = { event: 'agree'; buttonId: string } | { event: 'disagree' };
type PrivacyResolve = (result: PrivacyResult) => void;

function isNarratorLabel(name?: string): boolean {
  if (!name) return false;
  return name.trim().startsWith('旁白');
}

function isNonCastSpeakerName(name?: string): boolean {
  if (!name) return false;
  return /陈思远|王主管|老赵|陆明哲|教授|老师|评委|老板|辅导员|宿管|面试官|复核组|主管/.test(name);
}

function cleanSpeakerLabel(name?: string): string {
  if (!name) return '';
  return name.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}

export default function IndexPage() {
  // 冷启动单次读盘快照，杜绝重复同步 I/O
  const bootRef = useRef<ReturnType<typeof bootstrapStorageSnapshot> | null>(null);
  if (!bootRef.current) {
    bootRef.current = bootstrapStorageSnapshot();
  }
  const boot = bootRef.current;

  const [savedRun, setSavedRun] = useState<SagaState | null>(boot.savedRun);
  const [savedArchives, setSavedArchives] = useState<SavedArchiveSlot[]>(boot.savedArchives);
  const [globalCharArchive, setGlobalCharArchive] = useState<GlobalCharacterArchive>(
    boot.globalCharArchive,
  );
  const [expandedArchiveRunId, setExpandedArchiveRunId] = useState<string | null>(null);
  const [state, setState] = useState<SagaState>(() => createInitialSagaState('林晨'));
  const [viewMode, setViewMode] = useState<ViewMode>('title');
  const [motionMode, setMotionMode] = useState<MotionMode>(() => loadMotionMode());
  const [pageHidden, setPageHidden] = useState<boolean>(false);
  const [docLargeFont, setDocLargeFont] = useState<boolean>(boot.docLargeFont);
  const [inspectedHearingDocId, setInspectedHearingDocId] = useState<HearingEvidenceId | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string>(DAY1_OPENING_CHOICES[0].id);
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(boot.unlockedEndings);
  const [globalMeta, setGlobalMeta] = useState<GlobalMetaV27_1>(() => loadStoredGlobalMetaV27());
  const [completedTimelines, setCompletedTimelines] = useState<CompletedTimeline[]>(
    boot.completedTimelines,
  );
  const [preservedChallengeNote, setPreservedChallengeNote] = useState<string | null>(null);
  // 每次进入落地页自动弹出可随时关闭的《华清大学 · 入学手札》
  const [activeModal, setActiveModal] = useState<OverlayModal>('guide');
  const [confirmRestart, setConfirmRestart] = useState<boolean>(false);
  const [savingPoster, setSavingPoster] = useState<boolean>(false);
  const [privacyVisible, setPrivacyVisible] = useState<boolean>(false);
  const pendingPrivacyResolves = useRef<PrivacyResolve[]>([]);
  const [challengeCleared, setChallengeCleared] = useState<boolean>(false);
  const [galleryCharId, setGalleryCharId] = useState<CharacterId>('su');
  const [lastSceneBg, setLastSceneBg] = useState<string>(GAME_ASSETS.scenes.campusDusk);
  const [hangoutCharId, setHangoutCharId] = useState<CharacterId>('su');
  const [beatIndex, setBeatIndex] = useState<number>(0);
  const [activeInspect, setActiveInspect] = useState<{
    hotspot: SceneHotspot;
    hints: DirectionHint[];
  } | null>(null);

  const stageTapHandlerRef = useRef<(() => void) | null>(null);
  const skipToChoiceRef = useRef<{ beatsLen: number; summary: string } | null>(null);
  const lastArchivedSigRef = useRef<string>('');
  const lastSaveUiSigRef = useRef<string>('');
  const activeBgmTrackIdRef = useRef<BgmTrackId>('campusDay');
  const stateRef = useRef<SagaState>(state);
  stateRef.current = state;

  const isStaticMotion = motionMode === 'static';
  // 弹窗全屏遮挡、读卷宗放大或切到后台时自动零开销卸载/冻结动效；打开设置半透明抽屉时保留实时预览，切换档位肉眼立见变化
  const stageAnimPaused =
    pageHidden ||
    (activeModal !== 'none' && activeModal !== 'settings') ||
    Boolean(inspectedHearingDocId);

  const desiredBgmTrackId = useMemo(
    () =>
      resolveActiveBgmTrack({
        viewMode,
        activeModal,
        state,
        currentTrackId: activeBgmTrackIdRef.current,
      }),
    [viewMode, activeModal, state],
  );

  const {
    bgmMuted,
    bgmPlaying,
    activeBgmTrackId,
    ensureBgmPlay,
    toggleBgm,
    handlePageHide,
    handlePageShow,
  } = useBgmPlayer(desiredBgmTrackId, pageHidden);

  activeBgmTrackIdRef.current = activeBgmTrackId;

  // 注册相册保存所需的平台隐私授权监听
  useEffect(() => {
    const taroPrivacy = Taro as unknown as {
      onNeedPrivacyAuthorization?: (cb: (resolve: PrivacyResolve) => void) => void;
    };
    if (typeof taroPrivacy.onNeedPrivacyAuthorization === 'function') {
      taroPrivacy.onNeedPrivacyAuthorization((resolve) => {
        pendingPrivacyResolves.current.push(resolve);
        setPrivacyVisible(true);
      });
    }
    return () => {
      flushPendingPersistence();
    };
  }, []);

  const finishPrivacy = useCallback((result: PrivacyResult) => {
    const callbacks = pendingPrivacyResolves.current.splice(0);
    setPrivacyVisible(false);
    for (const resolve of callbacks) {
      try {
        resolve(result);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    setActiveInspect(null);
    setInspectedHearingDocId(null);
    if (skipToChoiceRef.current) {
      const info = skipToChoiceRef.current;
      skipToChoiceRef.current = null;
      setBeatIndex(info.beatsLen);
      setChallengeCleared(true);
      setPreservedChallengeNote(info.summary);
    } else {
      setBeatIndex(0);
      setChallengeCleared(false);
      setPreservedChallengeNote(null);
    }
  }, [state.activeScene?.id]);

  // 轻量 1 步前瞻预载：阅读当前句对白时静默预热下一句背景/CG，切镜丝滑无白等
  useEffect(() => {
    if (state.phase !== 'scene' || !state.activeScene) return;
    const sc = state.activeScene;
    const beats = sc.beats ?? [];
    if (beats.length === 0) return;
    const nextBeat = beats[beatIndex + 1];
    if (!nextBeat) {
      if (sc.cgKey) prefetchStageImage(getCgByKey(sc.cgKey));
      return;
    }
    const nextUrl =
      (nextBeat.cgKey ? getCgByKey(nextBeat.cgKey) : null) ||
      resolveSceneImage(
        nextBeat.location || sc.location,
        nextBeat.speakerId ?? sc.speakerId,
        nextBeat.sceneKey ?? sc.sceneKey,
      );
    prefetchStageImage(nextUrl);
  }, [state.phase, state.activeScene, beatIndex]);

  useDidHide(() => {
    setPageHidden(true);
    handlePageHide();
    flushPendingPersistence();
  });

  useDidShow(() => {
    setPageHidden(false);
    setState((prev) => {
      if (prev.phase === 'scene' && (!prev.activeScene || prev.activeNodeId)) {
        return hydrateSagaState(prev) ?? prev;
      }
      return prev;
    });
    handlePageShow();
  });

  // 异步防抖存档 + 差量人物档案馆合并（消除每次点击 1MB 同步磁盘读写与双倍整页重渲染）
  useEffect(() => {
    if (state.phase === 'setup') return;

    const isEnding = state.phase === 'ending';
    schedulePersistRun(state, isEnding);
    const nextArchives = upsertSavedArchiveCached(state, isEnding);

    const saveUiSig = `${state.runId}_${state.phase}_${state.semester}_${state.turnInSemester}_${state.endingId ?? ''}_${state.treeSnapshots.length}`;
    if (lastSaveUiSigRef.current !== saveUiSig) {
      lastSaveUiSigRef.current = saveUiSig;
      setSavedRun(state);
      setSavedArchives(nextArchives);
    }

    setGlobalCharArchive((prev) => {
      const merged = mergeStateIntoCharacterArchive(prev, state);
      if (merged !== prev) {
        saveStoredCharacterArchive(merged);
      }
      return merged;
    });

    if (isEnding && state.endingId) {
      const endingId = state.endingId;
      setUnlockedEndings((prev) => {
        if (prev.includes(endingId)) return prev;
        const next = [...prev, endingId];
        saveStoredEndings(next);
        return next;
      });
      setGlobalMeta((prev) => {
        const nextMeta = mergeRunIntoGlobalMetaV27(prev, ensureV27State(state), {
          unlockedEndingCode: ENDING_CARD_META[endingId].serial,
        });
        saveStoredGlobalMetaV27(nextMeta);
        return nextMeta;
      });
      const sig = `${endingId}_${state.careerEndingId ?? ''}_${state.endingPartnerId ?? 'none'}_${state.branchIndex ?? 1}`;
      if (lastArchivedSigRef.current !== sig) {
        lastArchivedSigRef.current = sig;
        setCompletedTimelines((prev) => {
          const built = buildCompletedTimeline(state, prev.length);
          if (!built) return prev;
          const exactSame = prev.some(
            (t) =>
              t.endingId === built.endingId &&
              t.careerEndingId === built.careerEndingId &&
              t.partnerId === built.partnerId &&
              t.heroineSummary.map((h) => h.outcome).join(',') ===
                built.heroineSummary.map((h) => h.outcome).join(','),
          );
          if (exactSame) return prev;
          const next = [...prev, built].slice(-8);
          saveCompletedTimelines(next);
          return next;
        });
      }
    }
  }, [state]);

  const topBondedHeroine = useMemo(() => {
    const list = CHARACTER_REGISTRY.filter(
      (c) =>
        state.characters[c.id]?.unlocked &&
        !state.characters[c.id]?.alienated &&
        state.characters[c.id]?.windowStatus !== 'missed',
    );
    if (list.length === 0) return null;
    return list
      .slice()
      .sort((a, b) => (state.characters[b.id]?.affinity ?? 0) - (state.characters[a.id]?.affinity ?? 0))[0];
  }, [state.characters]);

  const handleSelectMotionMode = useCallback((next: MotionMode) => {
    setMotionMode(next);
    saveMotionMode(next);
  }, []);

  const handleCycleMotionMode = useCallback(() => {
    setMotionMode((prev) => {
      const next = nextMotionMode(prev);
      saveMotionMode(next);
      return next;
    });
  }, []);

  const toggleDocLargeFont = useCallback(() => {
    setDocLargeFont((prev) => {
      const next = !prev;
      saveDocLargeFont(next);
      return next;
    });
  }, []);

  const openSettings = useCallback(() => {
    ensureBgmPlay();
    setConfirmRestart(false);
    setActiveModal('settings');
  }, [ensureBgmPlay]);

  const closeModal = useCallback(() => {
    setActiveModal('none');
  }, []);

  const handleStartFresh = useCallback(() => {
    ensureBgmPlay();
    setPreservedChallengeNote(null);
    setInspectedHearingDocId(null);
    setState((prev) => createInitialSagaState(sanitizeSafePlayerName(prev.playerName)));
    setViewMode('play');
    setActiveModal('none');
  }, [ensureBgmPlay]);

  const handleOpenArchives = useCallback(() => {
    ensureBgmPlay();
    const list = getCachedSavedArchives();
    setSavedArchives(list);
    setExpandedArchiveRunId(list[0]?.runId ?? null);
    setActiveModal('archives');
  }, [ensureBgmPlay]);

  const handleToggleArchiveExpand = useCallback((runId: string) => {
    setExpandedArchiveRunId((prev) => (prev === runId ? null : runId));
  }, []);

  const handleResumeArchiveSlot = useCallback(
    (slot: SavedArchiveSlot) => {
      ensureBgmPlay();
      const restored = restoreArchiveLatest(slot);
      if (!restored) {
        Taro.showToast({ title: '该存档已损坏，请选择其他时刻', icon: 'none' });
        return;
      }
      const bg =
        resolveSceneByKey(slot.latestSceneKey) ??
        (restored.activeScene
          ? resolveSceneImage(
              restored.activeScene.location,
              restored.activeScene.speakerId,
              restored.activeScene.sceneKey,
            )
          : GAME_ASSETS.scenes.campusDusk);
      setLastSceneBg(bg);
      setPreservedChallengeNote(null);
      setInspectedHearingDocId(null);
      setState(restored);
      setViewMode('play');
      setActiveModal('none');
    },
    [ensureBgmPlay],
  );

  const handleRollbackSnapshot = useCallback(
    (snap: TreeNodeSnapshot, sourceSnapshots?: TreeNodeSnapshot[]) => {
      ensureBgmPlay();
      const { nextState: restored, preservedChallengeSummary } = rollbackToSnapshot(
        stateRef.current,
        snap,
        sourceSnapshots,
      );
      const kind = snap.kind ?? 'semester';
      const beatsLen = restored.activeScene?.beats?.length ?? 0;

      if (kind === 'choice' && restored.activeScene) {
        skipToChoiceRef.current = {
          beatsLen,
          summary: preservedChallengeSummary ?? '已保留当时现场结果',
        };
        setBeatIndex(beatsLen);
        setChallengeCleared(true);
        setPreservedChallengeNote(preservedChallengeSummary ?? '已保留当时现场结果');
      } else {
        skipToChoiceRef.current = null;
        setBeatIndex(0);
        setChallengeCleared(false);
        setPreservedChallengeNote(null);
      }

      setActiveInspect(null);
      setInspectedHearingDocId(null);

      if (restored.activeScene) {
        setLastSceneBg(
          resolveSceneImage(
            restored.activeScene.location,
            restored.activeScene.speakerId,
            restored.activeScene.sceneKey,
          ),
        );
      } else {
        setLastSceneBg(resolveSceneByKey(snap.sceneKey) ?? GAME_ASSETS.scenes.campusDusk);
      }

      setGlobalMeta((prev) => { const m = mergeRunIntoGlobalMetaV27(prev, ensureV27State(stateRef.current), { usedRollback: true }); saveStoredGlobalMetaV27(m); return m; });
      setState(restored);
      setViewMode('play');
      setActiveModal('none');
      Taro.showToast({ title: `已回到 ${snap.semesterLabel} · ${snap.highlight.slice(0, 14)}`, icon: 'none' });
    },
    [ensureBgmPlay],
  );

  const handleRollback = useCallback(
    (semester: number, kind: SnapshotNodeKind) => {
      ensureBgmPlay();
      const { nextState: restored, preservedChallengeSummary } = rollbackToNode(stateRef.current, semester, kind);
      const beatsLen = restored.activeScene?.beats?.length ?? 0;

      if (kind === 'choice' && restored.activeScene) {
        skipToChoiceRef.current = { beatsLen, summary: preservedChallengeSummary ?? '已保留当时现场结果' };
        setBeatIndex(beatsLen);
        setChallengeCleared(true);
        setPreservedChallengeNote(preservedChallengeSummary ?? '已保留当时现场结果');
      } else {
        skipToChoiceRef.current = null;
        setBeatIndex(0);
        setChallengeCleared(false);
        setPreservedChallengeNote(null);
      }

      setActiveInspect(null);
      setInspectedHearingDocId(null);
      setLastSceneBg(
        restored.activeScene
          ? resolveSceneImage(restored.activeScene.location, restored.activeScene.speakerId, restored.activeScene.sceneKey)
          : GAME_ASSETS.scenes.campusDusk,
      );
      setGlobalMeta((prev) => { const m = mergeRunIntoGlobalMetaV27(prev, ensureV27State(stateRef.current), { usedRollback: true }); saveStoredGlobalMetaV27(m); return m; });
      setState(restored);
      setViewMode('play');
      setActiveModal('none');
      Taro.showToast({
        title:
          kind === 'choice'
            ? `已直达 ${SEMESTER_LABELS[semester]} 抉择（保留现场结果）`
            : kind === 'milestone'
              ? `已回到 ${SEMESTER_LABELS[semester]} 现场重玩`
              : `已回溯至 ${SEMESTER_LABELS[semester]} 起点`,
        icon: 'none',
      });
    },
    [ensureBgmPlay],
  );

  const handleRollbackHearing = useCallback(
    (target: 'desk' | 'fork' | 'panel') => {
      ensureBgmPlay();
      setState((prev) => rollbackHearingSlice(prev, target));
      setViewMode('play');
      setActiveModal('none');
      Taro.showToast({
        title:
          target === 'desk'
            ? '已回到书桌取证现场'
            : target === 'fork'
              ? '已回到雨夜抉择路口'
              : '已回到听证举证现场',
        icon: 'none',
      });
    },
    [ensureBgmPlay],
  );

  const openHeroineHangout = useCallback(
    (charId: CharacterId) => {
      ensureBgmPlay();
      setHangoutCharId(charId);
      setActiveModal('hangout');
    },
    [ensureBgmPlay],
  );

  const handleOpenRelations = useCallback((charId: CharacterId) => {
    setGalleryCharId(charId);
    setActiveModal('relations');
  }, []);

  const handleEnterLocation = useCallback(
    (locId: string) => {
      ensureBgmPlay();
      const next = openLocationInHub(stateRef.current, locId);
      const bg = resolveSceneImage(
        next.activeScene?.location,
        next.activeScene?.speakerId,
        next.activeScene?.sceneKey,
      );
      setLastSceneBg(bg);
      setState(next);
    },
    [ensureBgmPlay],
  );

  const handleDeleteArchive = useCallback((runId: string) => {
    const res = deleteSavedArchiveCached(runId);
    setSavedArchives(res.nextArchives);
    setSavedRun(res.nextLatestRun);
    if (expandedArchiveRunId === runId) setExpandedArchiveRunId(null);
    Taro.showToast({ title: '已删除该存档', icon: 'none' });
  }, [expandedArchiveRunId]);

  const handleOpenEvidenceBoard = useCallback(() => { ensureBgmPlay(); setActiveModal('evidence'); }, [ensureBgmPlay]);

  const handlePerformPhaseD = useCallback((actionId: string) => {
    ensureBgmPlay();
    const res = performPhaseDAction(stateRef.current, actionId);
    setState(res.nextState);
    Taro.showToast({ title: res.message.slice(0, 22), icon: 'none' });
  }, [ensureBgmPlay]);

  const handleFinishPhaseD = useCallback(() => {
    ensureBgmPlay();
    const res = finishPhaseDAndAdvanceSemester(stateRef.current);
    setState(res.nextState);
    if (res.semesterAlert) Taro.showToast({ title: res.semesterAlert.slice(0, 24), icon: 'none' });
  }, [ensureBgmPlay]);

  const handlePerformPhaseBEvidence = useCallback((l2Id: string) => {
    ensureBgmPlay();
    const res = performPhaseBEvidenceAction(stateRef.current, l2Id);
    setState(res.nextState);
    Taro.showToast({ title: res.message.slice(0, 24), icon: 'none' });
  }, [ensureBgmPlay]);

  const handleStepSchedule48 = useCallback((taskId: Schedule48TaskId) => {
    ensureBgmPlay();
    const res = stepEp4Scheduler48(stateRef.current, taskId);
    if (!res.ok && res.error) { Taro.showToast({ title: res.error.slice(0, 22), icon: 'none' }); return; }
    setState(res.nextState);
  }, [ensureBgmPlay]);

  const handleCompleteSchedule48 = useCallback(() => {
    ensureBgmPlay();
    setState(completeEp4Scheduler48(stateRef.current).nextState);
    Taro.showToast({ title: '四十八小时已收官，进入善后窗口', icon: 'none' });
  }, [ensureBgmPlay]);

  const handleSubmitS7Hearing = useCallback(
    (ids: string[], risk: Ep7RiskChoice, roundAnswers?: { r2ChoiceId: string; r3ChoiceId: string; r4ChoiceId: string }) => {
      ensureBgmPlay();
      const res = submitS7JointHearingAction(stateRef.current, ids, risk, undefined, roundAnswers);
      setState(res.nextState);
      Taro.showToast({ title: res.reason.slice(0, 24), icon: 'none' });
    },
    [ensureBgmPlay],
  );

  const handleStartFromSetup = useCallback(() => {
    ensureBgmPlay();
    const cur = stateRef.current;
    const cleanName = sanitizeSafePlayerName(cur.playerName);
    const next = startUniversityWithOpening(cur, cleanName, selectedOpeningId);
    const chosenOpen = DAY1_OPENING_CHOICES.find((c) => c.id === selectedOpeningId);
    const openBg = resolveSceneByKey(chosenOpen?.sceneKey) ?? GAME_ASSETS.scenes.dormNight;
    setLastSceneBg(openBg);
    setState(next);
  }, [ensureBgmPlay, selectedOpeningId]);

  const handleCopyEnding = useCallback(() => {
    const cur = stateRef.current;
    if (!cur.endingId) return;
    const def = ENDINGS_MAP[cur.endingId];
    const careerDef = CAREER_ENDINGS_MAP[cur.careerEndingId ?? resolveCareerEnding(cur)];
    const partnerName = cur.endingPartnerId ? getCharacterDef(cur.endingPartnerId).name : '独行/满堂知己';
    const text = `【大学模拟器 · 华清毕业典藏海报 ${ENDING_CARD_META[cur.endingId].serial}】${cur.playerName} 达成「${def.title}」｜毕业去向：${careerDef.title}｜身旁归宿：${partnerName}。${def.quote}`;
    Taro.setClipboardData({ data: text }).catch(() => {});
  }, []);

  const handlePreviewCollectorPoster = useCallback(
    (endingId: EndingId, galleryIds?: EndingId[]) => {
      ensureBgmPlay();
      const currentUrl = getEndingPosterUrl(endingId);
      const urls =
        galleryIds && galleryIds.length > 0
          ? galleryIds.map((id) => getEndingPosterUrl(id))
          : [currentUrl];
      previewCollectorPoster(currentUrl, urls);
    },
    [ensureBgmPlay],
  );

  const handlePreviewCharacterPoster = useCallback(
    (charId: CharacterId, unlockedIds?: CharacterId[]) => {
      ensureBgmPlay();
      const currentUrl = getCharacterPosterUrl(charId);
      const urls =
        unlockedIds && unlockedIds.length > 0
          ? unlockedIds.map((id) => getCharacterPosterUrl(id))
          : [currentUrl];
      previewCollectorPoster(currentUrl, urls);
    },
    [ensureBgmPlay],
  );

  const savingPosterRef = useRef(false);
  const handleSavePosterUrl = useCallback(
    async (posterUrl: string) => {
      if (savingPosterRef.current) return;
      ensureBgmPlay();
      savingPosterRef.current = true;
      setSavingPoster(true);
      Taro.showLoading({ title: '正在保存到相册…' }).catch(() => {});
      try {
        const res = await saveCollectorPosterToAlbum(posterUrl);
        Taro.hideLoading();
        if (res.ok) {
          Taro.showToast({ title: res.message, icon: 'success' });
        } else if (res.needSetting) {
          Taro.showModal({
            title: '需要相册写入权限',
            content: res.message,
            confirmText: '去开启',
            cancelText: '稍后再说',
            success: (m) => {
              if (m.confirm) {
                Taro.openSetting().catch(() => {});
              }
            },
          });
        } else if (!res.cancelled) {
          Taro.showToast({ title: res.message, icon: 'none' });
        }
      } finally {
        Taro.hideLoading();
        savingPosterRef.current = false;
        setSavingPoster(false);
      }
    },
    [ensureBgmPlay],
  );

  const handleSaveCollectorPoster = useCallback(
    (endingId: EndingId) => {
      void handleSavePosterUrl(getEndingPosterUrl(endingId));
    },
    [handleSavePosterUrl],
  );

  const handleSaveCharacterPoster = useCallback(
    (charId: CharacterId) => {
      void handleSavePosterUrl(getCharacterPosterUrl(charId));
    },
    [handleSavePosterUrl],
  );

  const handleReturnTitle = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase !== 'setup') {
      schedulePersistRun(cur, true);
      const nextArchives = upsertSavedArchiveCached(cur, true);
      setSavedRun(cur);
      setSavedArchives(nextArchives);
    }
    flushPendingPersistence();
    setActiveModal('none');
    setViewMode('title');
    Taro.showToast({ title: '已保存当前进度并返回主页', icon: 'none' });
  }, []);

  const handleSetupChangeName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, playerName: sanitizeSafePlayerName(name) }));
  }, []);

  const handleSetupReroll = useCallback(() => {
    setState((prev) => rerollSetupState(prev));
  }, []);

  const handleSetupReturnTitle = useCallback(() => {
    setViewMode('title');
  }, []);

  const handleOpenGuide = useCallback(() => setActiveModal('guide'), []);
  const handleOpenEndings = useCallback(() => setActiveModal('endings'), []);
  const handleOpenTree = useCallback(() => setActiveModal('tree'), []);
  const handleOpenStats = useCallback(() => setActiveModal('stats'), []);
  const handleOpenEncounters = useCallback(() => setActiveModal('encounters'), []);
  const handleOpenPhone = useCallback(() => setActiveModal('phone'), []);
  const handleOpenBacklog = useCallback(() => setActiveModal('backlog'), []);
  const handleCloseInspect = useCallback(() => setActiveInspect(null), []);
  const handleContinueFeedback = useCallback(() => {
    setState((prev) => continueFromFeedback(prev));
  }, []);
  const handleConfirmRestart = useCallback(() => {
    setConfirmRestart(false);
    handleStartFresh();
  }, [handleStartFresh]);
  const handleJumpBacklogBeat = useCallback((idx: number) => {
    setBeatIndex(idx);
    setActiveModal('none');
  }, []);

  // ==================== 单一根级常驻背景舞台 + 唯一根级 CustomNavSpace ====================
  let stageBgUrl = lastSceneBg;
  let stageLockCamera = false;
  let stageOnClick: () => void = ensureBgmPlay;
  let stageBackdrop: ReactNode = null;
  let stageForeground: ReactNode = null;
  let stageSubModal: ReactNode = null;

  if (viewMode === 'title') {
    stageBgUrl = GAME_ASSETS.scenes.posterCover;
    stageBackdrop = (
      <>
        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,11,22,0.56) 0%, rgba(8,11,22,0.08) 30%, rgba(8,11,22,0.18) 54%, rgba(7,10,19,0.86) 80%, rgba(6,8,16,0.97) 100%)',
          }}
        />
        <SceneAtmosphere sceneKey="posterCover" motionMode={motionMode} paused={stageAnimPaused} />
      </>
    );
    stageForeground = (
      <TitleScreen
        savedArchives={savedArchives}
        savedRun={savedRun}
        globalCharArchive={globalCharArchive}
        onStartFresh={handleStartFresh}
        onOpenArchives={handleOpenArchives}
        onOpenGuide={handleOpenGuide}
        onOpenSettings={openSettings}
        onOpenRelations={handleOpenRelations}
        onOpenEndings={handleOpenEndings}
      />
    );
  } else if (state.phase === 'setup') {
    const selectedOpen =
      DAY1_OPENING_CHOICES.find((c) => c.id === selectedOpeningId) ?? DAY1_OPENING_CHOICES[0];
    const openBg = resolveSceneByKey(selectedOpen.sceneKey) ?? GAME_ASSETS.scenes.dormNight;
    const openSprite =
      selectedOpen.id === 'open_solo'
        ? getHeroineSpriteUrl('zhou', 'happy')
        : selectedOpen.speakerId === 'mc'
          ? getHeroineSpriteUrl('mc', 'happy')
          : getHeroineSpriteUrl(selectedOpen.speakerId, 'normal');

    stageBgUrl = openBg;
    stageBackdrop = (
      <>
        <LiveStageSprite
          key={`setup_sprite_${selectedOpen.id}`}
          src={openSprite}
          mood="normal"
          motionMode={motionMode}
          paused={stageAnimPaused}
          positionClass="right-[-24px] bottom-[26vh] h-[64vh] w-[72vw]"
        />
        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,13,26,0.52) 0%, rgba(9,13,26,0.06) 34%, rgba(9,13,26,0.88) 66%, rgba(8,11,22,0.97) 100%)',
          }}
        />
        <SceneAtmosphere
          sceneKey={selectedOpen.sceneKey}
          motionMode={motionMode}
          paused={stageAnimPaused}
        />
      </>
    );
    stageForeground = (
      <SetupScreen
        state={state}
        selectedOpeningId={selectedOpeningId}
        onSelectOpening={setSelectedOpeningId}
        onChangeName={handleSetupChangeName}
        onReroll={handleSetupReroll}
        onStartFromSetup={handleStartFromSetup}
        onReturnTitle={handleSetupReturnTitle}
        onOpenSettings={openSettings}
      />
    );
  } else if (state.phase === 'scene' && state.activeScene) {
    const scene = state.activeScene;
    const isHearingScene = scene.id.startsWith('hearing_');
    const isMilestone = scene.id.startsWith('ms_') || isHearingScene || scene.id === 'prologue_day1';
    const beats = scene.beats ?? [];
    const inBeatMode = beats.length > 0 && beatIndex < beats.length;
    const curBeat = inBeatMode ? beats[beatIndex] : beats.length > 0 ? beats[beats.length - 1] : null;
    const activeSceneKey = curBeat?.sceneKey ?? scene.sceneKey;
    const displayLocation = (inBeatMode ? curBeat?.location : undefined) || scene.location;
    const hotspots = getHotspotsForScene(scene.id, state.semester, activeSceneKey);

    const inspectBgUrl = activeInspect
      ? (activeInspect.hotspot.inspectCgKey ? getCgByKey(activeInspect.hotspot.inspectCgKey) : null) ||
        resolveSceneByKey(activeInspect.hotspot.inspectSceneKey)
      : null;

    const inChallengeMode = !inBeatMode && Boolean(scene.challenge) && !challengeCleared;
    const challengeVisualUrl = inChallengeMode
      ? scene.challenge?.id === 'ch_ep1_ppt'
        ? getCgByKey('ep1LectureScreen')
        : scene.challenge?.id === 'ch_ep3_stage'
          ? getCgByKey('ep3MixerRedlight')
          : scene.challenge?.id === 'ch_ep4_crisis'
            ? getCgByKey('ep4DualNight')
            : scene.challenge?.id === 'ch_ep5_logs'
              ? getCgByKey('ms5WangPressure')
              : null
      : null;

    const activeCgUrl =
      (activeInspect?.hotspot.inspectCgKey ? getCgByKey(activeInspect.hotspot.inspectCgKey) : null) ||
      challengeVisualUrl ||
      (inBeatMode && curBeat?.cgKey ? getCgByKey(curBeat.cgKey) : null) ||
      (!inBeatMode && scene.cgKey ? getCgByKey(scene.cgKey) : null);

    const activeSpeakerId = activeInspect?.hotspot.speakerId ?? curBeat?.speakerId ?? scene.speakerId;
    const activeMood: SpriteMood = activeInspect?.hotspot.mood ?? curBeat?.mood ?? scene.mood ?? 'normal';
    const bgUrl = activeCgUrl || inspectBgUrl || resolveSceneImage(displayLocation, activeSpeakerId, activeSceneKey);
    const visualSpeakerId =
      isBoysDormScene(activeSceneKey, bgUrl) && activeSpeakerId !== 'zhou'
        ? 'mc'
        : activeSpeakerId;
    const speakerDef =
      activeSpeakerId && activeSpeakerId !== 'mc' && activeSpeakerId !== 'zhou'
        ? getCharacterDef(activeSpeakerId)
        : null;
    const spriteUrl = getHeroineSpriteUrl(visualSpeakerId ?? 'mc', activeMood);
    const isPetite = visualSpeakerId === 'lin';
    const isHearingCompareStage =
      scene.id === 'hearing_s5_su_response' && ensureHearingState(state).responseStage === 'compare';
    const isDeskExploration = scene.id === 'hearing_s1_desk';

    const rawSpeakerName = activeInspect
      ? activeInspect.hotspot.inspectTitle
      : curBeat
        ? curBeat.speakerName
        : activeSpeakerId === 'zhou'
          ? '周子昂'
          : speakerDef
            ? speakerDef.name
            : state.playerName;
    const isNarrator = !activeInspect && inBeatMode && isNarratorLabel(rawSpeakerName);
    const displaySpeakerName = cleanSpeakerLabel(rawSpeakerName);
    const isNonCastSpeaker = isNonCastSpeakerName(rawSpeakerName) || isNonCastSpeakerName(displaySpeakerName);
    const showSprite =
      !activeInspect &&
      !inChallengeMode &&
      !isHearingCompareStage &&
      !activeCgUrl &&
      !isDeskExploration &&
      !isNarrator &&
      !isNonCastSpeaker &&
      !(inBeatMode && curBeat?.hideSprite);

    const atmosphereKey =
      activeInspect?.hotspot.inspectCgKey ??
      activeInspect?.hotspot.inspectSceneKey ??
      curBeat?.cgKey ??
      scene.cgKey ??
      activeSceneKey;
    const showBorderlessCinema = !activeInspect && inBeatMode && Boolean(curBeat);

    stageBgUrl = bgUrl;
    // 书桌举证/带坐标热点探索时锁定镜头，保证锚点精准贴合物件；其余剧情/CG 全程享电影缓推
    stageLockCamera = isDeskExploration || (!activeInspect && hotspots.length > 0);
    stageOnClick = () => {
      ensureBgmPlay();
      if (activeModal !== 'none' || inspectedHearingDocId) return;
      if (activeInspect) {
        setActiveInspect(null);
        return;
      }
      stageTapHandlerRef.current?.();
    };
    stageBackdrop = (
      <>
        {showSprite ? (
          <LiveStageSprite
            key={`scene_sprite_${visualSpeakerId ?? 'mc'}`}
            src={spriteUrl}
            mood={activeMood}
            motionMode={motionMode}
            paused={stageAnimPaused}
            positionClass={`inset-x-0 flex justify-center ${
              isPetite ? 'bottom-[-8vh] h-[74vh]' : 'bottom-[-12vh] h-[84vh]'
            }`}
          />
        ) : null}

        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background: showBorderlessCinema
              ? 'linear-gradient(180deg, rgba(6,9,18,0.44) 0%, rgba(6,9,18,0) 22%, rgba(6,9,18,0) 54%, rgba(6,9,18,0.7) 76%, rgba(5,8,16,0.96) 100%)'
              : isDeskExploration
                ? 'linear-gradient(180deg, rgba(6,9,18,0.46) 0%, rgba(6,9,18,0.02) 48%, rgba(6,9,18,0.88) 100%)'
                : 'linear-gradient(180deg, rgba(6,9,18,0.48) 0%, rgba(6,9,18,0.02) 38%, rgba(6,9,18,0.82) 74%, rgba(5,8,16,0.96) 100%)',
          }}
        />

        <SceneAtmosphere
          sceneKey={atmosphereKey}
          motionMode={motionMode}
          paused={stageAnimPaused}
        />

        {isDeskExploration && !inspectedHearingDocId ? (
          <HearingDeskHotspotOverlay
            state={state}
            reducedMotion={isStaticMotion || stageAnimPaused}
            onInspectDoc={(docId) => {
              ensureBgmPlay();
              setInspectedHearingDocId(docId);
            }}
          />
        ) : null}

        {!activeInspect && hotspots.length > 0 ? (
          <View className="absolute inset-0 z-20 pointer-events-none">
            {hotspots.map((hs) => {
              const inspected = state.flags.includes(`hs_${hs.id}`);
              return (
                <View
                  key={hs.id}
                  style={{ left: `${hs.xPercent}%`, top: `${hs.yPercent}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-1 ${
                    inspected
                      ? 'border-emerald-300/75 bg-[#0b2a22]/82'
                      : `${isStaticMotion || stageAnimPaused ? '' : 'vn-hotspot-pulse '}border-amber-300/90 bg-[#0d1426]/86`
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    ensureBgmPlay();
                    const res = inspectSceneHotspot(state, hs.id, hs.bonusEffects);
                    setState(res.nextState);
                    setActiveInspect({ hotspot: hs, hints: res.hints });
                  }}
                >
                  <Text className={`whitespace-nowrap text-xs font-bold ${inspected ? 'text-emerald-200' : 'text-amber-100'}`}>
                    {inspected ? `✓ ${hs.label}` : hs.label}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </>
    );

    stageForeground = (
      <SceneStageForeground
        state={state}
        scene={scene}
        displayLocation={displayLocation}
        beats={beats}
        beatIndex={beatIndex}
        inBeatMode={inBeatMode}
        curBeat={curBeat}
        hasHotspots={hotspots.length > 0}
        isHearingScene={isHearingScene}
        isMilestone={isMilestone}
        challengeCleared={challengeCleared}
        preservedChallengeNote={preservedChallengeNote}
        activeInspect={activeInspect}
        motionMode={motionMode}
        stageAnimPaused={stageAnimPaused}
        stageTapHandlerRef={stageTapHandlerRef}
        onEnsureBgm={ensureBgmPlay}
        onSetState={setState}
        onSetBeatIndex={setBeatIndex}
        onSetChallengeCleared={setChallengeCleared}
        onCloseInspect={handleCloseInspect}
        onInspectHearingDoc={setInspectedHearingDocId}
        onOpenBacklog={handleOpenBacklog}
        onOpenTree={handleOpenTree}
        onOpenSettings={openSettings}
        onRollbackHearing={handleRollbackHearing}
        onStartFresh={handleStartFresh}
      />
    );
    stageSubModal = inspectedHearingDocId ? (
      <HearingDocZoomModal
        docId={inspectedHearingDocId}
        largeFont={docLargeFont}
        onToggleLargeFont={toggleDocLargeFont}
        isAlreadyVerified={ensureHearingState(state).verifiedEvidence.includes(inspectedHearingDocId)}
        canVerifyOnClose={scene.id === 'hearing_s1_desk'}
        onConfirm={(docId) => {
          const res = verifyHearingDeskEvidence(state, docId);
          setState(res.nextState);
          setInspectedHearingDocId(null);
        }}
        onClose={() => setInspectedHearingDocId(null)}
      />
    ) : null;
  } else if (state.phase === 'feedback' && state.activeFeedback) {
    const fb = state.activeFeedback;
    const windowSavedHint = fb.hints.find((h) => h.category === 'window' && h.dir === 'up2');
    const explicitCg = fb.cgKey ? getCgByKey(fb.cgKey) : null;
    const eventCgUrl =
      explicitCg ||
      (windowSavedHint && fb.speakerId && fb.speakerId !== 'mc' && fb.speakerId !== 'zhou'
        ? getHeroineEventCgUrl(fb.speakerId)
        : null);
    const bgUrl =
      eventCgUrl ||
      resolveSceneImage(fb.location || state.activeScene?.location, fb.speakerId, fb.sceneKey) ||
      lastSceneBg;
    const speakerDef =
      fb.speakerId && fb.speakerId !== 'mc' && fb.speakerId !== 'zhou'
        ? getCharacterDef(fb.speakerId)
        : null;
    const isHappyReaction =
      fb.mood === 'happy' ||
      fb.hints.some(
        (h) =>
          (h.category === 'affinity' || h.category === 'trust' || h.category === 'keepsake') &&
          (h.dir === 'up' || h.dir === 'up2'),
      );
    const spriteMood: SpriteMood = fb.mood ?? (isHappyReaction ? 'happy' : 'normal');
    const visualFeedbackSpeaker =
      isBoysDormScene(fb.sceneKey, bgUrl) && fb.speakerId !== 'zhou'
        ? 'mc'
        : fb.speakerId ?? 'mc';
    const spriteUrl = getHeroineSpriteUrl(visualFeedbackSpeaker, spriteMood);
    const isPetite = visualFeedbackSpeaker === 'lin';

    stageBgUrl = bgUrl;
    stageOnClick = () => {
      ensureBgmPlay();
      if (activeModal !== 'none') return;
      stageTapHandlerRef.current?.();
    };
    stageBackdrop = (
      <>
        {!eventCgUrl ? (
          <LiveStageSprite
            key={`fb_sprite_${visualFeedbackSpeaker}`}
            src={spriteUrl}
            mood={spriteMood}
            motionMode={motionMode}
            paused={stageAnimPaused}
            positionClass={`inset-x-0 flex justify-center ${
              isPetite ? 'bottom-[-8vh] h-[74vh]' : 'bottom-[-12vh] h-[84vh]'
            }`}
          />
        ) : null}

        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,9,18,0.44) 0%, rgba(6,9,18,0) 24%, rgba(6,9,18,0) 52%, rgba(6,9,18,0.72) 76%, rgba(5,8,16,0.96) 100%)',
          }}
        />

        <SceneAtmosphere
          sceneKey={fb.cgKey ?? fb.sceneKey}
          motionMode={motionMode}
          paused={stageAnimPaused}
        />

        {isHappyReaction && speakerDef && !eventCgUrl ? (
          <View className="vn-heart-burst pointer-events-none absolute right-[15%] top-[24vh] z-20 rounded-full border border-rose-300/70 bg-rose-500/35 px-3 py-1">
            <Text className="text-xs font-bold text-rose-100">♥ 关系升温</Text>
          </View>
        ) : null}
      </>
    );
    stageForeground = (
      <FeedbackStageForeground
        fb={fb}
        motionMode={motionMode}
        stageTapHandlerRef={stageTapHandlerRef}
        onEnsureBgm={ensureBgmPlay}
        onOpenSettings={openSettings}
        onContinue={handleContinueFeedback}
      />
    );
  } else if (state.phase === 'ending' && state.endingId) {
    const endDef = ENDINGS_MAP[state.endingId];
    const isEx = endDef.tier === 'EX';
    stageBgUrl = getEndingPosterUrl(state.endingId);
    stageBackdrop = (
      <>
        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,12,24,0.68) 0%, rgba(9,12,24,0.52) 28%, rgba(8,11,20,0.96) 100%)',
          }}
        />
        <SceneAtmosphere
          sceneKey={isEx ? 'friendsEx' : endDef.cgKey ?? endDef.sceneKey}
          motionMode={motionMode}
          paused={stageAnimPaused}
        />
      </>
    );
    stageForeground = (
      <EndingScreen
        state={state}
        completedTimelines={completedTimelines}
        savingPoster={savingPoster}
        onOpenSettings={openSettings}
        onOpenTree={handleOpenTree}
        onStartFresh={handleStartFresh}
        onRollback={handleRollback}
        onPreviewPoster={handlePreviewCollectorPoster}
        onSavePoster={handleSaveCollectorPoster}
        onCopyEnding={handleCopyEnding}
      />
    );
  } else if (state.v27?.schedule48?.active && !state.v27.schedule48.completed) {
    stageBgUrl = getCgByKey('ep4DualNight') || GAME_ASSETS.scenes.ventureBackstage;
    stageBackdrop = (
      <View
        className="pointer-events-none absolute inset-0 z-[8]"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,22,0.58) 0%, rgba(8,11,22,0.72) 55%, rgba(6,8,16,0.96) 100%)',
        }}
      />
    );
    stageForeground = (
      <Scheduler48hPanel
        state={state}
        onStepTask={handleStepSchedule48}
        onComplete={handleCompleteSchedule48}
      />
    );
  } else if (state.phase === 'hub' && state.v27?.phase === 'D') {
    stageBgUrl = lastSceneBg;
    stageBackdrop = (
      <View
        className="pointer-events-none absolute inset-0 z-[8]"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,11,22,0.52) 0%, rgba(8,11,22,0.68) 55%, rgba(6,8,16,0.96) 100%)',
        }}
      />
    );
    stageForeground = (
      <PhaseDAftermathScreen
        state={state}
        onPerformAction={handlePerformPhaseD}
        onOpenEvidenceBoard={handleOpenEvidenceBoard}
        onFinishSemester={handleFinishPhaseD}
      />
    );
  } else {
    const isDormHubBg = isBoysDormScene(undefined, lastSceneBg);
    const hubSpriteCharId = isDormHubBg ? 'zhou' : topBondedHeroine?.id ?? 'mc';
    const hubSpriteUrl = getHeroineSpriteUrl(
      hubSpriteCharId,
      hubSpriteCharId === 'mc' || hubSpriteCharId === 'zhou' ? 'happy' : 'normal',
    );
    const hubIsPetite = hubSpriteCharId === 'lin';

    stageBgUrl = lastSceneBg;
    stageBackdrop = (
      <>
        <LiveStageSprite
          key={`hub_sprite_${hubSpriteCharId}`}
          src={hubSpriteUrl}
          mood="normal"
          motionMode={motionMode}
          paused={stageAnimPaused}
          positionClass={`right-[-20px] flex justify-end ${
            hubIsPetite ? 'bottom-[14vh] h-[64vh] w-[68vw]' : 'bottom-[10vh] h-[72vh] w-[72vw]'
          }`}
        />
        <View
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,11,22,0.46) 0%, rgba(8,11,22,0.02) 28%, rgba(8,11,22,0.28) 58%, rgba(7,10,19,0.92) 84%, rgba(6,8,16,0.98) 100%)',
          }}
        />
        <SceneAtmosphere motionMode={motionMode} paused={stageAnimPaused} />
      </>
    );
    stageForeground = (
      <HubScreen
        state={state}
        topBondedHeroineId={topBondedHeroine?.id}
        onEnterLocation={handleEnterLocation}
        onOpenStats={handleOpenStats}
        onOpenRelations={handleOpenRelations}
        onOpenTree={handleOpenTree}
        onOpenEndings={handleOpenEndings}
        onOpenSettings={openSettings}
        onOpenEncounters={handleOpenEncounters}
        onOpenPhone={handleOpenPhone}
        onOpenEvidenceBoard={handleOpenEvidenceBoard}
        onPerformPhaseBEvidence={handlePerformPhaseBEvidence}
      />
    );
  }

  const isHangoutActive = activeModal === 'hangout';
  const effectiveStageBgUrl = isHangoutActive
    ? resolveSceneImage(undefined, hangoutCharId)
    : stageBgUrl;

  const curTrackMeta = BGM_TRACK_META[activeBgmTrackId] ?? BGM_TRACK_META.campusDay;

  return (
    <View
      className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#070a14] text-white"
      onClick={stageOnClick}
    >
      <StableStageBg
        src={effectiveStageBgUrl}
        motionMode={motionMode}
        paused={isHangoutActive ? pageHidden : stageAnimPaused}
        lockCamera={isHangoutActive ? false : stageLockCamera}
      />
      {!isHangoutActive ? stageBackdrop : null}
      <View
        className={`pointer-events-none relative z-30 flex h-full w-full flex-col${
          isHangoutActive ? ' hidden' : ''
        }`}
      >
        <CustomNavSpace />
        <View className="min-h-0 flex-1 overflow-hidden">{stageForeground}</View>
      </View>

      {stageSubModal}

      {activeModal === 'guide' ? (
        <GuideModal
          motionMode={motionMode}
          onEnsureBgm={ensureBgmPlay}
          onOpenSettings={openSettings}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'archives' ? (
        <ArchivesModal
          savedArchives={savedArchives}
          expandedArchiveRunId={expandedArchiveRunId}
          onToggleExpand={handleToggleArchiveExpand}
          onResumeLatest={handleResumeArchiveSlot}
          onJumpCheckpoint={handleRollbackSnapshot}
          onDeleteArchive={handleDeleteArchive}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'evidence' ? (
        <V27EvidenceAndHearingModal
          state={state}
          globalMeta={globalMeta}
          onSubmitS7Hearing={handleSubmitS7Hearing}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'encounters' ? (
        <EncountersModal
          state={state}
          onSelectHeroine={openHeroineHangout}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'settings' ? (
        <SettingsModal
          viewMode={viewMode}
          bgmMuted={bgmMuted}
          bgmPlaying={bgmPlaying}
          bgmTrackTitle={curTrackMeta.title}
          bgmTrackMood={curTrackMeta.mood}
          motionMode={motionMode}
          savedArchiveCount={savedArchives.length}
          confirmRestart={confirmRestart}
          onToggleBgm={toggleBgm}
          onCycleMotionMode={handleCycleMotionMode}
          onSelectMotionMode={handleSelectMotionMode}
          onOpenGuide={handleOpenGuide}
          onOpenArchives={handleOpenArchives}
          onReturnTitle={handleReturnTitle}
          onSetConfirmRestart={setConfirmRestart}
          onConfirmRestart={handleConfirmRestart}
          onClose={closeModal}
        />
      ) : null}

      {isHangoutActive ? (
        <HangoutOverlay
          state={state}
          charId={hangoutCharId}
          motionMode={motionMode}
          paused={pageHidden}
          onEnsureBgm={ensureBgmPlay}
          onUpdateState={setState}
          onOpenSettings={openSettings}
          onOpenTree={handleOpenTree}
          onOpenRelations={handleOpenRelations}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'relations' ? (
        <CharacterCodexModal
          mode={viewMode === 'title' ? 'archive' : 'run'}
          state={state}
          globalArchive={globalCharArchive}
          selectedCharId={galleryCharId}
          savingPoster={savingPoster}
          onSelectChar={setGalleryCharId}
          onPreviewPoster={handlePreviewCharacterPoster}
          onSavePoster={handleSaveCharacterPoster}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'phone' ? (
        <PhoneModal state={state} onUpdateState={setState} onClose={closeModal} />
      ) : null}

      {activeModal === 'tree' ? (
        <TimeTreeModal
          state={state}
          completedTimelines={completedTimelines}
          onRollbackSnapshot={handleRollbackSnapshot}
          onRollbackNode={handleRollback}
          onRollbackHearing={handleRollbackHearing}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'stats' ? <StatsModal state={state} onClose={closeModal} /> : null}

      {activeModal === 'backlog' ? (
        <BacklogModal
          beats={state.activeScene?.beats ?? []}
          beatIndex={beatIndex}
          onJumpBeat={handleJumpBacklogBeat}
          onClose={closeModal}
        />
      ) : null}

      {activeModal === 'endings' ? (
        <EndingsGalleryModal
          unlockedEndings={unlockedEndings}
          completedTimelines={completedTimelines}
          currentEndingId={state.endingId}
          playerName={state.playerName}
          savingPoster={savingPoster}
          onPreviewPoster={handlePreviewCollectorPoster}
          onSavePoster={handleSaveCollectorPoster}
          onCopyEnding={handleCopyEnding}
          onClose={closeModal}
        />
      ) : null}

      {privacyVisible ? (
        <PrivacyAuthModal
          onDisagree={() => finishPrivacy({ event: 'disagree' })}
          onAgree={() => finishPrivacy({ event: 'agree', buttonId: 'privacy-agree' })}
        />
      ) : null}
    </View>
  );
}
