import { Text } from '@/platform/ui';
import { memo, useEffect, useRef, useState } from 'react';
import type { MotionMode } from '@/game/motion';

/**
 * 低桥接频次流式字幕组件（React.memo）：
 * - 将逐字刷新间隔由 20ms（50 次 setData/秒）优化为 46ms 步进 5 字（~21 次 setData/秒），
 *   人眼流畅度完全一致，但削减超过 55% 的逻辑层↔视图层通信与 GC 开销；
 * - static 模式下零定时器直接呈现全文。
 */
export const TypewriterText = memo(function TypewriterText({
  text,
  className,
  motionMode = 'full',
  forceCompleteSeq = 0,
  onDoneChange,
}: {
  text: string;
  className?: string;
  motionMode?: MotionMode;
  forceCompleteSeq?: number;
  onDoneChange?: (done: boolean) => void;
}) {
  const isStatic = motionMode === 'static';
  const [shownLen, setShownLen] = useState<number>(() => (isStatic ? text.length : 0));
  const doneCallbackRef = useRef(onDoneChange);
  doneCallbackRef.current = onDoneChange;
  const doneFlagRef = useRef<boolean>(isStatic);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const reportDone = (nextDone: boolean, forceNotify = false) => {
    if (forceNotify || doneFlagRef.current !== nextDone) {
      doneFlagRef.current = nextDone;
      doneCallbackRef.current?.(nextDone);
    }
  };

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!text || isStatic) {
      setShownLen(text ? text.length : 0);
      reportDone(true, true);
      return;
    }
    setShownLen(0);
    reportDone(false, true);
    let cur = 0;
    const step = motionMode === 'lite' ? 7 : 5;
    const intervalMs = motionMode === 'lite' ? 56 : 46;
    const timer = setInterval(() => {
      cur += step;
      if (cur >= text.length) {
        setShownLen(text.length);
        reportDone(true);
        clearInterval(timer);
        if (timerRef.current === timer) timerRef.current = null;
      } else {
        setShownLen(cur);
      }
    }, intervalMs);
    timerRef.current = timer;
    return () => {
      clearInterval(timer);
      if (timerRef.current === timer) timerRef.current = null;
    };
  }, [text, isStatic, motionMode]);

  useEffect(() => {
    if (forceCompleteSeq > 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setShownLen(text.length);
      reportDone(true, true);
    }
  }, [forceCompleteSeq, text.length]);

  return (
    <Text
      className={className}
      onClick={
        onDoneChange
          ? undefined
          : (e) => {
              if (shownLen < text.length) {
                e.stopPropagation();
                setShownLen(text.length);
                reportDone(true);
              }
            }
      }
    >
      {shownLen >= text.length ? text : text.slice(0, shownLen)}
    </Text>
  );
});
