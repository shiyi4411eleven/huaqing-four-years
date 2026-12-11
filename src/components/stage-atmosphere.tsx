import { Image, Text, View } from '@/platform/ui';
import { memo } from 'react';
import { formatDirArrow } from '@/game/engine';
import type { MotionMode } from '@/game/motion';
import type { DirectionHint, SpriteMood } from '@/game/types';

const RAIN_KEYS = new Set([
  'convenienceRain',
  'convenienceInside',
  'suStoreApron',
  'rainRehearsal',
  'rainStreetRegret',
  'suRain',
  'ep6JiangRain',
  'libraryNightRain',
  'libRainNightDesk',
  'bulletinRain',
  'suRainLampDebug',
  'mcSoloCampusRain',
]);

const FIREWORK_KEYS = new Set([
  'fireworksBelltower',
  'friendsEx',
  'lawnFestival',
  'awardStageGold',
  'ms6StarwaveEve',
]);

const INDOOR_KEYS = new Set([
  'dormNight',
  'dormSunrise',
  'dormDeskCoding',
  'dormGaming',
  'dormNovel',
  'dormLatenightStudy',
  'dormSideHustle',
  'libSuStudy',
  'artLinStudio',
  'liveJiangRehearsal',
  'ep4DualNight',
  'day1ZhouSoda',
  'day1SodaNotice',
  'day1SuPen',
  'day1GuLecture',
  'ep1LectureScreen',
  'ep3MixerRedlight',
  'library',
  'librarySunset',
  'libStacksQuiet',
  'artDarkroomFilm',
  'ventureWhiteboard',
  'ventureBackstage',
  'liveVinylCorner',
  'labServerNight',
  'officeNightOvertime',
  'subwayNightHome',
  'deskEvidence',
  'reviewRoom',
  'lectureHallMorning',
  // v25 新增室内/剧场/机房/会议室 CG
  'day1Dorm404Open',
  'ms1ChenPptClash',
  'ms3StageBlackout',
  'ms5WangPressure',
  'ms7FinalPanel',
  'careerAlumniCoffee',
  'hearingPanelVerdict',
  'zhouMorningCorridor',
  'suStacksAfternoon',
  'linDarkroomRed',
  'guWhiteboardModel',
  'guBackstagePitch',
  'jiangVinylCorner',
  'xiaMidnightOffice',
  'xiaSubwayEarbuds',
  'labServerZhou',
  'mcSoloLibraryDesk',
  'mcCanteenDormCrew',
]);

export function accentBadgeStyle(tone?: string): string {
  switch (tone) {
    case 'blue':
      return 'bg-sky-500/25 border-sky-300/60 text-sky-100';
    case 'amber':
      return 'bg-amber-500/25 border-amber-300/60 text-amber-100';
    case 'indigo':
      return 'bg-indigo-500/30 border-indigo-300/60 text-indigo-100';
    case 'rose':
      return 'bg-rose-500/25 border-rose-300/60 text-rose-100';
    case 'emerald':
      return 'bg-emerald-500/25 border-emerald-300/60 text-emerald-100';
    default:
      return 'bg-amber-400/20 border-amber-200/50 text-amber-100';
  }
}

export const DirectionGlassPill = memo(function DirectionGlassPill({
  hint,
}: {
  hint: DirectionHint;
}) {
  const isPositive = hint.dir === 'up' || hint.dir === 'up2';
  const arrow = formatDirArrow(hint.dir);
  const pillClass =
    hint.category === 'keepsake'
      ? 'bg-amber-500/30 border-amber-300/70 text-amber-100'
      : hint.category === 'window'
        ? isPositive
          ? 'bg-emerald-500/32 border-emerald-300/75 text-emerald-100'
          : 'bg-slate-600/55 border-slate-300/60 text-slate-100'
        : isPositive
          ? 'bg-emerald-500/28 border-emerald-300/65 text-emerald-100'
          : 'bg-rose-500/28 border-rose-300/65 text-rose-100';
  return (
    <View className={`inline-flex items-center rounded-full border px-2.5 py-0.5 ${pillClass}`}>
      <Text className="text-xs font-semibold">
        {hint.label} {arrow}
      </Text>
    </View>
  );
});

/**
 * 双层解耦活态人物立绘（React.memo）：
 * - 外层负责定位与单次入场/开心弹跳/担忧轻颤；
 * - 内层独立承载持续自然呼吸（Live2D 级存在感），彻底解决移动端 CSS 多动画 transform 覆盖失效；
 * - paused=true 时移除内层呼吸类，关闭弹窗后重新挂载运行态，规避 iOS/抖音 WebView 初始暂停锁死。
 */
