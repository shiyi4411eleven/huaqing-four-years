import type { CharacterId, EndingId, SpeakerActorId, SpriteMood } from './types';
/**
 * 跨平台相对资源路径解析：兼容 GitHub Pages 子路径、Windows Electron 离线包、Android Capacitor 与本地 Node 测试。
 */
export function asset(relPath: string): string {
  const clean = relPath.replace(/^\/+/, '');
  const base =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL
      ? (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL
      : './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}


/**
 * 《大学模拟器 · 华清四年》纯正 2D 手绘赛璐璐全量美术与原声库（共 178 张独立不重复 2D 美术作品 + 5 首场景原声）
 * - 60 张独立全屏 2D 动画场景、电影海报封面与实景互动特写（61 个场景键，1 处别名复用）
 * - 60 张独立全屏 9:16 电影级锁脸名场面 CG（含 v27.1 全新 7 人日出破晓群像与 v25 全角色实景 CG）
 * - 28 款零复用、去繁就简的电影级典藏结局海报（NO.00 隐藏破晓 + NO.01–NO.27）+ 5 款典藏人物志海报
 * - 18 张独立锁脸 32 位全透明无白边全身立绘（含室友周子昂 + 6 主角 × 多情绪差分）
 * - 7 张 256×256 精裁大头肖像头像 + 5 首随场景自动平滑切换的原创器乐配乐
 */
export const GAME_ASSETS = {
  /** 默认校园背景音乐（纯器乐《初秋银杏》） */
  bgmUrl: asset('assets/bgm/campusDay.mp3'),

  /** 5 首随场景与情绪自动平滑切换的原声配乐（晴日校园 / 温柔陪伴 / 宿舍夜话 / 风波时刻 / 盛夏终章） */
  bgmTracks: {
    campusDay: asset('assets/bgm/campusDay.mp3'),
    warmCompanion: asset('assets/bgm/warmCompanion.mp3'),
    dormNight: asset('assets/bgm/dormNight.mp3'),
    tensionStorm: asset('assets/bgm/tensionStorm.mp3'),
    graduationFinale: asset('assets/bgm/graduationFinale.mp3'),
  },

  /** 5 款极简典藏人物志海报（900×1500，人物志打开直出海报，下滑看档案，支持全屏观赏与存相册） */
  characterPosters: {
    su: asset('assets/char-posters/su.webp'),
    lin: asset('assets/char-posters/lin.webp'),
    gu: asset('assets/char-posters/gu.webp'),
    jiang: asset('assets/char-posters/jiang.webp'),
    xia: asset('assets/char-posters/xia.webp'),
  } as Record<CharacterId, string>,

  /** 28 款极简典藏结局海报（NO.00 隐藏真结局 + NO.01–NO.27，每款独享一幅纯 2D 专属原画） */
  endingPosters: {
    HIDDEN_DAWN: asset('assets/posters/HIDDEN_DAWN.webp'),
    EX: asset('assets/posters/EX.webp'),
    S_SU: asset('assets/posters/S_SU.webp'),
    S_LIN: asset('assets/posters/S_LIN.webp'),
    S_GU: asset('assets/posters/S_GU.webp'),
    S_JIANG: asset('assets/posters/S_JIANG.webp'),
    S_XIA: asset('assets/posters/S_XIA.webp'),
    S_SOLO_ACAD: asset('assets/posters/S_SOLO_ACAD.webp'),
    S_SOLO_FOUNDER: asset('assets/posters/S_SOLO_FOUNDER.webp'),
    S_SOLO_TECH: asset('assets/posters/S_SOLO_TECH.webp'),
    A_CONFIDANTES: asset('assets/posters/A_CONFIDANTES.webp'),
    A_WARM_LIFE: asset('assets/posters/A_WARM_LIFE.webp'),
    A_SLASH: asset('assets/posters/A_SLASH.webp'),
    A_GRAD: asset('assets/posters/A_GRAD.webp'),
    A_ESPORTS: asset('assets/posters/A_ESPORTS.webp'),
    A_NOVELIST: asset('assets/posters/A_NOVELIST.webp'),
    B_WIND: asset('assets/posters/B_WIND.webp'),
    B_STABLE: asset('assets/posters/B_STABLE.webp'),
    B_BRUSH: asset('assets/posters/B_BRUSH.webp'),
    B_LONE: asset('assets/posters/B_LONE.webp'),
    B_DELAY: asset('assets/posters/B_DELAY.webp'),
    B_CHILL: asset('assets/posters/B_CHILL.webp'),
    C_STARTUP_FAIL: asset('assets/posters/C_STARTUP_FAIL.webp'),
    C_SLIP: asset('assets/posters/C_SLIP.webp'),
    C_BYSTANDER: asset('assets/posters/C_BYSTANDER.webp'),
    C_BURNOUT: asset('assets/posters/C_BURNOUT.webp'),
    C_ISLAND: asset('assets/posters/C_ISLAND.webp'),
    C_LOST: asset('assets/posters/C_LOST.webp'),
  } as Record<EndingId, string>,

  /** 全屏 2D 动画校园、都市与实景互动特写（61 场景键 / 60 张独立实景原画） */
  scenes: {
    posterCover: asset('assets/scenes/posterCover.webp'),
    titleCampus: asset('assets/scenes/titleCampus.webp'),
    library: asset('assets/scenes/library.webp'),
    artAlley: asset('assets/scenes/artAlley.webp'),
    ventureHall: asset('assets/scenes/ventureHall.webp'),
    livehouse: asset('assets/scenes/livehouse.webp'),
    techOffice: asset('assets/scenes/techOffice.webp'),
    campusDusk: asset('assets/scenes/campusDusk.webp'),
    dormNight: asset('assets/scenes/dormNight.webp'),
    hearingRoom: asset('assets/scenes/hearingRoom.webp'),
    convenienceRain: asset('assets/scenes/convenienceRain.webp'),
    rooftopNight: asset('assets/scenes/rooftopNight.webp'),
    rainRehearsal: asset('assets/scenes/rainRehearsal.webp'),
    fireworksBelltower: asset('assets/scenes/fireworksBelltower.webp'),
    canteenWarm: asset('assets/scenes/canteenWarm.webp'),
    playgroundNight: asset('assets/scenes/playgroundNight.webp'),
    catAlleyCloseup: asset('assets/scenes/catAlleyCloseup.webp'),
    deskEvidence: asset('assets/scenes/deskEvidence.webp'),
    graduationGate: asset('assets/scenes/graduationGate.webp'),
    rainStreetRegret: asset('assets/scenes/rainStreetRegret.webp'),
    // v5 新增 12 张 1 对 1 情节专属 2D 动画场景
    nightMarketBbq: asset('assets/scenes/nightMarketBbq.webp'),
    dormSunrise: asset('assets/scenes/dormSunrise.webp'),
    librarySunset: asset('assets/scenes/librarySunset.webp'),
    labMidnight: asset('assets/scenes/labMidnight.webp'),
    artStudioInside: asset('assets/scenes/artStudioInside.webp'),
    alleyCafe: asset('assets/scenes/alleyCafe.webp'),
    meeting4am: asset('assets/scenes/meeting4am.webp'),
    guCafeTerrace: asset('assets/scenes/guCafeTerrace.webp'),
    backstageGuitar: asset('assets/scenes/backstageGuitar.webp'),
    lawnFestival: asset('assets/scenes/lawnFestival.webp'),
    hotpotDinner: asset('assets/scenes/hotpotDinner.webp'),
    infirmaryBed: asset('assets/scenes/infirmaryBed.webp'),
    // v6 新增 12 张深度情节专属 2D 动画场景
    lectureHallMorning: asset('assets/scenes/lectureHallMorning.webp'),
    dormDeskCoding: asset('assets/scenes/dormDeskCoding.webp'),
    libraryNightRain: asset('assets/scenes/libraryNightRain.webp'),
    artGalleryOpening: asset('assets/scenes/artGalleryOpening.webp'),
    ventureBackstage: asset('assets/scenes/ventureBackstage.webp'),
    musicShopAlley: asset('assets/scenes/musicShopAlley.webp'),
    officeNightOvertime: asset('assets/scenes/officeNightOvertime.webp'),
    subwayNightHome: asset('assets/scenes/subwayNightHome.webp'),
    campusBridgeSnow: asset('assets/scenes/campusBridgeSnow.webp'),
    coffeeShopWindow: asset('assets/scenes/coffeeShopWindow.webp'),
    awardStageGold: asset('assets/scenes/awardStageGold.webp'),
    airportDeparture: asset('assets/scenes/airportDeparture.webp'),
    // v7 新增 9 张精准场景 1 对 1 专属 2D 原画（严格消除季节与空间错位）
    corridorNight: asset('assets/scenes/corridorNight.webp'),
    springAlley: asset('assets/scenes/springAlley.webp'),
    adminHallway: asset('assets/scenes/adminHallway.webp'),
    reviewRoom: asset('assets/scenes/reviewRoom.webp'),
    bulletinRain: asset('assets/scenes/bulletinRain.webp'),
    adminStepsDusk: asset('assets/scenes/campusDusk.webp'),
    libCorridor: asset('assets/scenes/libCorridor.webp'),
    teachingMorning: asset('assets/scenes/teachingMorning.webp'),
    convenienceInside: asset('assets/scenes/convenienceInside.webp'),
    // v19 新增 8 张日常回访专属 2D 动画实景（彻底消除同学年重复进地标同图同结果）
    libStacksQuiet: asset('assets/scenes/libStacksQuiet.webp'),
    libRainNightDesk: asset('assets/scenes/libRainNightDesk.webp'),
    artDarkroomFilm: asset('assets/scenes/artDarkroomFilm.webp'),
    artCatTerrace: asset('assets/scenes/artCatTerrace.webp'),
    ventureWhiteboard: asset('assets/scenes/ventureWhiteboard.webp'),
    liveVinylCorner: asset('assets/scenes/liveVinylCorner.webp'),
    labServerNight: asset('assets/scenes/labServerNight.webp'),
    dormBalconyDusk: asset('assets/scenes/dormBalconyDusk.webp'),
  },

  /** 59 张全屏 9:16 电影级锁脸名场面与角色入镜 CG（含 v25 新增 24 张） */
  cgs: {
    su: asset('assets/cgs/su.webp'),
    lin: asset('assets/cgs/lin.webp'),
    gu: asset('assets/cgs/gu.webp'),
    jiang: asset('assets/cgs/jiang.webp'),
    xia: asset('assets/cgs/xia.webp'),
    mcSolo: asset('assets/cgs/mcSolo.webp'),
    friendsEx: asset('assets/cgs/friendsEx.webp'),
    suRain: asset('assets/cgs/suRain.webp'),
    linCat: asset('assets/cgs/linCat.webp'),
    // v7 新增 4 张大一复核与老街核心名场面锁脸 CG
    suLibSoymilk: asset('assets/cgs/suLibSoymilk.webp'),
    suStoreApron: asset('assets/cgs/suStoreApron.webp'),
    suStepsDusk: asset('assets/cgs/suStepsDusk.webp'),
    linSpringWall: asset('assets/cgs/linSpringWall.webp'),
    // v8 新增 10 张全流程 1 对 1 剧情专属电影级 CG
    day1GateGinkgo: asset('assets/cgs/day1GateGinkgo.webp'),
    day1ZhouSoda: asset('assets/cgs/day1ZhouSoda.webp'),
    day1SodaNotice: asset('assets/cgs/day1SodaNotice.webp'),
    day1SuPen: asset('assets/cgs/day1SuPen.webp'),
    day1LinAlley: asset('assets/cgs/day1LinAlley.webp'),
    day1GuLecture: asset('assets/cgs/day1GuLecture.webp'),
    dormNightBbq: asset('assets/cgs/dormNightBbq.webp'),
    ep1LectureScreen: asset('assets/cgs/ep1LectureScreen.webp'),
    ep3MixerRedlight: asset('assets/cgs/ep3MixerRedlight.webp'),
    graduationPhoto: asset('assets/cgs/graduationPhoto.webp'),
    // v9 新增 12 张休闲日常、女主专属互动、双线危机与新结局海报 CG
    dormGaming: asset('assets/cgs/dormGaming.webp'),
    dormNovel: asset('assets/cgs/dormNovel.webp'),
    dormLatenightStudy: asset('assets/cgs/dormLatenightStudy.webp'),
    dormSideHustle: asset('assets/cgs/dormSideHustle.webp'),
    libSuStudy: asset('assets/cgs/libSuStudy.webp'),
    artLinStudio: asset('assets/cgs/artLinStudio.webp'),
    venGuTerrace: asset('assets/cgs/venGuTerrace.webp'),
    liveJiangRehearsal: asset('assets/cgs/liveJiangRehearsal.webp'),
    ep4DualNight: asset('assets/cgs/ep4DualNight.webp'),
    ep6JiangRain: asset('assets/cgs/ep6JiangRain.webp'),
    endingEsports: asset('assets/cgs/endingEsports.webp'),
    endingNovelist: asset('assets/cgs/endingNovelist.webp'),
    // v25 新增锁脸角色入镜专属 CG（补全全部空场景与高频地标回访角色实景）
    day1Dorm404Open: asset('assets/cgs/day1Dorm404Open.webp'),
    ms1ChenPptClash: asset('assets/cgs/ms1ChenPptClash.webp'),
    careerAlumniCoffee: asset('assets/cgs/careerAlumniCoffee.webp'),
    guBackstagePitch: asset('assets/cgs/guBackstagePitch.webp'),
    guWhiteboardModel: asset('assets/cgs/guWhiteboardModel.webp'),
    mcSoloCampusRain: asset('assets/cgs/mcSoloCampusRain.webp'),
    ms5WangPressure: asset('assets/cgs/ms5WangPressure.webp'),
    ms6StarwaveEve: asset('assets/cgs/ms6StarwaveEve.webp'),
    ms7FinalPanel: asset('assets/cgs/ms7FinalPanel.webp'),
    xiaMidnightOffice: asset('assets/cgs/xiaMidnightOffice.webp'),
    zhouBalconySoda: asset('assets/cgs/zhouBalconySoda.webp'),
    suStacksAfternoon: asset('assets/cgs/suStacksAfternoon.webp'),
    linCatTerrace: asset('assets/cgs/linCatTerrace.webp'),
    xiaSubwayEarbuds: asset('assets/cgs/xiaSubwayEarbuds.webp'),
    mcSoloLibraryDesk: asset('assets/cgs/mcSoloLibraryDesk.webp'),
    ms3StageBlackout: asset('assets/cgs/ms3StageBlackout.webp'),
    hearingPanelVerdict: asset('assets/cgs/hearingPanelVerdict.webp'),
    zhouMorningCorridor: asset('assets/cgs/zhouMorningCorridor.webp'),
    mcCanteenDormCrew: asset('assets/cgs/mcCanteenDormCrew.webp'),
    suRainLampDebug: asset('assets/cgs/suRainLampDebug.webp'),
    linDarkroomRed: asset('assets/cgs/linDarkroomRed.webp'),
    jiangVinylCorner: asset('assets/cgs/jiangVinylCorner.webp'),
    jiangMusicAlley: asset('assets/cgs/jiangMusicAlley.webp'),
    labServerZhou: asset('assets/cgs/labServerZhou.webp'),
    // v27.1 新增隐藏真结局 7 人星澜日出群像 CG
    no00DawnGroup: asset('assets/cgs/no00DawnGroup.webp'),
  },

  /** 7 张 256×256 精裁大头肖像头像（专供校园偶遇、地标卡片、校园手机与结局众生相） */
  avatars: {
    mc: asset('assets/avatars/mc.webp'),
    zhou: asset('assets/avatars/zhou.webp'),
    su: asset('assets/avatars/su.webp'),
    lin: asset('assets/avatars/lin.webp'),
    gu: asset('assets/avatars/gu.webp'),
    jiang: asset('assets/avatars/jiang.webp'),
    xia: asset('assets/avatars/xia.webp'),
  },

  /** 32 位全透明无白边 2D 赛璐璐全身立绘（日常态，含 404 室友周子昂） */
  sprites: {
    mc: asset('assets/sprites/mc.webp'),
    zhou: asset('assets/sprites/zhou.webp'),
    su: asset('assets/sprites/su.webp'),
    lin: asset('assets/sprites/lin.webp'),
    gu: asset('assets/sprites/gu.webp'),
    jiang: asset('assets/sprites/jiang.webp'),
    xia: asset('assets/sprites/xia.webp'),
  },

  /** 锁脸心动/开心/自信表情差分立绘（32 位无白边） */
  happySprites: {
    mc: asset('assets/sprites-happy/mc.webp'),
    zhou: asset('assets/sprites/zhou.webp'),
    su: asset('assets/sprites-happy/su.webp'),
    lin: asset('assets/sprites-happy/lin.webp'),
    gu: asset('assets/sprites-happy/gu.webp'),
    jiang: asset('assets/sprites-happy/jiang.webp'),
    xia: asset('assets/sprites-happy/xia.webp'),
  },

  /** 锁脸危机/委屈/冷峻情绪差分立绘（32 位无白边） */
  worriedSprites: {
    mc: asset('assets/sprites/mc.webp'),
    zhou: asset('assets/sprites/zhou.webp'),
    su: asset('assets/sprites-worried/su.webp'),
    lin: asset('assets/sprites-worried/lin.webp'),
    gu: asset('assets/sprites-worried/gu.webp'),
    jiang: asset('assets/sprites-worried/jiang.webp'),
    xia: asset('assets/sprites-worried/xia.webp'),
  },

  /** 兼容旧引用别名 */
  campusHero: asset('assets/scenes/posterCover.webp'),
  portraits: {
    su: asset('assets/sprites/su.webp'),
    lin: asset('assets/sprites/lin.webp'),
    gu: asset('assets/sprites/gu.webp'),
    jiang: asset('assets/sprites/jiang.webp'),
    xia: asset('assets/sprites/xia.webp'),
  },
} as const;

export type SceneKey = keyof typeof GAME_ASSETS.scenes;
export type PortraitKey = keyof typeof GAME_ASSETS.portraits;
export type SpriteKey = keyof typeof GAME_ASSETS.sprites;

/** 判断当前背景是否属于男生宿舍「梧桐 0 号楼 404」（宿舍内严禁错叠女生立绘） */
export function isBoysDormScene(sceneKey?: string, bgUrl?: string): boolean {
  if (
    sceneKey === 'dormNight' ||
    sceneKey === 'dormSunrise' ||
    sceneKey === 'dormDeskCoding' ||
    sceneKey === 'dormBalconyDusk'
  ) {
    return true;
  }
  if (!bgUrl) return false;
  return (
    bgUrl === GAME_ASSETS.scenes.dormNight ||
    bgUrl === GAME_ASSETS.scenes.dormSunrise ||
    bgUrl === GAME_ASSETS.scenes.dormDeskCoding ||
    bgUrl === GAME_ASSETS.scenes.dormBalconyDusk
  );
}

export function resolveSceneByKey(sceneKey?: string): string | null {
  if (!sceneKey) return null;
  const map = GAME_ASSETS.scenes as Record<string, string>;
  return map[sceneKey] ?? null;
}

export function getCgByKey(cgKey?: string): string | null {
  if (!cgKey) return null;
  const map = GAME_ASSETS.cgs as Record<string, string>;
  return map[cgKey] ?? null;
}

export function getHeroineEventCgUrl(id?: CharacterId | null): string | null {
  if (!id) return null;
  const map = GAME_ASSETS.cgs as Record<string, string>;
  return map[id] ?? null;
}

export function resolveSceneImage(
  locationText?: string,
  speakerId?: SpeakerActorId,
  sceneKey?: string,
): string {
  const exact = resolveSceneByKey(sceneKey);
  if (exact) return exact;

  const loc = locationText ?? '';
  if (loc.includes('校医院') || loc.includes('输液')) return GAME_ASSETS.scenes.infirmaryBed;
  if (loc.includes('烤串') || loc.includes('夜市')) return GAME_ASSETS.scenes.nightMarketBbq;
  if (loc.includes('铜锅') || loc.includes('涮肉')) return GAME_ASSETS.scenes.hotpotDinner;
  if (loc.includes('宿舍') || loc.includes('404') || loc.includes('梧桐宿舍') || loc.includes('梧桐 0') || loc.includes('梧桐0')) {
    return GAME_ASSETS.scenes.dormNight;
  }
  if (loc.includes('食堂')) return GAME_ASSETS.scenes.canteenWarm;
  if (loc.includes('操场')) return GAME_ASSETS.scenes.playgroundNight;
  if (loc.includes('机房') || loc.includes('实验室')) return GAME_ASSETS.scenes.labMidnight;
  if (loc.includes('公示栏')) return GAME_ASSETS.scenes.bulletinRain;
  if (loc.includes('复核')) return GAME_ASSETS.scenes.reviewRoom;
  if (loc.includes('听证') || loc.includes('阶梯') || loc.includes('报告厅') || loc.includes('考场')) {
    return GAME_ASSETS.scenes.hearingRoom;
  }
  if (loc.includes('连廊')) return GAME_ASSETS.scenes.libCorridor;
  if (loc.includes('廊道') || loc.includes('教务楼')) return GAME_ASSETS.scenes.adminHallway;
  if (loc.includes('走廊')) return GAME_ASSETS.scenes.corridorNight;
  if (loc.includes('便利店')) return GAME_ASSETS.scenes.convenienceInside;
  if (loc.includes('天台')) return GAME_ASSETS.scenes.rooftopNight;
  if (loc.includes('排练')) return GAME_ASSETS.scenes.rainRehearsal;
  if (loc.includes('后台')) return GAME_ASSETS.scenes.backstageGuitar;
  if (loc.includes('草坪') || loc.includes('音乐节')) return GAME_ASSETS.scenes.lawnFestival;
  if (loc.includes('烟火') || loc.includes('星澜') || loc.includes('跨年')) {
    return GAME_ASSETS.scenes.fireworksBelltower;
  }
  if (loc.includes('会议室')) return GAME_ASSETS.scenes.meeting4am;
  if (loc.includes('咖啡')) return GAME_ASSETS.scenes.alleyCafe;
  if (loc.includes('画室')) return GAME_ASSETS.scenes.artStudioInside;
  if (loc.includes('图书') || loc.includes('自习') || loc.includes('课题') || loc.includes('教室')) {
    return GAME_ASSETS.scenes.library;
  }
  if (loc.includes('老街') || loc.includes('摄影') || loc.includes('展')) return GAME_ASSETS.scenes.artAlley;
  if (loc.includes('路演') || loc.includes('创协') || loc.includes('答辩') || loc.includes('商') || loc.includes('金融')) {
    return GAME_ASSETS.scenes.ventureHall;
  }
  if (loc.includes('舞台') || loc.includes('晚会') || loc.includes('Live') || loc.includes('南苑') || loc.includes('剧场')) {
    return GAME_ASSETS.scenes.livehouse;
  }
  if (loc.includes('大厂') || loc.includes('实习') || loc.includes('工区') || loc.includes('科研')) {
    return GAME_ASSETS.scenes.techOffice;
  }
  if (loc.includes('毕业')) return GAME_ASSETS.scenes.graduationGate;
  if (loc.includes('报到') || loc.includes('校门') || loc.includes('大道')) return GAME_ASSETS.scenes.titleCampus;
  if (speakerId === 'zhou') return GAME_ASSETS.scenes.dormNight;
  if (speakerId === 'su') return GAME_ASSETS.scenes.library;
  if (speakerId === 'lin') return GAME_ASSETS.scenes.artAlley;
  if (speakerId === 'gu') return GAME_ASSETS.scenes.ventureHall;
  if (speakerId === 'jiang') return GAME_ASSETS.scenes.backstageGuitar;
  if (speakerId === 'xia') return GAME_ASSETS.scenes.techOffice;
  return GAME_ASSETS.scenes.campusDusk;
}

export function getHeroineSpriteUrl(
  id?: SpeakerActorId,
  mood: SpriteMood = 'normal',
): string {
  const key = id && id in GAME_ASSETS.sprites ? (id as SpriteKey) : 'mc';
  if (mood === 'happy') {
    return GAME_ASSETS.happySprites[key] ?? GAME_ASSETS.sprites[key];
  }
  if (mood === 'worried') {
    return GAME_ASSETS.worriedSprites[key] ?? GAME_ASSETS.sprites[key];
  }
  return GAME_ASSETS.sprites[key];
}

export function getCharacterAvatarUrl(id?: SpeakerActorId | null): string {
  const key = id && id in GAME_ASSETS.avatars ? (id as SpriteKey) : 'mc';
  return GAME_ASSETS.avatars[key] ?? GAME_ASSETS.avatars.mc;
}

export function getEndingPosterUrl(endingId: EndingId): string {
  return GAME_ASSETS.endingPosters[endingId] ?? GAME_ASSETS.endingPosters.EX;
}

export function getCharacterPosterUrl(id: CharacterId): string {
  return GAME_ASSETS.characterPosters[id] ?? GAME_ASSETS.characterPosters.su;
}
