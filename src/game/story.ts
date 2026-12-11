import { ENDINGS_MAP, resolveCareerEnding, resolvePartnerAtGraduation } from './endings-data';
import { CHARACTER_REGISTRY, getCharacterDef } from './characters';
import { buildHearingSceneForNode, ensureHearingState } from './hearing';
import { buildLocationRepeatVariant } from './location-variants';
import { ensureV27State } from './v27-ledger';
import { evaluateNo00Invariants, resolveV27Ending } from './v27-settlement';
import type {
  CharacterId,
  ChoiceOption,
  EndingId,
  HeroineCauseReport,
  HeroineEpilogueCard,
  SagaState,
  SceneBeat,
  SceneCard,
} from './types';

export { CAREER_ENDINGS_MAP, ENDINGS_MAP, resolveCareerEnding, resolvePartnerAtGraduation } from './endings-data';
export { buildPhoneFeedForSemester } from './phone-feed';

export const SEMESTER_LABELS: Record<number, string> = {
  1: '大一上',
  2: '大一下',
  3: '大二上',
  4: '大二下',
  5: '大三上',
  6: '大三下',
  7: '大四上',
  8: '大四下',
};

export const EPISODE_META: Record<
  number,
  { ep: string; title: string; subtitle: string; windowChar?: CharacterId; windowLabel?: string }
> = {
  1: { ep: '第一年 · 秋', title: '《初入华清》', subtitle: '梧桐 404 的第一场公开课' },
  2: {
    ep: '第一年 · 春',
    title: '《被抢走的署名》',
    subtitle: '明早九点的复核会，和老街的约定',
    windowChar: 'su',
    windowLabel: '大一下 · 复核会',
  },
  3: { ep: '第二年 · 秋', title: '《南苑剧场的灯光》', subtitle: '迎新晚会后台，与第一份收入' },
  4: {
    ep: '第二年 · 春',
    title: '《撞期的四十八小时》',
    subtitle: '商赛前夜与老街画展',
    windowChar: 'gu',
    windowLabel: '大二下 · 四十八小时',
  },
  5: {
    ep: '第三年 · 秋',
    title: '《写字楼天台的夜风》',
    subtitle: '第一次踏进职场，和冰可乐',
    windowChar: 'xia',
    windowLabel: '大三上 · 实习风波',
  },
  6: {
    ep: '第三年 · 春',
    title: '《雨夜与夏夜焰火》',
    subtitle: '南苑剧场合同风波，和星澜剧场广场',
    windowChar: 'jiang',
    windowLabel: '大三下 · 南苑剧场雨夜',
  },
  7: { ep: '第四年 · 秋', title: '《最后的答辩》', subtitle: '保研、求职还是创业，该做决定了' },
  8: { ep: '第四年 · 夏', title: '《星澜剧场前的夏天》', subtitle: '毕业照、散伙饭，与各自的远方' },
};

/** 每学期主线推进线索与高亮地标（自然口语，绝不剧透结果） */
export const EPISODE_QUEST_GUIDE: Record<
  number,
  { objective: string; focusLocIds: string[] }
> = {
  1: {
    objective: '开学公开课快到了，先在梧桐 404 准备一下，或去图书馆和老街逛逛。',
    focusLocIds: ['dorm', 'library'],
  },
  2: {
    objective: '听说经管课题组出了点状况，抽空去图书馆三楼或回 404 看看。',
    focusLocIds: ['library', 'dorm'],
  },
  3: {
    objective: '南苑剧场迎新晚会快开始了，可以去后台看看排练，或者先攒点生活费。',
    focusLocIds: ['live', 'dorm'],
  },
  4: {
    objective: '商赛和老街画展都赶在这周，先去创协和老街看看情况。',
    focusLocIds: ['venture', 'art'],
  },
  5: {
    objective: '大三开始忙起来了，去机房或工区多打磨一份实打实的履历吧。',
    focusLocIds: ['career', 'dorm'],
  },
  6: {
    objective: '临近初夏，南苑剧场的乐队和星澜夏夜音乐季都在紧锣密鼓筹备。',
    focusLocIds: ['live', 'venture'],
  },
  7: {
    objective: '大四答辩与秋招近在眼前，去把最后的准备收个尾。',
    focusLocIds: ['venture', 'career'],
  },
  8: {
    objective: '最后的毕业季，再去想去的地方走走，跟重要的人好好道个别。',
    focusLocIds: ['library', 'art'],
  },
};

/** 序章 · 跨过南校门：点击「踏入华清大学」后直接进入沉浸式互动剧场，告别一开局就丢进菜单 */
export function buildOpeningPrologueScene(state: SagaState, openingChoiceId?: string): SceneCard {
  const pName = state.playerName;
  const chosen = DAY1_OPENING_CHOICES.find((c) => c.id === openingChoiceId) ?? DAY1_OPENING_CHOICES[0];

  if (chosen.id === 'open_library') {
    return {
      id: 'prologue_day1',
      tag: '序章 · 九月华清',
      title: '九月，银杏初黄',
      location: '华清图书馆三楼',
      sceneKey: 'library',
      speakerId: 'su',
      mood: 'normal',
      beats: [
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          location: '华清南校门',
          sceneKey: 'titleCampus',
          cgKey: 'day1GateGinkgo',
          sfxTag: '九月报到日',
          text: '九月的风卷着几片早黄的银杏叶掠过华清南校门。你拖着行李箱走过明亮的校门大道，准备开启在这里的四年。',
        },
        {
          speakerName: '苏晚晴',
          speakerId: 'su',
          mood: 'normal',
          location: '华清图书馆三楼',
          sceneKey: 'library',
          cgKey: 'day1SuPen',
          text: '放好行李来到图书馆三楼，窗边穿米白开衫的女生轻轻把滚到脚边的蓝黑中性笔推回你桌沿：“同学，你的笔。高数预习卷第三题有点绕，靠窗光线好，你要不坐旁边？”',
        },
        {
          speakerName: '手机消息 · 周子昂',
          speakerId: 'mc',
          hideSprite: true,
          mood: 'normal',
          location: '华清图书馆三楼',
          sceneKey: 'library',
          cgKey: 'day1SuPen',
          text: `桌上的手机屏幕微微一亮，404 室友周子昂发来微信：“${pName}，你第一天就泡图书馆啊？别忘了下周开学公开课答辩，咱俩可得拿点真东西出来。”`,
        },
      ],
      story: '窗外银杏落了一地金黄，你的第一页从这里翻开。',
      options: [
        {
          id: 'pro_enter_lib',
          label: '向她道谢坐下，顺手记下公开课答辩日程',
          effects: { stats: { academic: 3 }, affinity: { su: 4 } },
          resolve: () => ({
            title: '靠窗的座位',
            location: '华清图书馆三楼',
            speakerId: 'su',
            mood: 'happy',
            sceneKey: 'librarySunset',
            story: '午后暖光落在摊开的草稿纸上。她合上书笑了笑：“金融数学，苏晚晴。以后三楼靠窗见。”',
          }),
        },
      ],
    };
  }

  if (chosen.id === 'open_club') {
    return {
      id: 'prologue_day1',
      tag: '序章 · 九月华清',
      title: '红砖墙与银杏叶',
      location: '红砖老街',
      sceneKey: 'artAlley',
      speakerId: 'lin',
      mood: 'happy',
      beats: [
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          location: '华清南校门',
          sceneKey: 'titleCampus',
          cgKey: 'day1GateGinkgo',
          sfxTag: '九月报到日',
          text: '九月的风吹过华清南校门。把行李放进宿舍后，你没急着啃书，而是顺着满地早黄的银杏叶拐出了校门。',
        },
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'happy',
          location: '红砖老街',
          sceneKey: 'artAlley',
          cgKey: 'day1LinAlley',
          text: '“咔嚓！”红砖老街墙根下，蹲在橘猫旁边的女生放下胶片相机，冲你笑出两颗小虎牙：“抱歉抱歉，刚才阳光落你肩上太好看了！我叫林鹿鸣，洗出来分你一张呀？”',
        },
        {
          speakerName: '手机消息 · 周子昂',
          speakerId: 'mc',
          hideSprite: true,
          mood: 'normal',
          location: '红砖老街',
          sceneKey: 'artAlley',
          cgKey: 'day1LinAlley',
          text: `兜里手机叮咚一响，404 室友周子昂发来语音：“${pName}你在哪儿逛呢？晚上早点回宿舍认门，下周开学公开课答辩还有硬仗要打呢。”`,
        },
      ],
      story: '老街的秋阳暖烘烘的，橘猫在墙头打了个哈欠。',
      options: [
        {
          id: 'pro_enter_art',
          label: '笑着和林鹿鸣加上好友，记下老街画室的位置',
          effects: { stats: { charm: 3 }, affinity: { lin: 4 } },
          resolve: () => ({
            title: '第一卷银杏胶片',
            location: '红砖老街',
            speakerId: 'lin',
            mood: 'happy',
            sceneKey: 'catAlleyCloseup',
            story: '林鹿鸣冲你挥挥胸前的复古相机：“说好啦，周末有空再来老街帮我拍胖总！”',
          }),
        },
      ],
    };
  }

  if (chosen.id === 'open_venture') {
    return {
      id: 'prologue_day1',
      tag: '序章 · 九月华清',
      title: '暮色路演厅',
      location: '华清创协路演厅',
      sceneKey: 'ventureHall',
      speakerId: 'gu',
      mood: 'normal',
      beats: [
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          location: '华清南校门',
          sceneKey: 'titleCampus',
          cgKey: 'day1GateGinkgo',
          sfxTag: '九月报到日',
          text: '拖着行李跨过华清南校门，路边“创协秋季招新路演”的指示牌引住了你的脚步。安顿好行李，你直奔路演报告厅。',
        },
        {
          speakerName: '顾知微',
          speakerId: 'gu',
          mood: 'normal',
          location: '华清创协路演厅',
          sceneKey: 'ventureHall',
          cgKey: 'day1GuLecture',
          text: '讲台上的黑发女生收起激光笔，目光落向提问区：“刚才指出现金流漏项的是哪位新生？——还算清醒。我叫顾知微，有胆量的话，这学期来创协试试。”',
        },
        {
          speakerName: '手机消息 · 周子昂',
          speakerId: 'mc',
          hideSprite: true,
          mood: 'normal',
          location: '华清创协路演厅',
          sceneKey: 'ventureHall',
          cgKey: 'day1GuLecture',
          text: `兜里手机震了一下，404 室友周子昂发来微信：“${pName}，你报到第一天就敢接创协会长的话？快回宿舍跟我细说，下周公开课答辩咱俩也得露一手！”`,
        },
      ],
      story: '报告厅的暖光亮起，台上大屏的数据曲线还在闪动。',
      options: [
        {
          id: 'pro_enter_ven',
          label: '接过创协招新简章，记下开学答辩日程',
          effects: { stats: { career: 3 }, affinity: { gu: 4 } },
          resolve: () => ({
            title: '初见锋芒',
            location: '华清创协路演厅',
            speakerId: 'gu',
            mood: 'happy',
            sceneKey: 'ventureBackstage',
            cgKey: 'guBackstagePitch',
            story: '顾知微离开讲台前微微侧眸：“在华清，光有热忱不够，拿出真本事再敲我的门。”',
          }),
        },
      ],
    };
  }

  return {
    id: 'prologue_day1',
    tag: '序章 · 九月华清',
    title: '梧桐 0 号楼 404',
    location: '梧桐 0 号楼 404',
    sceneKey: 'dormNight',
    speakerId: 'zhou',
    mood: 'happy',
    beats: [
      {
        speakerName: '旁白',
        speakerId: 'mc',
        mood: 'normal',
        location: '华清南校门',
        sceneKey: 'titleCampus',
        cgKey: 'day1GateGinkgo',
        sfxTag: '九月报到日',
        text: '九月的风吹过华清南校门。你拖着行李箱，顺着满地早黄的银杏大道走进校园，准备去新生报到处拿宿舍钥匙。',
      },
      {
        speakerName: '旁白',
        speakerId: 'mc',
        hideSprite: true,
        mood: 'normal',
        location: '梧桐 0 号楼 404',
        sceneKey: 'dormSunrise',
        cgKey: 'day1Dorm404Open',
        text: '拎着行李爬上四楼，推开梧桐 0 号楼 404 的木门——干净的上床下桌临窗排开，秋日阳光正斜斜照在新书桌上。',
      },
      {
        speakerName: '周子昂',
        speakerId: 'zhou',
        mood: 'happy',
        location: '梧桐 0 号楼 404',
        sceneKey: 'dormNight',
        cgKey: 'day1ZhouSoda',
        text: `“接着！”对面木质上铺探出半个身子，穿棒球夹克的男生随手抛来一罐挂满水珠的冰橘子汽水，“${pName}对吧？我叫周子昂，你那边书桌刚帮你擦过。听说咱院全是竞赛保送生，不过压线进来的，也没必要给谁当背景板。”`,
      },
      {
        speakerName: pName,
        speakerId: 'mc',
        mood: 'happy',
        location: '梧桐 0 号楼 404',
        sceneKey: 'dormNight',
        cgKey: 'day1SodaNotice',
        text: '拉开拉环，橘子汽水冒出一阵细密的凉雾。目光落在书桌软木板上刚钉好的开学公开课答辩通知——“嗯，先把根扎稳，剩下的路一步步走。”',
      },
    ],
    story: '窗外暮色漫过银杏枝头，书桌上的台灯亮了起来。',
    options: [
      {
        id: 'pro_enter_dorm',
        label: '和周子昂碰响汽水，走出 404 逛逛校园',
        effects: { stats: { career: 2, energy: 4 } },
        resolve: () => ({
          title: '你好，华清',
          location: '梧桐 0 号楼 404',
          speakerId: 'zhou',
          mood: 'happy',
          sceneKey: 'dormNight',
          story: '暮色漫过宿舍窗台，楼下银杏大道的路灯一盏盏亮起。你的手机微微一震，新学期的消息与故事，正在门外等你。',
        }),
      },
    ],
  };
}

export interface Day1OpeningChoice {
  id: string;
  label: string;
  shortLabel: string;
  teaser: string;
  speakerId?: CharacterId | 'mc';
  sceneKey: string;
  tag: string;
  effects: NonNullable<ChoiceOption['effects']>;
}

export const DAY1_OPENING_CHOICES: Day1OpeningChoice[] = [
  {
    id: 'open_solo',
    label: '先回梧桐 404安顿下来，跟室友聊聊大学规划',
    shortLabel: '回梧桐 404 宿舍',
    teaser: '先在华清把学业和第一桶金的底牌攥在自己手里。',
    speakerId: 'mc',
    sceneKey: 'dormNight',
    tag: '梧桐 404',
    effects: {
      stats: { academic: 6, career: 6, wealth: 5, energy: -4 },
      setFlags: ['mc_solo_opener'],
    },
  },
  {
    id: 'open_library',
    label: '钻进华清图书馆三楼，找个靠窗位先翻翻教材',
    shortLabel: '去图书馆三楼',
    teaser: '窗外银杏正黄，她轻声一句“这道级数题我刚好写过”，推开了故事第一页。',
    speakerId: 'su',
    sceneKey: 'library',
    tag: '图书馆',
    effects: {
      stats: { academic: 8, energy: -5 },
      affinity: { su: 10 },
      trust: { su: 8 },
      grantKeepsake: {
        charId: 'su',
        keepsakeId: 'su_k1',
        memoryText: '开学第一天，苏晚晴在图书馆三楼借你一支蓝黑笔，还把红笔高数错题本递给了你。',
      },
    },
  },
  {
    id: 'open_club',
    label: '拐进银杏老街，在红砖墙角晒晒太阳',
    shortLabel: '逛银杏老街',
    teaser: '娇小的女孩露出小虎牙笑得发亮，说要把华清的猫和秋天都画进绘本里。',
    speakerId: 'lin',
    sceneKey: 'artAlley',
    tag: '银杏老街',
    effects: {
      stats: { charm: 7, network: 5, energy: -5 },
      affinity: { lin: 10 },
      trust: { lin: 8 },
      grantKeepsake: {
        charId: 'lin',
        keepsakeId: 'lin_k1',
        memoryText: '报到日午后，林鹿鸣把第一卷刚洗好的银杏胶片照悄悄夹进了你的教材里。',
      },
    },
  },
  {
    id: 'open_venture',
    label: '去阶梯报告厅旁听创协招新宣讲会',
    shortLabel: '听创协宣讲会',
    teaser: '全场鸦雀无声，只有台上的黑西装会长挑了挑眉：“有意思，散会留个联系方式。”',
    speakerId: 'gu',
    sceneKey: 'ventureHall',
    tag: '创协路演厅',
    effects: {
      stats: { career: 9, network: 6, energy: -6 },
      unlockChar: 'gu',
      affinity: { gu: 12 },
      trust: { gu: 10 },
      grantKeepsake: {
        charId: 'gu',
        keepsakeId: 'gu_k1',
        memoryText: '大一宣讲会上你一针见血点出财务漏洞，顾知微亲手把银灰创协核心徽章放进你掌心。',
      },
    },
  },
];

export const ROOMMATE_TIPS: Record<number, string> = {
  1: '周子昂叼着烤肠：“兄弟，咱压线进华清别怂！先稳住高数别挂科，隔壁班那个关系户陈思远看着就不靠谱，离他远点。”',
  2: '周子昂压低声音：“听说苏晚晴和陈思远分一个课题组了？陈思远整天在球场装大款一页代码没写，这学期期末绝对要出幺蛾子！”',
  3: '周子昂敲着键盘：“大二开始别总伸手管家里要钱啦，咱去梧桐 404搞点技术副业赚第一桶金！对了，迎新晚会那个摇滚主唱姐们贼帅。”',
  4: '周子昂急吼吼冲进门：“大事不妙！创协陆明哲听说被对面挖角了，美院林鹿鸣又被黑心文创发帖造谣——这两边撞同一周，你可得想清楚帮谁还是专心顾自己！”',
  5: '周子昂竖起大拇指：“大三了哥们！前两年事业或学业够硬就能杀进顶级大厂暑期实习，听说隔壁985有个叫夏柠的狠角色也在抢转正名额！”',
  6: '周子昂递来一把黑伞：“外面下大暴雨了，南苑剧场那边听说江映月被皮包厂牌拿三十万违约金逼宫！星澜夏夜焰火也快到了，心里偏爱谁，还是决定独自登顶，该有答案了。”',
  7: '周子昂拍你肩膀：“最后一年！直博、大厂SP、创业天使轮或者稳健求职，全看你四年攒的底牌——别实力不够还硬梭哈创业啊，真会爆雷的！”',
  8: '周子昂红着眼眶笑：“一转眼都要穿学士服拍毕业照了，不管你选了挚爱、知己满堂还是独行天下，咱 404 的兄弟永远敬你一杯！”',
};



export function findExEligiblePartner(state: SagaState): CharacterId | null {
  const locked = resolvePartnerAtGraduation(state);
  if (locked) {
    const cs = state.characters[locked];
    if (cs && cs.unlocked && !cs.alienated && cs.windowStatus === 'saved' && cs.affinity >= 80 && cs.trust >= 72) {
      return locked;
    }
    return null;
  }
  return null;
}

/**
 * 毕业因果溯源：在结局里点任意女主“为什么最后成了 XX？”，精确定位到真正改写关系的那一步！
 */
