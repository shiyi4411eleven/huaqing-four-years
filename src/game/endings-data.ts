import { CHARACTER_REGISTRY } from './characters';
import type { CareerEndingDef, CareerEndingId, CharacterId, EndingDef, EndingId, SagaState } from './types';

/**
 * 独立毕业职业去向表（与感情归宿严格分开结算！）
 */
export const CAREER_ENDINGS_MAP: Record<CareerEndingId, CareerEndingDef> = {
  CAREER_PHD: {
    id: 'CAREER_PHD',
    badge: '学术深造',
    title: '华清直博 · 顶尖实验室席位',
    summary: '凭四年扎实推导与复试定力敲开学术殿堂，开启博士科研长跑。',
  },
  CAREER_FOUNDER: {
    id: 'CAREER_FOUNDER',
    badge: '创业起步',
    title: '校园科技项目创始人（天使轮）',
    summary: '一线基金真金白银落袋，你把梧桐 404 里的第一行代码做成了真正属于自己的事业。',
  },
  CAREER_TECH_SSP: {
    id: 'CAREER_TECH_SSP',
    badge: '核心研发',
    title: '头部科技大厂核心组 SP/SSP',
    summary: '凭硬核架构履历与线上实绩杀穿秋招，拿下核心研发部门高阶录用。',
  },
  CAREER_SLASH: {
    id: 'CAREER_SLASH',
    badge: '第二曲线',
    title: '独立创作者 / 跨界斜杠合伙人',
    summary: '大二起步的副业跑出稳定现金流，你拒绝单一模板，走上自由而体面的新赛道。',
  },
  CAREER_GRAD: {
    id: 'CAREER_GRAD',
    badge: '名校深造',
    title: '顶尖名校全日制硕士研究生',
    summary: '脚踏实地走过图书馆无数个闭馆夜晚，稳稳拿到心仪名校的录取通知书。',
  },
  CAREER_ESPORTS: {
    id: 'CAREER_ESPORTS',
    badge: '赛场热忱',
    title: '高校电竞联赛冠军 · 赛事策划与解说',
    summary: '和周子昂从梧桐 404 的宿舍排位一路打上全国高校赛领奖台，把热爱的游戏打成了正经事业。',
  },
  CAREER_NOVELIST: {
    id: 'CAREER_NOVELIST',
    badge: '文字造梦',
    title: '头部平台签约作家 · 出版畅销书',
    summary: '四年里在上铺小夜灯下攒下的百万字草稿终成畅销长篇，你靠一支笔过上了自由而丰盛的生活。',
  },
  CAREER_OFFER: {
    id: 'CAREER_OFFER',
    badge: '稳健职场',
    title: '一线城市优质企业研发/管培岗',
    summary: '薪资与生活节奏拿捏得恰到好处，凭自己站稳了踏出校园的第一步。',
  },
  CAREER_STABLE: {
    id: 'CAREER_STABLE',
    badge: '安稳上岸',
    title: '核心国企 / 编制体系稳健上岸',
    summary: '选择从容踏实的节奏，给父母也给二十二岁的自己一份稳妥交代。',
  },
  CAREER_DELAY: {
    id: 'CAREER_DELAY',
    badge: '延毕重整',
    title: '延期毕业半年 · 补齐学分再出发',
    summary: '慢半拍停下来补齐前两年的学分，人生是长跑，调整好节奏重新起跑。',
  },
  CAREER_STARTUP_STOP: {
    id: 'CAREER_STARTUP_STOP',
    badge: '复盘重启',
    title: '创业止损复盘 · 重整秋招简历',
    summary: '亲手关停资金链断裂的服务器并体面结清薪酬，带着最真实的一课重新上路。',
  },
  CAREER_REST: {
    id: 'CAREER_REST',
    badge: '休整疗养',
    title: '暂缓入职 · 归家调养重启节奏',
    summary: '身体多次发出信号后决定听从医嘱按下暂停键——先把自己照顾好，再谈山海。',
  },
  CAREER_REBUILD: {
    id: 'CAREER_REBUILD',
    badge: '补课再战',
    title: '毕业补课蓄力 · 重整简历春招再出发',
    summary: '在出租屋里把落下的硬实力一项项补齐，慢了一拍起跑，路却仍在脚下。',
  },
};

/**
 * 独立结算毕业职业去向（完全不受恋爱对象影响，恋爱对象也不会覆盖职业去向！）
 */