export const LiveStageSprite = memo(function LiveStageSprite({
  src,
  mood = 'normal',
  motionMode = 'full',
  paused = false,
  positionClass,
}: {
  src: string;
  mood?: SpriteMood;
  motionMode?: MotionMode;
  paused?: boolean;
  positionClass: string;
}) {
  const isStatic = motionMode === 'static';
  const enterCls = isStatic
    ? ''
    : mood === 'happy'
      ? 'vn-sprite-happy-pop'
      : mood === 'worried'
        ? 'vn-sprite-worried'
        : 'vn-sprite-enter';
  const breatheCls =
    isStatic || paused
      ? ''
      : motionMode === 'lite'
        ? 'vn-sprite-breathe-lite'
        : 'vn-sprite-breathe';

  return (
    <View className={`vn-sprite-layer pointer-events-none absolute z-[5] ${positionClass} ${enterCls}`}>
      <View className={`h-full w-full ${breatheCls}`}>
        <Image src={src} mode="aspectFit" className="h-full w-full" />
      </View>
    </View>
  );
});

/**
 * 鲜活四季与光影氛围层（v25 暗角上层版 z-10）：
 * - 严格渲染在暗角渐变之上、交互前景之下，确保银杏飘叶、斜照日光束、雨夜雨幕与星澜烟火清晰通透；
 * - 弹窗遮挡或退后台（paused=true）直接卸载返回 null（0 DOM、0 GPU 唤醒），
 *   关闭弹窗瞬间以负 animation-delay 鲜活重生，彻底杜绝 WebKit 初始 paused 假死。
 */
export const SceneAtmosphere = memo(function SceneAtmosphere({
  sceneKey,
  motionMode = 'full',
  paused = false,
}: {
  sceneKey?: string;
  motionMode?: MotionMode;
  paused?: boolean;
}) {
  if (motionMode === 'static' || paused) return null;

  const isLite = motionMode === 'lite';
  const cls = 'vn-atmo-layer pointer-events-none absolute inset-0 z-10 overflow-hidden';

  if (sceneKey && RAIN_KEYS.has(sceneKey)) {
    return (
      <View className={cls}>
        <View className="vn-mist-glow" />
        <View className="vn-rain-drop vn-rain-1" />
        <View className="vn-rain-drop vn-rain-2" />
        <View className="vn-rain-drop vn-rain-3" />
        <View className="vn-rain-drop vn-rain-4" />
        <View className="vn-rain-drop vn-rain-5" />
        <View className="vn-rain-drop vn-rain-6" />
        {!isLite ? (
          <>
            <View className="vn-rain-drop vn-rain-7" />
            <View className="vn-rain-drop vn-rain-8" />
            <View className="vn-rain-drop vn-rain-9" />
            <View className="vn-rain-drop vn-rain-10" />
          </>
        ) : null}
      </View>
    );
  }

  if (sceneKey && FIREWORK_KEYS.has(sceneKey)) {
    return (
      <View className={cls}>
        <View className="vn-fw-ring vn-fw-1" />
        <View className="vn-fw-ring vn-fw-2" />
        <View className="vn-fw-ring vn-fw-3" />
        <View className="vn-mote vn-mote-1" />
        <View className="vn-mote vn-mote-2" />
        <View className="vn-mote vn-mote-3" />
        {!isLite ? (
          <>
            <View className="vn-fw-ring vn-fw-4" />
            <View className="vn-mote vn-mote-4" />
            <View className="vn-mote vn-mote-5" />
          </>
        ) : null}
      </View>
    );
  }

  if (sceneKey && INDOOR_KEYS.has(sceneKey)) {
    return (
      <View className={cls}>
        <View className="vn-sunbeam-indoor" />
        <View className="vn-light-orb" />
        <View className="vn-mote vn-mote-1" />
        <View className="vn-mote vn-mote-2" />
        <View className="vn-mote vn-mote-3" />
        {!isLite ? (
          <>
            <View className="vn-mote vn-mote-4" />
            <View className="vn-mote vn-mote-5" />
            <View className="vn-mote vn-mote-6" />
          </>
        ) : null}
      </View>
    );
  }

  return (
    <View className={cls}>
      <View className="vn-sunbeam" />
      <View className="vn-light-orb" />
      <View className="vn-petal vn-petal-1" />
      <View className="vn-petal vn-petal-2" />
      <View className="vn-petal vn-petal-3" />
      <View className="vn-petal vn-petal-4" />
      <View className="vn-mote vn-mote-1" />
      <View className="vn-mote vn-mote-2" />
      {!isLite ? (
        <>
          <View className="vn-petal vn-petal-5" />
          <View className="vn-petal vn-petal-6" />
          <View className="vn-petal vn-petal-7" />
          <View className="vn-mote vn-mote-3" />
          <View className="vn-mote vn-mote-4" />
          <View className="vn-mote vn-mote-5" />
        </>
      ) : null}
    </View>
  );
});
