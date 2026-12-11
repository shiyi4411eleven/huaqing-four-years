import Taro, { type PlatformAudioContext } from '@/platform/runtime';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_ASSETS } from '@/game/assets';
import type { BgmTrackId } from '@/game/audio';

const TARGET_VOL = 0.52;
const SWITCH_DEBOUNCE_MS = 120;

function destroyAudioInstance(inst: PlatformAudioContext | null): void {
  if (!inst) return;
  const raw = inst as unknown as {
    offPlay?: () => void;
    offCanplay?: () => void;
    offPause?: () => void;
    offEnded?: () => void;
    offStop?: () => void;
    offError?: () => void;
  };
  try {
    raw.offPlay?.();
    raw.offCanplay?.();
    raw.offPause?.();
    raw.offEnded?.();
    raw.offStop?.();
    raw.offError?.();
  } catch {
    // ignore
  }
  try {
    inst.pause();
  } catch {
    // ignore
  }
  try {
    inst.stop();
  } catch {
    // ignore
  }
  try {
    inst.destroy();
  } catch {
    // ignore
  }
}

/**
 * 会话隔离式 5 首原声 BGM 控制器：
 * - 独立封装全部音频实例与淡出/淡入定时器，不污染主页面渲染树；
 * - 切后台自动静音挂起并暂停守护轮询，回前台无缝续播；
 * - 跨章节 120ms 防抖 + 180ms 快速淡出并行缓冲，杜绝快速切场滞后数秒或卡节拍。
 */
