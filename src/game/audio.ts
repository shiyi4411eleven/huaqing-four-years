import type { SagaState } from './types';

export type BgmTrackId =
  | 'campusDay'
  | 'warmCompanion'
  | 'dormNight'
  | 'tensionStorm'
  | 'graduationFinale';

export interface BgmTrackMeta {
  id: BgmTrackId;
  title: string;
  mood: string;
}

export const BGM_TRACK_META: Record<BgmTrackId, BgmTrackMeta> = {
  campusDay: {
    id: 'campusDay',
    title: '《初秋银杏》',
    mood: '晴日校园',
  },
  warmCompanion: {
    id: 'warmCompanion',
    title: '《银杏晚风》',
    mood: '温柔陪伴',
  },
  dormNight: {
    id: 'dormNight',
    title: '《四零四的夜》',
    mood: '宿舍夜话',
  },
  tensionStorm: {
    id: 'tensionStorm',
    title: '《暗流与证词》',
    mood: '风波时刻',
  },
  graduationFinale: {
    id: 'graduationFinale',
    title: '《华清夏末》',
    mood: '盛夏终章',
  },
};

const TENSION_SCENE_KEYS = new Set([
  'hearingRoom',
  'reviewRoom',
  'bulletinRain',
  'adminHallway',
  'corridorNight',
  'ep1LectureScreen',
  'ep3MixerRedlight',
  'ep4DualNight',
  'ep6JiangRain',
  'rainRehearsal',
  'meeting4am',
  'convenienceRain',
  'convenienceInside',
  'officeNightOvertime',
  'rainStreetRegret',
]);

const DORM_NIGHT_SCENE_KEYS = new Set([
  'dormNight',
  'dormSunrise',
  'dormDeskCoding',
  'dormBalconyDusk',
  'dormGaming',
  'dormNovel',
  'dormLatenightStudy',
  'dormSideHustle',
  'dormNightBbq',
  'nightMarketBbq',
  'labMidnight',
  'labServerNight',
  'libRainNightDesk',
  'coffeeShopWindow',
  'subwayNightHome',
]);

const WARM_COMPANION_SCENE_KEYS = new Set([
  'artStudioInside',
  'artDarkroomFilm',
  'artCatTerrace',
  'alleyCafe',
  'artLinStudio',
  'linSpringWall',
  'linCat',
  'suLibSoymilk',
  'suStepsDusk',
  'libSuStudy',
  'venGuTerrace',
  'guCafeTerrace',
  'liveJiangRehearsal',
  'liveVinylCorner',
  'backstageGuitar',
  'lawnFestival',
  'rooftopNight',
  'hotpotDinner',
  'campusDusk',
  'librarySunset',
  'springAlley',
  'su',
  'lin',
  'gu',
  'jiang',
  'xia',
]);

const FINALE_SCENE_KEYS = new Set([
  'fireworksBelltower',
  'graduationGate',
  'graduationPhoto',
  'friendsEx',
  'awardStageGold',
  'airportDeparture',
  'endingEsports',
  'endingNovelist',
]);

/**
 * 场景与章节级 BGM 路由（稳态防抽风）：
 * - 打开常规浮层（人物档案、偶遇列表、手机、时间树、设置、指南、结局录等）不打断当前旋律；
 * - 同一场景内切换对白分镜不中途切歌；
 * - 反馈过渡页延续当前所在曲目（仅在大危机或终章时切换），确保跨屏音乐衔接丝滑自然。
 */
export function resolveActiveBgmTrack(params: {
  viewMode: 'title' | 'play';
  activeModal: string;
  state: SagaState;
  currentTrackId?: BgmTrackId;
  currentBeatSceneKey?: string;
  currentBeatCgKey?: string;
}): BgmTrackId {
  const { viewMode, activeModal, state, currentTrackId } = params;

  // 1. 毕业典藏终章
  if (state.phase === 'ending') {
    return 'graduationFinale';
  }

  // 2. 独立面对面偶遇聊天页：切换为温柔陪伴曲；其余弹窗全部保持当前原声不跳曲
  if (activeModal === 'hangout') {
    return 'warmCompanion';
  }
  if (activeModal !== 'none' && currentTrackId) {
    return currentTrackId;
  }

  // 3. 主标题 / 建档
  if (viewMode === 'title' || state.phase === 'setup') {
    return 'campusDay';
  }

  // 4. 剧情/现场演出阶段：严格按场景整体基调判定（绝不因单句分镜图微调而在一句话中间切歌）
  if (state.phase === 'scene' && state.activeScene) {
    const sc = state.activeScene;
    const keys = [sc.cgKey, sc.sceneKey].filter(Boolean) as string[];
    const loc = sc.location ?? '';
    const title = sc.title ?? '';

    if (
      sc.id.includes('hearing') ||
      sc.challenge ||
      keys.some((k) => TENSION_SCENE_KEYS.has(k)) ||
      /复核|听证|抢修|调音|双线|解约|危机|对峙|风波|质疑/.test(title)
    ) {
      return 'tensionStorm';
    }

    if (
      keys.some((k) => FINALE_SCENE_KEYS.has(k)) ||
      (state.semester >= 8 && /毕业|星澜|剧场|告别|合影|答辩/.test(`${title}${loc}`))
    ) {
      return 'graduationFinale';
    }

    if (
      keys.some((k) => DORM_NIGHT_SCENE_KEYS.has(k)) ||
      /404|宿舍|烤串|开黑|小说|深夜/.test(`${title}${loc}`)
    ) {
      return 'dormNight';
    }

    if (keys.some((k) => WARM_COMPANION_SCENE_KEYS.has(k))) {
      return 'warmCompanion';
    }

    return 'campusDay';
  }

  // 5. 反馈过渡页：默认延续上一场景的曲目，绝不在 3 秒回响页突然切歌又切回
  if (state.phase === 'feedback' && state.activeFeedback) {
    const fb = state.activeFeedback;
    const keys = [fb.cgKey, fb.sceneKey].filter(Boolean) as string[];
    if (keys.some((k) => FINALE_SCENE_KEYS.has(k))) return 'graduationFinale';
    if (currentTrackId) return currentTrackId;
    if (keys.some((k) => TENSION_SCENE_KEYS.has(k))) return 'tensionStorm';
    if (keys.some((k) => DORM_NIGHT_SCENE_KEYS.has(k)) || /404|宿舍/.test(fb.location ?? '')) {
      return 'dormNight';
    }
    if (keys.some((k) => WARM_COMPANION_SCENE_KEYS.has(k))) return 'warmCompanion';
  }

  // 6. 大四下主大厅自动切入温暖毕业季氛围
  if (state.semester >= 8) {
    return 'graduationFinale';
  }

  return 'campusDay';
}
