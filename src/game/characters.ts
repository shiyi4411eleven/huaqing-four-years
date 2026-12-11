import type { CharacterDef, CharacterId, CharacterState } from './types';

/**
 * 可扩展角色注册表（当前包含大学篇 5 位女主；第二部「事业篇」只需在此追加 chapter: 'career' 新角色即可无缝接入）
 */
export const CHARACTER_REGISTRY: CharacterDef[] = [
  {
    id: 'su',
    chapter: 'university',
    name: '苏晚晴',
    title: '清纯学委 · 金融数学白月光',
    dept: '金融数学实验班',
    introSemester: 1,
    windowSemester: 2,
    windowLabel: '大一下 · 抄袭听证会前夜',
    personalityTag: '外冷内热 · 极要强重尊严',
    accentTone: 'blue',
    portraitKey: 'su',
    bio: '总坐在图书馆三楼靠窗座位的满绩学委，清冷克制、不爱欠人人情。',
    secretHook: '父亲大病欠债，她靠春季科研拔尖专项奖和凌晨便利店兼职死撑，大一下遭遇同组关系户偷数据抢功。',
    graduationGoal: '凭清白与硬实力保研名校，给家里撑起体面未来。',
    keepsakes: [
      {
        id: 'su_k1',
        name: '红笔高数错题本',
        termHint: '大一 · 图书馆并肩',
        desc: '扉页工整写着你名字的微积分笔记，难题旁悄悄画着极小的星星。',
      },
      {
        id: 'su_k2',
        name: '蓝墨网格草稿本',
        termHint: '大一下 · 课题署名复核会',
        desc: '一本写满蓝墨公式推导的网格草稿本，页边夹着大一下那场复核会留下的批注。',
      },
      {
        id: 'su_k3',
        name: '双人复试准考证合影',
        termHint: '大四 · 同校上岸',
        desc: '拿到顶尖名校复试资格那晚，在华清银杏下拍下的灿烂合照。',
      },
    ],
  },
  {
    id: 'lin',
    chapter: 'university',
    name: '林鹿鸣',
    title: '娇小甜妹 · 胶片与绘本追梦人',
    dept: '视觉传达设计系（19岁新生）',
    introSemester: 1,
    windowSemester: 4,
    windowLabel: '大二下 · 黑心甲方与画展周',
    personalityTag: '元气治愈 · 零容忍爽约',
    accentTone: 'amber',
    portraitKey: 'lin',
    bio: '笑起来露出小虎牙的娇小美院女生，背包里常备猫粮和复古胶片机。',
    secretHook: '小城父母限她大三前混出名堂否则回老家考编，大二下被黑心文创骗签霸王约并造谣抄袭。',
    graduationGoal: '靠原创校猫绘本赢得版税与父母尊重，在华清城守住自己的小小画室。',
    keepsakes: [
      {
        id: 'lin_k1',
        name: '第一卷银杏胶片照',
        termHint: '大一 · 老街采风',
        desc: '她特意多洗了一张放进你书包，背面写着“谢谢你那天替我挡风”。',
      },
      {
        id: 'lin_k2',
        name: '华清胶片画展首场票根',
        termHint: '大二下 · 反击黑心甲方',
        desc: '撕碎造谣后的第一场爆满校园画展，她红着眼眶把编号 001 的票根给了你。',
      },
      {
        id: 'lin_k3',
        name: '小画室黄铜备用钥匙',
        termHint: '大四 · 留城圆梦',
        desc: '她把刚租下的工作室备用钥匙放进你手心，笑得比夏天的汽水还亮。',
      },
    ],
  },
  {
    id: 'gu',
    chapter: 'university',
    name: '顾知微',
    title: '高冷御姐 · 华清创协会长',
    dept: '国际金融学院（高一届）',
    introSemester: 2,
    windowSemester: 4,
    windowLabel: '大二下 · 48小时合伙人叛逃',
    personalityTag: '气场全开 · 只认势均力敌',
    accentTone: 'indigo',
    portraitKey: 'gu',
    bio: '穿剪裁利落黑西装的华清风云学姐，嘴毒心细，极度厌恶虚伪与软弱。',
    secretHook: '拒绝家族联姻安排，与父亲立下三年冷酷赌约：毕业前拿不出独立融资项目就必须回家听从安排。',
    graduationGoal: '用真金白银的独立项目赢下三年赌约，哪怕孤身一人也绝不低头。',
    keepsakes: [
      {
        id: 'gu_k1',
        name: '银灰创协核心徽章',
        termHint: '大一/大二 · 宣讲会交锋',
        desc: '当众拆穿方案漏洞后，她第一次正眼看你：“我不需要讨好，我要靠谱的搭档。”',
      },
      {
        id: 'gu_k2',
        name: '凌晨四点商业赛金奖牌',
        termHint: '大二下 · 48小时极限翻盘',
        desc: '陆明哲卷方案叛逃后，你陪她通宵重构闭环在答辩台当众反杀赢回来的奖牌。',
      },
      {
        id: 'gu_k3',
        name: '天使轮联合意向书',
        termHint: '大四 · 打破家族赌约',
        desc: '签字栏并排留着你们两个人的名字，是事业蓝图，也是她最硬核的托付。',
      },
    ],
  },
  {
    id: 'jiang',
    chapter: 'university',
    name: '江映月',
    title: '酷飒辣妹 · 摇滚乐队主唱',
    dept: '现代音乐学院',
    introSemester: 3,
    windowSemester: 6,
    windowLabel: '大三下 · 雨夜三十万卖身约',
    personalityTag: '热烈直球 · 外酷内韧',
    accentTone: 'rose',
    portraitKey: 'jiang',
    bio: '挑染绯红狼尾、背酒红电吉他的舞台女王，台下却悄悄随身带着护嗓药。',
    secretHook: '早年过度练唱留下声带隐患，大二被皮包厂牌老赵骗签十年雪藏约，违约金高达三十万。',
    graduationGoal: '撕掉卖身约拿回原创版权，站在华清星夜草坪主舞台唱自己的歌。',
    keepsakes: [
      {
        id: 'jiang_k1',
        name: '晚会后台签名拨片',
        termHint: '大二上 · 熄灯前救场',
        desc: '迎新晚会音响短路时你拉起手电筒灯海和备用音轨救场，她把最常用的拨片甩给了你。',
      },
      {
        id: 'jiang_k2',
        name: '厂牌解约确认函',
        termHint: '大三下 · 雨夜排练室破局',
        desc: '合法抓出厂牌违约铁证撕掉十年卖身约，那天雨停后她第一次在你面前红了眼眶。',
      },
      {
        id: 'jiang_k3',
        name: '草坪音乐节第一排手环',
        termHint: '大四 · 星夜合奏',
        desc: '她在星海般的欢呼声中望向身旁的你：“这首压轴曲，只留给雨夜里替我撑过伞的人。”',
      },
    ],
  },
  {
    id: 'xia',
    chapter: 'university',
    name: '夏柠',
    title: '隐藏宿敌 · 燕园开源极客与大厂同期',
    dept: '燕园大学 · 开源社区 Lemon_X / 大二暑期青训留用实习生',
    introSemester: 5,
    windowSemester: 5,
    windowLabel: '大三上 · 天台冰可乐反杀',
    requiresInternUnlock: true,
    personalityTag: '毒舌飒爽 · 宿敌变战友',
    accentTone: 'emerald',
    portraitKey: 'xia',
    bio: '大二开源热榜上声名鹊起的燕园硬核极客「Lemon_X」，凭大二暑期青训营留用资格进入大三日常与远程实习组。',
    secretHook: '毫无背景却靠硬实力杀进核心组，大三上遭遇老油条主管王哥恶意甩锅，哪怕没你也会孤身杀出重围拿下最高档 SSP。',
    graduationGoal: '用无可辩驳的代码与数据撕碎职场潜规则，在硬核技术赛道堂堂正正站稳脚跟。',
    keepsakes: [
      {
        id: 'xia_k1',
        name: '大厂工牌小柠檬贴纸',
        termHint: '大三上 · 针锋相对破冰',
        desc: '评审会互怼完，她把一张贴纸拍在你工牌上：“华清的，别太早认输啊。”',
      },
      {
        id: 'xia_k2',
        name: '天台冰可乐拉环',
        termHint: '大三上 · 凌晨三点反杀主管',
        desc: '联手做完系统日志溯源当众掀翻甩锅主管后，在凌晨北京天台碰杯留下的拉环。',
      },
      {
        id: 'xia_k3',
        name: '双星同城同行纪念约',
        termHint: '大四 · 势均力敌双星',
        desc: '两张并排放在桌上的同城未来蓝图，无论同工位还是跨赛道，谁都不必委屈理想。',
      },
    ],
  },
];