export function resolveCareerEnding(state: SagaState): CareerEndingId {
  const { academic, career, wealth, charm, network } = state.stats;
  const gameCount = (state.optionCounts?.dorm_game ?? 0) + (state.optionCounts?.dorm_late_game ?? 0);
  const novelCount = (state.optionCounts?.dorm_novel ?? 0) + (state.optionCounts?.dorm_late_novel ?? 0);
  const startupOut = state.v27?.startupOutcome;

  if (state.hospitalCount >= 3) return 'CAREER_REST';
  if (state.failCount >= 2) return 'CAREER_DELAY';
  if (startupOut === 'BANKRUPT' || state.flags.includes('startup_failed')) return 'CAREER_STARTUP_STOP';
  if (startupOut === 'ANGEL_FUNDED' || state.flags.includes('startup_succeeded')) return 'CAREER_FOUNDER';
  if (startupOut === 'PROFITABLE_MICRO' || startupOut === 'PIVOT_SERVICES' || startupOut === 'DOWNSIZED_STUDIO') {
    return 'CAREER_SLASH';
  }
  if (startupOut === 'DELAYED_LAUNCH') return 'CAREER_OFFER';
  if ((state.v27?.ep7Track === 'phd' || state.flags.includes('route_acad')) && academic >= 78) return 'CAREER_PHD';
  if ((state.v27?.ep7Track === 'bigtech' || state.flags.includes('route_tech')) && career >= 72) return 'CAREER_TECH_SSP';
  if (gameCount >= 3 && network >= 44) return 'CAREER_ESPORTS';
  if (novelCount >= 3 && charm >= 44) return 'CAREER_NOVELIST';
  if (state.sideIncomeActive && wealth >= 64 && (charm >= 52 || network >= 52)) return 'CAREER_SLASH';
  if (academic < 48 && career < 48) return 'CAREER_REBUILD';
  if (academic < 68 && career < 46 && (state.failCount >= 1 || !state.flags.includes('route_steady'))) {
    return 'CAREER_REBUILD';
  }
  if (state.v27?.ep7Track === 'stable' || state.flags.includes('route_steady')) return 'CAREER_STABLE';
  if (state.v27?.ep7Track === 'phd' || state.flags.includes('route_acad') || academic >= 74) return 'CAREER_GRAD';
  if (career >= 80 && wealth >= 60) return 'CAREER_FOUNDER';
  if (career >= 76) return 'CAREER_TECH_SSP';
  if (academic >= 56 || career >= 54) return 'CAREER_OFFER';
  return 'CAREER_REBUILD';
}

/**
 * 独立结算毕业时身旁的伴侣：
 * - v27.1 硬不变量：优先严格读取 v27.relations 中 role === 'PARTNER' 的唯一有效伴侣；
 *   和平分手（EX_AMICABLE）或彻底决裂（ESTRANGED）立即失效，绝不读取陈旧历史承诺！
 */
export function resolvePartnerAtGraduation(state: SagaState): CharacterId | null {
  if (state.v27) {
    for (const cid of ['su', 'lin', 'gu', 'jiang', 'xia'] as const) {
      if (state.v27.relations[cid]?.role === 'PARTNER') {
        return cid;
      }
    }
    if (
      state.v27.ep6Commitment === 'SOLO_VOW' ||
      state.v27.ep6Commitment === 'UNCOMMITTED' ||
      Object.values(state.v27.relations).some((r) => r.role === 'EX_AMICABLE')
    ) {
      return null;
    }
  }

  if (state.flags.includes('solo_vow_active')) return null;

  const committed =
    state.committedPartnerId ??
    ((state.flags.find((f) => f.startsWith('partner_choice_'))?.replace('partner_choice_', '') as
      | CharacterId
      | undefined) ??
      null);

  if (committed) {
    const cs = state.characters[committed];
    if (cs && !cs.alienated && !state.flags.includes(`partner_broken_${committed}`)) {
      return committed;
    }
    return null;
  }

  const candidates = CHARACTER_REGISTRY.filter((c) => {
    const cs = state.characters[c.id];
    return cs.unlocked && !cs.alienated && cs.windowStatus === 'saved' && cs.affinity >= 70 && cs.trust >= 62;
  }).sort((a, b) => state.characters[b.id].affinity - state.characters[a.id].affinity);

  return candidates[0]?.id ?? null;
}

/**
 * 28 种全光谱结局图鉴（严格按 NO.00 + NO.01–NO.27 排序：隐藏真结局×1 / EX×1 / S挚爱×5 / S独行×3 / A群像与志趣×6 / B真实人生×6 / C挫折与休整×6）
 */
