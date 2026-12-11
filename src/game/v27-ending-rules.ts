import { ENDINGS_MAP } from './endings-data';
import type { EndingId, SagaState } from './types';
import type { CoreHeroineId, Ep7Track } from './v27-types';

export interface V27EndingRuleSpec {
  id: EndingId;
  serial: string;
  tier: 'HIDDEN' | 'EX' | 'S' | 'A' | 'B' | 'C';
  priorityGroup: string;
  title: string;
  triggers: string[];
  exclusions: string[];
  epilogueVariants: string[];
}

export interface V27SemesterPhaseSpec {
  phase: 'A' | 'B' | 'C' | 'D' | 'E';
  name: string;
  summary: string;
  rules: string[];
}

export interface V27CharacterRuleSpec {
  id: CoreHeroineId | 'zhou';
  name: string;
  schoolAndRole: string;
  unlockRule: string;
  windowLabel: string;
  crossLineSupport: string;
  autonomousGrowth: string;
  epilogueNote: string;
}

/**
 * 学期五阶段生命周期单一事实配置（供引擎与思维导图生成器共同读取）
 */
export const V27_SEMESTER_PHASES: V27SemesterPhaseSpec[] = [
  {
    phase: 'A',
    name: 'Phase A · 序幕与预警',
    summary: '新学期时间线推进、奖学金/校园消息推送、404 室友周子昂通风报信与本学期压力预警。',
    rules: [
      '自动结算绩点/奖学金提醒与当期校园风向',
      '可发现本学期前置一级疑点（L1，不消耗行动点）',
      '大四下 EP.08 从此进入毕业倒计时与多阶段收束',
    ],
  },
  {
    phase: 'B',
    name: 'Phase B · 自由日程行动',
    summary: '每学期 3 个自由行动日：前往六大地标、404 个人成长与日常社交、或消耗 1 日程进行合规公开调档。',
    rules: [
      '前往六大地标消耗 1 行动日；离开地标不换事件，仅执行选项后推进访问轮次',
      '偶遇与手机消息不耗日程，允许纯日常积累信任、尊重与好感',
      'S4–S7 自由日程内可执行合规调档（如 S6 经林鹿鸣授权调取 L2_ART_TIMELINE）',
    ],
  },
  {
    phase: 'C',
    name: 'Phase C · 核心里程碑危机',
    summary: '每学期核心节点（EP.01 讲台交锋 / EP.02 复核会 / EP.03 舞台抢修 / EP.04 48h 双线调度 / EP.05 大厂或 308 机房 / EP.06 卖身约与夏夜定调 / EP.07 毕业赛道与 4 轮听证 / EP.08 毕业告别）。',
    rules: [
      '允许时间撞期理性取舍，绝不把正常取舍错判为道德背弃',
      '大一复核会未结识林鹿鸣时自动切换为「404 周子昂创客立项初审」替代撞期事件',
      '大二下双线采用 48 小时连续时间轴，严禁未解锁/陌生角色自动提供外援',
    ],
  },
  {
    phase: 'D',
    name: 'Phase D · 事件善后与核查窗口',
    summary: '危机落幕后的 2 点善后精力槽：关系裂痕修复、合规调取二级实证（L2）、创业四支柱打磨与休养。',
    rules: [
      '支持 S2 去老街补拍致歉林鹿鸣（裂痕 STRAINED → REPAIRED，且大二下暗房公证省 2 小时）',
      '仅在当前周目已发现前置 L1 疑点且在有效学期窗内，方能消耗善后点/精力/资金调取 L2',
      '提供零阴谋纯粹日常相处与 404 卧床休养，控制暗线文本不压倒大学生活',
    ],
  },
  {
    phase: 'E',
    name: 'Phase E · 考核结算与跨期衔接',
    summary: '期末学业考核、挂科/过劳住院判定、存档快照固化；大四下完成 EP.08 后触发四轨独立毕业结算。',
    rules: [
      '精力归零晕倒计入住院次数，累计 ≥ 3 次触发过劳结局 NO.25',
      '学业不达标计入挂科，累计 2 次无伴侣延毕 NO.20（有伴侣走轨道 B 延毕 + 逆风相守）、≥ 3 次触发 NO.27',
      '所有毕业结局统一强制校验 ep8Completed === true',
    ],
  },
];

/**
 * 五位女主 + 室友周子昂单一事实档案（供引擎与思维导图生成器共用）
 */