export const CHARACTER_MAP: Record<string, CharacterDef> = Object.fromEntries(
  CHARACTER_REGISTRY.map((c) => [c.id, c]),
);

export function createInitialCharacters(): Record<string, CharacterState> {
  const map: Record<string, CharacterState> = {};
  for (const def of CHARACTER_REGISTRY) {
    map[def.id] = {
      id: def.id,
      unlocked: def.introSemester === 1 && !def.requiresInternUnlock,
      affinity: def.introSemester === 1 ? 18 : 10,
      trust: def.introSemester === 1 ? 22 : 15,
      affinityCap: 100,
      windowStatus: 'pending',
      keepsakes: [],
      keepsakeNotes: {},
      memories: [],
      promisedSemester: null,
      alienated: false,
    };
  }
  return map;
}

/**
 * 关系阶段模糊词（绝不暴露好感/信任具体数字；错过不可逆时间窗则清晰标示已错窗锁定）
 */
export function getRelationStage(ch: CharacterState): {
  label: string;
  tone: 'muted' | 'sky' | 'amber' | 'rose' | 'emerald' | 'danger';
} {
  if (!ch.unlocked) {
    return { label: '尚未相遇', tone: 'muted' };
  }
  if (ch.alienated) {
    return { label: '天涯陌路', tone: 'danger' };
  }
  if (ch.windowStatus === 'missed') {
    return { label: '普通校友（已错窗）', tone: 'muted' };
  }
  if (ch.affinity >= 88 && ch.trust >= 80) {
    return { label: '灵魂契合', tone: 'emerald' };
  }
  if (ch.affinity >= 68 && ch.trust >= 55) {
    return { label: '双向奔赴', tone: 'rose' };
  }
  if (ch.affinity >= 50) {
    return { label: '默契知己', tone: 'amber' };
  }
  if (ch.affinity >= 32) {
    return { label: '熟络好友', tone: 'sky' };
  }
  return { label: '初识印象', tone: 'muted' };
}

export function getCharacterDef(id: CharacterId): CharacterDef {
  return CHARACTER_MAP[id] ?? CHARACTER_REGISTRY[0];
}