export const ENDINGS_MAP: Record<EndingId, EndingDef> = {
  HIDDEN_DAWN: {
    id: 'HIDDEN_DAWN',
    tier: 'HIDDEN',
    badge: 'NO.00 · 隐藏真结局',
    title: '群星无名 · 华清破晓',
    sceneKey: 'graduationGate',
    cgKey: 'no00DawnGroup',
    quote: '“没有谁是孤身英雄，只是当黑夜落下来时，我们各自递出了一盏真实的灯。”',
    desc: '四年间散落在复核室、老街暗房、308 机房与南苑剧场的零星疑点，最终在毕业前夕严守程序边界、汇聚成三道以上无懈可击的合法实证闭环。你与并肩同行的伙伴们实名联署递交卷宗——半年后的清晨，跨部门合规清退与立案通报静静贴上公告栏，而星澜剧场的晨光正照亮下一届华清人清澈的眼眸。',
    hint: '未知',
  },
  EX: {
    id: 'EX',
    tier: 'EX',
    badge: 'EX · 黑金传世',
    title: '华清黄金时代',
    sceneKey: 'fireworksBelltower',
    cgKey: 'friendsEx',
    quote: '“从梧桐 404 的新生到星澜剧场的夏夜，幸好我接住了所有伸向我的手。”',
    desc: '你以无可争议的硬核实力拿下华清顶尖荣誉与事业蓝图，身侧是跨越风雨的唯一挚爱，更令人动容的是——当年你拉过一把的女孩们各自绽放，作为一生知己齐聚星澜剧场烟火下举杯合影。',
    hint: '未知',
  },
  S_SU: {
    id: 'S_SU',
    tier: 'S',
    badge: 'S · 挚爱终章',
    title: '梧桐数学诗',
    partnerId: 'su',
    sceneKey: 'library',
    cgKey: 'su',
    quote: '“复核会那天你把记录摊在桌上时，我就知道，这辈子不用再一个人硬扛了。”',
    desc: '父亲的债务早已随着奖学金与项目分红还清，你们各自走稳前程却始终牵着彼此的手。毕业那天，苏晚晴把红笔高数错题本最后一页翻给你看——那里写着一行工整小字：“往后余生，请多指教。”',
    hint: '未知',
  },
  S_LIN: {
    id: 'S_LIN',
    tier: 'S',
    badge: 'S · 挚爱终章',
    title: '胶片里的永恒夏日',
    partnerId: 'lin',
    sceneKey: 'artAlley',
    cgKey: 'lin',
    quote: '“爸妈昨天看了绘本版税单，终于笑着说——原来画猫真的能过上好日子！”',
    desc: '撕碎黑心甲方造谣后，林鹿鸣的华清校猫绘本签下正规出版社，你在银杏老街帮她挑中了阳光最好的小小画室。毕业照那天，娇小的她踮起脚把黄铜钥匙塞进你掌心，小虎牙亮得像盛夏汽水。',
    hint: '未知',
  },
  S_GU: {
    id: 'S_GU',
    tier: 'S',
    badge: 'S · 挚爱终章',
    title: '并肩破局者',
    partnerId: 'gu',
    sceneKey: 'ventureHall',
    cgKey: 'gu',
    quote: '“三年赌约我赢了。从大二那四十八小时起，你就是我唯一敢托付后背的同盟。”',
    desc: '顾知微当着家族长辈的面漂亮撕掉联姻安排。曾经谁也不信的高冷会长，如今只会在庆功酒会后摘下无框眼镜，靠在你肩头轻笑：“还好大二那 48 小时，你没跑。”',
    hint: '未知',
  },
  S_JIANG: {
    id: 'S_JIANG',
    tier: 'S',
    badge: 'S · 挚爱终章',
    title: '星夜合奏',
    partnerId: 'jiang',
    sceneKey: 'livehouse',
    cgKey: 'jiang',
    quote: '“台下灯海亮成星河，可这首压轴曲，我只想拉着你一起唱完。”',
    desc: '合法撕毁十年卖身约后，江映月的原创专辑横扫独立音乐榜。华清星夜草坪音乐节的漫天灯火下，她背着酒红电吉他侧身与你并肩碰瓶大笑，把拨片塞进你手心——那一夜的风与掌声都成了你们青春的注脚。',
    hint: '未知',
  },
  S_XIA: {
    id: 'S_XIA',
    tier: 'S',
    badge: 'S · 挚爱终章',
    title: '双星闪耀时',
    partnerId: 'xia',
    sceneKey: 'rooftopNight',
    cgKey: 'xia',
    quote: '“从燕园开源仓库到各自赛道的顶峰，周末天台的冰可乐，永远替你留着位置。”',
    desc: '从针锋相对的宿敌到并肩破局的硬核搭档，你们凭无可挑剔的硬实力站稳脚跟。搬家那晚你们再次在阳台碰响冰可乐：“下一局副本，继续并肩打怪！”',
    hint: '未知',
  },
  S_SOLO_ACAD: {
    id: 'S_SOLO_ACAD',
    tier: 'S',
    badge: 'S · 独行传奇',
    title: '孤星学术派',
    sceneKey: 'awardStageGold',
    cgKey: 'mcSolo',
    quote: '“不必迎合任何喧嚣，顶刊署名与绝对实力就是我最硬的底气。”',
    desc: '你全程心无旁骛走完了个人科研之路，拒绝浮躁社交与无谓内耗。大四手握华清直博与顶会一作论文，一个人背着双肩包走出南校门，背影干净、清醒而锋芒毕露。',
    hint: '未知',
  },
  S_SOLO_FOUNDER: {
    id: 'S_SOLO_FOUNDER',
    tier: 'S',
    badge: 'S · 独行传奇',
    title: '白手起家者',
    sceneKey: 'awardStageGold',
    cgKey: 'mcSolo',
    quote: '“从梧桐 404 的第一行代码到天使轮落袋，我亲手写下了自己的规则。”',
    desc: '你靠自己在大学期间攒下的第一桶金、真实产品闭环与硬核人脉，在大四独立拿下机构天使轮融资。没有依附任何人的光环，周子昂在庆功夜拍桌大笑：“咱 404 真的出了个大佬！”',
    hint: '未知',
  },
  S_SOLO_TECH: {
    id: 'S_SOLO_TECH',
    tier: 'S',
    badge: 'S · 独行传奇',
    title: '大厂破局者',
    sceneKey: 'officeNightOvertime',
    cgKey: 'mcSolo',
    quote: '“我不靠关系、不甩锅、也不向潜规则低头，靠代码和结果说话。”',
    desc: '你独自杀穿顶级互联网大厂秋招，用扎实工程履历与清醒边界感拿下核心部门最高档 SSP。虽未在校园里定下恋情，但你彻底改写了小城压线生的起点，未来一片辽阔。',
    hint: '未知',
  },
  A_CONFIDANTES: {
    id: 'A_CONFIDANTES',
    tier: 'A',
    badge: 'A · 温暖群像',
    title: '满堂生死知己',
    sceneKey: 'fireworksBelltower',
    cgKey: 'graduationPhoto',
    quote: '“恋人未满也没关系，这群在最难时刻彼此托过底的朋友，够我炫耀一辈子。”',
    desc: '你没有急着在二十出头定下终身，却在华清四年里真心地拉过三位以上女孩走出低谷。毕业星澜剧场前，她们各自闪耀着赶来给你塞礼物与手写信——原来最高级的青春，是互相成就的满堂知己。',
    hint: '未知',
  },
  A_WARM_LIFE: {
    id: 'A_WARM_LIFE',
    tier: 'A',
    badge: 'A · 稳健圆满',
    title: '烟火人间客',
    sceneKey: 'canteenWarm',
    quote: '“不必非得站在聚光灯正中，银行卡有底气、身边有挚友，就已经赢过很多人。”',
    desc: '你把学业、生活费、健康和友情平衡得恰到好处，大四从容落定了心仪的毕业去向。毕业那晚在操场吹着晚风，你觉得小城走出来的自己，已经交出了一份足够骄傲的答卷。',
    hint: '未知',
  },
  A_SLASH: {
    id: 'A_SLASH',
    tier: 'A',
    badge: 'A · 自由探索',
    title: '跨界斜杠青年',
    sceneKey: 'dormDeskCoding',
    cgKey: 'dormSideHustle',
    quote: '“谁规定名校生只能挤一条独木桥？我的副业早就跑出了第二曲线。”',
    desc: '从大二在梧桐 404 起步的校园技术与内容副业一路滚雪球，大四毕业时你已经跑出独立的现金流与个人品牌——无论主业走向哪条赛道，你都握紧了属于自己的第二曲线与底气。',
    hint: '未知',
  },
  A_GRAD: {
    id: 'A_GRAD',
    tier: 'A',
    badge: 'A · 踏实深造',
    title: '名校研途人',
    sceneKey: 'campusBridgeSnow',
    quote: '“图书馆闭馆时的每一盏灯，最后都变成了录取通知书上的那行烫金字。”',
    desc: '虽然没有惊天动地的商战传奇，但你靠四年的脚踏实地稳稳上岸顶尖名校研究生。拎着书袋走过校园春水长桥那天，阳光洒在肩上，你知道自己离真正想看的世界又近了一步。',
    hint: '未知',
  },
  A_ESPORTS: {
    id: 'A_ESPORTS',
    tier: 'A',
    badge: 'A · 赛场传奇',
    title: '峡谷传奇拍档',
    sceneKey: 'awardStageGold',
    cgKey: 'endingEsports',
    quote: '“从梧桐 404 的深夜开黑到高校总决赛领奖台，谁说打游戏打不出名堂？”',
    desc: '你和周子昂在梧桐 404 练出的双排默契一路杀穿全国高校联赛，大四捧起金色奖杯的那一刻，金色雨落满肩头。毕业后你收到头部赛事俱乐部与游戏大厂的联合邀约，把青春最滚烫的热爱做成了正经事业。',
    hint: '未知',
  },
  A_NOVELIST: {
    id: 'A_NOVELIST',
    tier: 'A',
    badge: 'A · 笔下生花',
    title: '纸上造梦师',
    sceneKey: 'coffeeShopWindow',
    cgKey: 'endingNovelist',
    quote: '“上铺小夜灯下追过一百个别人的故事，大四终于轮到大家来读我写的世界。”',
    desc: '那些窝在 404 上铺追更网文的深夜悄然埋下了创作的种子。大二下起你试着自己动笔连载校园与科幻长篇，大四毕业时不仅签下实体书与影视改编约，更在落地窗前的书桌边找到了属于自己的节奏。',
    hint: '未知',
  },
  B_WIND: {
    id: 'B_WIND',
    tier: 'B',
    badge: 'B · 真实写照',
    title: '普通的风',
    sceneKey: 'airportDeparture',
    quote: '“没有逆天改命的剧本，但认真上完的每一节课、吃过的每一顿食堂，都是真的。”',
    desc: '你像绝大多数真实大学生一样，有过雄心壮志也有过熬夜摸鱼，拿过几次奖也差点挂过科。毕业回头看一眼南校门，或许没有惊天动地的传奇履历，却踏实握住了属于自己的下一站——平凡不丢人，风还会吹向很远的地方。',
    hint: '未知',
  },
  B_STABLE: {
    id: 'B_STABLE',
    tier: 'B',
    badge: 'B · 稳妥选择',
    title: '安稳的船票',
    sceneKey: 'subwayNightHome',
    quote: '“二十二岁这年我选了最踏实的那条路，给父母和自己换一张稳稳的船票。”',
    desc: '见识过名校里的激烈竞争后，你在大四主动避开高风险赛道，踏实拿到家乡附近的体面去向。父母高兴得合不拢嘴，你靠在返程车窗边微微一笑——把生活过安稳，本就是难得的清醒。',
    hint: '未知',
  },
  B_BRUSH: {
    id: 'B_BRUSH',
    tier: 'B',
    badge: 'B · 青春余韵',
    title: '擦肩的剧场风',
    sceneKey: 'rainStreetRegret',
    quote: '“毕业照里我们笑得很客气，谁也没提当年那个错过的周末和雨夜。”',
    desc: '这四年里你曾离某颗闪耀的心那么近，却总在最关键的窗口期走向了别处。星澜剧场毕业典礼上她礼貌地祝你前程似锦，转身走进各自的人海——青春里的擦肩，安静得像一阵晚风。',
    hint: '未知',
  },
  B_LONE: {
    id: 'B_LONE',
    tier: 'B',
    badge: 'B · 独行之路',
    title: '孤勇试炼场',
    sceneKey: 'playgroundNight',
    quote: '“一个人吃饭、一个人刷题、一个人扛过发烧，至少我把自己养得很结实。”',
    desc: '你没在大学里花太多时间经营热闹的圈子，但也靠着一股韧劲独自把学业和求职扛了下来。走出华清那天背影安静，却拥有了谁也抢不走的笃定。',
    hint: '未知',
  },
  B_DELAY: {
    id: 'B_DELAY',
    tier: 'B',
    badge: 'B · 慢拍重启',
    title: '延迟毕业的夏天',
    sceneKey: 'lectureHallMorning',
    quote: '“比同届晚走半年，刚好让我慢下来，认真把落下的课程一项项补齐。”',
    desc: '因为前两年分心累计挂科，你选择延毕半年补齐学分。空荡荡的暑期校园里，你第一次彻底静下心来——人生不是百米冲刺，慢半拍也能稳稳重新起跑。',
    hint: '未知',
  },
  B_CHILL: {
    id: 'B_CHILL',
    tier: 'B',
    badge: 'B · 松弛自在',
    title: '慢拍松弛派',
    sceneKey: 'campusDusk',
    cgKey: 'dormNightBbq',
    quote: '“四年里没把自己卷进医院，打过痛快的游戏、追过好看的书、吃过最香的夜市烤串。”',
    desc: '当周围人都在为小数点后两位的绩点焦头烂额时，你始终把日子过得不慌不忙。挂科线稳稳守住，快乐一天没少，毕业时按自己最舒服的步调迈向下一站——这四年，你是真的在好好生活。',
    hint: '未知',
  },
  C_STARTUP_FAIL: {
    id: 'C_STARTUP_FAIL',
    tier: 'C',
    badge: 'C · 商海一课',
    title: '浴火未竟',
    sceneKey: 'rainStreetRegret',
    quote: '“账上只剩最后三千块那天，我亲手关掉了服务器——疼是真的，但我不后悔试过。”',
    desc: '大四你在实力与现金流尚未筑牢时选择全力创业，最终在竞品围剿与资金链压力下止损退场。你没有逃避责任，体面结清兼职同学的工资后重新投递简历——这段复盘，会成为未来最值钱的经验。',
    hint: '未知',
  },
  C_SLIP: {
    id: 'C_SLIP',
    tier: 'C',
    badge: 'C · 延迟起跑',
    title: '仓促的答卷',
    sceneKey: 'rainStreetRegret',
    quote: '“秋招季匆匆翻开空白简历那天，我才明白真本事从来得靠日常一点点攒。”',
    desc: '大学前几年缺少明确方向，等大四回过神来时，保研线够不着、大厂笔试也吃力。毕业后你在出租屋里静下心来重新补课投递——慢了一步，但只要还在往前走，路就不会堵死。',
    hint: '未知',
  },
  C_BYSTANDER: {
    id: 'C_BYSTANDER',
    tier: 'C',
    badge: 'C · 各自陌路',
    title: '沉默的傍晚',
    sceneKey: 'rainStreetRegret',
    quote: '“我保住了眼前的安稳和名额，却在毕业通讯录里少了几个能深夜打电话的人。”',
    desc: '在几次风波里你选择了保持沉默与退后一步。你确实换来了一份平顺的结果，只是曾经并肩过的人渐渐淡出了联系——选择自保没错，只是寂静也随之而来。',
    hint: '未知',
  },
  C_BURNOUT: {
    id: 'C_BURNOUT',
    tier: 'C',
    badge: 'C · 暂停休整',
    title: '失衡的天平',
    sceneKey: 'infirmaryBed',
    quote: '“第三次躺在输液室看着天花板时我才明白，再亮的履历也得先有好身体去背。”',
    desc: '长期熬夜与过度透支让你在毕业前夕不得不听从医嘱暂缓入职，回家休养半年。幸好父母和周子昂把你接出了医院——好好吃饭睡觉，比任何急着赶路都重要。',
    hint: '未知',
  },
  C_ISLAND: {
    id: 'C_ISLAND',
    tier: 'C',
    badge: 'C · 安静独行',
    title: '孤岛之冬',
    sceneKey: 'campusBridgeSnow',
    quote: '“我证明了自己谁也不需要，可拿到 Offer 那晚，窗外雪落得安静极了。”',
    desc: '你一路专注个人履历拿到了亮眼成绩，也与校园里多数人保持着礼貌而遥远的距离。毕业那晚你独自坐在高楼窗前，看着城市灯火，开启了一段清冷而独立的新程。',
    hint: '未知',
  },
  C_LOST: {
    id: 'C_LOST',
    tier: 'C',
    badge: 'C · 重新整装',
    title: '迷途与回望',
    sceneKey: 'rainStreetRegret',
    quote: '“四年的时间怎么一眨眼就没了？好像刚军训完，就已经要打包行李离校了。”',
    desc: '多次挂科与漫无目的让四年转瞬即逝。离校那天拖着行李箱走过南校门，迎面碰上朝气蓬勃的新生，你深吸一口气决定从这一刻起认真把未来的路重新走稳。',
    hint: '未知',
  },
};