export const V27_CHARACTER_PROFILES: V27CharacterRuleSpec[] = [
  {
    id: 'su',
    name: '苏晚晴',
    schoolAndRole: '华清大学 · 金融数学实验班学委',
    unlockRule: '大一上默认解锁（图书馆三楼初遇）',
    windowLabel: '大一下 EP.02 · 春季科研拔尖专项奖复核会',
    crossLineSupport: 'EP.04 48h 调度中可独立接管 G2 完整财务模型（主角 0h，要求非陌生/非决裂/未失守且 trust≥45）；协作核验 L2_IP_AUDIT 与 L2_OUTSOURCE_MATCH。',
    autonomousGrowth: '即使主角未到场，她仍会保留草稿并向院系争取二次申诉保住学术清白，但可能错失当期春季科研拔尖专项奖，以兼职与硬实力咬牙撑起家庭。',
    epilogueNote: '按主角直博/大厂/创业/安稳赛道与是否延毕/破产动态生成学术同行或跨赛道相守尾声。',
  },
  {
    id: 'lin',
    name: '林鹿鸣',
    schoolAndRole: '华清大学 · 视觉传达设计系（娇小胶片与绘本创作者）',
    unlockRule: '大一上默认解锁（红砖银杏老街初遇）',
    windowLabel: '大二下 EP.04 · 黑心文创造谣与老街画展周',
    crossLineSupport: 'EP.06 赶制反黑与合约条款拆解长图支援江映月、EP.07 产出澄清长图与品牌视觉助力创业市场支柱（黄→绿）；S4/S6 提供 L2_ART_TIMELINE 与 L2_ART_PAYMENT。',
    autonomousGrowth: '若大二下无主角赴老街公证，她会在学姐提醒下自主公证并赔小钱及时解约止损，转型高薪商业原画师靠自己留在城市。',
    epilogueNote: '大一下若因复核会爽约进入 STRAINED 裂痕，可在 S2 Phase D 补拍致歉修复；大四依主角职业与是否逆风相守动态适配尾声。',
  },
  {
    id: 'gu',
    name: '顾知微',
    schoolAndRole: '华清大学 · 国际金融学院高一届学姐 / 创协会长',
    unlockRule: '大一开局旁听创协宣讲会提前解锁，或大一下自然解锁',
    windowLabel: '大二下 EP.04 · 48 小时商业赛合伙人陆明哲叛逃',
    crossLineSupport: 'EP.06 出具专业解约函锁死厂牌违约条款；S6/S7 助力创业团队治理（黄→绿）；经办 L2_OUTSOURCE_MATCH（替代路径）、L2_BANK_TRACE、L2_CONTRACT_AUDIT。',
    autonomousGrowth: '若主角未介入，她不会沦为弱者——冷血裁撤叛逃模块并凭极强谈判手腕单枪匹马杀进香港顶级投行，独自赢下家族三年赌约。',
    epilogueNote: '仅当 ep7Track === "startup"（且未破产）时呈现「联合创始人」；非创业线自动切换为「创投一线与学术/工程/实业各自破局的顶峰同盟」；逆风时触发「逆风相守」。',
  },
  {
    id: 'jiang',
    name: '江映月',
    schoolAndRole: '华清大学 · 现代音乐学院摇滚乐队主唱',
    unlockRule: '大二上 EP.03 迎新晚会后台自然解锁',
    windowLabel: '大三下 EP.06 · 雨夜三十万霸王卖身约逼宫',
    crossLineSupport: 'EP.04 48h 调度中可接管 L3 校园引流反击造谣（前提：大二上 EP.03 已救场且 trust≥40）；经办 L2_CONTRACT_AUDIT 与 L2_COERCION_LOG。',
    autonomousGrowth: '若雨夜无人支援，她会与乐队伙伴众筹打完漫长解约官司，剪短长发转型南方 Livehouse 独立制作人，继续固执滚烫地做音乐。',
    epilogueNote: 'EP.04 外援仅认大二上已经发生的舞台互助，绝不时间倒流读取大三下解约结果；毕业尾声按主角职业与逆风状态动态适配。',
  },
  {
    id: 'xia',
    name: '夏柠',
    schoolAndRole: '燕园大学外校学籍 · 开源社区 Lemon_X / 大二暑期青训留用转大三日常实习生',
    unlockRule: '大二上开源社区「Lemon_X」前置伏笔；大三上凭大二暑期青训留用资格进入大厂日常/远程实习线正式解锁',
    windowLabel: '大三上 EP.05 · 凌晨线上事故甩锅反杀',
    crossLineSupport: 'S6/S7 助力创业产品高并发压测（黄→绿）；大厂线经办 L2_TECH_AUDIT 与 L2_PROCUREMENT_FLOW。',
    autonomousGrowth: '即使主角未走大厂线留在 308 机房，她仍凭一己之力抓包反杀王主管、转岗核心架构组拿下大厂最高档 SSP，在秋招宣讲台独立封神。',
    epilogueNote: '仅当 ep7Track === "bigtech" 且亲历大厂线时呈现「同城双 SP 战友」；非大厂线切换为「跨校开源知己与各自赛道的硬核技术搭档」；逆风时触发「逆风相守」。',
  },
  {
    id: 'zhou',
    name: '周子昂',
    schoolAndRole: '华清大学 · 梧桐 0 号楼 404 室友（非女主独立协助角色）',
    unlockRule: '大一报到首日即常驻梧桐 404，独立维护 trust / respect / knowsEvidenceIds / willingToCosign',
    windowLabel: '贯穿四年（EP.02 未识林鹿鸣时的创客初审撞期 / EP.04 校内跑腿 / EP.05 308 机房午夜排错 / EP.08 404 散伙夜）',
    crossLineSupport: 'EP.04 校内常驻协助跑腿（不占跨线女主外援名额）；未走大厂线时在 EP.05 308 机房并肩导出 L2_TECH_AUDIT 与 L2_PROCUREMENT_FLOW，是 NO.00 路线 B 的核心实名联署人之一。',
    autonomousGrowth: '从压线入学、一起开黑做校园工具，到凭真本事通过创客立项与 308 机房排错站稳脚跟，是男主林晨独立成长线的最佳见证者。',
    epilogueNote: '满足 role !== ESTRANGED、trust ≥ 45、亲自掌握至少 1 份核心 L2 原件且无封口交易时，自主同意参与大四实名联署。',
  },
];

