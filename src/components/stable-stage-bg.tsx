import { Image, View } from '@/platform/ui';
import { memo, useEffect, useRef, useState } from 'react';
import type { MotionMode } from '@/game/motion';
import { isStageImageLoaded, markStageImageLoaded, prefetchStageImage } from '@/game/preload';

/**
 * 永不卸载双槽乒乓零闪屏电影背景舞台（v27.1 极速切镜版）：
 * - 两个全屏 <Image> 槽位自始至终常驻 DOM，绝不卸载、绝不直接改写当前可见槽位的 src；
 * - 快速连点时：若上一目标槽位已就绪（pendingReady），立刻提拔为 activeSlot 再加载新图，绝不回弹旧图或堆积数秒延迟；
 * - 电影级镜头缓推（vn-camera-drift / vn-camera-drift-lite）仅施加在单一外层容器上，零黑边、零闪黑。
 */
export const StableStageBg = memo(function StableStageBg({
  src,
  motionMode = 'full',
  paused = false,
  lockCamera = false,
}: {
  src: string;
  motionMode?: MotionMode;
  paused?: boolean;
  lockCamera?: boolean;
}) {
  const reducedMotion = motionMode === 'static';
  const [slotSrcs, setSlotSrcs] = useState<[string, string]>(() => [src, src]);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [pendingSlot, setPendingSlot] = useState<0 | 1 | null>(null);
  const [pendingReady, setPendingReady] = useState<boolean>(false);

  const activeSlotRef = useRef<0 | 1>(0);
  const slotSrcsRef = useRef<[string, string]>([src, src]);
  const pendingSlotRef = useRef<0 | 1 | null>(null);
  const pendingUrlRef = useRef<string | null>(null);
  const pendingReadyRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const lastSwitchTsRef = useRef<number>(0);
  const promoteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  activeSlotRef.current = activeSlot;
  slotSrcsRef.current = slotSrcs;
  pendingSlotRef.current = pendingSlot;
  pendingReadyRef.current = pendingReady;
  reducedMotionRef.current = reducedMotion;

  const clearTimers = () => {
    if (promoteTimerRef.current) {
      clearTimeout(promoteTimerRef.current);
      promoteTimerRef.current = null;
    }
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const commitSlotLoaded = (slot: 0 | 1, loadedUrl: string, instant = false) => {
    if (pendingSlotRef.current !== slot || pendingUrlRef.current !== loadedUrl) return;
    markStageImageLoaded(loadedUrl);
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (reducedMotionRef.current || instant) {
      activeSlotRef.current = slot;
      pendingSlotRef.current = null;
      pendingUrlRef.current = null;
      pendingReadyRef.current = false;
      setActiveSlot(slot);
      setPendingSlot(null);
      setPendingReady(false);
      return;
    }
    pendingReadyRef.current = true;
    setPendingReady(true);
    if (promoteTimerRef.current) {
      clearTimeout(promoteTimerRef.current);
    }
    const isRapid = Date.now() - lastSwitchTsRef.current < 420;
    const promoteMs = isRapid ? 90 : 210;
    promoteTimerRef.current = setTimeout(() => {
      promoteTimerRef.current = null;
      if (pendingSlotRef.current !== slot || pendingUrlRef.current !== loadedUrl) return;
      activeSlotRef.current = slot;
      pendingSlotRef.current = null;
      pendingUrlRef.current = null;
      pendingReadyRef.current = false;
      setActiveSlot(slot);
      setPendingSlot(null);
      setPendingReady(false);
    }, promoteMs);
  };

  useEffect(() => {
    if (!src) return;
    const now = Date.now();
    const isRapidTap = now - lastSwitchTsRef.current < 420;
    lastSwitchTsRef.current = now;

    // 若前一张待切槽位已经完成淡入显现，立刻将其提拔为当前可见槽位，避免连点时画面退回更旧的场景
    let curActive = activeSlotRef.current;
    if (pendingSlotRef.current !== null && pendingReadyRef.current) {
      curActive = pendingSlotRef.current;
      activeSlotRef.current = curActive;
      setActiveSlot(curActive);
    }

    const curSrcs = slotSrcsRef.current;
    if (curSrcs[curActive] === src) {
      clearTimers();
      pendingSlotRef.current = null;
      pendingUrlRef.current = null;
      pendingReadyRef.current = false;
      setPendingSlot(null);
      setPendingReady(false);
      return;
    }

    const backSlot: 0 | 1 = curActive === 0 ? 1 : 0;
    const alreadyBoundInBack = curSrcs[backSlot] === src;
    const cached = isStageImageLoaded(src);

    clearTimers();
    pendingSlotRef.current = backSlot;
    pendingUrlRef.current = src;
    pendingReadyRef.current = false;
    setPendingSlot(backSlot);
    setPendingReady(false);

    if (!alreadyBoundInBack) {
      prefetchStageImage(src, true);
      const nextSrcs: [string, string] =
        backSlot === 0 ? [src, curSrcs[1]] : [curSrcs[0], src];
      slotSrcsRef.current = nextSrcs;
      setSlotSrcs(nextSrcs);
    }

    // 极速兜底：已绑定槽位或已缓存图几乎零等待；未缓存图 420ms 兜底防 Android 跳过 onLoad 导致数秒卡顿
    const fallbackMs = alreadyBoundInBack ? 16 : cached ? 45 : 420;
    fallbackTimerRef.current = setTimeout(() => {
      fallbackTimerRef.current = null;
      commitSlotLoaded(backSlot, src, isRapidTap && (alreadyBoundInBack || cached));
    }, fallbackMs);

    return clearTimers;
  }, [src]);

  useEffect(() => clearTimers, []);

  const renderSlot = (slot: 0 | 1) => {
    const url = slotSrcs[slot];
    const isActive = activeSlot === slot;
    const isPending = pendingSlot === slot;
    const zIndex = isPending ? 3 : isActive ? 2 : 1;
    const opacity = isActive ? 1 : isPending ? (pendingReady ? 1 : 0) : 0;
    const shouldTransition = !reducedMotion && isPending;

    return (
      <Image
        key={`bg_slot_${slot}`}
        src={url}
        mode="aspectFill"
        onLoad={() => {
          if (url) markStageImageLoaded(url);
          commitSlotLoaded(slot, url);
        }}
        onError={() => {
          commitSlotLoaded(slot, url);
        }}
        className={`absolute inset-0 h-full w-full ${shouldTransition ? 'vn-bg-crossfade' : ''}`}
        style={{ zIndex, opacity }}
      />
    );
  };

  const cameraDriftCls =
    !reducedMotion && !paused && !lockCamera
      ? motionMode === 'lite'
        ? 'vn-camera-drift-lite'
        : 'vn-camera-drift'
      : '';

  return (
    <View className="pointer-events-none absolute inset-0 overflow-hidden bg-[#070a14]">
      <View className={`absolute inset-0 h-full w-full ${cameraDriftCls}`}>
        {renderSlot(0)}
        {renderSlot(1)}
      </View>
    </View>
  );
});