export function explainHeroineCause(state: SagaState, charId: CharacterId): HeroineCauseReport {
  const def = getCharacterDef(charId);
  const cs = state.characters[charId];
  const partnerId = state.endingPartnerId ?? resolvePartnerAtGraduation(state);
  const logs = (state.relationshipLogs ?? []).filter((l) => l.charId === charId);
  const breakLog = logs.find((l) => l.event === 'break');
  const confessLog = logs.find((l) => l.event === 'confess');
  const ep = computeHeroineEpilogues(state).find((e) => e.charId === charId);
  const outcomeLabel = ep?.badge ?? '毕业去向';

  // 1. 最终携手成为唯一挚爱
  if (partnerId === charId) {
    return {
      charId,
      name: def.name,
      outcomeLabel,
      turningSemester: confessLog?.semester ?? 6,
      turningLabel: confessLog ? `${confessLog.semesterLabel} · 确认心意` : '大三下 · 星澜夏夜焰火',
      reason: confessLog
        ? `${confessLog.summary}，且之后没有发生任何背弃或疏离，因此你们顺理成章携手走到了毕业典礼。`
        : `你守住了她的关键时间窗并与她建立了最高信任，大三下后你们彼此认定，并肩迎来毕业。`,
      recommendedKind: 'milestone',
    };
  }

  // 2. 曾确认过她，但后来某一步真正改变了关系
  if (breakLog) {
    return {
      charId,
      name: def.name,
      outcomeLabel,
      turningSemester: breakLog.semester,
      turningLabel: `${breakLog.semesterLabel} · 关系转折点`,
      reason: `你原本已和${def.name}走得很近，但在${breakLog.semesterLabel}：${breakLog.summary}——正是这一步改写了你们的结局。`,
      recommendedKind: 'milestone',
    };
  }

  // 3. 成了「一生知己」：精确定位到星澜夏夜焰火告白
  if (ep?.outcome === 'confidante') {
    if (partnerId && partnerId !== charId) {
      const chosenName = getCharacterDef(partnerId).name;
      return {
        charId,
        name: def.name,
        outcomeLabel,
        turningSemester: 6,
        turningLabel: '大三下 · 星澜夏夜焰火告白',
        reason: `你守住了${def.name}的关键难关，两人早已是生死之交；但在大三下「星澜夏夜焰火」，你把唯一的告白交给了${chosenName}。${def.name}由衷祝福你们，作为一生挚友站在了毕业星澜剧场旁。`,
        recommendedKind: 'milestone',
      };
    }
    if (state.flags.includes('solo_vow_active')) {
      return {
        charId,
        name: def.name,
        outcomeLabel,
        turningSemester: 6,
        turningLabel: '大三下 · 星澜夏夜焰火',
        reason: `你和${def.name}并肩跨过了难关，但在大三下星澜剧场焰火下，你宣告「二十二岁以前先去看山顶风光」。她尊重你的清醒，以一生挚友的身份继续与你同行。`,
        recommendedKind: 'milestone',
      };
    }
    return {
      charId,
      name: def.name,
      outcomeLabel,
      turningSemester: 6,
      turningLabel: '大三下 · 星澜夏夜焰火',
      reason: `大三下那场夏夜暴雨里，你冲去了南苑剧场替江映月拆解合约危机，没有去星澜剧场向${def.name}开口确认心意。你们把那份默契留在心里，成了最铁的一生挚友。`,
      recommendedKind: 'milestone',
    };
  }

  // 4. 夏柠未解锁（大三上未达大厂门槛）
  if (charId === 'xia' && !cs.unlocked) {
    return {
      charId,
      name: def.name,
      outcomeLabel,
      turningSemester: 5,
      turningLabel: '大三上 · 大厂暑期实习门槛',
      reason: '进入大三上时你的事业履历或学业绩点尚未达到头部大厂门槛，因此没能和夏柠在工区相遇——她在平行世界里依然凭一己之力杀出了 SSP。',
      recommendedKind: 'semester',
    };
  }

  // 5. 错过她的不可逆命运窗口 / 被疏离
  const winSem = def.windowSemester;
  const winMeta = EPISODE_META[winSem];
  const hasChoiceSnap = state.treeSnapshots.some((s) => s.semester === winSem && s.kind === 'choice');
  return {
    charId,
    name: def.name,
    outcomeLabel,
    turningSemester: winSem,
    turningLabel: `${SEMESTER_LABELS[winSem]} · ${winMeta?.title ?? def.windowLabel}`,
    reason: cs.alienated
      ? `在${SEMESTER_LABELS[winSem]}的${winMeta?.title ?? '关键夜'}，你选择了明哲保身沉默退让，彻底伤透了她的信任。`
      : `在${SEMESTER_LABELS[winSem]}「${def.windowLabel}」这一不可逆节点，你走向了别的方向没能陪在她身边。那扇门合上之后，两人便成了体面擦肩的校友。`,
    recommendedKind: hasChoiceSnap ? 'choice' : 'milestone',
  };
}

/**
 * 毕业片尾「5 位女主三态众生相档案」：
 * 绝不搞“离了男主女生就惨”的扁平设计——包含「携手巅峰」「独自盛开（无你亦精彩）」「现实遗憾」三种自然走向！
 */
export function computeHeroineEpilogues(state: SagaState): HeroineEpilogueCard[] {
  const partnerId = state.endingPartnerId ?? resolvePartnerAtGraduation(state);
  const list: HeroineEpilogueCard[] = [];

  const v27 = ensureV27State(state);
  for (const def of CHARACTER_REGISTRY) {
    const cs = state.characters[def.id];
    const rel = v27.relations[def.id as 'su' | 'lin' | 'gu' | 'jiang' | 'xia'];
    const isPartner = partnerId === def.id;
    const isSaved = cs.windowStatus === 'saved' && !cs.alienated;

    if (rel?.role === 'EX_AMICABLE') {
      list.push({
        charId: def.id,
        name: def.name,
        outcome: 'confidante',
        badge: '体面旧友',
        headline: '各自奔赴山海 · 珍重彼此的最好年华',
        story: `毕业前夕你们坦诚聊透了各自的人生方向，没有争吵与敷衍，体面退回彼此祝福的位置。${def.name}带着你的祝愿奔赴新程，偶尔翻起旧照，依然笑得坦然。`,
        mood: 'happy',
      });
      continue;
    }

    const ep7Track = state.v27?.ep7Track ?? (
      state.flags.includes('route_acad')
        ? 'phd'
        : state.flags.includes('route_tech')
          ? 'bigtech'
          : state.flags.includes('route_steady')
            ? 'stable'
            : state.flags.includes('startup_succeeded') || state.flags.includes('startup_failed')
              ? 'startup'
              : null
    );
    const isPartnerAdversity =
      state.failCount === 2 ||
      state.v27?.startupOutcome === 'BANKRUPT' ||
      state.flags.includes('startup_failed');
    const partnerBadge = isPartnerAdversity ? '🌟 逆风相守' : '🌟 唯一挚爱';

    if (def.id === 'su') {
      if (isPartner) {
        list.push({
          charId: 'su',
          name: '苏晚晴',
          outcome: 'partner',
          badge: partnerBadge,
          headline: isPartnerAdversity
            ? '低谷里稳稳牵手 · 陪你翻过延毕或止损这一页'
            : ep7Track === 'phd'
              ? '顶尖名校金融数学直博 · 学术同行的梧桐之约'
              : '金融数学深造启程 · 跨赛道相守的梧桐之约',
          story: isPartnerAdversity
            ? '哪怕遇上延毕补修或创业止损，她没有半句责怪，只是把整理好的规划笔记塞进你背包：“复核会那天你替我扛住了最难的一关，现在换我陪你重新起步。”'
            : '复核会一战清白翻盘后，她稳稳拿下春季科研拔尖专项奖与名校深造资格；父亲病情康复，清冷学委如今只在你面前笑得毫无防备。',
          mood: 'happy',
        });
      } else if (isSaved || cs.affinity >= 52) {
        list.push({
          charId: 'su',
          name: '苏晚晴',
          outcome: 'confidante',
          badge: '✨ 一生知己',
          headline: '保研顶尖名校金融数学 · 终身学术战友',
          story: '当年你帮她合法取证打赢抄袭复核会，她一直记在心里。毕业前她把整理好的全套研究笔记留给了你：“以后有难题，随时找我。”',
          mood: 'happy',
        });
      } else if (state.stats.academic >= 55 || state.flags.includes('su_hint_given')) {
        list.push({
          charId: 'su',
          name: '苏晚晴',
          outcome: 'independent',
          badge: '🧭 独自盛开',
          headline: '错失春季科研拔尖专项奖却靠硬实力杀进欧洲全奖直博',
          story: '大一下那场风波你没能插手，她凭残存的手写草稿勉强保住学籍，虽痛失当年春季科研拔尖专项奖背上助学贷，却靠惊人狠劲大四拿下海外全奖直博。登机前她给你发了句客气的“毕业快乐”。',
          mood: 'normal',
        });
      } else {
        list.push({
          charId: 'su',
          name: '苏晚晴',
          outcome: 'regret',
          badge: '🌧️ 青春遗憾',
          headline: '春季科研拔尖专项奖落空 · 暂别学术梦想替家还债',
          story: '大一下缺少关键时间戳证据，陈思远抢功得逞。苏晚晴为尽快替父亲凑齐医药费，大四含泪放弃了最热爱的数学深造，签下一家极卷的基层金融外包岗，从此把草稿纸封进了箱底。',
          mood: 'worried',
        });
      }
    } else if (def.id === 'lin') {
      if (isPartner) {
        list.push({
          charId: 'lin',
          name: '林鹿鸣',
          outcome: 'partner',
          badge: partnerBadge,
          headline: isPartnerAdversity
            ? '老街画室暖灯常亮 · 陪你慢半拍重新出发'
            : '老街绘本画室主理人 · 与你守住盛夏',
          story: isPartnerAdversity
            ? '面对延毕或创业止损的低潮，娇小的她把画室靠窗那张大书桌清空留给你，递来一罐冰汽水笑出小虎牙：“慢半拍没关系，只要身边还是同一个人。”'
            : '原创华清校猫绘本销量破万，父母彻底改观不再催她回老家。娇小的她踮脚把小画室钥匙放进你手心，笑得露出小虎牙。',
          mood: 'happy',
        });
      } else if (isSaved || cs.affinity >= 52) {
        list.push({
          charId: 'lin',
          name: '林鹿鸣',
          outcome: 'confidante',
          badge: '✨ 一生知己',
          headline: '签约畅销插画师 · 永远替你留一张画展VIP票',
          story: '撕碎周总监造谣后的画展让她一炮而红，顺利留在华清城扎根。毕业那天她给你洗了一大本胶片相册：“以后你创业或上班累了，随时来我画室撸猫！”',
          mood: 'happy',
        });
      } else if (cs.unlocked && cs.affinity >= 30 && !cs.alienated) {
        list.push({
          charId: 'lin',
          name: '林鹿鸣',
          outcome: 'independent',
          badge: '🧭 独自盛开',
          headline: '赔小钱止损 · 转型高薪游戏商业原画师',
          story: '大二下你没来得及去画室帮她，她在学姐提醒下咬牙赔了一笔钱及时解约，改行去做商业游戏原画。大四她靠自己实现经济独立留在城市，只是朋友圈里再也很少发银杏和橘猫了。',
          mood: 'normal',
        });
      } else {
        list.push({
          charId: 'lin',
          name: '林鹿鸣',
          outcome: 'regret',
          badge: '🌧️ 青春遗憾',
          headline: '被甲方网暴劝退 · 回小城考编锁起胶片机',
          story: '大二下那场造谣风波没人替她撑腰，小虎牙女孩哭肿了眼睛。大三寒假她顺从父母安排报了考编班，毕业后安静回到老家上班，那台陪了她两年的复古胶片机永远锁进了抽屉深处。',
          mood: 'worried',
        });
      }
    } else if (def.id === 'gu') {
      if (isPartner) {
        const guIsCoFounder = ep7Track === 'startup' && !isPartnerAdversity;
        list.push({
          charId: 'gu',
          name: '顾知微',
          outcome: 'partner',
          badge: partnerBadge,
          headline: isPartnerAdversity
            ? '体面清算逆风相守 · 陪你复盘重搭下一局'
            : guIsCoFounder
              ? '赢下三年赌约 · 与你并肩的联合创始人'
              : '创投一线与各自赛道的顶峰同盟',
          story: isPartnerAdversity
            ? '即便遇到延毕或创业资金链断裂止损，她没有退场，反而摘下无框眼镜陪你一条条复盘：“我认定的从来不是永不跌倒的人，而是跌倒后照样站得直的搭档。”'
            : guIsCoFounder
              ? '天使轮与真实业务闭环双双落地，高冷御姐当众赢下家族赌约。她摘下无框眼镜靠在你肩头：“从大二那 48 小时起，你就是我唯一敢托付后背的人。”'
              : '她凭独立战绩赢下家族赌约杀入创投一线，你在学术、工程或实业赛道独当一面——不必绑在同一张股权书上，在各自顶峰并肩是最稳的同盟。',
          mood: 'happy',
        });
      } else if (isSaved || cs.affinity >= 52) {
        list.push({
          charId: 'gu',
          name: '顾知微',
          outcome: 'confidante',
          badge: '✨ 一生知己',
          headline: '创投圈新锐女合伙人 · 你的最强商业盟友',
          story: '她漂亮赢下与父亲的赌约，毕业前亲手递给你一张私人名片：“第二部职场见。不管你想融资还是拆局，我的电话随时为你开机。”',
          mood: 'happy',
        });
      } else if (!cs.alienated && !state.flags.includes('gu_betrayed')) {
        list.push({
          charId: 'gu',
          name: '顾知微',
          outcome: 'independent',
          badge: '🧭 独自盛开',
          headline: '无需谁拯救！单枪匹马杀进香港顶级投行',
          story: '大二下你没去帮她，但顾知微从来不是弱者——她冷血砍掉叛逃的技术模块，靠极强谈判手腕单杀香港顶级投行，独自赢下三年赌约！毕业酒会上她朝你遥遥举杯，冷艳、客气、像两位陌路精英。',
          mood: 'normal',
        });
      } else {
        list.push({
          charId: 'gu',
          name: '顾知微',
          outcome: 'regret',
          badge: '🌧️ 青春遗憾',
          headline: '信任崩塌输掉赌约 · 远赴海外家族信托',
          story: '关键时刻的合作破裂让项目流产，她输掉了与父亲的三年赌约。毕业前夕她安静注销了创协账号飞往海外，只留下一条简短留言：“是我高估了人性，保重。”',
          mood: 'worried',
        });
      }
    } else if (def.id === 'jiang') {
      if (isPartner) {
        list.push({
          charId: 'jiang',
          name: '江映月',
          outcome: 'partner',
          badge: partnerBadge,
          headline: isPartnerAdversity
            ? '舞台断电也能清唱 · 雨后晚风里不离不弃'
            : '星夜草坪音乐节主唱 · 专属你的星夜合奏',
          story: isPartnerAdversity
            ? '遭遇延毕或创业止损的当晚，她背着酒红电吉他拉你坐在星澜剧场外的晚风里碰响汽水瓶：“舞台断电都能清唱完，人生慢半拍算什么？我陪你接着唱。”'
            : '撕毁十年卖身约后她彻底发光，签约优质独立厂牌发行首张专辑。草坪星海合唱时，她背着酒红电吉他侧身与你并肩扬起嘴角。',
          mood: 'happy',
        });
      } else if (isSaved || cs.affinity >= 52) {
        list.push({
          charId: 'jiang',
          name: '江映月',
          outcome: 'confidante',
          badge: '✨ 一生知己',
          headline: '爆火独立摇滚主唱 · 永久第一排留座',
          story: '她把首张黑胶专辑编号 001 寄给了你：“当年雨夜要不是你和兄弟们拉我一把，我早把吉他砸了！以后巡演到你城市，第一排永远留给你。”',
          mood: 'happy',
        });
      } else if (cs.unlocked && cs.affinity >= 28 && !cs.alienated) {
        list.push({
          charId: 'jiang',
          name: '江映月',
          outcome: 'independent',
          badge: '🧭 独自盛开',
          headline: '众筹打赢解约官司 · 南方巡演的酷飒制作人',
          story: '雨夜你没能赶到排练室，她和乐队老铁咬牙众筹打了一年官司。虽错过了黄金流量期，但她剪掉长发转型独立制作人，在南方小 Livehouse 里依然固执而滚烫地唱着自己的歌。',
          mood: 'normal',
        });
      } else {
        list.push({
          charId: 'jiang',
          name: '江映月',
          outcome: 'regret',
          badge: '🌧️ 青春遗憾',
          headline: '困于违约金与声带旧伤 · 退居幕后写口水商单',
          story: '独自吞下三十万卖身约的逼宫后，她的声带旧伤在焦虑中复发。毕业后她被迫退居幕后给网红写千篇一律的商业编曲，那把酒红电吉他再也没在舞台灯光下响起过。',
          mood: 'worried',
        });
      }
    } else if (def.id === 'xia') {
      if (isPartner) {
        const xiaIsDualSp =
          ep7Track === 'bigtech' && !state.flags.includes('ep5_campus_308_lab') && !isPartnerAdversity;
        list.push({
          charId: 'xia',
          name: '夏柠',
          outcome: 'partner',
          badge: partnerBadge,
          headline: isPartnerAdversity
            ? '逆风回滚不退场 · 陪你重构下一局的硬核搭档'
            : xiaIsDualSp
              ? '同城双 SP 战友 · 从宿敌变成一辈子搭档'
              : '跨校开源知己 · 各自赛道的硬核技术搭档',
          story: isPartnerAdversity
            ? '哪怕遇上延毕或创业止损，她拍下两罐冰可乐一边毒舌帮你改架构一边寸步不离地兜底：“这波算你欠姐一顿夜宵，补齐短板咱俩下一局再杀回去！”'
            : xiaIsDualSp
              ? '凌晨三点天台并肩反杀甩锅主管的那夜彻底改写了你们的关系。如今两份顶级 SP Offer 并排摆在桌上，你们笑着碰响了第一千零一罐冰可乐。'
              : '从燕园开源社区 Lemon_X 到各自赛道的技术核心，哪怕不在同一栋写字楼打卡，代码仓库和周末天台的冰可乐永远替彼此留着位置。',
          mood: 'happy',
        });
      } else if (isSaved || (cs.unlocked && cs.affinity >= 52 && !cs.alienated)) {
        list.push({
          charId: 'xia',
          name: '夏柠',
          outcome: 'confidante',
          badge: '✨ 一生知己',
          headline: '大厂核心组最年轻骨干 · 随时能托底的硬核盟友',
          story: '你们把当初针锋相对的火药味变成了业界最铁的战友情。毕业前她发来消息：“以后在职场碰见甩锅老油条，记得摇我，老娘帮你在后台抓日志！”',
          mood: 'happy',
        });
      } else if (!cs.unlocked) {
        list.push({
          charId: 'xia',
          name: '夏柠',
          outcome: 'independent',
          badge: '🧭 独自盛开',
          headline: '平行世界独立封神！秋招宣讲台上的大厂 SSP 女王',
          story: '大三你没进入那条大厂实习线，压根未曾与她共事——但她完全不需要任何人拯救！她凭一己之力掀翻甩锅主管转岗核心架构组拿下最高档 SSP。秋招宣讲会上她意气风发站在聚光灯下，而台下的你只是茫茫听众之一。',
          mood: 'happy',
        });
      } else {
        list.push({
          charId: 'xia',
          name: '夏柠',
          outcome: 'regret',
          badge: '🌧️ 青春遗憾',
          headline: '独自抗锅痛失转正 · 天台放下冰可乐删掉好友',
          story: '你在关键时刻选择了明哲保身沉默签字，她独自扛下线上事故锅痛失转正名额。离职那天她在天台栏杆上留下一罐没开封的冰可乐：“华清的高材生，原来也这么会算计。”从此天涯陌路。',
          mood: 'worried',
        });
      }
    }
  }

  return list;
}

export function getExEpilogueText(state: SagaState, partnerId: CharacterId | null): string {
  const partnerName = partnerId ? getCharacterDef(partnerId).name : '挚爱';
  return `星澜剧场烟火在华清夜空层层绽放。${state.playerName}回望这四年——从梧桐 404压线进校的小透明，到一次次用合法底气与硬实力守住自己和身边人的尊严。身侧是携手共赴未来的${partnerName}，不远处当年并肩破局的知己们正举杯朝你大笑招手。这一夜，属于华清的黄金时代正式写入你们的人生履历。`;
}

/**
 * 自由行动回合的 6 大可视化场景（含男主专属「梧桐 404 大主线」+ 5 位女主主场）
 * 每张卡片均配置多幕对话分镜 beats，点击画面实时切换表情与台词，交互感拉满！
 */