export function useBgmPlayer(desiredTrackId: BgmTrackId, pageHidden: boolean) {
  const [bgmMuted, setBgmMuted] = useState<boolean>(false);
  const [bgmPlaying, setBgmPlaying] = useState<boolean>(false);
  const [activeBgmTrackId, setActiveBgmTrackId] = useState<BgmTrackId>('campusDay');

  const audioRef = useRef<PlatformAudioContext | null>(null);
  const fadingOutAudioRef = useRef<PlatformAudioContext | null>(null);
  const bgmMutedRef = useRef<boolean>(false);
  const bgmPlayingRef = useRef<boolean>(false);
  const bgmLoadingRef = useRef<boolean>(false);
  const bgmSessionIdRef = useRef<number>(0);
  const bgmLoadedUrlRef = useRef<string>('');
  const bgmLastPlayTriggerRef = useRef<number>(0);
  const bgmErrorCountRef = useRef<number>(0);
  const activeBgmTrackRef = useRef<BgmTrackId>('campusDay');
  const pageHiddenRef = useRef<boolean>(pageHidden);
  pageHiddenRef.current = pageHidden;

  const bgmRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bgmSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bgmKickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bgmMountDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bgmFadeInTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bgmFadeOutTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearBgmFadeTimers = useCallback((destroyFadingOut = false) => {
    if (bgmFadeInTimerRef.current) {
      clearInterval(bgmFadeInTimerRef.current);
      bgmFadeInTimerRef.current = null;
    }
    if (bgmFadeOutTimerRef.current) {
      clearInterval(bgmFadeOutTimerRef.current);
      bgmFadeOutTimerRef.current = null;
    }
    if (bgmMountDelayRef.current) {
      clearTimeout(bgmMountDelayRef.current);
      bgmMountDelayRef.current = null;
    }
    if (destroyFadingOut && fadingOutAudioRef.current) {
      const stale = fadingOutAudioRef.current;
      fadingOutAudioRef.current = null;
      destroyAudioInstance(stale);
    }
  }, []);

  const clearBgmTimers = useCallback(() => {
    if (bgmRetryTimerRef.current) {
      clearTimeout(bgmRetryTimerRef.current);
      bgmRetryTimerRef.current = null;
    }
    if (bgmSwitchTimerRef.current) {
      clearTimeout(bgmSwitchTimerRef.current);
      bgmSwitchTimerRef.current = null;
    }
    if (bgmKickTimerRef.current) {
      clearTimeout(bgmKickTimerRef.current);
      bgmKickTimerRef.current = null;
    }
    clearBgmFadeTimers(true);
  }, [clearBgmFadeTimers]);

  const mountAndPlayBgm = useCallback(
    (trackOverride?: BgmTrackId, useFallbackUrl = false) => {
      const trackId = trackOverride ?? activeBgmTrackRef.current;
      activeBgmTrackRef.current = trackId;
      setActiveBgmTrackId((prev) => (prev === trackId ? prev : trackId));
      if (bgmMutedRef.current || pageHiddenRef.current) return;

      const targetUrl = useFallbackUrl
        ? GAME_ASSETS.bgmUrl
        : GAME_ASSETS.bgmTracks[trackId] || GAME_ASSETS.bgmUrl;

      if (
        audioRef.current &&
        bgmLoadedUrlRef.current === targetUrl &&
        (bgmPlayingRef.current || bgmLoadingRef.current)
      ) {
        return;
      }

      const sessionId = ++bgmSessionIdRef.current;
      if (bgmRetryTimerRef.current) {
        clearTimeout(bgmRetryTimerRef.current);
        bgmRetryTimerRef.current = null;
      }
      if (bgmKickTimerRef.current) {
        clearTimeout(bgmKickTimerRef.current);
        bgmKickTimerRef.current = null;
      }
      clearBgmFadeTimers(true);

      const prevAudio = audioRef.current;
      const prevWasPlaying = Boolean(prevAudio && bgmPlayingRef.current);
      audioRef.current = null;
      bgmPlayingRef.current = false;
      bgmLoadingRef.current = true;
      bgmLoadedUrlRef.current = targetUrl;

      if (prevAudio && prevWasPlaying) {
        fadingOutAudioRef.current = prevAudio;
        let vol = TARGET_VOL;
        bgmFadeOutTimerRef.current = setInterval(() => {
          vol = Math.max(0, vol - TARGET_VOL / 4);
          try {
            prevAudio.volume = Number(vol.toFixed(3));
          } catch {
            // ignore
          }
          if (vol <= 0.01) {
            if (bgmFadeOutTimerRef.current) {
              clearInterval(bgmFadeOutTimerRef.current);
              bgmFadeOutTimerRef.current = null;
            }
            if (fadingOutAudioRef.current === prevAudio) {
              fadingOutAudioRef.current = null;
            }
            destroyAudioInstance(prevAudio);
          }
        }, 45);
      } else {
        destroyAudioInstance(prevAudio);
      }

      const createAndStartNew = () => {
        if (bgmSessionIdRef.current !== sessionId) return;
        if (bgmMutedRef.current || pageHiddenRef.current) {
          bgmLoadingRef.current = false;
          return;
        }
        try {
          const audio = Taro.createInnerAudioContext();
          audio.autoplay = false;
          audio.loop = true;
          audio.volume = 0.14;
          audio.obeyMuteSwitch = false;

          let startedThisSession = false;
          const startOnce = () => {
            if (bgmSessionIdRef.current !== sessionId) return;
            if (bgmMutedRef.current || pageHiddenRef.current) return;
            if (startedThisSession || bgmPlayingRef.current) return;
            startedThisSession = true;
            bgmLastPlayTriggerRef.current = Date.now();
            try {
              audio.play();
            } catch {
              startedThisSession = false;
              bgmLoadingRef.current = false;
            }
          };

          const rampFadeIn = () => {
            if (bgmFadeInTimerRef.current) {
              clearInterval(bgmFadeInTimerRef.current);
              bgmFadeInTimerRef.current = null;
            }
            let curVol = 0.14;
            try {
              audio.volume = curVol;
            } catch {
              // ignore
            }
            bgmFadeInTimerRef.current = setInterval(() => {
              if (
                bgmSessionIdRef.current !== sessionId ||
                bgmMutedRef.current ||
                pageHiddenRef.current ||
                audioRef.current !== audio
              ) {
                if (bgmFadeInTimerRef.current) {
                  clearInterval(bgmFadeInTimerRef.current);
                  bgmFadeInTimerRef.current = null;
                }
                return;
              }
              curVol = Math.min(TARGET_VOL, curVol + (TARGET_VOL - 0.14) / 4);
              try {
                audio.volume = Number(curVol.toFixed(3));
              } catch {
                // ignore
              }
              if (curVol >= TARGET_VOL - 0.005) {
                if (bgmFadeInTimerRef.current) {
                  clearInterval(bgmFadeInTimerRef.current);
                  bgmFadeInTimerRef.current = null;
                }
              }
            }, 55);
          };

          audio.onCanplay(() => {
            startOnce();
          });

          audio.onPlay(() => {
            if (bgmSessionIdRef.current !== sessionId) return;
            startedThisSession = true;
            bgmLoadingRef.current = false;
            bgmPlayingRef.current = true;
            bgmErrorCountRef.current = 0;
            setBgmPlaying((prev) => (prev ? prev : true));
            rampFadeIn();
          });

          audio.onPause(() => {
            if (bgmSessionIdRef.current !== sessionId) return;
            bgmPlayingRef.current = false;
            bgmLoadingRef.current = false;
            setBgmPlaying((prev) => (prev ? false : prev));
          });

          audio.onStop(() => {
            if (bgmSessionIdRef.current !== sessionId) return;
            bgmPlayingRef.current = false;
            bgmLoadingRef.current = false;
            setBgmPlaying((prev) => (prev ? false : prev));
          });

          audio.onEnded(() => {
            if (bgmSessionIdRef.current !== sessionId) return;
            bgmPlayingRef.current = false;
            setBgmPlaying((prev) => (prev ? false : prev));
            if (bgmMutedRef.current || pageHiddenRef.current) return;
            const elapsed = Date.now() - bgmLastPlayTriggerRef.current;
            if (elapsed < 3500) return;
            bgmKickTimerRef.current = setTimeout(() => {
              if (
                bgmSessionIdRef.current !== sessionId ||
                bgmPlayingRef.current ||
                bgmMutedRef.current ||
                pageHiddenRef.current
              ) {
                return;
              }
              bgmLastPlayTriggerRef.current = Date.now();
              try {
                audio.volume = TARGET_VOL;
                audio.play();
              } catch {
                // ignore
              }
            }, 400);
          });

          audio.onError((err) => {
            if (bgmSessionIdRef.current !== sessionId) return;
            console.error('[BGM] InnerAudioContext error', { trackId, src: targetUrl, err });
            bgmPlayingRef.current = false;
            bgmLoadingRef.current = false;
            bgmLoadedUrlRef.current = '';
            setBgmPlaying((prev) => (prev ? false : prev));
            bgmErrorCountRef.current += 1;
            if (!bgmMutedRef.current && !pageHiddenRef.current && bgmErrorCountRef.current <= 2) {
              bgmRetryTimerRef.current = setTimeout(() => {
                if (bgmSessionIdRef.current === sessionId) {
                  mountAndPlayBgm(activeBgmTrackRef.current, !useFallbackUrl);
                }
              }, 1500);
            }
          });

          audioRef.current = audio;
          audio.src = targetUrl;

          bgmKickTimerRef.current = setTimeout(() => {
            startOnce();
          }, 110);
        } catch (err) {
          bgmLoadingRef.current = false;
          bgmLoadedUrlRef.current = '';
          console.error('[BGM] mountAndPlayBgm failed', { trackId, src: targetUrl, err });
        }
      };

      // 立即并行缓冲新音轨，与旧音轨 180ms 快速淡出重叠衔接，彻底消除快速切场时音乐滞后数秒
      createAndStartNew();
    },
    [clearBgmFadeTimers],
  );

  // 章节/氛围变化时仅防抖 120ms（避免快速连点累积数秒延迟），立即平滑过渡至目标音轨
  useEffect(() => {
    if (desiredTrackId === activeBgmTrackRef.current) return;
    if (bgmSwitchTimerRef.current) {
      clearTimeout(bgmSwitchTimerRef.current);
      bgmSwitchTimerRef.current = null;
    }
    bgmSwitchTimerRef.current = setTimeout(() => {
      bgmSwitchTimerRef.current = null;
      activeBgmTrackRef.current = desiredTrackId;
      setActiveBgmTrackId((prev) => (prev === desiredTrackId ? prev : desiredTrackId));
      if (bgmMutedRef.current || pageHiddenRef.current) return;
      mountAndPlayBgm(desiredTrackId);
    }, SWITCH_DEBOUNCE_MS);

    return () => {
      if (bgmSwitchTimerRef.current) {
        clearTimeout(bgmSwitchTimerRef.current);
        bgmSwitchTimerRef.current = null;
      }
    };
  }, [desiredTrackId, mountAndPlayBgm]);

  // 初始起播与清理
  useEffect(() => {
    mountAndPlayBgm(activeBgmTrackRef.current);
    return () => {
      bgmSessionIdRef.current += 1;
      clearBgmTimers();
      destroyAudioInstance(audioRef.current);
      audioRef.current = null;
      bgmLoadedUrlRef.current = '';
      bgmPlayingRef.current = false;
      bgmLoadingRef.current = false;
    };
  }, [mountAndPlayBgm, clearBgmTimers]);

  // 仅在前台且未静音时运行轻量 18s 断播守护，切后台/静音时零定时器唤醒
  useEffect(() => {
    if (pageHidden || bgmMuted) return;
    const watchdog = setInterval(() => {
      if (bgmMutedRef.current || pageHiddenRef.current) return;
      if (bgmPlayingRef.current || bgmLoadingRef.current) return;
      if (Date.now() - bgmLastPlayTriggerRef.current < 5000) return;
      if (!audioRef.current) {
        mountAndPlayBgm(activeBgmTrackRef.current);
        return;
      }
      bgmLastPlayTriggerRef.current = Date.now();
      try {
        audioRef.current.volume = TARGET_VOL;
        audioRef.current.play();
      } catch {
        mountAndPlayBgm(activeBgmTrackRef.current);
      }
    }, 18000);
    return () => clearInterval(watchdog);
  }, [pageHidden, bgmMuted, mountAndPlayBgm]);

  const handlePageHide = useCallback(() => {
    pageHiddenRef.current = true;
    clearBgmTimers();
    bgmPlayingRef.current = false;
    bgmLoadingRef.current = false;
    try {
      audioRef.current?.pause();
    } catch {
      // ignore
    }
  }, [clearBgmTimers]);

  const handlePageShow = useCallback(() => {
    pageHiddenRef.current = false;
    if (!bgmMutedRef.current) {
      if (!audioRef.current) {
        mountAndPlayBgm(activeBgmTrackRef.current);
      } else if (!bgmPlayingRef.current && !bgmLoadingRef.current) {
        bgmLastPlayTriggerRef.current = Date.now();
        try {
          audioRef.current.volume = TARGET_VOL;
          audioRef.current.play();
        } catch {
          mountAndPlayBgm(activeBgmTrackRef.current);
        }
      }
    }
  }, [mountAndPlayBgm]);

  const ensureBgmPlay = useCallback(() => {
    if (bgmMutedRef.current || pageHiddenRef.current) return;
    if (bgmPlayingRef.current || bgmLoadingRef.current) return;
    if (Date.now() - bgmLastPlayTriggerRef.current < 3000) return;
    if (!audioRef.current) {
      mountAndPlayBgm(activeBgmTrackRef.current);
      return;
    }
    bgmLastPlayTriggerRef.current = Date.now();
    try {
      audioRef.current.volume = TARGET_VOL;
      audioRef.current.play();
    } catch {
      mountAndPlayBgm(activeBgmTrackRef.current);
    }
  }, [mountAndPlayBgm]);

  const toggleBgm = useCallback(() => {
    const nextMuted = !bgmMutedRef.current;
    bgmMutedRef.current = nextMuted;
    setBgmMuted(nextMuted);
    try {
      if (nextMuted) {
        clearBgmTimers();
        bgmPlayingRef.current = false;
        bgmLoadingRef.current = false;
        setBgmPlaying(false);
        audioRef.current?.pause();
      } else {
        if (!audioRef.current) {
          mountAndPlayBgm(activeBgmTrackRef.current);
        } else {
          bgmLastPlayTriggerRef.current = Date.now();
          audioRef.current.volume = TARGET_VOL;
          audioRef.current.play();
        }
      }
    } catch (err) {
      console.error('[BGM] toggle failed', { trackId: activeBgmTrackRef.current, err });
      mountAndPlayBgm(activeBgmTrackRef.current);
    }
  }, [clearBgmTimers, mountAndPlayBgm]);

  return {
    bgmMuted,
    bgmPlaying,
    activeBgmTrackId,
    ensureBgmPlay,
    toggleBgm,
    handlePageHide,
    handlePageShow,
  };
}