/**
 * 全 28 结局（NO.00–NO.27）单一事实规则表（供结算引擎文档化、测试校验与思维导图自动生成共同读取）
 */
export const V27_ENDING_RULES: V27EndingRuleSpec[] = [
  {
    id: 'HIDDEN_DAWN',
    serial: 'NO.00',
    tier: 'HIDDEN',
    priorityGroup: 'P1 · 唯一隐藏真结局',
    title: ENDINGS_MAP.HIDDEN_DAWN.title,
    triggers: [
      '完成 EP.08 毕业流程（ep8Completed === true）',
      '唯一有效独立 L3 证据链 ≥ 3 条（路线 A / B / C 均合法可达）',
      '合法实名联署人 ≥ 3 位（每人须亲历掌握核心 L2 原件 + 非决裂/受损 + 价值观吻合）',
      '通过 S7 四轮实景质询听证（零红鲱鱼、严守证明边界）',
      '终局风险抉择显式选择 JOINT_REAL_NAME 且调查结论为 FORMAL_INVESTIGATION',
      '底线清白：failCount === 0、hospitalCount < 3、intentionalBetrayals === 0、corruptDeals === 0、utilitarianCount < 2 且未签署夏柠甩锅协议',
    ],
    exclusions: [
      '任一 P0 底线失守（挂科≥3 / 住院≥3 / 严重背弃与封口交易）会优先截断',
      '提交红鲱鱼（L1_RH_ALUMNI / L1_RH_SERVER）或 ep7RiskChoice 为 null/匿名/自保时绝不可触发',
    ],
    epilogueVariants: [
      '轨道 A：群星无名 · 华清破晓典藏海报',
      '轨道 D：毕业后第 8 个月跨部门清退与立案通报追踪简报',
      '若同期住院 ≥ 3 次则落入 NO.25，同时在轨道 D 保留「燃尽的吹哨人」铭牌',
    ],
  },
  {
    id: 'EX',
    serial: 'NO.01',
    tier: 'EX',
    priorityGroup: 'P4 · 黑金传世',
    title: ENDINGS_MAP.EX.title,
    triggers: [
      '当前有效伴侣 role === PARTNER（排除和平分手与决裂）且该伴侣 windowOutcome === SAVED_WITH_MC',
      '伴侣好感 ≥ 80 且信任 ≥ 72；全员救下知己窗口 ≥ 2 位',
      '学业 ≥ 78、事业 ≥ 76、财力 ≥ 55、failCount === 0',
      '未触发创业资金链断裂（startupOutcome !== BANKRUPT）',
    ],
    exclusions: ['无有效伴侣、伴侣未救下、挂科 ≥ 1 或创业破产时均不可触发'],
    epilogueVariants: ['星澜剧场烟火全员合影 + 伴侣动态赛道誓言 + 轨道 B 独立职业结算'],
  },
  {
    id: 'S_SU',
    serial: 'NO.02',
    tier: 'S',
    priorityGroup: 'P5 · 五大唯一挚爱',
    title: ENDINGS_MAP.S_SU.title,
    triggers: ['当前唯一有效伴侣为苏晚晴（role === PARTNER），且未达到 EX 全部门槛'],
    exclusions: ['和平分手（EX_AMICABLE）或决裂（ESTRANGED）立即解除伴侣身份'],
    epilogueVariants: [
      '常规相守：按直博 / 大厂 / 创业 / 安稳赛道动态匹配毕业同频画面',
      '逆风相守：若 failCount === 2（轨道 B 延毕）或创业 BANKRUPT（轨道 B 止损），自动启用逆风并肩文案',
    ],
  },
  {
    id: 'S_LIN',
    serial: 'NO.03',
    tier: 'S',
    priorityGroup: 'P5 · 五大唯一挚爱',
    title: ENDINGS_MAP.S_LIN.title,
    triggers: ['当前唯一有效伴侣为林鹿鸣（role === PARTNER），且未达到 EX 全部门槛'],
    exclusions: ['和平分手（EX_AMICABLE）或决裂（ESTRANGED）立即解除伴侣身份'],
    epilogueVariants: [
      '常规相守：老街校猫绘本小画室 + 主角对应职业赛道动态呼应',
      '逆风相守：延毕或创业止损时自动启用「画室留灯陪你重启」逆风文案',
    ],
  },
  {
    id: 'S_GU',
    serial: 'NO.04',
    tier: 'S',
    priorityGroup: 'P5 · 五大唯一挚爱',
    title: ENDINGS_MAP.S_GU.title,
    triggers: ['当前唯一有效伴侣为顾知微（role === PARTNER），且未达到 EX 全部门槛'],
    exclusions: ['和平分手（EX_AMICABLE）或决裂（ESTRANGED）立即解除伴侣身份'],
    epilogueVariants: [
      '创业赛道（ep7Track === startup 且未破产）：与你并肩的「联合创始人」',
      '非创业赛道（phd / bigtech / stable）：自动切换为「创投一线与学术/工程/实业各自破局的顶峰同盟」',
      '逆风相守：延毕或创业破产止损时自动切换为「体面清算、重新搭盘」逆风文案',
    ],
  },
  {
    id: 'S_JIANG',
    serial: 'NO.05',
    tier: 'S',
    priorityGroup: 'P5 · 五大唯一挚爱',
    title: ENDINGS_MAP.S_JIANG.title,
    triggers: ['当前唯一有效伴侣为江映月（role === PARTNER），且未达到 EX 全部门槛'],
    exclusions: ['和平分手（EX_AMICABLE）或决裂（ESTRANGED）立即解除伴侣身份'],
    epilogueVariants: [
      '常规相守：星夜草坪音乐节主唱与主角各赛道并肩呼应',
      '逆风相守：延毕或创业止损时自动切换为「雨后排练室一起慢慢缓过来」逆风文案',
    ],
  },
  {
    id: 'S_XIA',
    serial: 'NO.06',
    tier: 'S',
    priorityGroup: 'P5 · 五大唯一挚爱',
    title: ENDINGS_MAP.S_XIA.title,
    triggers: ['当前唯一有效伴侣为夏柠（role === PARTNER），且未达到 EX 全部门槛'],
    exclusions: ['和平分手（EX_AMICABLE）或决裂（ESTRANGED）立即解除伴侣身份'],
    epilogueVariants: [
      '大厂赛道（ep7Track === bigtech 且走过大厂实习线）：「同城双 SP 战友」',
      '非大厂赛道（308 机房 / phd / startup / stable）：自动切换为「跨校开源知己与各自赛道的硬核技术搭档」',
      '逆风相守：延毕或创业止损时自动切换为「帮你在后台重搭架构、下一局再打回来」逆风文案',
    ],
  },
  {
    id: 'S_SOLO_ACAD',
    serial: 'NO.07',
    tier: 'S',
    priorityGroup: 'P6 · 三大独行传奇',
    title: ENDINGS_MAP.S_SOLO_ACAD.title,
    triggers: ['无当前伴侣 + 严格绑定 ep7Track === phd + academic ≥ 82 + failCount === 0'],
    exclusions: ['彻底删除「总学业 ≥ 86」跨赛道泄漏，未选直博赛道绝不触发'],
    epilogueVariants: ['华清直博与顶会一作，清醒独行登顶学术之路'],
  },
  {
    id: 'S_SOLO_FOUNDER',
    serial: 'NO.08',
    tier: 'S',
    priorityGroup: 'P6 · 三大独行传奇',
    title: ENDINGS_MAP.S_SOLO_FOUNDER.title,
    triggers: [
      '无当前伴侣 + 严格绑定 ep7Track === startup + business ≥ 72',
      '且真实创业结果为 ANGEL_FUNDED（已签融资协议）或高营收达标的 PROFITABLE_MICRO（月营收 ≥ 1.5×成本且验证用户 ≥ 200）',
    ],
    exclusions: ['未选择创业赛道或未跑通真实盈利/融资签约绝不可跨赛道触发'],
    epilogueVariants: ['天使轮落地版本 / 自负盈亏高营收独立创始人版本'],
  },
  {
    id: 'S_SOLO_TECH',
    serial: 'NO.09',
    tier: 'S',
    priorityGroup: 'P6 · 三大独行传奇',
    title: ENDINGS_MAP.S_SOLO_TECH.title,
    triggers: ['无当前伴侣 + 严格绑定 ep7Track === bigtech + business ≥ 78'],
    exclusions: ['未选择大厂赛道绝不触发'],
    epilogueVariants: ['大厂核心架构组 SP/SSP 独立技术领袖'],
  },
  {
    id: 'A_CONFIDANTES',
    serial: 'NO.10',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_CONFIDANTES.title,
    triggers: [
      '无当前伴侣（含主动独行或和平分手后）',
      '至少 3 位角色当前身份明确为 FRIEND 或 CONFIDANT（排除 ESTRANGED）且 quality !== STRAINED、affection ≥ 50、trust ≥ 45',
    ],
    exclusions: ['不得仅凭裸好感度 ≥ 50 判定；有有效伴侣时由 P4/P5 结算'],
    epilogueVariants: ['不绑单一伴侣，携满堂跨界生死知己共赴星澜夏夜'],
  },
  {
    id: 'A_WARM_LIFE',
    serial: 'NO.11',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_WARM_LIFE.title,
    triggers: ['无当前伴侣且未触发更高 S/A 志趣项，满足 academic ≥ 62 && business ≥ 58 && wealth ≥ 48'],
    exclusions: ['挂科 ≥ 2 或创业破产时优先进 P2'],
    epilogueVariants: ['扎实稳健的华清四年，从容迈入一线职场'],
  },
  {
    id: 'A_SLASH',
    serial: 'NO.12',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_SLASH.title,
    triggers: ['无当前伴侣 +（创业 PROFITABLE_MICRO 或宿舍副业 ≥ 2 或开启稳定副业）+ wealth ≥ 66 +（charm ≥ 55 || network ≥ 55）'],
    exclusions: ['仅高财力无副业/微创业实绩不触发'],
    epilogueVariants: ['靠第二曲线现金流走上独立创作者 / 自由合伙人之路'],
  },
  {
    id: 'A_GRAD',
    serial: 'NO.13',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_GRAD.title,
    triggers: ['无当前伴侣 + 绑定 phd 赛道 + academic ≥ 68（未达 S_SOLO_ACAD 82 分线）'],
    exclusions: ['学业 ≥ 82 且无挂科时升档为 NO.07'],
    epilogueVariants: ['稳稳考取名校全日制硕士，继续在科研路上沉淀'],
  },
  {
    id: 'A_ESPORTS',
    serial: 'NO.14',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_ESPORTS.title,
    triggers: ['无当前伴侣 + 404 宿舍电竞训练/参赛次数 ≥ 3 + network ≥ 44'],
    exclusions: ['需真实在宿舍投入电竞线，非数值随机掉落'],
    epilogueVariants: ['与周子昂从 404 排位一路打上全国高校赛领奖台'],
  },
  {
    id: 'A_NOVELIST',
    serial: 'NO.15',
    tier: 'A',
    priorityGroup: 'P7 · A 级群像与志趣',
    title: ENDINGS_MAP.A_NOVELIST.title,
    triggers: ['无当前伴侣 + 404 深夜网文连载次数 ≥ 3 + charm ≥ 44'],
    exclusions: ['需真实投入宿舍写作线'],
    epilogueVariants: ['百万字草稿终成畅销长篇，靠一支笔开启自由人生'],
  },
  {
    id: 'B_WIND',
    serial: 'NO.16',
    tier: 'B',
    priorityGroup: 'P8 · B 级人间与余韵',
    title: ENDINGS_MAP.B_WIND.title,
    triggers: ['无当前伴侣、未明显掉队（academic ≥ 48 || business ≥ 48），且未命中更专项 B/A/S 条件'],
    exclusions: ['和平分手后若未达更高 A/S 档，可自然体面落入本结局（零惩罚）'],
    epilogueVariants: ['各自乘风，温柔告别大学四年并奔赴各自前程'],
  },
  {
    id: 'B_STABLE',
    serial: 'NO.17',
    tier: 'B',
    priorityGroup: 'P8 · B 级人间与余韵',
    title: ENDINGS_MAP.B_STABLE.title,
    triggers: ['无当前伴侣 + 主动选择安稳就业赛道（ep7Track === stable）+ 未掉队'],
    exclusions: ['大四答辩为安稳就业者保留独立主戏，非失败降档'],
    epilogueVariants: ['国企/编制体系稳健上岸，给父母和二十二岁的自己一份踏实交代'],
  },
  {
    id: 'B_BRUSH',
    serial: 'NO.18',
    tier: 'B',
    priorityGroup: 'P8 · B 级人间与余韵',
    title: ENDINGS_MAP.B_BRUSH.title,
    triggers: ['无当前伴侣 + 错过 ≥ 2 个女主核心窗口（MISSED_DAMAGED）+（academic ≥ 52 || business ≥ 52）'],
    exclusions: ['不含恶意背弃，仅记录真实错过后的克制遗憾'],
    epilogueVariants: ['看着她们各自走出独立人生，在人群中礼貌点头致意'],
  },
  {
    id: 'B_LONE',
    serial: 'NO.19',
    tier: 'B',
    priorityGroup: 'P8 · B 级人间与余韵',
    title: ENDINGS_MAP.B_LONE.title,
    triggers: ['无当前伴侣 + network < 42 + savedHeroinesCount === 0 +（academic ≥ 56 || business ≥ 56）'],
    exclusions: ['主动独行或内向玩家绝不误判为 NO.26 孤岛之冬，平稳落入本结局'],
    epilogueVariants: ['不善寒暄却踏实扛过四年试炼，独自背囊走出南校门'],
  },
  {
    id: 'B_DELAY',
    serial: 'NO.20',
    tier: 'B',
    priorityGroup: 'P2 · 延毕与创业止损',
    title: ENDINGS_MAP.B_DELAY.title,
    triggers: ['无当前伴侣 + 累计挂科 === 2 次（仍可参加 404 散伙饭，不默认当天授位）'],
    exclusions: ['若存在当前有效伴侣，则轨道 B 承担「延期毕业半年」，轨道 A 保持伴侣 S 级结局并启用「逆风相守」变体'],
    epilogueVariants: ['无伴侣落入 NO.20 留白一夏；有伴侣走伴侣逆风相守变体'],
  },
  {
    id: 'B_CHILL',
    serial: 'NO.21',
    tier: 'B',
    priorityGroup: 'P8 · B 级人间与余韵',
    title: ENDINGS_MAP.B_CHILL.title,
    triggers: ['无当前伴侣 + 宿舍松弛休养/娱乐次数 ≥ 4 + energy ≥ 58 + failCount < 2（优先于普通安稳 B_STABLE）'],
    exclusions: ['挂科 ≥ 2 或严重掉队时优先进 P2/C_SLIP'],
    epilogueVariants: ['不卷不内耗，以松弛自在的节奏度过温暖四年'],
  },
  {
    id: 'C_STARTUP_FAIL',
    serial: 'NO.22',
    tier: 'C',
    priorityGroup: 'P2 · 延毕与创业止损',
    title: ENDINGS_MAP.C_STARTUP_FAIL.title,
    triggers: ['无当前伴侣 + 实际创业触发资金链断裂破产（startupOutcome === BANKRUPT）'],
    exclusions: ['若存在当前有效伴侣，轨道 B 承担「创业止损复盘」，轨道 A 保持伴侣 S 级结局并启用「逆风相守」变体'],
    epilogueVariants: ['结清学弟薪酬、关停服务器后体面复盘重启'],
  },
  {
    id: 'C_SLIP',
    serial: 'NO.23',
    tier: 'C',
    priorityGroup: 'P8 / P9 · 兜底与掉队',
    title: ENDINGS_MAP.C_SLIP.title,
    triggers: ['无当前伴侣 + 学业与事业双低（academic < 48 && business < 48），或挂科 ≥ 1 且学业<68、事业<46，或最终兜底'],
    exclusions: ['达到任一 S/A/B 门槛时不落入本结局'],
    epilogueVariants: ['出租屋里重整简历与硬实力，慢半拍起跑但路仍在脚下'],
  },
  {
    id: 'C_BYSTANDER',
    serial: 'NO.24',
    tier: 'C',
    priorityGroup: 'P0 · 硬底线失守',
    title: ENDINGS_MAP.C_BYSTANDER.title,
    triggers: [
      '仅统计真正的主动严重背弃（intentionalBetrayals ≥ 2）',
      '或接受封口利益交换（corruptDeals ≥ 1）',
      '或签署夏柠甩锅协议（EP05_XIA_SIGN_SCAPEGOAT）',
    ],
    exclusions: ['正常时间撞期二选一（brokenPromiseCount）与理性自保（RATIONAL_SELF_PROTECT / DEFER_INVESTIGATION）绝不计入！'],
    epilogueVariants: ['旁观与交易换来的一时安稳，最终在沉默傍晚留下空荡回响'],
  },
  {
    id: 'C_BURNOUT',
    serial: 'NO.25',
    tier: 'C',
    priorityGroup: 'P0 · 硬底线失守',
    title: ENDINGS_MAP.C_BURNOUT.title,
    triggers: ['四年累计精力归零过劳住院 ≥ 3 次（hospitalCount ≥ 3）'],
    exclusions: ['即使同时达成大四联合立案也强制落入 NO.25，身体底线不可透支'],
    epilogueVariants: [
      '常规过劳休养版：归家听从医嘱按下暂停键',
      '燃尽的吹哨人版：若同期完成 FORMAL_INVESTIGATION，轨道 D 颁发专属「燃尽的吹哨人」铭牌',
    ],
  },
  {
    id: 'C_ISLAND',
    serial: 'NO.26',
    tier: 'C',
    priorityGroup: 'P3 · 功利孤岛',
    title: ENDINGS_MAP.C_ISLAND.title,
    triggers: [
      '无当前伴侣 + 大三下明确未定调（ep6Commitment === UNCOMMITTED）',
      '且功利利用行为 ≥ 2 次（utilitarianCount ≥ 2）',
      '且（academic ≥ 72 || business ≥ 72）+ network < 32',
    ],
    exclusions: ['绝不误伤主动独行（SOLO_VOW）、内向或单纯低社交玩家'],
    epilogueVariants: ['把一切关系算作筹码后站在高处，却发现身边空无一人'],
  },
  {
    id: 'C_LOST',
    serial: 'NO.27',
    tier: 'C',
    priorityGroup: 'P0 · 硬底线失守',
    title: ENDINGS_MAP.C_LOST.title,
    triggers: ['四年累计挂科 ≥ 3 次（failCount ≥ 3）触发退学预警'],
    exclusions: ['最高优先级硬底线拦截'],
    epilogueVariants: ['拉着行李箱走出梧桐南校门回望四年，重整生活再出发'],
  },
];