export function buildLocationScene(locId: string, state: SagaState): SceneCard {
  const sem = state.semester;
  const pName = state.playerName;
  const visits = (state.locationVisits?.[locId] ?? 0) + 1;
  const optCount = (id: string) => state.optionCounts?.[id] ?? 0;

  // 除大一上首次撞破苏晚晴便利店秘密外，第 2/3 次回访同地标自动轮换全新场景、实景原画与事件（绝不重复同图同结果！）
  const preserveSuFirstSecret =
    locId === 'library' &&
    sem === 1 &&
    state.characters.su.windowStatus !== 'missed' &&
    !state.flags.includes('su_secret_seen');
  if (!preserveSuFirstSecret && (visits - 1) % 3 !== 0) {
    const repeatScene = buildLocationRepeatVariant(locId, state, visits);
    if (repeatScene) return repeatScene;
  }

  // 1. 梧桐 0 号楼 404 宿舍 · 日常起居、志趣与个人成长（可学习、做项目、开黑、看小说、夜宵，连选同一项剧情各不相同！）
  if (locId === 'dorm') {
    const studyCnt = optCount('dorm_study') + optCount('dorm_late_paper');
    const sideCnt = optCount('dorm_side') + optCount('dorm_late_proj');
    const gameCnt = optCount('dorm_game') + optCount('dorm_late_game');
    const novelCnt = optCount('dorm_novel') + optCount('dorm_late_novel');
    const restCnt = optCount('dorm_rest') + optCount('dorm_late_recover');

    if (sem <= 2) {
      const hasSideTool = state.flags.includes('dorm_tool_launched') || state.sideIncomeActive;
      const hasGrind = state.flags.includes('dorm_study_grind');
      const dormOpeningBeats: SceneBeat[] =
        gameCnt >= 2 && visits % 2 === 0
          ? [
              {
                speakerName: '周子昂',
                speakerId: 'zhou',
                mood: 'happy',
                sceneKey: 'dormNight',
                sfxTag: '梧桐 404',
                text: `周子昂把电竞耳机挂在脖子上晃了晃：“${pName}，咱俩上周那波下路双排直接把隔壁楼打服了！院队队长刚才还私信问咱俩报不报高校联赛呢。”`,
              },
            ]
          : novelCnt >= 2 && visits % 2 === 1
            ? [
                {
                  speakerName: '周子昂',
                  speakerId: 'zhou',
                  mood: 'normal',
                  sceneKey: 'dormNight',
                  sfxTag: '梧桐 404',
                  text: `上铺床帘后面还亮着一点暖黄夹灯。周子昂探头笑了一声：“${pName}，你这周追完三本大部头了，真不打算自己开个文档写两章？”`,
                },
              ]
            : visits >= 2 && hasSideTool
              ? [
                  {
                    speakerName: '周子昂',
                    speakerId: 'zhou',
                    mood: 'happy',
                    sceneKey: 'dormDeskCoding',
                    sfxTag: '梧桐 404',
                    text: `周子昂把手机屏幕凑到你台灯底下：“${pName}你看后台！咱俩上次撸的选课提醒工具今天又涨了四百多校内用户，文印店老板还问能不能续费置顶！”`,
                  },
                  {
                    speakerName: pName,
                    speakerId: 'mc',
                    mood: 'happy',
                    sceneKey: 'dormDeskCoding',
                    text: '你把贴着便签的记账本翻过一页：“有真实需求才算起步。今晚接着改功能，还是换点别的做？”',
                  },
                ]
              : visits >= 2 && hasGrind
                ? [
                    {
                      speakerName: '周子昂',
                      speakerId: 'zhou',
                      mood: 'normal',
                      sceneKey: 'dormNight',
                      sfxTag: '梧桐 404',
                      text: `书桌上那摞写满批注的英文教材已经翻卷了边。周子昂从上铺探出半个脑袋：“${pName}，你这周都快把高数习题册翻烂了，今晚还接着熬吗？”`,
                    },
                  ]
                : [
                    {
                      speakerName: '周子昂',
                      speakerId: 'zhou',
                      mood: 'normal',
                      sceneKey: 'dormNight',
                      sfxTag: '梧桐 404',
                      text: `“${pName}，今晚这会儿还早呢！隔壁寝室刚喊着凑五排，你是准备刷题、折腾点小项目，还是咱俩开两局？”`,
                    },
                    {
                      speakerName: pName,
                      speakerId: 'mc',
                      mood: 'happy',
                      sceneKey: 'dormNight',
                      text: '台灯把上床下桌照得暖融融的。大学的第一年才刚开始，今晚的时间全由你自己支配。',
                    },
                  ];

      return {
        id: `loc_dorm_${sem}_${visits}`,
        tag: '梧桐 0 号楼 404',
        title: visits >= 2 && hasSideTool ? '404 的第一张校园收款码' : '梧桐 404 的晚间时光',
        location: '梧桐 0 号楼 404 宿舍',
        sceneKey: visits >= 2 && hasSideTool ? 'dormDeskCoding' : 'dormNight',
        speakerId: 'zhou',
        mood: 'happy',
        beats: dormOpeningBeats,
        story: '暖黄台灯照着上床下桌的小天地，今晚你想怎么过？',
        options: [
          {
            id: 'dorm_study',
            label:
              studyCnt === 0
                ? '在台灯下啃完高数和英文教材，把底子打牢'
                : studyCnt === 1
                  ? '整理错题集，把上回卡住的几道证明题重推一遍'
                  : '刷完历年期中真题卷，顺手给室友划了几道重点',
            isSolo: true,
            effects: { stats: { academic: 12, energy: -10 }, setFlags: ['dorm_study_grind'] },
            resolve: () => {
              const variants = [
                {
                  title: '梧桐 404 的凌晨两点半',
                  story:
                    '你把最绕的三章推导全啃透了，合上台灯时窗外已经安静下来。周子昂迷迷糊糊竖了个大拇指：“哥们，明年奖学金没你我不服。”',
                },
                {
                  title: '翻卷了边的草稿纸',
                  story:
                    '第二回对着同一本习题册复盘，上次卡了两小时的边界条件居然十分钟就打通了。笔芯写空了半管，心里沉甸甸地踏实。',
                },
                {
                  title: '404 的考前小讲堂',
                  story:
                    '你顺手把整学期题型画成了两页思维导图，连对面床本来准备通宵打游戏的室友都爬下来抄了半小时笔记，直呼“404 有你真是福气”。',
                },
              ];
              const pick = variants[studyCnt % variants.length];
              return {
                title: pick.title,
                speakerId: 'mc',
                mood: 'happy',
                sceneKey: 'dormNight',
                cgKey: 'dormLatenightStudy',
                story: pick.story,
              };
            },
          },
          {
            id: 'dorm_side',
            label:
              sideCnt === 0
                ? '和周子昂折腾校园工具小程序，赚第一笔生活费'
                : sideCnt === 1
                  ? '迭代校园工具 2.0，接下周边文印店的定制单'
                  : '把工具后台改成自动化分发，顺手开了个技术接单群',
            isSolo: true,
            effects: {
              stats: { career: 9, wealth: 10, energy: -11 },
              setFlags: ['side_income_started', 'dorm_tool_launched'],
            },
            resolve: () => {
              const variants = [
                {
                  title: '第一笔不靠家里的进账',
                  story:
                    '你们熬夜撸出的选课提醒小工具在华清校内群火了一把，接了两个校园商户单子，到手第一笔体面进账！两人击拳庆祝，以后不用总看生活费余额发愁了。',
                },
                {
                  title: '越滚越稳的小账本',
                  story:
                    '2.0 版本上线不到两天，校内群转发比上次翻了一倍。文印店老板爽快续了三个月置顶费，上床下桌的小书桌第一次有了工作室的味道。',
                },
                {
                  title: '口口相传的校园口碑',
                  story:
                    '邻院学长顺着工具底部的联系方式找上门来外包数据看板。这回你们谈妥了分阶段报价，再也不是大一刚进门时啥都不懂的新手了。',
                },
              ];
              const pick = variants[sideCnt % variants.length];
              return {
                title: pick.title,
                speakerId: 'zhou',
                mood: 'happy',
                sceneKey: 'dormDeskCoding',
                cgKey: 'dormSideHustle',
                story: pick.story,
              };
            },
          },
          {
            id: 'dorm_game',
            label:
              gameCnt === 0
                ? '戴上耳机拉周子昂开黑双排，痛快冲几把排位'
                : gameCnt === 1
                  ? '和 404 全寝五排约战隔壁楼，打一场宿舍杯友谊赛'
                  : '报名华清校内电竞选拔赛，和周子昂连夜磨合套路',
            effects: {
              stats: { energy: 12, network: 6, charm: 3, wealth: -2 },
              setFlags: ['played_dorm_games'],
            },
            resolve: () => {
              const variants = [
                {
                  title: '梧桐 404 的深夜五杀',
                  story:
                    '键盘敲得噼啪作响，周子昂一嗓子差点把宿管阿姨喊上楼。你们一波极限翻盘拿下连胜，摘下耳机喝一口冰橘子汽水，一星期的疲惫瞬间清零。',
                },
                {
                  title: '横扫隔壁 405 寝室',
                  story:
                    '这场宿舍楼内战吸引来半层楼围观。你冷静指挥两波关键团战直接一波推平水晶，隔壁寝室愿赌服输承包了明早全屋豆浆油条。',
                },
                {
                  title: '高校联赛的入场券',
                  story:
                    '校内海选赛连克三支种子队！赛后电竞社社长专门跑来加你俩微信，说你们的临场指挥和配合意识完全够打全国高校联赛正赛。',
                },
              ];
              const pick = variants[gameCnt % variants.length];
              return {
                title: pick.title,
                speakerId: 'zhou',
                mood: 'happy',
                sceneKey: 'dormNight',
                cgKey: 'dormGaming',
                story: pick.story,
              };
            },
          },
          {
            id: 'dorm_novel',
            label:
              novelCnt === 0
                ? '拉上床帘窝在上铺，开着小夹灯追完一本热门网文'
                : novelCnt === 1
                  ? '在上铺被窝里啃完一部硬核科幻长篇，顺手写了几页读后感'
                  : '灵感上头，躲在被窝里用手机敲下自己的第一万字大纲',
            effects: {
              stats: { energy: 12, charm: 6 },
              setFlags: ['read_dorm_novels'],
            },
            resolve: () => {
              const variants = [
                {
                  title: '床帘里的小夜灯',
                  story:
                    '格子被窝暖烘烘的，屏幕微光照在指尖。一口气追到高潮章才恋恋不舍锁屏睡觉，难得一夜无梦睡到了自然醒。',
                },
                {
                  title: '书评区的意外热评',
                  story:
                    '你随手在章节末留下的几百字剧情拆解，第二天醒来居然收获了两千多个赞，连原书作者都亲自回复夸你“比我还会埋伏笔”。',
                },
                {
                  title: '第一篇试水连载',
                  story:
                    '看书看得手痒，你在备忘录里悄悄写下了以华清校园为蓝本的开头三章。发到创作社区试水，当晚就有读者催更：“作者明天几点更？”',
                },
              ];
              const pick = variants[novelCnt % variants.length];
              return {
                title: pick.title,
                speakerId: 'mc',
                mood: 'happy',
                sceneKey: 'dormNight',
                cgKey: 'dormNovel',
                story: pick.story,
              };
            },
          },
          {
            id: 'dorm_rest',
            label:
              restCnt === 0
                ? '关掉电脑，拉周子昂去南门夜市撸串吹吹风'
                : '换家老胡同砂锅摊，和室友聊八卦顺便早点回屋睡大觉',
            effects: { stats: { energy: 18, network: 5, wealth: -3 } },
            resolve: () => {
              const variants = [
                {
                  title: '烤串摊的卧谈会',
                  story:
                    '两瓶冰北冰洋下肚，周子昂把全院最新风声抖了个底朝天——包括关系户陈思远在课题组划水的事。你睡了个踏实觉，元气满满。',
                },
                {
                  title: '胡同口的热砂锅',
                  story:
                    '热腾腾的排骨砂锅驱散了夜风里的凉意。周子昂一边嗦粉一边聊起以后想回老家还是留北京，难得正经了十分钟，气氛松弛又暖和。',
                },
              ];
              const pick = variants[restCnt % variants.length];
              return {
                title: pick.title,
                speakerId: 'zhou',
                mood: 'happy',
                sceneKey: 'nightMarketBbq',
                cgKey: 'dormNightBbq',
                story: pick.story,
              };
            },
          },
        ],
      };
    }

    return {
      id: `loc_dorm_late_${sem}_${visits}`,
      tag: '梧桐 0 号楼 404',
      title: sem >= 5 ? '404 的深夜灯火' : '梧桐 404 的第二年',
      location: '梧桐 0 号楼 404 宿舍',
      sceneKey: 'dormDeskCoding',
      speakerId: 'zhou',
      mood: 'happy',
      beats: [
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'normal',
          sceneKey: 'dormNight',
          sfxTag: '深夜灯火',
          text:
            sem >= 5
              ? `“${pName}，保研和秋招倒计时都贴墙上了，你准备继续冲履历、打磨论文，还是趁毕业前咱俩再痛快玩两把？”`
              : `“大一大二一晃眼就过去了，今晚在 404 准备继续折腾项目、刷题，还是放松一下开黑看小说？”`,
        },
        {
          speakerName: pName,
          speakerId: 'mc',
          mood: 'happy',
          sceneKey: 'dormNight',
          text: '书桌前贴满了这两年的便签和照片。怎么走这四年，从来不止一种标准答案。',
        },
      ],
      story: '大学过半，梧桐 404 的台灯依旧亮着，今晚由你安排。',
      options: [
        {
          id: 'dorm_late_proj',
          label:
            sideCnt <= 1
              ? '继续打磨手里的开源项目与商业方案'
              : '给开源仓库补齐文档和线上监控，谈下新的商业合作',
          isSolo: true,
          effects: { stats: { career: 13, wealth: 7, energy: -11 }, setFlags: ['side_income_started', 'dorm_tool_launched'] },
          resolve: () => {
            const variants = [
              {
                title: '梧桐 404 的新版本上线',
                story:
                  '连续几晚重构出来的核心架构与真实用户数据跑通那一刻，监控曲线稳得像一条直线。你和周子昂碰了个拳，履历里又多了一件拿得出手的真家伙。',
              },
              {
                title: '收到陌生开发者的星标',
                story:
                  '清早醒来，项目主页多了一百多个 Star 和两封校友创业团队发来的合作邀请邮件。熬过的夜，终于变成了看得见的回响。',
              },
            ];
            const pick = variants[sideCnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'zhou',
              mood: 'happy',
              sceneKey: 'dormDeskCoding',
              cgKey: 'dormSideHustle',
              story: pick.story,
            };
          },
        },
        {
          id: 'dorm_late_paper',
          label:
            studyCnt <= 1
              ? '闭关打磨核心论文与专业推导，稳住学术路线'
              : '通宵核对消融实验数据，把论文终稿排版投出',
          isSolo: true,
          effects: { stats: { academic: 12, energy: -10 } },
          resolve: () => {
            const variants = [
              {
                title: '台灯下的严谨推导',
                story:
                  '实验数据反复交叉验证无误，导师在组会上罕见地点名表扬了你的逻辑清晰，顺口问你大四有没有直博打算。',
              },
              {
                title: '审稿意见的逐条回复',
                story:
                  '你把审稿人提出的五条尖锐质疑逐项补跑了对照实验，凌晨两点点击提交修回稿时，窗外刚好刮过一阵清爽的夜风。',
              },
            ];
            const pick = variants[studyCnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'dormNight',
              cgKey: 'dormLatenightStudy',
              story: pick.story,
            };
          },
        },
        {
          id: 'dorm_late_game',
          label:
            gameCnt < 2
              ? '拉周子昂开黑冲波大分，重温大一通宵排位的快乐'
              : '代表华清战队备战全国高校电竞正赛，通宵复盘录像',
          effects: { stats: { energy: 12, network: 7, charm: 3 } },
          resolve: () => {
            const variants = [
              {
                title: '404 的默契双排夜',
                story:
                  '就算课业再忙，跟室友并肩拿下一场惊天逆转的快乐还是独一份。打完最后一把，两人瘫在椅子上笑得停不下来。',
              },
              {
                title: '华清战队晋级赛',
                story:
                  '你们把对手前三局的眼位习惯摸得一清二楚，线上淘汰赛 2:0 干净利落带走强敌！弹幕刷满“404 野辅太强了”，连赞助商都发来了试训邀请。',
              },
            ];
            const pick = variants[(gameCnt >= 2 ? 1 : 0) % variants.length];
            return {
              title: pick.title,
              speakerId: 'zhou',
              mood: 'happy',
              sceneKey: 'dormNight',
              cgKey: 'dormGaming',
              story: pick.story,
            };
          },
        },
        {
          id: 'dorm_late_novel',
          label:
            novelCnt < 2
              ? '爬上上铺拉严床帘，一口气追完收藏夹里的长篇小说'
              : '开着小夹灯更新自己的连载长篇，回应读者的催更留言',
          effects: { stats: { energy: 12, charm: 6, wealth: novelCnt >= 2 ? 6 : 0 } },
          resolve: () => {
            const variants = [
              {
                title: '上铺的深夜书单',
                story:
                  '外头楼道已经熄灯，小夹灯照着一格温暖天地。看到主角走出低谷那一章，你也跟着悄悄松了一口气，安心闭上眼睡了个好觉。',
              },
              {
                title: '签约编辑发来的站内信',
                story:
                  '你连载的校园科幻长篇冲上了新书榜前列，一觉醒来后台收到了编辑发来的签约合同与第一笔稿费通知！上铺的小夹灯，竟然照出了另一条人生路。',
              },
            ];
            const pick = variants[(novelCnt >= 2 ? 1 : 0) % variants.length];
            return {
              title: pick.title,
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'dormNight',
              cgKey: 'dormNovel',
              story: pick.story,
            };
          },
        },
        {
          id: 'dorm_late_recover',
          label: '操场夜跑五公里，再顺路吃顿热乎夜宵早睡',
          effects: { stats: { energy: 20, charm: 4 } },
          resolve: () => ({
            title: '晚风吹散焦虑',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'playgroundNight',
            story: '跑完五公里，一身热汗冲掉连日紧绷。你清楚地知道：大学是长跑，先别把自己跑崩了。',
          }),
        },
      ],
    };
  }

  // 2. 图书馆 / 雨夜便利店 · 苏晚晴线
  if (locId === 'library') {
    const su = state.characters.su;
    // 若已错过大一下不可逆窗口 -> 呈现克制真实的「擦肩普通校友」戏！
    if (su.windowStatus === 'missed') {
      return {
        id: `loc_lib_missed_${sem}_${visits}`,
        tag: '华清图书馆 · 擦肩校友',
        title: '隔着两排书架的礼貌点头',
        location: '华清图书馆三楼',
        sceneKey: 'library',
        speakerId: 'su',
        mood: 'normal',
        beats: [
          {
            speakerName: '苏晚晴',
            speakerId: 'su',
            mood: 'normal',
            sceneKey: 'library',
            sfxTag: '擦肩之后',
            text: `她在借书台抬头看见你，神色平静而客气地微微颔首：“${pName}，好久不见。听说你最近项目挺忙的，加油。”`,
          },
          {
            speakerName: '旁白',
            speakerId: 'su',
            mood: 'normal',
            sceneKey: 'library',
            cgKey: 'mcSoloLibraryDesk',
            text: '当年听证会前夜你没能伸出手，那道曾经微微敞开过的门，已经静静合上了。你们依然礼貌，却再也回不到并肩刷题的亲近。',
          },
        ],
        story: '三楼书架间依旧安静，只剩翻书声和窗外斑驳的树影。',
        options: [
          {
            id: 'lib_missed_study',
            label: '微笑回一句“你也是”，转身找空位独自刷题',
            effects: { stats: { academic: 11, energy: -9 } },
            resolve: () => ({
              title: '安静的平行线',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'library',
              story: '你独自在窗边啃完了整套真题，合上书时那个靠窗的座位已经空了。',
            }),
          },
          {
            id: 'lib_missed_note',
            label: '把一份公开的海外直博申请资料顺手发她邮箱',
            effects: { stats: { academic: 6, charm: 3, energy: -6 }, setFlags: ['su_hint_given'] },
            resolve: () => ({
              title: '一封克制的邮件',
              speakerId: 'su',
              mood: 'normal',
              sceneKey: 'library',
              story: '傍晚她回了一句很简短的“谢谢，很有用。”或许，这就是成年人最体面的擦肩。',
            }),
          },
        ],
      };
    }

    // 正常未错窗：大一上首次来图书馆真实发生在「华清图书馆三楼」，闭馆前偶遇苏晚晴匆忙离开，可自行选择留馆自习或冒雨路过便利店
    if (sem === 1 && !state.flags.includes('su_secret_seen')) {
      return {
        id: `loc_lib_sem1_first_${visits}`,
        tag: '华清图书馆 · 三楼窗边',
        title: '三楼窗边与突然落下的秋雨',
        location: '华清图书馆三楼',
        sceneKey: 'library',
        speakerId: 'su',
        mood: 'normal',
        beats: [
          {
            speakerName: '苏晚晴',
            speakerId: 'su',
            mood: 'normal',
            location: '华清图书馆三楼',
            sceneKey: 'library',
            text: `三楼靠窗的木桌上摊着几本高数习题册。苏晚晴把红笔勾出重点的那一页轻轻推过桌沿：“${pName}，这几道证明题期中经常考，你先把思路顺一遍。”`,
          },
          {
            speakerName: '苏晚晴',
            speakerId: 'su',
            mood: 'worried',
            location: '华清图书馆三楼',
            sceneKey: 'libRainNightDesk',
            text: '天色渐渐阴沉下来，细雨敲在玻璃窗上。苏晚晴低头看了一眼手表，神色微紧，很快把书本装进帆布包：“抱歉，我今晚校外还有点急事，得先走一步了。”',
          },
        ],
        story: '她撑开伞匆匆消失在走廊转角，窗外雨势越来越大。今晚剩下这段时间，你怎么安排？',
        options: [
          {
            id: 'lib_sem1_after_rain_store',
            label: '闭馆后冒雨回校，顺路去校外 24h 便利店买杯热豆浆和感冒药',
            effects: {
              stats: { charm: 6, wealth: -4, energy: -6 },
              affinity: { su: 14 },
              trust: { su: 16 },
              setFlags: ['su_secret_seen'],
              addMemory: { charId: 'su', text: '雨夜便利店偶遇她凌晨兼职，你装作若无其事多买一瓶热豆浆留给柜台，护住了她的自尊。' },
            },
            resolve: () => ({
              title: '两瓶热豆浆的温度',
              location: '校外 24h 雨夜便利店',
              speakerId: 'su',
              mood: 'happy',
              sceneKey: 'convenienceInside',
              cgKey: 'suStoreApron',
              story: '推开校外便利店玻璃门，你意外撞见收银台后穿着墨绿围裙的苏晚晴——她匆忙把医院缴费单折进兜里，眼圈微红。你装作什么也没看见，多拿了两瓶热豆浆留下一瓶在柜台：“复习困了，顺手多拿了一瓶。”她怔了两秒，握着温热的玻璃瓶轻声道谢：“明天三楼靠窗位，我提前帮你占。”',
            }),
          },
          {
            id: 'lib_sem1_study_notes',
            label: '留在三楼靠窗位，趁着安静把她圈出的高数重点全部啃透',
            effects: {
              stats: { academic: 11, energy: -8 },
              affinity: { su: 7 },
              trust: { su: 8 },
              setFlags: ['lib_coop_done'],
            },
            resolve: () => ({
              title: '三楼桌前的扎实笔记',
              location: '华清图书馆三楼',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'libRainNightDesk',
              story: '窗外雨声淅淅沥沥，你顺着她标出的批注一路把最绕的三道证明全部推通。合上本子时刚好响起闭馆音乐，心里格外踏实。',
            }),
          },
          {
            id: 'lib_sem1_early_back',
            label: '趁雨还没下透先收书回梧桐 404 休息，留足明天的精神',
            effects: { stats: { academic: 4, energy: 12 }, affinity: { su: 3 } },
            resolve: () => ({
              title: '赶在暴雨前回到宿舍',
              location: '梧桐 0 号楼 404',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'dormNight',
              story: '你收好讲义快步穿过银杏大道，刚迈进梧桐宿舍大厅，外头倾盆大雨刚好砸了下来。',
            }),
          },
        ],
      };
    }

    const suColdBefore = state.flags.includes('lib_cold_brush_done');
    const suCoopBefore = state.flags.includes('lib_coop_done');
    const suGitReady = state.flags.includes('su_git_prepared');

    return {
      id: `loc_lib_main_${sem}_${visits}`,
      tag: '华清图书馆 · 苏晚晴线',
      title:
        sem === 2
          ? suGitReady
            ? '云盘时间戳已就位 · 联调冲刺'
            : '课题组阴影：划水的陈思远'
          : suColdBefore
            ? '隔着半张木桌的安静'
            : suCoopBefore
              ? '窗边早替你留好的座位'
              : '三楼靠窗位的默契刷题',
      location: '华清图书馆三楼',
      sceneKey: sem >= 3 ? 'librarySunset' : 'library',
      speakerId: 'su',
      mood: sem === 2 && !suGitReady ? 'worried' : suColdBefore ? 'worried' : 'normal',
      beats:
        sem === 2
          ? suGitReady
            ? [
                {
                  speakerName: '苏晚晴',
                  speakerId: 'su',
                  mood: 'happy',
                  sceneKey: 'deskEvidence',
                  sfxTag: '时间戳已锁',
                  text: '屏幕右上角跳着整整齐齐的私有 Git 提交记录。苏晚晴轻声舒了口气：“幸好上次听你的建了实名仓库——陈思远昨天果然来借我 U 盘，我没给原始工程。”',
                },
              ]
            : [
                {
                  speakerName: '苏晚晴',
                  speakerId: 'su',
                  mood: 'worried',
                  sceneKey: 'library',
                  sfxTag: '课题暗流',
                  text: '她揉着发酸的手腕，轻声叹气：“同组的陈思远又说去球赛请假了，全套蒙特卡洛代码和清洗数据全压在我这，下周就要交春季科研专项奖初审了。”',
                },
                {
                  speakerName: pName,
                  speakerId: 'mc',
                  mood: 'happy',
                  sceneKey: 'library',
                  text: '“这种只等着挂名的人最容易出幺蛾子——把每次写完的代码和实验日志都存一份学校私有 Git 仓库，留好时间戳！”',
                },
              ]
          : suColdBefore
            ? [
                {
                  speakerName: '旁白',
                  speakerId: 'su',
                  mood: 'worried',
                  sceneKey: 'library',
                  text: '靠窗那张熟悉的木桌上，她的书本齐齐码在靠窗那一侧，中间空出了明显的一截距离。见你走近，她合上红笔轻声说：“上次你觉得太保守的那版模型，我已经改了两稿。”',
                },
              ]
            : suCoopBefore
              ? [
                  {
                    speakerName: '旁白',
                    speakerId: 'su',
                    mood: 'happy',
                    sceneKey: 'librarySunset',
                    text: '三楼窗边你常坐的位置上已经摆着一张淡蓝便签和一个温热的保温杯。苏晚晴头也没抬地把草稿纸往你这边推了一半：“刚卡在第三个边界条件，来得正好。”',
                  },
                ]
              : [
                  {
                    speakerName: '苏晚晴',
                    speakerId: 'su',
                    mood: 'happy',
                    sceneKey: 'librarySunset',
                    text: `她把刚泡好的桂花乌龙推过桌沿：“${pName}，你最近进度比我想象的还快。今天这套金融数学建模，要一起拆吗？”`,
                  },
                ],
      story: '阳光斜斜打在书架间，书页翻动的细碎声响里藏着彼此的心思。',
      options: [
        {
          id: 'lib_su_coop',
          label:
            sem === 2 && !suGitReady
              ? '帮她搭建私有 Git 版本库留存时间戳，并肩赶完建模'
              : suColdBefore
                ? '认真翻完她改出的两稿推导，诚恳道歉并补上自己漏算的边界'
                : '和她并肩攻克最难的建模题，互相批改思路',
          effects: {
            stats: { academic: 11, energy: -9 },
            affinity: { su: 10 },
            trust: { su: 12 },
            setFlags: sem === 2 ? ['su_git_prepared', 'lib_coop_done'] : ['lib_coop_done'],
          },
          resolve: (st) => {
            const idx = st.flags.indexOf('lib_cold_brush_done');
            if (idx >= 0) st.flags.splice(idx, 1);
            const cnt = optCount('lib_su_coop');
            if (sem === 2 && !suGitReady) {
              return {
                title: '锁进时间戳的底牌',
                speakerId: 'su',
                mood: 'happy',
                sceneKey: 'deskEvidence',
                story:
                  '你手把手帮她配置好带实名学号的提交日志，她笑着摇头说你太谨慎了——谁也没想到，几天后这份日志竟成了复核会上的关键记录。',
              };
            }
            const variants = [
              {
                title: '三楼窗边的默契',
                story:
                  '闭馆音乐响起时你们刚好把最后一行推导对上答案，夕阳把笔记本染成暖金色。她耳尖微红地把蓝墨笔收进笔袋：“明天还坐这儿。”',
              },
              {
                title: '同一本草稿里的两种字迹',
                story:
                  '这回轮到她卡在随机过程的收敛条件上。你拿铅笔在页边补了两行引理，她盯着看了几秒，轻声笑了：“进步挺快嘛，以后换我抄你笔记了。”',
              },
              {
                title: '闭馆前的最后十分钟',
                story:
                  '窗外晚霞沉进教学楼后面，三楼只剩你们这盏台灯亮着。她顺手分给你半块苏打饼干：“别光顾着算，垫垫肚子再走。”',
              },
            ];
            const pick = variants[cnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'su',
              mood: 'happy',
              sceneKey: 'librarySunset',
              cgKey: 'libSuStudy',
              story: pick.story,
            };
          },
        },
        {
          id: 'lib_cold_brush',
          label: '随口说“这模型本来就太保守，早该推翻重做了”',
          effects: {
            stats: { academic: 4, energy: -4 },
            affinity: { su: -6 },
            trust: { su: -5 },
            setFlags: ['lib_cold_brush_done'],
          },
          resolve: () => ({
            title: '窗边突然安静了下来',
            speakerId: 'su',
            mood: 'worried',
            sceneKey: 'library',
            story: '苏晚晴握着蓝黑笔的手指微微一顿，安静地把草稿本合上：“嗯，你说得对，那我再自己看看。”她移开视线不再多说，桌上的距离一下子远了不少。',
          }),
        },
        {
          id: 'lib_solo_grind',
          label: '专注刷完自己的专业课与外语，早点回寝室养精蓄锐',
          effects: { stats: { academic: 9, energy: -5 }, affinity: { su: 4 } },
          resolve: () => {
            const cnt = optCount('lib_solo_grind');
            const variants = [
              '你一口气清完了本周所有作业，抬头时苏晚晴正朝你轻轻比了个“加油”的手势。',
              '戴上降噪耳机连刷两套六级阅读与概率论习题，合上书时窗外已是满院星光。',
              '三楼安静得只剩翻页声，你在笔记本里整理完一整章公式卡片，起身时和苏晚晴相视一笑。',
            ];
            return {
              title: '高效自习的踏实感',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'library',
              story: variants[cnt % variants.length],
            };
          },
        },
      ],
    };
  }

  // 3. 银杏老街画室 · 林鹿鸣线（严格状态化回访：不再重复“大三死命令”，让桌面上的第一张预售单或一摞退单自己说话！）
  if (locId === 'art') {
    const lin = state.characters.lin;
    if (lin.windowStatus === 'missed') {
      return {
        id: `loc_art_missed_${sem}_${visits}`,
        tag: '银杏老街 · 昔日画友',
        title: '擦肩而过的胶片快门声',
        location: '银杏文艺老街',
        sceneKey: 'artAlley',
        speakerId: 'lin',
        mood: 'normal',
        beats: [
          {
            speakerName: '林鹿鸣',
            speakerId: 'lin',
            mood: 'normal',
            sceneKey: 'artAlley',
            sfxTag: '擦肩之后',
            text: `她背着帆布包经过巷口，礼貌地朝你挥挥手：“咦，${pName}！好久没见你来老街啦，我赶着去交作业，回头微信聊呀～”`,
          },
          {
            speakerName: '旁白',
            speakerId: 'lin',
            mood: 'normal',
            sceneKey: 'artAlley',
            cgKey: 'mcSoloCampusRain',
            text: '大二下她最无助的那周你没能出现。如今她笑容依旧礼貌，却不再拉着你叽叽喳喳分享画室里的秘密了。',
          },
        ],
        story: '老街的秋阳还是那样暖，只是身边少了举着胶片机跑来跑去的身影。',
        options: [
          {
            id: 'art_missed_walk',
            label: '在老街咖啡馆买杯拿铁，独自拍几张银杏放松心情',
            effects: { stats: { charm: 8, energy: 14, wealth: -4 } },
            resolve: () => ({
              title: '一个人的老街午后',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'alleyCafe',
              story: '夕阳把石板路染成蜂蜜色，你忽然懂了什么叫“错过的风，追不回来”。',
            }),
          },
        ],
      };
    }

    const helpedPresale = state.flags.includes('art_presale_helped');
    const dismissedLin = state.flags.includes('art_dismissed');
    const isRevisit = visits >= 2 || helpedPresale || dismissedLin || state.flags.includes('art_first_met');

    const alleyBg = sem % 2 === 0 ? 'springAlley' : 'artAlley';
    let artTitle = '大橘猫、胶片与画画的梦';
    let artSceneKey = alleyBg;
    let artMood: 'normal' | 'happy' | 'worried' = 'happy';
    let artBeats: SceneBeat[] = [
      {
        speakerName: '林鹿鸣',
        speakerId: 'lin' as const,
        mood: 'happy' as const,
        sceneKey: alleyBg,
        text: `她踮起脚举着复古胶片机朝你咔嚓拍了一张，露出小虎牙笑：“抓拍成功！${pName}，你笑起来比刚开学那会儿松弛多啦！”`,
      },
      {
        speakerName: '林鹿鸣',
        speakerId: 'lin' as const,
        mood: 'worried' as const,
        sceneKey: alleyBg,
        text: '说完她又小声嘟囔：“就是我爸妈昨晚又打电话了，说大三混不出能养活自己的画画名堂，就让我滚回老家考编相亲……我才不要放弃呢！”',
      },
    ];

    if (sem === 4) {
      artTitle = '周总监的霸王合同暗箭';
      artSceneKey = 'artStudioInside';
      artMood = 'worried';
      artBeats = [
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'worried',
          sceneKey: 'artStudioInside',
          sfxTag: '画室危机',
          text: helpedPresale
            ? '桌角那张你俩一起设计的手写预售表被人泼了咖啡渍。她坐在画架前红着眼眶：“那个文创周总监看绘本卖起来了，非说全是靠他推流，要三千块买断校猫版权……我不签，他就说要发帖挂我抄袭！”'
            : '娇小的她坐在画架前咬着铅笔，眼圈红红的：“那个文创周总监说我绘本卖得好全是靠他运营，要把所有校猫版权三千块全买断……我不签，他就说要发帖挂我抄袭！”',
        },
        {
          speakerName: pName,
          speakerId: 'mc',
          mood: 'happy',
          sceneKey: 'artAlley',
          text: '“别怕也别签！把你大一开始画的每一张分镜手稿、PSD 图层日期和胶片底片全存好，这周画展咱们正面硬刚他！”',
        },
      ];
    } else if (isRevisit && helpedPresale) {
      artTitle = '工作台上的第一张预售订单';
      artSceneKey = 'artStudioInside';
      artMood = 'happy';
      artBeats = [
        {
          speakerName: '旁白',
          speakerId: 'lin',
          mood: 'happy',
          sceneKey: 'artStudioInside',
          sfxTag: '画室进展',
          text: '推开老街红砖画室的木门，你一眼看见工作台最显眼的位置立着一张被仔细塑封的打印订单——编号 001，下面压着一叠刚裁好边的校猫明信片小样和崭新的记账本。',
        },
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'happy',
          sceneKey: 'artStudioInside',
          text: `林鹿鸣正拿小剪刀修圆角，抬头见你就晃了晃手里的订单纸，小虎牙亮晶晶的：“${pName}快看！照你上次写的预售表刚发上校内群，第一批三十套已经有人下单付定金啦！”`,
        },
      ];
    } else if (isRevisit && dismissedLin) {
      artTitle = '桌角那一摞退单与废稿';
      artSceneKey = 'artStudioInside';
      artMood = 'worried';
      artBeats = [
        {
          speakerName: '旁白',
          speakerId: 'lin',
          mood: 'worried',
          sceneKey: 'artStudioInside',
          sfxTag: '画室近况',
          text: '红砖画室里安静得出奇。工作台一角压着几张划了红叉的印厂退单便签，旁边废纸篓里揉着好几团改废的校猫草稿，复古胶片机扣着镜头盖放在抽屉边。',
        },
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'worried',
          sceneKey: 'artStudioInside',
          text: `见你进来，她赶紧把那摞退单收进牛皮袋，勉强扯了扯嘴角：“上次你说得好像也有道理……印厂起订量压得太高，我自己折腾根本算不过来账。”`,
        },
      ];
    } else if (isRevisit) {
      artTitle = '洗出来的老街银杏胶片';
      artSceneKey = 'alleyCafe';
      artMood = 'happy';
      artBeats = [
        {
          speakerName: '旁白',
          speakerId: 'lin',
          mood: 'happy',
          sceneKey: 'alleyCafe',
          text: '树下的大橘“胖总”熟门熟路蹭着你裤脚打呼噜。林鹿鸣把刚从冲扫店取回来的一叠照片摊在木桌上，挑出一张举到夕阳底下看。',
        },
        {
          speakerName: '林鹿鸣',
          speakerId: 'lin',
          mood: 'happy',
          sceneKey: 'alleyCafe',
          text: `“你看上次那卷洗出来啦！这张你蹲着挠胖总下巴的，光影比我画得还暖——今天想帮我一起校对绘本排版，还是继续逛老街？”`,
        },
      ];
    }

    return {
      id: `loc_art_main_${sem}_${visits}`,
      tag: '银杏老街 · 林鹿鸣线',
      title: artTitle,
      location: '银杏文艺老街画室',
      sceneKey: artSceneKey,
      speakerId: 'lin',
      mood: artMood,
      beats: artBeats,
      story: helpedPresale
        ? '阳光透过木窗格子落在那张编号 001 的订单上，小画室第一次飘起了真实生意的味道。'
        : dismissedLin
          ? '她把退单藏进牛皮袋时的局促落进你眼里，这次你打算怎么接住她的画笔？'
          : '明媚小太阳背后藏着不被家里理解的委屈，你要怎么回应她？',
      options: [
        {
          id: 'art_lin_support',
          label: helpedPresale
            ? '帮她核算第二批印厂阶梯报价与校内自提点，把预售稳稳放大'
            : '帮她把校猫绘本做成校园周边预售计划，用真金白银帮她证明给父母看',
          effects: {
            stats: { charm: 8, career: 5, energy: -7 },
            affinity: { lin: 12 },
            trust: { lin: 12 },
            promiseChar: sem === 2 ? 'lin' : undefined,
            setFlags: ['art_first_met', 'art_presale_helped'],
          },
          resolve: (st) => {
            const idx = st.flags.indexOf('art_dismissed');
            if (idx >= 0) st.flags.splice(idx, 1);
            const cnt = optCount('art_lin_support');
            const variants = [
              {
                title: '把画画变成体面的底气',
                story:
                  '她眼睛亮得像装了星星，系着沾满颜料的围裙把你的点子全记进手账：“我就知道找你商量最靠谱！等第一批绘本印出来，第一本签上你名字！”',
              },
              {
                title: '从第一张订单到真正的作品',
                story:
                  '你帮她把纸张克重和分批起印量重新压低三成，林鹿鸣趴在画架边一边算账一边眼睛发亮：“照这样算，下个月我就能靠版税交画室房租了！”',
              },
              {
                title: '画室里新添的邮寄纸箱',
                story:
                  '第三批校猫明信片和帆布袋刚刚送到，你们并肩在木桌前贴手写感谢卡。她笑着递给你一张画着你侧影的小书签：“这是给金牌运营的独家分红！”',
              },
            ];
            const pick = variants[cnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'lin',
              mood: 'happy',
              sceneKey: 'artStudioInside',
              cgKey: 'artLinStudio',
              story: pick.story,
            };
          },
        },
        {
          id: 'art_lin_dismiss',
          label: '半开玩笑说“成天拍猫画画多耽误正经卷绩点呀”',
          effects: {
            stats: { academic: 3, energy: -2 },
            affinity: { lin: -7 },
            trust: { lin: -6 },
            setFlags: ['art_first_met', 'art_dismissed'],
          },
          resolve: () => ({
            title: '扣上的镜头盖',
            speakerId: 'lin',
            mood: 'worried',
            sceneKey: 'artAlley',
            story: '林鹿鸣原本发亮的眼睛暗了暗，慢慢把复古相机镜头盖扣了回去，小声嘀咕了一句“……才不是不务正业呢”，抱着画板快步走到了前面。',
          }),
        },
        {
          id: 'art_lin_photo',
          label: '陪她喂完老街的三只橘猫，一起喝热可可顺便歇口气',
          effects: {
            stats: { energy: 14, charm: 6, wealth: -3 },
            affinity: { lin: 8 },
            trust: { lin: 6 },
            setFlags: ['art_first_met'],
          },
          resolve: () => {
            const cnt = optCount('art_lin_photo');
            const variants = [
              '大橘猫蹭着她的针织袜打呼噜，她把热可可递给你，满脸认真地说：“有你在老街陪我发呆，好像连考编的噩梦都没那么吓人了。”',
              '你帮她举着反光板给墙头的三花猫连拍了半卷胶片，她冲你比了个耶：“今天光影绝了，洗出来分你一半！”',
              '老街咖啡铺老板认熟了你们俩，多送了两块现烤曲奇。你们靠在木窗边翻着画册聊到日落，整个人都轻快下来。',
            ];
            return {
              title: '银杏树下的午后',
              speakerId: 'lin',
              mood: 'happy',
              sceneKey: 'alleyCafe',
              cgKey: 'linCat',
              story: variants[cnt % variants.length],
            };
          },
        },
      ],
    };
  }

  // 4. 创协路演厅 · 顾知微线
  if (locId === 'venture') {
    const gu = state.characters.gu;
    if (gu.windowStatus === 'missed') {
      return {
        id: `loc_ven_missed_${sem}_${visits}`,
        tag: '创协路演厅 · 礼节性校友',
        title: '冷艳克制的点头之交',
        location: '华清创协路演厅',
        sceneKey: 'ventureHall',
        speakerId: 'gu',
        mood: 'normal',
        beats: [
          {
            speakerName: '顾知微',
            speakerId: 'gu',
            mood: 'normal',
            sceneKey: 'ventureHall',
            sfxTag: '各自攀登',
            text: `她刚结束一通全英文越洋电话，看见你只是礼貌地扬了扬手里的文件夹：“${pName}，听说你在忙自己的项目。祝顺利，我还有场香港那边的终面。”`,
          },
          {
            speakerName: '旁白',
            speakerId: 'gu',
            mood: 'normal',
            sceneKey: 'ventureHall',
            cgKey: 'mcSoloLibraryDesk',
            text: '大二下那 48 小时你没有站在她身侧，她凭一己之力杀出了一条更冷酷的投行路——如今她不需要任何搭档，也彻底关上了那扇门。',
          },
        ],
        story: '玻璃幕墙外暮色渐沉，路演厅里只剩白板前安静的你。',
        options: [
          {
            id: 'ven_missed_solo',
            label: '点头祝她面试顺利，自己借白板推演独立的创业模型',
            effects: { stats: { career: 11, network: 6, energy: -9 } },
            resolve: () => ({
              title: '各自攀登的山峰',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'ventureHall',
              story: '你把自己的校园增长模型推演得滴水不漏。也许总有一天，你们会在更高的行业峰会上重新打个照面。',
            }),
          },
        ],
      };
    }

    const guBluffed = state.flags.includes('ven_bluffed');
    const guPartnered = state.flags.includes('ven_data_helped');

    return {
      id: `loc_ven_main_${sem}_${visits}`,
      tag: '创协路演厅 · 顾知微线',
      title:
        sem === 4
          ? '陆明哲的异常密电'
          : guBluffed
            ? '白板前那张空白现金流表'
            : guPartnered
              ? '幕布上标注好的你的测算表'
              : '高冷会长与“三年家族赌约”',
      location: '华清创协路演厅',
      sceneKey: sem === 4 ? 'meeting4am' : 'ventureHall',
      speakerId: 'gu',
      mood: sem === 4 || guBluffed ? 'worried' : 'normal',
      beats:
        sem === 4
          ? [
              {
                speakerName: '顾知微',
                speakerId: 'gu',
                mood: 'worried',
                sceneKey: 'meeting4am',
                sfxTag: '凌晨会议室',
                text: '会议室空无一人，她摘下无框眼镜轻捏眉心：“技术合伙人陆明哲这周连着三次缺席联调，我刚听投资人圈子传——对面团队开高薪挖他了。”',
              },
              {
                speakerName: pName,
                speakerId: 'mc',
                mood: 'happy',
                sceneKey: 'ventureHall',
                text: '“别等他掀桌子！咱们现在就把核心校园业务闭环和用户数据备份出来，真出事我陪你重写方案。”',
              },
            ]
          : guBluffed
            ? [
                {
                  speakerName: '顾知微',
                  speakerId: 'gu',
                  mood: 'worried',
                  sceneKey: 'ventureHall',
                  text: `她头也没抬，把一张空白的单位经济模型表推到你面前：“${pName}，上次的大饼我听完了。今天要是还准备聊格局，出门右转；要是带了真数，坐下。”`,
                },
              ]
            : guPartnered
              ? [
                  {
                    speakerName: '顾知微',
                    speakerId: 'gu',
                    mood: 'happy',
                    sceneKey: 'ventureHall',
                    text: `投影幕布上已经挂着你上次熬夜算出来的校园用户留存表，旁边用红笔标了三处批注。顾知微递给你一杯热美式：“你给的那组数据我拿去见了两家校友基金，反馈不错。”`,
                  },
                ]
              : [
                  {
                    speakerName: '顾知微',
                    speakerId: 'gu',
                    mood: 'normal',
                    sceneKey: 'ventureHall',
                    text: `她敲了敲投影幕布上的财务表，眼神锐利却藏着一丝欣赏：“${pName}，创协里拍马屁的不少，敢拿真实调研数据反驳我的人，你是头一个。”`,
                  },
                  {
                    speakerName: '顾知微',
                    speakerId: 'gu',
                    mood: 'worried',
                    sceneKey: 'ventureHall',
                    text: '“说实话，我跟我爸签了三年赌约——毕业前拿不出独立融资的真项目，就得乖乖回去接受家族联姻安排。所以，我输不起。”',
                  },
                ],
      story: '玻璃幕墙透着冷调夕阳，冰山会长把审视的目光落在你手里的新方案上。',
      options: [
        {
          id: 'ven_gu_partner',
          label: guBluffed
            ? '沉下心当场算完每一栏获客与复购成本，拿真数挽回信任'
            : '拿出一份熬夜做的真实校园用户测算：“我不画大饼，先陪你把这一轮商业赛打赢。”',
          effects: {
            unlockChar: 'gu',
            stats: { career: 11, network: 6, energy: -10 },
            affinity: { gu: 12 },
            trust: { gu: 14 },
            setFlags: ['ven_data_helped'],
          },
          resolve: (st) => {
            const idx = st.flags.indexOf('ven_bluffed');
            if (idx >= 0) st.flags.splice(idx, 1);
            const cnt = optCount('ven_gu_partner');
            const variants = [
              {
                title: '天台咖啡桌前的认可',
                story:
                  '她盯着平板上的测算表足足看了十秒，在暮色天台的风里难得勾起一抹笑意：“漂亮。两杯冰美式今天我请，下周商赛你跟我一起上台。”',
              },
              {
                title: '又拆透一轮竞品模型',
                story:
                  '第二回一起对标商业案，她已经不再逐行挑刺，而是直接把最核心的现金流测算交给你把关：“跟聪明人共事，省心多了。”',
              },
              {
                title: '暮色落地窗前的复盘',
                story:
                  '夕阳染红了远处的天际线，顾知微摘下无框眼镜轻敲桌面：“校友基金那边已经开始打听你名字了，继续稳住这份锐气。”',
              },
            ];
            const pick = variants[cnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'gu',
              mood: 'happy',
              sceneKey: 'guCafeTerrace',
              cgKey: 'venGuTerrace',
              story: pick.story,
            };
          },
        },
        {
          id: 'ven_gu_bluff',
          label: '没看清底表就大谈“商业生态闭环与顶层格局”',
          effects: {
            stats: { network: 2, energy: -4 },
            affinity: { gu: -7 },
            trust: { gu: -8 },
            setFlags: ['ven_bluffed'],
          },
          resolve: () => ({
            title: '合上的笔记本电脑',
            speakerId: 'gu',
            mood: 'worried',
            sceneKey: 'ventureHall',
            story: '顾知微面无表情地把测算表合上，声音冷得像冰：“数据都没核过就敢画大饼？等你能把现金流算明白再来跟我谈格局。”',
          }),
        },
        {
          id: 'ven_gu_network',
          label: '主动接下创协的校企外联与赞助沟通',
          effects: {
            unlockChar: 'gu',
            stats: { network: 10, wealth: 6, energy: -8 },
            affinity: { gu: 7 },
            trust: { gu: 8 },
          },
          resolve: () => {
            const cnt = optCount('ven_gu_network');
            const variants = [
              '三场商务对接干脆利落，顾知微临走前顺手把你拉进了核心校友投资群：“有事直接找我，别客气。”',
              '你帮创协把今年活动赞助额拉高了四成，连合作企业 HR 都主动加了你的微信，顺口问你大三有没有兴趣来面试。',
              '几轮外联跑下来，你对商务谈判的分寸感越来越稳。顾知微看着签好的协议点了点头：“这一块以后你全权拿主意。”',
            ];
            return {
              title: '靠谱的执行拍档',
              speakerId: 'gu',
              mood: 'normal',
              sceneKey: 'coffeeShopWindow',
              story: variants[cnt % variants.length],
            };
          },
        },
      ],
    };
  }

  // 5. 霓虹 Livehouse / 南苑剧场后台 · 江映月线
  if (locId === 'live') {
    const jiang = state.characters.jiang;
    if (jiang.windowStatus === 'missed') {
      return {
        id: `loc_live_missed_${sem}_${visits}`,
        tag: '南苑剧场后台 · 渐行渐远',
        title: '舞台灯暗下后的匆匆招手',
        location: '华清南苑剧场 / 霓虹 Livehouse',
        sceneKey: 'livehouse',
        speakerId: 'jiang',
        mood: 'normal',
        beats: [
          {
            speakerName: '江映月',
            speakerId: 'jiang',
            mood: 'normal',
            sceneKey: 'livehouse',
            sfxTag: '擦肩之后',
            text: `她背起吉他箱正要赶下一场巡演，回头朝你酷酷地比了个手势：“哟，${pName}，谢啦今天来听歌。我得赶车了，江湖再见！”`,
          },
        ],
        story: '那个瓢泼雨夜你没能赶到排练室，她靠自己咬牙熬过了低谷，也把你留在了普通听众席里。',
        options: [
          {
            id: 'live_missed_chill',
            label: '在吧台喝完半杯苏打水，听完最后一段吉他 solo 放松回血',
            effects: { stats: { energy: 16, charm: 6, wealth: -4 } },
            resolve: () => ({
              title: '霓虹散场时',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'livehouse',
              story: '鼓点震得胸口发麻，你把杯底最后一口气泡水喝干，转身走进微凉夜风。',
            }),
          },
        ],
      };
    }

    const jiangChecked = state.flags.includes('live_contract_checked');
    const jiangCompromised = state.flags.includes('live_compromised');
    const jiangJammed = state.flags.includes('live_jam_done');

    return {
      id: `loc_live_main_${sem}_${visits}`,
      tag: '南苑剧场后台 · 江映月线',
      title:
        sem >= 5
          ? '三十万卖身约的阴影'
          : jiangCompromised
            ? '拉紧拉链的酒红琴箱'
            : jiangJammed
              ? '写完副歌的新曲小样'
              : '护嗓药与摇滚主唱的反差',
      location: '华清南苑剧场后台',
      sceneKey: sem >= 5 ? 'rainRehearsal' : 'backstageGuitar',
      speakerId: 'jiang',
      mood: sem >= 5 || jiangCompromised ? 'worried' : 'happy',
      beats:
        sem >= 5
          ? [
              {
                speakerName: '江映月',
                speakerId: 'jiang',
                mood: 'worried',
                sceneKey: 'rainRehearsal',
                sfxTag: '合同阴影',
                text: jiangChecked
                  ? '她把那份早就被你用红笔圈满暗坑的合同拍在音箱上，咬牙冷笑：“老赵果然按你之前担心的那条条款卡我！说我不让位给关系户，解约就赔三十万！”'
                  : '她一把将皱巴巴的合约拍在音箱上，眼底燃着火气却藏不住一丝慌乱：“老赵那个混蛋！签了两年一分宣发不给，现在还要拿关系户顶掉我草坪音乐节主唱，说我要解约就赔他三十万！”',
              },
              {
                speakerName: pName,
                speakerId: 'mc',
                mood: 'happy',
                sceneKey: 'rainRehearsal',
                text: '“别冲动砸吉他！把合同原件和这半年他拒发原创歌的聊天记录全截屏——他自己根本没履约，咱们走合法维权撕了他这张废纸！”',
              },
            ]
          : jiangCompromised
            ? [
                {
                  speakerName: '江映月',
                  speakerId: 'jiang',
                  mood: 'worried',
                  sceneKey: 'backstageGuitar',
                  text: '酒红电吉他原封不动锁在琴箱里。江映月靠在音箱边擦着拨片，挑眉看你一眼：“哟，怎么又来后台了？今天可别再劝我找老赵签卖身约了。”',
                },
              ]
            : jiangJammed
              ? [
                  {
                    speakerName: '江映月',
                    speakerId: 'jiang',
                    mood: 'happy',
                    sceneKey: 'backstageGuitar',
                    text: `她抱着木吉他朝你勾了勾下巴，谱架上贴满了新改的吉他和弦：“${pName}，上次你听完说副歌缺个转调，我熬了两晚写出来了——再当一回第一个听众？”`,
                  },
                ]
              : [
                  {
                    speakerName: '江映月',
                    speakerId: 'jiang',
                    mood: 'happy',
                    sceneKey: 'backstageGuitar',
                    text: `刚下舞台的她甩了甩挑染绯红的狼尾发，随手拧开一瓶温水吞了颗护嗓含片：“${pName}，别看我台上那么疯，早年瞎吼差点把嗓子毁了，现在老实着呢！”`,
                  },
                  {
                    speakerName: '江映月',
                    speakerId: 'jiang',
                    mood: 'normal',
                    sceneKey: 'backstageGuitar',
                    text: '“对了，前几天有个厂牌老板老赵找我签约，承诺帮我发原创专辑——你脑子比我清楚，回头帮姐们瞅瞅条款靠不靠谱？”',
                  },
                ],
      story: '明艳酷飒的舞台女王，其实最缺一个能在台下稳稳接住她情绪的清醒朋友。',
      options: [
        {
          id: 'live_jiang_care',
          label: '帮她逐条圈出合约坑点，顺便递去一杯热蜂蜜柚子茶',
          effects: {
            unlockChar: 'jiang',
            stats: { charm: 8, network: 8, energy: -6, wealth: -3 },
            affinity: { jiang: 12 },
            trust: { jiang: 13 },
            setFlags: sem >= 5 ? ['jiang_contract_checked', 'live_contract_checked'] : ['live_contract_checked'],
          },
          resolve: (st) => {
            const idx = st.flags.indexOf('live_compromised');
            if (idx >= 0) st.flags.splice(idx, 1);
            const cnt = optCount('live_jiang_care');
            const variants = [
              {
                title: '排练室里的温柚子茶',
                story:
                  '她接过温热的杯子哈哈大笑，伸手重重拍了拍你肩膀：“够意思！以后谁敢在华清欺负你，报我江映月名字——我带乐队去他楼下免费摇滚！”',
              },
              {
                title: '红笔圈满的补充条款',
                story:
                  '你们靠在旧音箱边逐条核对了版权归属和演出分成。她叹了口气冲你扬眉：“还好有你盯着，差点又被那句‘全权代理’绕进去。”',
              },
            ];
            const pick = variants[cnt % variants.length];
            return {
              title: pick.title,
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'backstageGuitar',
              cgKey: 'liveJiangRehearsal',
              story: pick.story,
            };
          },
        },
        {
          id: 'live_jiang_compromise',
          label: '劝她“别跟钱过不去，忍一忍先签霸王约蹭点流量”',
          effects: {
            stats: { wealth: 3, energy: -2 },
            affinity: { jiang: -8 },
            trust: { jiang: -7 },
            setFlags: ['live_compromised'],
          },
          resolve: () => ({
            title: '收进琴箱的酒红吉他',
            speakerId: 'jiang',
            mood: 'worried',
            sceneKey: 'backstageGuitar',
            story: '江映月原本笑着的眉眼瞬间冷了下来，一把拉上吉他包拉链：“行啊，你要觉得卖身给草包算聪明，那咱俩确实不是一路人。”',
          }),
        },
        {
          id: 'live_jiang_jam',
          label: '留下来听她试唱新歌小样，彻底放松压力',
          effects: {
            unlockChar: 'jiang',
            stats: { energy: 16, charm: 6 },
            affinity: { jiang: 8 },
            trust: { jiang: 7 },
            setFlags: ['live_jam_done'],
          },
          resolve: () => {
            const cnt = optCount('live_jiang_jam');
            const variants = [
              '失真吉他音色褪去，她坐在老音箱上抱琴轻声哼完一段还没取名的新曲，抬头冲你挑眉：“好听吧？你是全世界第一个听众。”',
              '鼓手借来一把木贝斯塞给你，你们乱弹着即兴凑了半首蓝调。江映月笑得直拍大腿：“行啊，以后缺乐手我直接抓你顶班！”',
              '排练室暖黄的钨丝灯下，她刚把新写好的副歌扫完一遍，顺手把多余的拨片丢进你手里：“帮我听听，尾音收低半度是不是更带感？”',
            ];
            return {
              title: '排练室里的未发布副歌',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'livehouse',
              cgKey: 'liveJiangRehearsal',
              story: variants[cnt % variants.length],
            };
          },
        },
      ],
    };
  }

  // 6. 大厂园区 / 华清科研就业中心 · 夏柠线或个人职场冲刺
  const xia = state.characters.xia;
  if (state.internUnlocked && xia.unlocked) {
    if (xia.alienated || xia.windowStatus === 'missed') {
      return {
        id: `loc_career_xia_missed_${sem}_${visits}`,
        tag: '大厂工区 · 陌路同期',
        title: '空了的隔壁工位',
        location: '科技大厂高楼工区',
        sceneKey: 'techOffice',
        cgKey: 'mcSoloCampusRain',
        speakerId: 'mc',
        mood: 'normal',
        beats: [
          {
            speakerName: '旁白',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'techOffice',
            cgKey: 'mcSoloCampusRain',
            sfxTag: '🌧️ 天涯陌路',
            text: '隔壁工位的小柠檬贴纸已经被撕得干干净净。你保住了自己的实习评价，却总在凌晨加班看向天台时，想起那罐没开封的冰可乐。',
          },
        ],
        story: '你独自在工位推进核心需求，用业绩证明自己的价值。',
        options: [
          {
            id: 'career_solo_push',
            label: '埋头打磨核心版本架构，靠硬实力拿高绩效',
            effects: { stats: { career: 12, wealth: 8, energy: -11 } },
            resolve: () => ({
              title: '冰冷却高效的代码',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'techOffice',
              story: '版本顺利上线，评审给了你一个 S。只是散会后，工区里安静得没有一个可以约夜宵的人。',
            }),
          },
        ],
      };
    }

    return {
      id: `loc_career_xia_${sem}_${visits}`,
      tag: '大厂高楼 · 夏柠线',
      title: '天台微风与双人联调',
      location: '科技大厂深夜天台',
      sceneKey: 'rooftopNight',
      speakerId: 'xia',
      mood: 'happy',
      beats: [
        {
          speakerName: '夏柠',
          speakerId: 'xia',
          mood: 'happy',
          sceneKey: 'rooftopNight',
          cgKey: 'xia',
          text: `高马尾的女孩把一罐冰可乐精准抛进你怀里，爽朗大笑：“${pName}，刚才评审会你把王主管那套糊弄数据拆穿时，我差点当场鼓掌！”`,
        },
        {
          speakerName: '夏柠',
          speakerId: 'xia',
          mood: 'worried',
          sceneKey: 'rooftopNight',
          text: '“不过咱俩可别大意——这组明面上只有一个 SP 名额，老油条还盯着咱们挑刺呢。今晚把线上核心日志监控补齐，谁也别想给咱扣锅！”',
        },
      ],
      story: '棋逢对手又背靠背信任的同频战友，让冰冷的大厂高楼也变得滚烫起来。',
      options: [
        {
          id: 'career_xia_coop',
          label: '和夏柠彻夜补齐监控日志与压测报告，筑牢双人护城河',
          effects: {
            stats: { career: 13, wealth: 9, energy: -10 },
            affinity: { xia: 13 },
            trust: { xia: 14 },
          },
          resolve: () => ({
            title: '凌晨三点的冰可乐碰杯',
            speakerId: 'xia',
            mood: 'happy',
            sceneKey: 'rooftopNight',
            cgKey: 'xia',
            story: '自动化监控脚本跑通那一刻，你们在天台吹着夜风碰响易拉罐。夏柠笑着说：“以前觉得华清的都端着，现在看——你小子还挺顺眼！”',
          }),
        },
        {
          id: 'career_xia_dinner',
          label: '拉她准点下班去吃铜锅涮肉，聊聊毕业后的城市规划',
          require: (st) => st.stats.wealth >= 10,
          lockHint: '手头生活费不太够请这顿铜锅涮肉',
          effects: { stats: { energy: 14, charm: 6, wealth: -7 }, affinity: { xia: 10 }, trust: { xia: 9 } },
          resolve: () => ({
            title: '烟火气里的战友心事',
            speakerId: 'xia',
            mood: 'happy',
            sceneKey: 'hotpotDinner',
            story: '热气腾腾的涮羊肉边，她第一次聊起从普通县城卷到 985 的不容易。你笑着举杯：“咱俩背景一样，那就一起杀穿秋招！”',
          }),
        },
      ],
    };
  }

  // 未解锁大厂时：华清就业/科研实训中心
  return {
    id: `loc_career_campus_${sem}_${visits}`,
    tag: '华清科研实训中心',
    title: '科研机房与秋招实训',
    location: '华清科研实训中心',
    sceneKey: 'techOffice',
    speakerId: 'zhou',
    mood: 'happy',
    beats: [
      {
        speakerName: '周子昂',
        speakerId: 'zhou',
        mood: 'normal',
        sceneKey: 'techOffice',
        sfxTag: sem === 3 ? '开源社区' : '实训中心',
        text:
          sem === 3
            ? '“快看开源社区热榜！燕园有个叫 Lemon_X 的女生刚提了三版高并发鉴权补丁，代码干净得离谱。听说她明年也要去大二暑期青训留用转大三日常实习，咱今天刷系统设计还是去导师实验室？”'
            : '“兄弟，顶级科技大厂的大二暑期青训留用转大三日常实习只卡硬实力，进去了还能撞见隔壁 985 的狠角色夏柠！咱今天刷系统设计还是去导师实验室？”',
      },
    ],
    story: '实训中心机房里键盘声连成一片，今晚你打算往哪边下功夫？',
    options: [
      {
        id: 'career_camp_code',
        label: '高强度实战模拟面试 + 项目架构复盘',
        isSolo: true,
        effects: { stats: { career: 12, wealth: 6, energy: -10 } },
        resolve: () => {
          const cnt = optCount('career_camp_code');
          const variants = [
            '三道高难系统设计题一口气讲透，模拟面试官学长拍案叫好：“这水平投头部大厂稳进终面！”',
            '你把高并发秒杀架构的白板图画得一清二楚，顺手帮旁边卡壳的同学理顺了缓存穿透问题。',
            '一轮压测优化跑下来，接口响应时间压低了七成，实训导师直接把你的简历收进了内推文件夹。',
          ];
          return {
            title: '实训中心的白板复盘',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'techOffice',
            story: variants[cnt % variants.length],
          };
        },
      },
      {
        id: 'career_camp_acad',
        label: '进导师的深夜实验室帮忙清洗前沿数据',
        isSolo: true,
        effects: { stats: { academic: 9, network: 7, energy: -9 } },
        resolve: () => {
          const cnt = optCount('career_camp_acad');
          const variants = [
            '你把师兄卡了两周的数据清洗脚本优化提速了五倍，全实验室看你的眼神都变了。',
            '你顺手帮课题组搭起了自动异常检测报表，导师合上电脑微笑点头：“下周组会你也来听听吧。”',
            '实验室的服务器绿灯闪烁到深夜，你亲手跑出了第一组漂亮的对照基线，心里格外笃定。',
          ];
          return {
            title: '实验室的深夜灯光',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'labMidnight',
            story: variants[cnt % variants.length],
          };
        },
      },
    ],
  };
}

/**
 * 8 集连续剧核心主线里程碑（EP.01 ~ EP.08）
 */
export function buildSemesterMilestone(state: SagaState): SceneCard {
  const sem = state.semester;
  const pName = state.playerName;

  // === EP.01（大一上）：《公开课答辩》 ===
  if (sem === 1) {
    return {
      id: 'ms_sem1',
      tag: '大一上 · 公开课',
      challenge: {
        id: 'ch_ep1_ppt',
        mode: 'spot',
        title: '公开课质询',
        instruction: '陈思远刚刚讲完他的商业测算页，教授示意你可以发问。回想刚才大屏上的细节，你准备从哪里切入？',
        maxAttempts: 3,
        targetCharId: 'su',
        perfectBanner: '✦ 句句切中数据命门！阶梯教室瞬间安静，前排教授提笔圈了你的名字',
        partialBanner: '△ 抓住了几处漏洞，但被陈思远借着话题打太极糊弄了过去',
        failBanner: '× 提问没踩在数据要害上，陈思远顺势反将一军，台下响起几声低笑',
        items: [
          { id: 'c1_a', label: '请陈思远展开 PPT 右下角那行极小的样本附注', isTarget: true, feedback: '陈思远手一顿——大屏放大后赫然写着 N=18，前排教授立刻皱起眉头！' },
          { id: 'c1_b', label: '指出整套幻灯片的配色与字号很不协调', isTarget: false, feedback: '陈思远嗤笑一声：“同学，公开课看商业模型不是美工大赛。”白白浪费一次发问。' },
          { id: 'c1_c', label: '核对年化营收折线是怎么从首周流水算出来的', isTarget: true, feedback: '全场一片哗然！陈思远直接把开学促销周流水乘了 52，增长曲线瞬间腰斩。' },
          { id: 'c1_e', label: '提醒陈思远刚才脱稿语速太快、停顿太少', isTarget: false, feedback: '教授轻敲讲台示意回到数据本身，陈思远趁机摊手带过。' },
          { id: 'c1_d', label: '请陈思远补全最后一页留白的履约与获客支出栏', isTarget: true, feedback: '一剑封喉！把这项漏算的支出补进去，所谓暴利当场变成亏损！' },
        ],
      },
      title: '公开课答辩',
      location: '华清综合阶梯教室',
      sceneKey: 'lectureHallMorning',
      speakerId: 'mc',
      mood: 'normal',
      beats: [
        {
          speakerName: '陈思远',
          speakerId: 'mc',
          mood: 'normal',
          hideSprite: true,
          sceneKey: 'lectureHallMorning',
          cgKey: 'ms1ChenPptClash',
          sfxTag: '公开课答辩',
          text: `答辩前五分钟，小组长陈思远把一摞没整理完的乱码 PPT 甩在你桌上，轻蔑地笑：“${pName}，你小城压线进来的，上台念念稿子混个及格得了，别丢咱华清的脸。”`,
        },
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          sceneKey: 'lectureHallMorning',
          cgKey: 'ep1LectureScreen',
          sfxTag: '留心细节',
          text: '陈思远抢先上台展示他的“千万级校园模型”。你眯起眼扫过投影幕布——右下角极小一行注脚写着「N=18 份线上问卷」，折线图旁他把开学促销第一周的流水直接「×52」当成年营收，最后一页的履约与获客成本栏干脆空着一片白。',
        },
        {
          speakerName: '苏晚晴',
          speakerId: 'su',
          mood: 'normal',
          sceneKey: 'lectureHallMorning',
          text: '坐在第一排的学委苏晚晴悄悄回头，递来一根翻页激光笔：“别紧张，盯紧他自己放上大屏的数字就行。”',
        },
      ],
      story: '质询结束，轮到你决定如何收尾这一场公开课首秀。',
      options: [
        {
          id: 'ms1_solo_shine',
          label: '切掉陈思远的烂稿，脱稿亮出自己熬夜重构的方案',
          isSolo: true,
          effects: {
            stats: { academic: 10, career: 9, charm: 6, energy: -8 },
            affinity: { su: 6, gu: 6 },
            setFlags: ['ep1_stood_up', 'chen_rival'],
          },
          resolve: (st) => {
            const failedCh = st.flags.includes('ch_fail_ch_ep1_ppt');
            return {
              title: failedCh ? '靠自己的方案扳回一局' : '全场掌声里的名字',
              speakerId: 'mc',
              mood: failedCh ? 'normal' : 'happy',
              sceneKey: 'lectureHallMorning',
              story: failedCh
                ? '刚才质询没能堵住陈思远的嘴，台下还飘着他的窃笑。你深吸一口气直接切掉他的文件，把昨晚通宵重算的底稿投上大屏——虽然过程惊险磕绊，但扎实的数据到底替你抢回了及格线以上的体面。下课后苏晚晴递来一张写着「下次先看附注」的便签。'
                : '十二分钟脱稿演说逻辑严丝合缝，教授直接打出了全场最高分！陈思远脸色铁青却半个字不敢反驳。走出教室时，你知道自己真正在华清站稳了脚跟。',
            };
          },
        },
        {
          id: 'ms1_su_coop',
          label: '稳稳接过苏晚晴的激光笔，赛后请教她高数与课题建模思路',
          effects: {
            stats: { academic: 12, energy: -8 },
            affinity: { su: 12 },
            trust: { su: 10 },
            setFlags: ['ep1_su_close', 'chen_rival'],
          },
          resolve: (st) => {
            const failedCh = st.flags.includes('ch_fail_ch_ep1_ppt');
            return {
              title: failedCh ? '课后走廊里的复盘' : '第一排的认可',
              location: failedCh ? '教学楼走廊' : '华清综合阶梯教室',
              speakerId: 'su',
              mood: failedCh ? 'normal' : 'happy',
              sceneKey: failedCh ? 'adminHallway' : 'teachingMorning',
              story: failedCh
                ? '散场时陈思远哼着小曲从你们身边走过。苏晚晴接过激光笔，把你刚才漏看的附注画在草稿纸上：“他那套数字一眼就是糊的，以后别跟着他的情绪走。下周高数我带你一起看。”'
                : '答辩完美收官后，苏晚晴把激光笔收回笔袋，眼里漾起一抹极浅的笑意：“讲得比陈思远强一百倍。下学期核心课题，小心点别被不靠谱的人坑了。”',
            };
          },
        },
        {
          id: 'ms1_slack',
          label: '懒得争风头，照着稿子念完回宿舍休息',
          effects: {
            stats: { academic: -6, energy: 14 },
            setFlags: ['ep1_slacked'],
          },
          resolve: () => ({
            title: '平淡收尾的公开课',
            location: '梧桐 0 号楼 404',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'dormNight',
            cgKey: 'dormGaming',
            story: '你在稀稀拉拉的掌声里走下讲台，早早回到 404 戴上耳机放松了一晚。周子昂笑着递来一罐汽水：“行吧，大一刚开学，慢慢来。”',
          }),
        },
      ],
    };
  }

  // === EP.02（大一下）：《被拿走的署名与老街的约定》—— 统一接入新版时序自洽听证状态机 ===
  if (sem === 2) {
    const h = ensureHearingState(state);
    if (state.flags.includes('su_git_prepared') && !h.verifiedEvidence.includes('git_log')) {
      h.verifiedEvidence.push('git_log');
    }
    const targetNode = state.activeNodeId?.startsWith('hearing_')
      ? state.activeNodeId
      : 'hearing_cold_open';
    const built = buildHearingSceneForNode(targetNode, state);
    if (built) return built;
  }

  // === EP.03（大二上）：《面包、骨气与最后一首歌》 ===
  if (sem === 3) {
    return {
      id: 'ms_sem3',
      tag: 'EP.03 · 大二上高潮',
      challenge: {
        id: 'ch_ep3_stage',
        mode: 'sequence',
        title: '南苑剧场后台控台 · 抢修现场',
        instruction: '眼前左侧功放过载红灯正刺眼闪烁，脚边一条松脱的备用平衡线垂在机柜旁，台上的江映月正焦急地指着右耳打手势等返听——按顺序列好你的三步操作再提交。',
        maxAttempts: 3,
        targetCharId: 'jiang',
        perfectBanner: '✦ 过载灯熄、备线接通、耳返推起！主音箱轰然苏醒，全场沸腾',
        partialBanner: '△ 线路勉强搭通一半，伴奏断续回来，江映月咬牙顶着杂音唱完副歌',
        failBanner: '× 控台触发过载保护锁死，返听没回来——台上的江映月沉默两秒，一把扯下耳返扔在音箱上，直接开了清唱版！',
        items: [
          { id: 'c3_1', label: '拉下闪烁红灯的主功放断路开关', isTarget: true, feedback: '“咔哒”一声，过载红灯熄灭，机柜焦味散去，控台恢复安全！' },
          { id: 'c3_x1', label: '把总输出推子直接拉到顶格', isTarget: false, feedback: '刺耳的高频啸叫炸响剧场，功放立刻二次跳闸！' },
          { id: 'c3_2', label: '把脚边松脱的备用平衡线插紧接口', isTarget: true, feedback: '绿灯稳稳亮起！吉他与鼓组信号重新跳动在电平表上！' },
          { id: 'c3_x2', label: '拉掉后台总电源闸重启整个机柜', isTarget: false, feedback: '糟了，连带剧场副灯一起暗了下去，台下一片骚动！' },
          { id: 'c3_3', label: '平滑推起主唱麦与耳返监听推子', isTarget: true, feedback: '江映月耳返里响起清晰的鼓点，她眼神一亮瞬间找回节拍！' },
        ],
      },
      title: '《熄灯前的最后一首歌》晚会救场与第一桶金',
      location: '华清南苑剧场',
      sceneKey: 'livehouse',
      speakerId: 'jiang',
      mood: 'worried',
      beats: [
        {
          speakerName: '旁白',
          speakerId: 'jiang',
          mood: 'worried',
          location: '华清南苑剧场',
          sceneKey: 'livehouse',
          cgKey: 'ms3StageBlackout',
          sfxTag: '音响骤停',
          text: '华清迎新晚会压轴曲刚唱到副歌，主音箱突然“啪”一声哑火！台下两千名新生一片哗然，台上酒红电吉他声戛然而止。',
        },
        {
          speakerName: '旁白',
          speakerId: 'jiang',
          mood: 'worried',
          location: '南苑剧场后台控台',
          sceneKey: 'backstageGuitar',
          cgKey: 'ep3MixerRedlight',
          sfxTag: '现场观察',
          text: '你箭步冲进漆黑的后台，一眼扫过面前的设备：主功放面板上那颗过载红灯正刺眼地狂闪，机柜脚边一条备用平衡线松脱掉在地上；透过侧幕缝隙，你看见江映月焦急地指着自己右耳，朝后台连打手势等返听。',
        },
        {
          speakerName: pName,
          speakerId: 'mc',
          mood: 'happy',
          location: '南苑剧场后台控台',
          sceneKey: 'livehouse',
          cgKey: 'ep3MixerRedlight',
          text: '兜里手机也在震动——兼职客户正催着你今晚交单。台上的呼吸声安静得只剩秒针在走，你的手已经搭上了控台。',
        },
      ],
      story: '后台的抢修尘埃落定，晚会与你的大二之夜都迎来了转折点。',
      options: [
        {
          id: 'ms3_save_jiang',
          label: '冲到台侧带头打起节拍、举起手机灯海，陪她把这首歌唱完！',
          effects: {
            unlockChar: 'jiang',
            stats: { charm: 10, network: 10, energy: -8 },
            affinity: { jiang: 20 },
            trust: { jiang: 18 },
            setFlags: ['jiang_saved_stage'],
            grantKeepsake: {
              charId: 'jiang',
              keepsakeId: 'jiang_k1',
              memoryText: '迎新晚会音响骤停那晚，你陪江映月撑完了最燃的副歌，下台后她把最常用的签名拨片拍进了你掌心。',
            },
          },
          resolve: (st) => {
            const failedStage = st.flags.includes('ch_fail_ch_ep3_stage');
            const partialStage = st.flags.includes('ch_partial_ch_ep3_stage');
            if (failedStage) {
              return {
                title: '没有伴奏的清唱安可',
                location: '华清南苑剧场',
                speakerId: 'jiang',
                mood: 'happy',
                sceneKey: 'livehouse',
                story:
                  '返听终究没回来，控制台亮着死寂的红灯。可台上的江映月只顿了两秒，一把扯下没声的耳返扔在音箱上，迎着两千名观众直接开了清唱版！你在台侧带头用力拍出稳健的鼓点，前排观众立刻跟着打起拍子、亮起整片手电筒星海，晚会竟以最滚烫的方式继续了下去。下台后走廊里她靠着墙喘气，撩起汗湿的狼尾发冲你笑骂：“虽然你把后台按锁死了，但刚才带头打拍子那一下——还挺像回事的。拨片送你，下次换我教你认功放。”',
              };
            }
            if (partialStage) {
              return {
                title: '带着电流杂音的合唱夜',
                location: '华清南苑剧场',
                speakerId: 'jiang',
                mood: 'happy',
                sceneKey: 'livehouse',
                story:
                  '备用音轨断续恢复了一半，音箱里还夹着微弱的电流滋滋声。江映月干脆关掉半边效果器，就着你带头掀起的灯海与合唱声嘶力竭唱完最后一句！下台后她抹了一把汗拍着你肩膀大笑：“差点烧台还能拉回来一半，算你小子命硬！这枚拨片归你了！”',
              };
            }
            return {
              title: '两千盏手电筒星海中的摇滚',
              location: '华清南苑剧场',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'livehouse',
              story:
                '备用音轨轰然响起，耳返精准落拍，全场两千名学生挥舞闪光灯跟着大合唱！下台后江映月满头是汗地把签名拨片拍进你手心：“兄弟你刚才那三下盲操太帅了！以后在华清谁敢欺负你，报我江映月名字！”——可角落里，那个姓赵的厂牌老板却露出了精明的微笑。',
            };
          },
        },
        {
          id: 'ms3_solo_money',
          label: '先顾好手头的紧急开发外包单，赶在零点前交付尾款',
          isSolo: true,
          effects: {
            unlockChar: 'jiang',
            stats: { wealth: 18, career: 11, energy: -10 },
            affinity: { jiang: 4 },
            setFlags: ['side_income_started', 'mc_independent_wealth'],
          },
          resolve: () => ({
            title: '拒绝家里打钱的第一天',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'dormSunrise',
            story:
              '凌晨交付完完整系统，五位数项目尾款叮咚到账！你给父母发了条语音说以后生活费自己赚，心里涌起一种前所未有的踏实底气。',
          }),
        },
        {
          id: 'ms3_gu_prep',
          label: '留在剧场后排，和顾知微拆解这场晚会的赞助流水',
          effects: {
            unlockChar: 'gu',
            stats: { career: 12, network: 8, energy: -9 },
            affinity: { gu: 14 },
            trust: { gu: 12 },
          },
          resolve: () => ({
            title: '看穿舞台背后的商业账',
            speakerId: 'gu',
            mood: 'happy',
            sceneKey: 'coffeeShopWindow',
            story:
              '顾知微端着黑咖啡赞许地看着你的复盘拆解：“不错，别人只看热闹，你能看出现金流。下学期全国商业赛，你跟我打主力。”',
          }),
        },
      ],
    };
  }

  // === EP.04（大二下）：《双线风暴 · 48小时》—— ⏳ 顾知微 & 林鹿鸣 双不可逆窗口撞期 + 双知己援手！ ===
  if (sem === 4) {
    const suCanAssist = state.characters.su.windowStatus === 'saved' || state.characters.su.affinity >= 50;
    const jiangCanAssist = state.flags.includes('jiang_saved_stage') || state.characters.jiang.affinity >= 45;
    const canDualSave = state.stats.network >= 52 && state.stats.energy >= 45;

    return {
      id: 'ms_sem4',
      tag: '大二下 · 四十八小时',
      challenge: {
        id: 'ch_ep4_crisis',
        mode: 'evidence',
        title: '凌晨 3 点 · 先稳住哪 3 件事',
        instruction: '天亮前你只来得及先处理 3 件事：创协云盘刚弹出陌生导出提醒，老街画室还存着早年草稿，两边主办方明早九点都要出决定——你先做哪三步？',
        maxAttempts: 3,
        targetCharId: 'gu',
        perfectBanner: '✦ 三件事都赶在天亮前办妥了，没白费一分钟',
        partialBanner: '△ 稳住了一半局面，另一头的火势已经烧到脚边',
        failBanner: '× 最要紧的一小时耗在了拉扯里，天亮时两边压力直接翻倍',
        items: [
          { id: 'c4_a', label: '立刻导出创协云文档后台下载日志', isTarget: true, feedback: '陆明哲盗取底稿的账号和 IP 全锁死在日志里了。' },
          { id: 'c4_x1', label: '连夜在匿名造谣贴下逐楼反驳水军', isTarget: false, feedback: '水军越吵越热，把黑帖顶上了首页第一，白白耗掉一小时！' },
          { id: 'c4_b', label: '让林鹿鸣封存原始 PSD 图层与底片包', isTarget: true, feedback: '最早图层日期比周总监注册公司还早半年。' },
          { id: 'c4_x2', label: '先让画室和创协各自下架展示页避风头', isTarget: false, feedback: '刚一下架，匿名帖立刻截图造谣“心虚删库跑路”！' },
          { id: 'c4_c', label: '给商赛与画展主办方发正式复核异议函', isTarget: true, feedback: '主办方回复同意延后 48 小时并安排现场核验。' },
        ],
      },
      title: '《撞期的四十八小时》',
      location: '创协候场厅 / 老街画室',
      sceneKey: 'ventureBackstage',
      speakerId: 'gu',
      mood: 'worried',
      isWindowEvent: true,
      beats: [
        {
          speakerName: '顾知微（凌晨三点来电）',
          speakerId: 'gu',
          mood: 'worried',
          sceneKey: 'meeting4am',
          sfxTag: '凌晨来电',
          text: '“陆明哲临阵投奔对手，刚才创协云盘还弹出一条陌生账号的深夜导出记录！离决赛只剩 48 小时，明早九点评委就要过初审。”',
        },
        {
          speakerName: '林鹿鸣（几乎同时发来带着哭腔的语音）',
          speakerId: 'lin',
          mood: 'worried',
          sceneKey: 'artStudioInside',
          sfxTag: '画室急讯',
          text: `“${pName}……周总监雇水军在校园墙发帖造谣我抄袭，画展主办方说如果不解释明早就要撤掉我的展位！我大一开始画的图层和底片还都在旧硬盘里……”`,
        },
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          sceneKey: 'corridorNight',
          cgKey: 'ep4DualNight',
          sfxTag: '暴雨将至',
          text: '凌晨三点的台灯下，两边的求助同时响起。左边摊着商业测算和红文件夹，右边放着水彩绘本和胶片机，手机屏幕还在不断震动。离决赛和画展开幕，都只剩不到两天。',
        },
      ],
      story: '离决赛与画展开幕都只剩不到两天，你决定先把这 48 小时押向哪一边？',
      options: [
        {
          id: 'ms4_save_gu',
          label: '赶去创协会议室，陪顾知微通宵重写方案',
          effects: {
            unlockChar: 'gu',
            stats: { career: suCanAssist ? 18 : 14, network: 8, wealth: 6, energy: -14 },
            affinity: { gu: 24, ...(suCanAssist ? { su: 8 } : {}) },
            trust: { gu: 25 },
            resolveWindowChar: 'gu',
            missWindowChar: 'lin',
            setFlags: ['gu_window_saved', 'lin_window_missed', ...(suCanAssist ? ['assist_su_to_gu'] : [])],
            grantKeepsake: {
              charId: 'gu',
              keepsakeId: 'gu_k2',
              memoryText: '商赛前 48 小时陆明哲临时倒戈，你陪顾知微通宵重写整套方案拿回了金奖。',
            },
          },
          resolve: (st) => {
            const failedCrisis = st.flags.includes('ch_fail_ch_ep4_crisis');
            return {
              title: suCanAssist
                ? '凌晨四点的热美式与财报模型'
                : failedCrisis
                  ? '狼狈却赢下的 48 小时'
                  : '决赛场上的当众拆穿',
              speakerId: 'gu',
              mood: 'happy',
              sceneKey: 'awardStageGold',
              assistBanner: suCanAssist ? '苏晚晴连夜带着财务模型赶到会议室，替你们补齐了最硬的一块测算。' : undefined,
              story: suCanAssist
                ? '凌晨四点，苏晚晴拎着两杯热美式推开会议室门，三小时把整套风险测算改得严丝合缝。决赛台上你们当众指出陆明哲方案里的数据断层，顾知微摘下眼镜轻笑：“你不仅靠谱，交下的朋友也都是狠角色。”'
                : failedCrisis
                  ? '前期耽搁了黄金一小时，你们在候场走廊里边啃冷三明治边手改最后一页现金流表。拿下金奖后，顾知微把奖牌按进你手里低笑：“慌乱的时候还不跑的人，比顺风局里的聪明人难得多了。”——只是周一经过老街画室时，门上已经挂起了“暂停开放”的木牌。'
                  : '你们靠真实的校园调研数据当众拆穿了陆明哲的空壳演示。拿下金奖那晚，顾知微把奖牌按进你手里：“以后我的后背，只交给信得过的人。”——只是周一经过老街画室时，门上已经挂起了“暂停开放”的木牌。',
            };
          },
        },
        {
          id: 'ms4_save_lin',
          label: '赶去老街画室，帮林鹿鸣整理手稿澄清造谣',
          effects: {
            stats: { charm: jiangCanAssist ? 16 : 12, network: 10, wealth: 8, energy: -12 },
            affinity: { lin: 24, ...(jiangCanAssist ? { jiang: 8 } : {}) },
            trust: { lin: 25 },
            resolveWindowChar: 'lin',
            missWindowChar: 'gu',
            setFlags: ['lin_window_saved', 'gu_window_missed', ...(jiangCanAssist ? ['assist_jiang_to_lin'] : [])],
            grantKeepsake: {
              charId: 'lin',
              keepsakeId: 'lin_k2',
              memoryText: '画展前夕遭遇造谣，你帮林鹿鸣整理原始图层澄清事实，让老街画展圆满开幕。',
            },
          },
          resolve: (st) => {
            const failedCrisis = st.flags.includes('ch_fail_ch_ep4_crisis');
            return {
              title: jiangCanAssist
                ? '画室门口响起的电吉他'
                : failedCrisis
                  ? '贴满整面红砖墙的原始草稿'
                  : '破涕为笑的开幕日',
              speakerId: 'lin',
              mood: 'happy',
              sceneKey: 'artGalleryOpening',
              assistBanner: jiangCanAssist ? '江映月背着电吉他带乐队冲到画室门口义演暖场，半条老街都围了过来。' : undefined,
              story: jiangCanAssist
                ? '你们刚把完整手稿时间轴贴上校园墙，江映月就扛着音箱带乐队冲进老街开唱！整条街被挤得水泄不通，校猫绘本预售卖空两千册。林鹿鸣举着编号 001 票根笑出眼泪——而远处的路演厅里，顾知微面无表情地独自砍掉技术线，转向了香港投行。'
                : failedCrisis
                  ? '错失最佳线上澄清时机后，画展开幕前门可罗雀。你干脆帮林鹿鸣把三年来画废的一百多张铅笔草稿全贴满红砖外墙，路过的同学一张张看过去，谣言不攻自破。林鹿鸣红着鼻尖笑：“笨办法也好，只要你肯陪我把墙贴满。”'
                  : '创作时间线一出来舆论瞬间反转，周总监灰溜溜删帖道歉。画展爆满那晚，林鹿鸣把第一笔版税截图发给父母，终于骄傲地抬起了头。',
            };
          },
        },
        {
          id: 'ms4_dual_miracle',
          label: '咬牙两边跑：前半夜陪顾知微搭框架，同时托人帮画室辟谣',
          isMythic: true,
          require: () => canDualSave,
          lockHint: '眼下的精力与人手还不足以同时撑起两边',
          effects: {
            unlockChar: 'gu',
            stats: { career: 12, charm: 10, network: 12, energy: -24 },
            affinity: { gu: 20, lin: 20 },
            trust: { gu: 20, lin: 20 },
            resolveWindowChar: 'gu',
            setFlags: ['gu_window_saved', 'lin_window_saved', 'ep4_dual_miracle'],
            grantKeepsake: {
              charId: 'gu',
              keepsakeId: 'gu_k2',
              memoryText: '那场 48 小时风暴里你硬是两边都没松手，商赛金奖和老街画展一起保住了。',
            },
          },
          resolve: (st) => {
            st.characters.lin.windowStatus = 'saved';
            st.characters.lin.affinityCap = 100;
            if (!st.characters.lin.keepsakes.includes('lin_k2')) {
              st.characters.lin.keepsakes.push('lin_k2');
            }
            return {
              title: '四十二小时没合眼',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'adminStepsDusk',
              assistBanner: '两边都撑住了：商赛金奖与老街画展都在周日晚间传来好消息。',
              story:
                '你整整 42 小时没合眼——前半夜用真实调研数据替顾知微稳住答辩，后半夜把林鹿鸣原始图层整理交给室友和社团朋友同步辟谣。周日傍晚，金奖和画展售罄的消息同时弹出来，你靠在长椅上差点睡着，心里却格外踏实。',
            };
          },
        },
        {
          id: 'ms4_solo_focus',
          label: '关掉群消息，专心准备自己的专业考和暑期面试',
          isSolo: true,
          effects: {
            stats: { academic: 8, career: 8, wealth: 6, energy: -8 },
            missWindowChar: 'gu',
            setFlags: ['gu_window_missed', 'lin_window_missed'],
          },
          resolve: (st) => {
            st.characters.lin.windowStatus = 'missed';
            st.characters.lin.affinityCap = 48;
            st.characters.lin.affinity = Math.min(st.characters.lin.affinity, 48);
            return {
              title: '各自赶路',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'dormDeskCoding',
              story:
                '你关掉群消息，整整三天把算法题库和专业论文推演到极致，成绩冲到了全院最前列。听说顾知微独自去了香港面试，而老街画室安静地关了门——你握紧笔，清楚每条路都有代价。',
            };
          },
        },
      ],
    };
  }

  // === EP.05（大三上）：《写字楼天台的夜风》 ===
  if (sem === 5) {
    const qualified = state.stats.career >= 60 || state.stats.academic >= 72;
    if (qualified) {
      return {
        id: 'ms_sem5_intern',
        tag: '大三上 · 写字楼深夜',
        challenge: {
          id: 'ch_ep5_logs',
          mode: 'evidence',
          title: '复盘会前 · 查清 3 条系统记录',
          instruction: '天亮前你只来得及查 3 项后台记录。结合刚才在工区看到的线索，选哪三步？',
          maxAttempts: 3,
          targetCharId: 'xia',
          perfectBanner: '✦ 三条只读记录全对上了！夏柠击掌一笑：“王主管赖不掉了。”',
          partialBanner: '△ 抓到了几条关键痕迹，足够在复盘会上把问题摊开',
          failBanner: '× 操作走偏触发了风控锁屏——夏柠掏出自己截存的本地日志：“别慌，我留了备份。”',
          items: [
            { id: 'c5_a', label: '拉取配置中心只读变更工号日志', isTarget: true, feedback: '操作工号明明白白写着王主管本人。' },
            { id: 'c5_x1', label: '借用高权限运维账号回滚并清理报错日志', isTarget: false, feedback: '夏柠一把按住你的键盘：“动线上日志直接踩合规红线，正中他下怀！”' },
            { id: 'c5_b', label: '导出网关超时曲线与故障触发时间轴', isTarget: true, feedback: '时间点分秒不差，代码本身没问题。' },
            { id: 'c5_x2', label: '将内部监控截屏匿名发到职场论坛求助', isTarget: false, feedback: '夏柠立刻摇头：“外泄内部监控违反保密协议，总监会先把咱俩开除！”' },
            { id: 'c5_c', label: '归档带企业水印的“强制跳过灰度”群聊指令', isTarget: true, feedback: '三份只读记录全齐了，这口黑锅扣不到实习生头上。' },
          ],
        },
        title: '《天台与冰可乐》',
        location: '写字楼深夜天台',
        sceneKey: 'rooftopNight',
        speakerId: 'xia',
        mood: 'worried',
        isWindowEvent: true,
        beats: [
          {
            speakerName: '夏柠（隔壁985同期实习生）',
            speakerId: 'xia',
            mood: 'worried',
            sceneKey: 'officeNightOvertime',
            cgKey: 'xiaMidnightOffice',
            sfxTag: '大厂工区',
            text: `前两周你俩为了争夺全组唯一的 SP 转正名额天天在会上互怼！可今晚核心版本突发事故，高马尾女孩把两页复盘书拍在你桌上，眼神冷得发亮：“${pName}，老油条王主管把线上配置失误的锅全扣咱俩头上了！”`,
          },
          {
            speakerName: '王主管（工区门口假笑）',
            speakerId: 'xia',
            mood: 'worried',
            hideSprite: true,
            sceneKey: 'officeNightOvertime',
            cgKey: 'ms5WangPressure',
            text: '“年轻人嘛，扛点责成长快。谁先配合签字认领故障，明天的转正推荐表我优先给谁留着——你们俩自己掂量。”',
          },
          {
            speakerName: '夏柠',
            speakerId: 'xia',
            mood: 'worried',
            sceneKey: 'rooftopNight',
            cgKey: 'xia',
            sfxTag: '天台夜风',
            text: '北京深夜的天台风吹乱她的高马尾，她把一罐冰可乐递进你手里，盯着你的眼睛问：“选吧：踩着我签字去舔王哥的推荐信，还是今晚跟我联手调日志，明天总监会上把他掀翻？”',
          },
        ],
        story: '凌晨的天台风冷得刺骨。签字笔就在工位桌上，明天上午十点就是总监复盘会。',
        options: [
          {
            id: 'ms5_xia_ally',
            label: '跟她碰响冰可乐，通宵调出合法灰度发布日志，明天会上正面摊牌',
            effects: {
              unlockChar: 'xia',
              stats: { career: 16, wealth: 12, network: 8, energy: -13 },
              affinity: { xia: 28 },
              trust: { xia: 30 },
              resolveWindowChar: 'xia',
              setFlags: ['xia_window_saved', 'boss_wang_exposed'],
              grantKeepsake: {
                charId: 'xia',
                keepsakeId: 'xia_k2',
                memoryText: '大三上大厂线上事故，你和宿敌夏柠在深夜天台化敌为友，靠合法系统日志当众掀翻甩锅主管，逼出破格双SP。',
              },
            },
            resolve: (st) => {
              const failedAudit = st.flags.includes('ch_fail_ch_ep5_logs');
              return {
                title: failedAudit ? '双人补位：惊险掀翻复盘会！' : '总监拍案：破格发放「双 SP Offer」！',
                speakerId: 'xia',
                mood: 'happy',
                sceneKey: 'rooftopNight',
                story: failedAudit
                  ? '凌晨审计权限临时锁死，复盘会开场一度被王主管压着打。关键时刻夏柠笑着把自己的本地抓包备份接上投影，补齐了你缺的那一环！总监拍案暂停王主管权限并给了你们双 SP。走出大楼时夏柠捶了你一拳：“亏姐留了后手，下次查日志机灵点啊，华清的！”'
                  : '次日复盘会，你和夏柠把王主管私改灰度开关的完整合法操作日志与审批缺失记录投上大屏，全组哗然！技术总监当场暂停王主管权限，并破格给你们俩同时发出提前批 SP 意向！走出大楼时，夏柠笑着捶了你肩膀一拳：“行啊华清的，以后你这朋友老娘认定了！”',
              };
            },
          },
          {
            id: 'ms5_rational_resign',
            label: '拒绝在甩锅复盘书上签字，当场递交离职申请体面退出这个项目组',
            isSolo: true,
            effects: {
              unlockChar: 'xia',
              stats: { career: 4, academic: 4, wealth: -4, energy: -4 },
              affinity: { xia: 6 },
              trust: { xia: 8 },
              setFlags: ['ep5_rational_resign'],
            },
            resolve: () => ({
              title: '拒签离职书：守住自己的底线',
              location: '科技大厂工区电梯口',
              speakerId: 'xia',
              mood: 'normal',
              sceneKey: 'rooftopNight',
              story:
                '你把签字笔盖扣回去，当场发邮件申请提前结束实习：“不是我改的灰度开关，这字我不签，这趟浑水也不掺和。”次日交完门禁卡走出写字楼，夏柠在楼下塞给你一罐冰可乐，挑眉笑了一声：“没帮姐掀桌子，但也没落井下石——华清的，算你还有点骨气。”',
            }),
          },
          {
            id: 'ms5_xia_silent',
            label: '为了保住王主管的转正推荐信，装作不知情在甩锅复盘书上签下名字',
            effects: {
              unlockChar: 'xia',
              stats: { career: 8, wealth: 8, energy: -4 },
              missWindowChar: 'xia',
              alienateChar: 'xia',
              setFlags: ['xia_window_missed', 'silent_bystander'],
            },
            resolve: () => ({
              title: '天台栏杆上没开封的冰可乐',
              location: '科技大厂深夜天台',
              speakerId: 'xia',
              mood: 'worried',
              sceneKey: 'rooftopNight',
              story:
                '你低下头签了字。三天后夏柠因为背全锅被恶意打低绩效离职。她走前把一罐没开封的冰可乐放在天台栏杆上，冷冷看了你最后一眼：“华清的高材生，原来也这么会算计。”回到工位，你的微信里多了一个红色感叹号。',
            }),
          },
        ],
      };
    }

    // 未达大厂门槛：走华清校内逆袭线《308 机房午夜排错》+ 侧面听到夏柠独立封神的平行世界消息！
    return {
      id: 'ms_sem5_campus',
      tag: '大三上 · 308 机房深夜',
      challenge: {
        id: 'ch_ep5_lab308',
        mode: 'evidence',
        title: '308 机房午夜排错 · 锁定校企网关异常',
        instruction: '校企合作平台深夜突发 502 报错，周子昂把终端日志推到你面前。哪三项只读排查能安全定位根因？',
        maxAttempts: 3,
        perfectBanner: '✦ 异常组件 ms_auth_v2 的跳过鉴权堆栈被完整导出，周子昂吹了声口哨！',
        partialBanner: '△ 抓到了主要异常节点，顺带保住了 308 机房深夜测试进度',
        failBanner: '× 排查走了弯路，好在周子昂提前镜像了一份只读报错日志',
        items: [
          { id: 'c5c_a', label: '核对网关错误堆栈中的组件签名与版本号', isTarget: true, feedback: '日志里赫然挂着未通过安全验收的外包旧件 ms_auth_v2。' },
          { id: 'c5c_x1', label: '直接修改校内生产库表绕过报错弹窗', isTarget: false, feedback: '周子昂一把拉住你：“改生产库直接背处分，千万别碰！”' },
          { id: 'c5c_b', label: '比对校企接口发布时间与招采验收签字单', isTarget: true, feedback: '上线时间比验收签字早了整整四天，程序明显越界。' },
          { id: 'c5c_x2', label: '把 308 机房空调年度维保台账当作故障依据', isTarget: false, feedback: '那是份手续齐备的正常硬件除尘维保单，跟接口鉴权毫无关系。' },
          { id: 'c5c_c', label: '导出只读校企接口异常审计单并做哈希留存', isTarget: true, feedback: '三项只读记录严丝合缝，这份材料完全经得起合规核查。' },
        ],
      },
      title: '308 机房午夜排错',
      location: '华清 308 机房',
      sceneKey: 'labServerNight',
      cgKey: 'labServerZhou',
      speakerId: 'zhou',
      mood: 'normal',
      beats: [
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'normal',
          sceneKey: 'labServerNight',
          cgKey: 'labServerZhou',
          sfxTag: '308 机房',
          text: '“兄弟，咱大二暑期青训转大三日常实习虽差一口气……不过你看技术社区热帖没？燕园那个叫夏柠的狠人，一个人硬刚甩锅主管反杀转岗，刚拿下大厂最高档 SSP！”',
        },
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'worried',
          sceneKey: 'labServerNight',
          cgKey: 'labServerZhou',
          text: '他指着屏幕上一行不断刷屏的报错码：“顺带一提，咱帮课题组盯的校企实训接口今晚也在报同一个码 ms_auth_v2，要不要干脆通宵把它查个水落石出？”',
        },
      ],
      story: '即便没进大厂工区，华清 308 机房的午夜灯光里，同样藏着逆袭与真相的钥匙。',
      options: [
        {
          id: 'ms5_camp_debug',
          label: '和周子昂通宵排查 308 机房异常网关，留存 ms_auth_v2 只读审计日志',
          isSolo: true,
          effects: { stats: { academic: 10, career: 12, energy: -11 }, setFlags: ['lab308_debug_done'] },
          resolve: () => ({
            title: '308 机房的只读审计单',
            location: '华清 308 机房',
            speakerId: 'zhou',
            mood: 'happy',
            sceneKey: 'labServerNight',
            cgKey: 'labServerZhou',
            story: '天亮前你和周子昂彻底定位了跳过评审的劣质外包组件 ms_auth_v2，导出一份干净合法的只读异常报告。周子昂伸着懒腰笑：“没进大厂咱照样能把真本事写进履历里。”',
          }),
        },
        {
          id: 'ms5_camp_grind',
          label: '把遗憾收进心里，埋头死磕专业课题与核心技术',
          isSolo: true,
          effects: { stats: { academic: 12, career: 12, energy: -11 } },
          resolve: () => ({
            title: '把遗憾变成燃料',
            location: '华清图书馆夜自习区',
            speakerId: 'mc',
            mood: 'happy',
            sceneKey: 'libRainNightDesk',
            story: '看着同龄人走上更大舞台，你没有嫉妒也没有摆烂，而是把整个大三上变成了自己效率最高的一百天。',
          }),
        },
        {
          id: 'ms5_camp_steady',
          label: '稳扎稳打：顺便调整作息、兼顾副业现金流与校内好友',
          effects: { stats: { wealth: 12, energy: 14, network: 6 } },
          resolve: () => ({
            title: '按自己的节奏生长',
            location: '华清校园冬日石桥',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'campusBridgeSnow',
            story: '不必人人都在同一条独木桥上挤破头，你把自己的生活和财务理得清清楚楚。',
          }),
        },
      ],
    };
  }

  // === EP.06（大三下）：《雨夜解约与星澜夏夜焰火》—— ⏳ 江映月窗口 + 顾知微法务援手 + 五女主公平定调！ ===
  if (sem === 6) {
    const guCanAssist = state.characters.gu.windowStatus === 'saved' || state.characters.gu.affinity >= 50;
    const eligibleLoves = CHARACTER_REGISTRY.filter((c) => {
      const cs = state.characters[c.id];
      const rel = state.v27?.relations[c.id as 'su' | 'lin' | 'gu' | 'jiang' | 'xia'];
      const unlocked = rel ? rel.role !== 'STRANGER' : cs.unlocked;
      const aff = Math.max(cs.affinity, rel?.affection ?? 0);
      return unlocked && !cs.alienated && cs.windowStatus !== 'missed' && aff >= 38;
    }).sort((a, b) => state.characters[b.id].affinity - state.characters[a.id].affinity);
    const topLove = eligibleLoves[0];

    const confessOptions: ChoiceOption[] = eligibleLoves.slice(0, 5).map((heroine) => {
      if (heroine.id === 'jiang') {
        return {
          id: 'ms6_confess_jiang',
          label: '陪江映月撕毁霸王约，在雨歇后的星澜剧场焰火下向她亲口表白心意',
          effects: {
            unlockChar: 'jiang',
            stats: { charm: 10, network: 8, wealth: guCanAssist ? -4 : -12, energy: -8 },
            affinity: { jiang: 20, ...(guCanAssist ? { gu: 6 } : {}) },
            trust: { jiang: 20 },
            resolveWindowChar: 'jiang',
            setFlags: [
              'jiang_window_saved',
              'newyear_settled',
              'partner_choice_jiang',
              'sole_partner_locked',
              ...(guCanAssist ? ['assist_gu_to_jiang'] : []),
            ],
            grantKeepsake: {
              charId: 'jiang',
              keepsakeId: 'jiang_k2',
              memoryText: '暴雨夜你合法抓出厂牌违约漏洞帮江映月撕毁十年卖身约，并在零点焰火下与她正式确认心意。',
            },
          },
          resolve: (st) => {
            st.committedPartnerId = 'jiang';
            st.relationshipLogs = st.relationshipLogs ?? [];
            st.relationshipLogs.push({
              semester: 6,
              semesterLabel: SEMESTER_LABELS[6],
              charId: 'jiang',
              event: 'confess',
              summary: '大三下暴雨夜你陪江映月撕毁霸王约，在雨歇后的零点焰火下向她正式表白定情',
            });
            return {
              title: '星澜剧场焰火：雨夜伞下的双向奔赴',
              location: '华清星澜剧场广场',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'fireworksBelltower',
              cgKey: 'ep6JiangRain',
              story:
                '你帮她连夜锁死厂牌违约条款、拿回原创版权。推开排练室门时暴雨刚好歇了，远处星澜剧场的零点焰火正铺满夜空。你在湿漉漉的长街上亲口说出藏了许久的心意，江映月红着眼眶把那枚酒红吉他拨片放进你掌心，紧紧回握住了你的手。',
            };
          },
        };
      }
      return {
        id: `ms6_confess_${heroine.id}`,
        label: `去星澜剧场广场赴约，在零点焰火下向${heroine.name}说出藏在心底的话`,
        effects: {
          stats: { charm: 10, energy: 8 },
          affinity: { [heroine.id]: 18 },
          trust: { [heroine.id]: 18 },
          missWindowChar: 'jiang',
          setFlags: [
            'jiang_window_missed',
            'newyear_settled',
            `partner_choice_${heroine.id}`,
            'sole_partner_locked',
          ],
        },
        resolve: (st) => {
          st.committedPartnerId = heroine.id;
          st.relationshipLogs = st.relationshipLogs ?? [];
          st.relationshipLogs.push({
            semester: 6,
            semesterLabel: SEMESTER_LABELS[6],
            charId: heroine.id,
            event: 'confess',
            summary: `大三下星澜剧场夏夜焰火下，你亲口向${heroine.name}确认了心意`,
          });
          return {
            title: `星澜剧场焰火：与${heroine.name}的双向奔赴`,
            location: '华清星澜剧场广场',
            speakerId: heroine.id,
            mood: 'happy',
            sceneKey: 'fireworksBelltower',
            story: `漫天金色焰火在华清星澜剧场上空绽放，你在人群欢呼中认真向${heroine.name}递出了藏在心底的话。她笑着回握你的手，其他并肩走过的知己们也发来暖心的祝福——清清白白，坦坦荡荡。只有南苑剧场那场大雨，留给了江映月与乐队独自咬牙扛过。`,
          };
        },
      };
    });

    return {
      id: 'ms_sem6',
      tag: '大三下 · 雨夜与夏夜焰火',
      title: '南苑剧场暴雨与星澜剧场烟火',
      location: '雨夜南苑剧场排练室',
      sceneKey: 'rainRehearsal',
      speakerId: 'jiang',
      mood: 'worried',
      isWindowEvent: true,
      beats: [
        {
          speakerName: '江映月',
          speakerId: 'jiang',
          mood: 'worried',
          location: '雨夜南苑剧场排练室',
          sceneKey: 'rainRehearsal',
          cgKey: 'ep6JiangRain',
          sfxTag: '雨夜排练室',
          text: '暴雨砸在南苑剧场外墙上，她抱着酒红琴箱缩在廊檐下。老赵发来三十万解约函并撤掉了她草坪音乐节的主唱席位，她抬眼望向伞下的你，声音有些发哑：“是不是我真的不配唱歌了……”',
        },
        {
          speakerName: '旁白',
          speakerId: topLove ? topLove.id : 'mc',
          mood: 'happy',
          location: '华清星澜剧场广场',
          sceneKey: 'fireworksBelltower',
          cgKey: 'ms6StarwaveEve',
          sfxTag: '星澜剧场广场',
          text: '雨停之后，就是大三下星澜夏夜音乐季的零点焰火。手机屏暗了又亮——是先以朋友身份帮江映月熬过这一夜，还是向心底那个人亲口表白，或者坦然约好各奔前程？',
        },
      ],
      story: '南苑剧场的暴雨拍打着玻璃，星澜剧场夏夜焰火的倒计时也近了。今夜，你走向哪一边？',
      options: [
        ...confessOptions,
        {
          id: 'ms6_save_jiang',
          label: '以朋友身份冲进南苑剧场排练室，先帮江映月查清解约漏洞（纯仗义相助）',
          effects: {
            unlockChar: 'jiang',
            stats: { charm: 10, network: 8, wealth: guCanAssist ? -4 : -14, energy: -10 },
            affinity: { jiang: 16, ...(guCanAssist ? { gu: 8 } : {}) },
            trust: { jiang: 18 },
            resolveWindowChar: 'jiang',
            setFlags: ['jiang_window_saved', 'newyear_settled', ...(guCanAssist ? ['assist_gu_to_jiang'] : [])],
            grantKeepsake: {
              charId: 'jiang',
              keepsakeId: 'jiang_k2',
              memoryText: '暴雨夜你以挚友身份合法抓出厂牌违约漏洞帮江映月撕毁十年卖身约，送她重返星夜草坪主舞台。',
            },
          },
          resolve: (st) => {
            const linVisualAssist = st.characters.lin.windowStatus === 'saved' && !st.characters.lin.alienated;
            const assistLine =
              guCanAssist && linVisualAssist
                ? '顾知微连夜出具专业解约函锁死厂牌违约条款，林鹿鸣同步赶出可视化时序澄清长图，谣言与三十万违约金当晚一起瓦解。'
                : guCanAssist
                  ? '顾知微连夜请来金融法务师兄出具专业解约函，锁死厂牌未履约漏洞，三十万违约金当场打掉九成。'
                  : linVisualAssist
                    ? '林鹿鸣通宵画出清晰的合约条款拆解长图，帮江映月把舆论彻底拉回了事实这一边。'
                    : undefined;
            return {
              title: guCanAssist ? '雨夜的法务援手' : '雨夜伞下，挚友并肩守住舞台',
              location: '雨夜南苑剧场廊外',
              speakerId: 'jiang',
              mood: 'happy',
              sceneKey: 'rainRehearsal',
              cgKey: 'ep6JiangRain',
              assistBanner: assistLine,
              story: guCanAssist
                ? '顾知微撑着黑伞走进排练室，把一叠盖满律所红章的解约函拍在桌上：“欺负我朋友的人，先问问法律答不答应。”老赵当场怂了乖乖解约！走出排练室时夏雨渐歇，江映月笑着把吉他拨片抛给你当谢礼：“这份情我记一辈子，好哥们！”'
                : '你熬夜帮她整理完所有拒发新歌的违约证据，在法律援助调解下成功拿回原创版权！推开门时远处星澜剧场零点焰火恰好升空，江映月擦干眼泪朝你抱拳一笑：“多谢救场，下次演出第一排永远给你留着！”',
            };
          },
        },
        {
          id: 'ms6_solo_vow',
          label: '在星澜剧场烟火下敬青春一杯，眼下只想先奔向更高的山顶',
          isSolo: true,
          effects: {
            stats: { academic: 5, career: 6, energy: 14 },
            missWindowChar: 'jiang',
            setFlags: ['jiang_window_missed', 'newyear_settled', 'solo_vow_active'],
          },
          resolve: (st) => {
            st.committedPartnerId = null;
            st.relationshipLogs = st.relationshipLogs ?? [];
            st.relationshipLogs.push({
              semester: 6,
              semesterLabel: SEMESTER_LABELS[6],
              charId: 'su',
              event: 'solo_vow',
              summary: '大三下星澜夏夜焰火下，你决定先把人生拼上顶峰，与身边人保持清醒挚友关系',
            });
            return {
              title: '敬青春，也敬清醒的自己',
              location: '华清星澜剧场广场',
              speakerId: 'mc',
              mood: 'happy',
              sceneKey: 'fireworksBelltower',
              cgKey: 'ms6StarwaveEve',
              story:
                '星澜剧场上空的夏夜烟火倒映在你清亮的眼眸里。你与身边的挚友和周子昂碰响热奶茶：“二十二岁以前，先去看看山顶的风光！”这份清醒与克制，让你步入大四时轻装上阵。',
            };
          },
        },
        {
          id: 'ms6_uncommitted',
          label: '在星澜焰火下真诚道谢，彼此留白暂不轻易许诺',
          effects: {
            stats: { energy: 10, charm: 4 },
            missWindowChar: 'jiang',
            setFlags: ['jiang_window_missed', 'newyear_settled', 'ep6_uncommitted'],
          },
          resolve: () => ({
            title: '焰火落幕后的留白',
            location: '华清星澜剧场广场',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'fireworksBelltower',
            cgKey: 'ms6StarwaveEve',
            story:
              '烟火散尽后风有些凉，你没有贸然许下尚无把握的承诺，而是把这份克制与分寸留给了即将到来的大四。',
          }),
        },
      ],
    };
  }

  // === EP.07（大四上）：《星澜剧场前的孤注一掷》—— 终极 Boss 战 + 夏柠援手 + 创业失败风险 ===
  if (sem === 7) {
    const xiaCanAssist = state.characters.xia.windowStatus === 'saved' && !state.characters.xia.alienated;
    const savedCount = CHARACTER_REGISTRY.filter((c) => state.characters[c.id].windowStatus === 'saved').length;
    return {
      id: 'ms_sem7',
      tag: 'EP.07 · 大四上终极 Boss 战',
      title: '最后的答辩',
      location: '华清创投路演厅',
      sceneKey: 'ventureBackstage',
      cgKey: 'ms7FinalPanel',
      speakerId: 'mc',
      mood: 'happy',
      beats: [
        {
          speakerName: '旁白',
          speakerId: 'mc',
          mood: 'normal',
          location: '华清创投路演厅',
          sceneKey: 'ventureHall',
          cgKey: 'ms7FinalPanel',
          sfxTag: '大四终局',
          text: '大四终极考场来了！无论是名校直博终面、大厂核心 SP 答辩，还是独立天使轮路演——当年吃过瘪的旧敌陆明哲/陈思远竟联合竞品在评审前夜匿名放出恶意数据质疑贴！',
        },
        {
          speakerName: xiaCanAssist ? '夏柠' : '周子昂',
          speakerId: xiaCanAssist ? 'xia' : 'zhou',
          mood: 'happy',
          location: xiaCanAssist ? '科技大厂深夜天台' : '梧桐 0 号楼 404',
          sceneKey: xiaCanAssist ? 'rooftopNight' : 'dormNight',
          sfxTag: '决战前夜',
          text: xiaCanAssist
            ? '“敢在临门一脚搞黑水军？老娘通宵拉出了造谣账号的异常流量日志溯源报告，直接甩评审桌上锤死他们！”'
            : `“${pName}，别听外面扯淡！按你这四年攒下的真家底选最稳也最狠的一条路——但记住，实力和资金不够千万别硬赌天使轮，真会爆雷！”`,
        },
      ],
      story: '四年的积累都在这一刻摊在桌面。面对毕业前的最后一战，你把筹码押向哪条路？',
      options: [
        {
          id: 'ms7_startup_allin',
          label: '带着自己的产品方案，站上天使轮创业路演台孤注一掷',
          effects: {
            stats: { career: xiaCanAssist ? 14 : 8, network: 8, energy: -14 },
            setFlags: ['route_startup', ...(xiaCanAssist ? ['assist_xia_final'] : [])],
          },
          resolve: (st) => {
            const power = st.stats.career + st.stats.wealth * 0.6 + savedCount * 8 + (xiaCanAssist ? 18 : 0);
            if (power >= 102) {
              st.flags.push('startup_succeeded');
              return {
                title: '天使轮真金白银落袋：旧敌彻底出局！',
                location: '华清创投路演厅',
                speakerId: st.characters.gu.windowStatus === 'saved' ? 'gu' : 'mc',
                mood: 'happy',
                sceneKey: 'awardStageGold',
                assistBanner: xiaCanAssist
                  ? '夏柠连夜出具了日志溯源报告，造谣水军的异常流量当场水落石出。'
                  : undefined,
                story:
                  '你把无懈可击的商业数据与真实用户留存拍在桌面上，三家一线基金当场抢投！台下的旧敌灰溜溜提前退场——梧桐 404的压线新生，终于站上了规则制定者的位置。',
              };
            }
            st.flags.push('startup_failed');
            st.stats.wealth = Math.max(8, st.stats.wealth - 24);
            return {
              title: '现实的冷水：资金链断裂与体面止损',
              location: '雨夜校外长街',
              speakerId: 'mc',
              mood: 'normal',
              sceneKey: 'rainStreetRegret',
              cgKey: 'mcSoloCampusRain',
              story:
                '竞品围剿叠加前期现金流与硬实力储备不足，你的创业项目在终审前夜彻底断血。看着账上所剩无几的余额，你没有赖账，自己垫钱结清了兼职学弟的工资，亲手关掉最后一台服务器。拉下电闸走出写字楼时，校外长街正下着冷雨——这堂课很疼，却真实得刻骨铭心。',
            };
          },
        },
        {
          id: 'ms7_tech_sp',
          label: '带上四年打磨的作品集，直面顶级大厂核心组终面',
          effects: {
            stats: { career: 12, wealth: 12, energy: -10 },
            setFlags: ['route_tech', ...(xiaCanAssist ? ['assist_xia_final'] : [])],
          },
          resolve: () => ({
            title: '硬实力撕碎所有流言',
            location: '科技大厂高楼工区',
            speakerId: xiaCanAssist ? 'xia' : 'mc',
            mood: 'happy',
            sceneKey: 'officeNightOvertime',
            assistBanner: xiaCanAssist ? '夏柠提前帮你在后台完成数据溯源澄清，终面零干扰拿下高阶评价。' : undefined,
            story:
              '面对技术总监连环深挖，你从底层架构讲到真实线上压测，对答如流！走出写字楼时，手机已经亮起了核心部门的录用意向短信。',
          }),
        },
        {
          id: 'ms7_acad_phd',
          label: '全力冲刺顶尖名校直博 / 保研复试终面',
          effects: {
            stats: { academic: 14, energy: -10 },
            setFlags: ['route_acad'],
          },
          resolve: () => ({
            title: '复试考场上的绝对定力',
            location: '华清复试考场',
            speakerId: state.characters.su.windowStatus === 'saved' ? 'su' : 'mc',
            mood: 'happy',
            sceneKey: 'hearingRoom',
            story:
              '五位博导轮番发问，你用四年沉淀下的扎实推导一一接住。答辩结束那一刻，主考教授笑着合上材料：“欢迎加入课题组。”',
          }),
        },
        {
          id: 'ms7_steady_compromise',
          label: '收起锋芒，务实签下一份安稳体面的归宿',
          effects: {
            stats: { wealth: 8, energy: 14 },
            setFlags: ['route_steady'],
          },
          resolve: () => ({
            title: '把青春的锋芒收进抽屉',
            location: '华清黄昏银杏大道',
            speakerId: 'mc',
            mood: 'normal',
            sceneKey: 'campusDusk',
            story:
              '签下三方协议那天父母很高兴，你在华清银杏树下坐了很久——或许平淡安稳，本身也是普通人的一种勇敢。',
          }),
        },
      ],
    };
  }

  // === EP.08（大四下）：《星澜剧场前的夏天》—— 四轨独立结算 + 28 种典藏结局海报 ===
  const v27 = ensureV27State(state);
  const no00Check = evaluateNo00Invariants(state);
  const isNo00Ready =
    no00Check.checks.l3ChainsEnough &&
    no00Check.checks.cosignersEnough &&
    no00Check.checks.hearingPassed &&
    no00Check.checks.explicitJointRealName &&
    no00Check.checks.formalInvestigation &&
    no00Check.checks.integrityClean;
  const resolvedEndingId = resolveGraduationEnding(state);
  const resolvedDef = ENDINGS_MAP[resolvedEndingId];
  const resolvedPartner = resolvePartnerAtGraduation(state);
  const finaleCg = isNo00Ready ? 'no00DawnGroup' : 'graduationPhoto';
  const partnerDef = resolvedPartner ? getCharacterDef(resolvedPartner) : null;

  const ep8Options: ChoiceOption[] = [
    {
      id: 'ms8_finish',
      label: isNo00Ready
        ? '在星澜晨光里并肩合影，定格《群星无名 · 华清破晓》'
        : '抛起学士帽，定格属于你的华清四年',
      isMythic: resolvedDef.tier === 'HIDDEN' || resolvedDef.tier === 'EX' || resolvedDef.tier === 'S',
      resolve: (st) => {
        const v = ensureV27State(st);
        v.ep8Progress.photoTaken = true;
        v.ep8Completed = true;
        const finalId = resolveV27Ending(st);
        const def = ENDINGS_MAP[finalId];
        const finalPartner = resolvePartnerAtGraduation(st);
        return {
          title: def.title,
          story: def.desc,
          speakerId: finalPartner ?? def.partnerId ?? 'mc',
          cgKey: finalId === 'HIDDEN_DAWN' ? 'no00DawnGroup' : undefined,
          endingId: finalId,
        };
      },
    },
  ];

  if (partnerDef && v27.relations[partnerDef.id as 'su' | 'lin' | 'gu' | 'jiang' | 'xia']?.role === 'PARTNER') {
    ep8Options.push({
      id: 'ms8_amicable_breakup',
      label: `毕业前与${partnerDef.name}坦诚长谈：若人生方向各奔东西，不如体面互道珍重`,
      resolve: (st) => {
        const v = ensureV27State(st);
        const pid = partnerDef.id as 'su' | 'lin' | 'gu' | 'jiang' | 'xia';
        v.relations[pid].role = 'EX_AMICABLE';
        v.relations[pid].quality = 'HARMONIOUS';
        v.relations[pid].state = 'AMICABLE_BREAKUP';
        v.ep8Progress.partnerResolution = 'AMICABLE_BREAKUP';
        v.ep8Progress.photoTaken = true;
        v.ep8Completed = true;
        st.committedPartnerId = null;
        const finalId = resolveV27Ending(st);
        const def = ENDINGS_MAP[finalId];
        return {
          title: def.title,
          story: `你们在星澜剧场外的晨风里聊了很久，没有争吵也没有敷衍，认真祝彼此去到各自最想去的地方。${def.desc}`,
          speakerId: 'mc',
          endingId: finalId,
        };
      },
    });
  }

  return {
    id: 'ms_sem8',
    tag: 'EP.08 · 大四下毕业终章',
    title: isNo00Ready ? '星澜剧场前的破晓' : '星澜剧场前的夏天',
    location: '华清星澜剧场毕业广场',
    sceneKey: 'graduationGate',
    speakerId: resolvedPartner ?? resolvedDef.partnerId ?? 'zhou',
    mood: resolvedDef.tier === 'C' ? 'normal' : 'happy',
    beats: [
      {
        speakerName: '旁白',
        speakerId: 'mc',
        mood: 'happy',
        sceneKey: 'graduationGate',
        cgKey: finaleCg,
        sfxTag: isNo00Ready ? '华清破晓' : '六月星澜剧场',
        text: isNo00Ready
          ? `六月的晨光越过星澜剧场弧形玻璃屋顶，洒在七个并肩而立的年轻人身上。没有聚光灯和掌声，只有一份冷静、完整、经得起时间检验的卷宗，和一场真正干干净净的毕业。`
          : `六月的风吹过华清星澜剧场。四年前那个提着行李箱压线报到的${pName}，如今穿着学士服站在了夏日的广场中央。`,
      },
      {
        speakerName: '周子昂',
        speakerId: 'zhou',
        mood: 'happy',
        sceneKey: 'graduationGate',
        cgKey: finaleCg,
        text: '“准备好了吗兄弟？三、二、一——看镜头，把咱们的华清四年定格下来！”',
      },
    ],
    story: '六月的风拂过学士服衣角，星澜剧场前的快门即将按下。',
    options: ep8Options,
  };
}

/**
 * v27.1 全 28 典藏结局统一判定入口（NO.00 隐藏破晓 + NO.01–NO.27）
 * 严格委托至 v27-settlement.ts 的 resolveV27Ending，保证单一真相源！
 */
export function resolveGraduationEnding(state: SagaState): EndingId {
  return resolveV27Ending(state, { allowPreEp8Preview: true });
}