export interface DynamicEndingCopy {
  quote: string;
  desc: string;
  adversityVariant: 'NONE' | 'DELAY_TOGETHER' | 'STARTUP_FAIL_TOGETHER';
  trackTag: string;
}

function getTrackLabel(track: Ep7Track): string {
  if (track === 'startup') return '创业赛道';
  if (track === 'bigtech') return '科技大厂赛道';
  if (track === 'phd') return '学术深造赛道';
  if (track === 'stable') return '稳健就业赛道';
  return '自由探索赛道';
}

/**
 * 动态尾声矩阵（职业 × 关系 × 经历）：
 * - 消除顾知微非创业线硬写“联合创始人”、夏柠非大厂线硬写“双 SP 战友”的穿帮；
 * - 为有有效伴侣但延毕（failCount === 2）或创业资金链断裂（BANKRUPT）的局自动激活「逆风相守」变体。
 */
export function resolveDynamicEndingCopy(
  state: SagaState,
  endingId: EndingId,
): DynamicEndingCopy {
  const base = ENDINGS_MAP[endingId];
  const v27 = state.v27;
  const track: Ep7Track = v27?.ep7Track ?? (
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
  const trackTag = getTrackLabel(track);
  const isBankrupt = v27?.startupOutcome === 'BANKRUPT' || state.flags.includes('startup_failed');
  const isDelay = state.failCount === 2;
  const isPartnerEnding =
    endingId === 'S_SU' ||
    endingId === 'S_LIN' ||
    endingId === 'S_GU' ||
    endingId === 'S_JIANG' ||
    endingId === 'S_XIA';

  const adversityVariant: 'NONE' | 'DELAY_TOGETHER' | 'STARTUP_FAIL_TOGETHER' =
    isPartnerEnding && isBankrupt
      ? 'STARTUP_FAIL_TOGETHER'
      : isPartnerEnding && isDelay
        ? 'DELAY_TOGETHER'
        : 'NONE';

  // 1. 伴侣「逆风相守」变体（轨道 B 承担延毕半年 / 创业止损，轨道 A 保持挚爱并肩）
  if (adversityVariant !== 'NONE') {
    const setbackDesc =
      adversityVariant === 'STARTUP_FAIL_TOGETHER'
        ? '创业项目因资金链断裂体面止损，你结清了兼职学弟的工资并亲手关停了服务器'
        : '因为前两年累计挂科两次，你需要延期毕业半年补齐学分，今天暂未走上授位台';

    if (endingId === 'S_SU') {
      return {
        adversityVariant,
        trackTag,
        quote: '“复核会那天你替我守住了最难的一关，现在轮到我陪你慢慢把这一页翻过去。”',
        desc: `${setbackDesc}。散伙饭后的夏夜，苏晚晴没有一句埋怨，只是把新整理的补考与规划笔记塞进你背包——她依然稳稳牵着你的手，陪你把低谷走成下一段上坡。`,
      };
    }
    if (endingId === 'S_LIN') {
      return {
        adversityVariant,
        trackTag,
        quote: '“急什么呀，画室的暖灯一直亮着，我陪你把这一程慢慢画完。”',
        desc: `${setbackDesc}。林鹿鸣在红砖老街的小画室里替你留了张靠窗书桌和冰汽水，娇小的她拍拍你的肩笑出小虎牙——路慢半拍没关系，只要身边还是同一个人。`,
      };
    }
    if (endingId === 'S_GU') {
      return {
        adversityVariant,
        trackTag,
        quote: '“体面清算比硬撑更需要底气。复盘完这张表，下一局我依然押你赢。”',
        desc: `${setbackDesc}。顾知微没有转身离开，反而摘下无框眼镜陪你一条条复盘现金流与节奏——从大二那 48 小时起，她认定的从来不是永远不跌倒的人，而是跌倒后依然站得直的搭档。`,
      };
    }
    if (endingId === 'S_JIANG') {
      return {
        adversityVariant,
        trackTag,
        quote: '“舞台断过电都能清唱完，人生慢半拍算什么？走，先去吹风喝一瓶。”',
        desc: `${setbackDesc}。江映月背着酒红电吉他拉你坐在星澜剧场外的晚风里，轻轻碰响汽水瓶——低谷里不离不弃的笑声，比任何顺风掌声都滚烫。`,
      };
    }
    if (endingId === 'S_XIA') {
      return {
        adversityVariant,
        trackTag,
        quote: '“这波线上回滚算你欠姐一顿夜宵——补齐短板，下一局咱俩照样杀回去。”',
        desc: `${setbackDesc}。夏柠把两罐冰可乐拍在桌上，一边毒舌帮你挑出简历和代码里的毛病，一边寸步不离地替你兜底——真正的战友，从不在逆风局退场。`,
      };
    }
  }

  // 2. 顾知微（NO.04）：仅创业赛道才称“联合创始人”，其余赛道切换为“创投一线与各赛道顶峰同盟”
  if (endingId === 'S_GU') {
    if (track === 'startup') {
      return {
        adversityVariant: 'NONE',
        trackTag,
        quote: '“三年赌约我赢了。现在，愿不愿意把联合创始人这一栏的签名，换成一辈子？”',
        desc: '顾知微当着家族长辈的面漂亮撕掉联姻安排，而你在创业赛道交出的真实业务闭环也赢得一线基金认可。庆功夜后她摘下无框眼镜靠在你肩头轻笑：“还好大二那 48 小时，你没跑。”',
      };
    }
    const partnerTrackPhrase =
      track === 'phd'
        ? '你深耕学术科研前沿，她在创投一线纵横捭阖'
        : track === 'bigtech'
          ? '你在头部科技大厂执掌核心工程，她在创投一线主导硬科技投资'
          : '你在实业与稳健岗位独当一面，她在创投一线赢得独立话语权';
    return {
      adversityVariant: 'NONE',
      trackTag,
      quote: '“三年赌约我赢了。不必绑在同一张股权书上，我们在各自顶峰并肩，才是最稳的同盟。”',
      desc: `顾知微凭独立战绩赢下家族赌约，${partnerTrackPhrase}。毕业酒会后她摘下无框眼镜靠在你肩头：“从大二那 48 小时起，你就是我唯一敢托付后背的人。”`,
    };
  }

  // 3. 夏柠（NO.06）：仅大厂赛道且走过大厂实习线才称“同城双 SP 战友”
  if (endingId === 'S_XIA') {
    const walkedBigTechArc = !state.flags.includes('ep5_campus_308_lab');
    if (track === 'bigtech' && walkedBigTechArc) {
      return {
        adversityVariant: 'NONE',
        trackTag,
        quote: '“当初抢同一个 SP 差点打起来，谁能想到最后两份 Offer 都寄到了同一个地址？”',
        desc: '从针锋相对的燕园宿敌到凌晨三点掀翻甩锅主管的生死战友，你们在大厂核心组双双斩获 SP 站稳脚跟。搬家那晚在阳台碰响冰可乐：“下一局职场副本，继续并肩打怪！”',
      };
    }
    const xiaAltPhrase =
      track === 'phd'
        ? '你留校深耕核心科研，她在工业界架构组冲锋陷阵，开源仓库里依然天天互审 PR'
        : track === 'startup'
          ? '你带着校园产品冲向创业一线，她在大厂核心组替你远程压测兜底，成了最懂你系统的硬核搭档'
          : '你们虽未挤在同一家大厂工位，却从燕园开源社区 Lemon_X 一路走到各自赛道的技术核心';
    return {
      adversityVariant: 'NONE',
      trackTag,
      quote: '“不在同一栋写字楼打卡又怎样？代码仓库和周末的冰可乐，永远替你留着位置。”',
      desc: `${xiaAltPhrase}。毕业前夜在天台晚风里碰响冰可乐，她笑着挑眉：“华清的，各自赛道都别掉链子，周末一起把新版本合了。”`,
    };
  }

  // 4. 其余三位女主（苏晚晴 / 林鹿鸣 / 江映月）按实际职业赛道微调衔接
  if (endingId === 'S_SU' && track && track !== 'phd') {
    const suTrackPhrase =
      track === 'startup'
        ? '你把创业项目稳稳推上正轨，她继续在金融数学深造路上发光'
        : track === 'bigtech'
          ? '你拿稳头部科技大厂研发席位，她在名校金融数学殿堂稳步前行'
          : '你选择踏实稳健的职业节奏，她如愿保研继续挚爱的数学研究';
    return {
      adversityVariant: 'NONE',
      trackTag,
      quote: base.quote,
      desc: `父亲的债务早已随着奖学金与项目分红还清，${suTrackPhrase}，方向不同却始终牵着彼此的手。毕业那天，苏晚晴翻开红笔高数错题本最后一页——工整写着：“往后余生，请多指教。”`,
    };
  }

  if (endingId === 'S_SOLO_FOUNDER' && v27?.startupOutcome === 'PROFITABLE_MICRO') {
    return {
      adversityVariant: 'NONE',
      trackTag,
      quote: '“不靠烧钱讲故事，每一笔真实客户回款，都是我写给自己的底气。”',
      desc: '你没有盲目追逐外部估值泡沫，而是把梧桐 404 里长出的产品做成了高营收、正向现金流的独立小微事业。庆功夜周子昂拍桌大笑：“咱 404 真的出了个自己造血的大佬！”',
    };
  }

  return {
    adversityVariant: 'NONE',
    trackTag,
    quote: base.quote,
    desc: base.desc,
  };
}
