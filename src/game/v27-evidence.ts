import { grantEvidenceKnowledge, CORE_HEROINE_IDS } from './v27-relations';
import type {
  Ep7RiskChoice,
  EvidenceRecord,
  HelperNpcId,
  InvestigationOutcome,
  ProofDimension,
  S7HearingRoundResult,
  V27ExtensionState,
} from './v27-types';

export interface L1AnomalyDef {
  id: string;
  title: string;
  summary: string;
  isRedHerring: boolean;
  boundaryNote: string;
  sourceLocation: string;
}

export interface L2EvidenceDef {
  id: string;
  title: string;
  summary: string;
  dimensions: ProofDimension[];
  requiredL1Any: string[];
  requiredL2All?: string[];
  earliestSemester: number;
  latestSemester: number;
  energyCost: number;
  wealthCost: number;
  /** 仅作主体关联映射（不能单独证明资金流向或侵权行为，也不单独赋予联署资格） */
  entityMapOnly?: boolean;
  /** 取得该证据时同步知情的核心人物（根据主路径或校内替代路径决定） */
  primaryHandler: HelperNpcId;
  altHandler?: HelperNpcId;
  legalSource: string;
  altLegalSource?: string;
}

export interface L3ChainDef {
  id: 'L3_ACAD' | 'L3_ART' | 'L3_TECH' | 'L3_MUSIC';
  title: string;
  /** 核心互斥行为原件（4 条链严格互斥，杜绝虚假独立） */
  coreActionEvidenceId: string;
  /** 核心互斥资金/合同/外包关联原件（每条链专属，严禁跨案混用） */
  coreLinkEvidenceId: string;
  requiredL2Ids: string[];
  requiredDimensions: ProofDimension[];
  /** 合法联署候选人（须满足本人实际掌握该链核心 L2 原件 + 关系非决裂/受损 + 价值观吻合） */
  eligibleCosigners: HelperNpcId[];
}

export interface S7HearingRoundChoice {
  id: string;
  label: string;
  detail: string;
  isValid: boolean;
  feedback: string;
}

export interface S7HearingRoundDef {
  round: 1 | 2 | 3 | 4;
  title: string;
  chairQuestion: string;
  choices?: S7HearingRoundChoice[];
}

export interface S7HearingRoundAnswers {
  r2ChoiceId: string;
  r3ChoiceId: string;
  r4ChoiceId: string;
}

export const S7_DEFAULT_PASSING_ROUND_ANSWERS: S7HearingRoundAnswers = {
  r2ChoiceId: 'r2_strict_boundary',
  r3ChoiceId: 'r3_core_handlers',
  r4ChoiceId: 'r4_lawful_transfer',
};

/**
 * 大四上 S7 四轮实景质询听证题库（① 程序合法性与红鲱鱼剔除；② 主体与资金证明边界匹配；③ 联署人证言权限核验；④ 校园听证边界与合规移交诉求）
 */
export const S7_HEARING_ROUNDS: S7HearingRoundDef[] = [
  {
    round: 1,
    title: '第一轮 · 程序合法性与红鲱鱼剔除',
    chairQuestion:
      '核查组主审推回卷宗目录：“请先明确你们正式呈交的证据清单——凡来源不合规或与涉案主体无资金/行为关联的无关单据，一律必须自行剔除。”',
  },
  {
    round: 2,
    title: '第二轮 · 主体与资金证明边界匹配',
    chairQuestion:
      '法务顾问皱眉发问：“公开工商股权穿透图（L2_CORP_EQUITY）能直接证明资金回扣或学术窃密吗？你们如何防止拿商赛银行流水硬证大一下的课题抄袭？”',
    choices: [
      {
        id: 'r2_strict_boundary',
        label: '严守证明边界：股权穿透仅作主体控制映射，每条链均以专属核心行为与涉案原件独立闭环',
        detail:
          '学术窃密以教学云审计日志 + 学术外包交付哈希比对记录（L2_OUTSOURCE_MATCH）独立闭环，绝不跨案混用大二商赛流水；文创/外包/音乐各链同样具备唯一核心行为与资金/合同原件。',
        isValid: true,
        feedback: '法务顾问点头记入笔录：“证明边界清晰，主体映射与个案归因互不越界，予以采信。”',
      },
      {
        id: 'r2_equity_all_in_one',
        label: '主张只要工商穿透图证实同一实控人，即可推定所有关联案件均存在资金输送',
        detail: '用股权关联替代个案交付与资金流向证明。',
        isValid: false,
        feedback: '法务顾问当场叫停：“股权关联只能证明控制关系，不能跳过个案行为与资金原件做有罪推定。”',
      },
      {
        id: 'r2_cross_use_bank',
        label: '直接拿大二商赛对公回单证明大一下陈思远学术窃密属于收钱办事',
        detail: '跨时间窗、跨主体混用商赛财务流水归因大一课题。',
        isValid: false,
        feedback: '主审摇头批注：“商赛咨询回单发生在次年，无法直接回溯证明大一课题外泄的交易对价，归因断裂。”',
      },
    ],
  },
  {
    round: 3,
    title: '第三轮 · 联署人证言权限核验',
    chairQuestion:
      '校方代表翻看联署页：“联署名单上的人，究竟是私交甚好来凑数的朋友，还是各自亲历并掌握对应核心原件的直接证人？”',
    choices: [
      {
        id: 'r3_core_handlers',
        label: '逐一核对经办权限：每位联署人均亲自经办对应证据链核心 L2 原件且自愿作证',
        detail:
          '联署页严格剔除未掌握核心原件或关系决裂的旁观者，仅保留亲历举证、自愿承担实名责任的 ≥ 3 位直接经办人。',
        isValid: true,
        feedback: '校方代表逐一核对签名与经办单号：“权限一一对应，无凑数代签，证言效力成立。”',
      },
      {
        id: 'r3_affection_crowd',
        label: '强调联署人都是四年交情极深的好友，凭私交声望足以担保材料真实',
        detail: '试图用高好感人情背书替代核心原件经办权限。',
        isValid: false,
        feedback: '校方代表合上文件夹：“核查听证不认人情背书，未亲历核心原件的联署签名不具备证言效力。”',
      },
      {
        id: 'r3_equity_only_sign',
        label: '让仅看过公开工商截图的同学一并签字凑齐人数门槛',
        detail: '将公开股权映射当成核心原件凑齐联署人数。',
        isValid: false,
        feedback: '校方代表当场划掉签名：“公开截图人人可查，不能据此认定为涉案核心原件经办人。”',
      },
    ],
  },
  {
    round: 4,
    title: '第四轮 · 校园听证边界与合规移交诉求',
    chairQuestion:
      '主审最后询问：“华清联合核查组并非司法机关。在今天这份卷宗上，你们提出的正式处理诉求是什么？”',
    choices: [
      {
        id: 'r4_lawful_transfer',
        label: '请求校内冻结争议采购与评奖记录，并将完整封存卷宗依法移交跨部门与经侦立案核查',
        detail: '尊重校园治理权限边界：校内先行暂停涉事外包白名单与评审资格，刑事与商事追责交由法定机关依法查办。',
        isValid: true,
        feedback: '主审落笔签发封存回执：“诉求克制合法，完全符合校内听证程序边界，准予进入终局立场签署。”',
      },
      {
        id: 'r4_campus_conviction',
        label: '要求校核查组今天当场宣判涉案人员商业贿赂罪并直接追缴赔偿金',
        detail: '越权要求校方代行司法定罪与强制执行权。',
        isValid: false,
        feedback: '主审严肃驳回：“学校无权代行司法定罪与强制追缴，诉求明显越权，卷宗暂不予受理。”',
      },
      {
        id: 'r4_public_doxxing',
        label: '不走移交程序，要求校方立刻把涉案人全部个人隐私挂上校网首页公审',
        detail: '放弃合法移交，主张法外舆论私刑。',
        isValid: false,
        feedback: '主审直接终止质询：“非法公开个人隐私本身违法，核查组绝不会配合情绪化公审。”',
      },
    ],
  },
];

export const L1_ANOMALIES: Record<string, L1AnomalyDef> = {
  L1_SU_IP: {
    id: 'L1_SU_IP',
    title: '教学云记录底栏外部登录 IP 段',
    summary: '复核材料底栏标注了一条校外商业网关 IP，与陈思远常用校园网出口不符。',
    isRedHerring: false,
    boundaryNote: '仅说明存在外部 IP，不能单凭此指认侵权人。',
    sourceLocation: '复核室 / 公开通报栏',
  },
  L1_FIN_8842: {
    id: 'L1_FIN_8842',
    title: '咨询费与水军票据尾号 8842',
    summary: '商赛咨询外包单与老街造谣水军的公关收款账户尾号均出现 8842。',
    isRedHerring: false,
    boundaryNote: '尾号重合不能证明为同一控制账户。',
    sourceLocation: '创协路演厅 / 红砖老街',
  },
  L1_XIA_API: {
    id: 'L1_XIA_API',
    title: '网关异常报错码 ms_auth_v2',
    summary: '线上故障与 308 机房外包联调日志里都留下了未通过鉴权的旧组件代码 ms_auth_v2。',
    isRedHerring: false,
    boundaryNote: '仅说明接口存在缺陷，不能直接证明利益回扣。',
    sourceLocation: '大厂工区 / 308 机房',
  },
  L1_JIANG_MS: {
    id: 'L1_JIANG_MS',
    title: '卖身约担保函法人缩写 M.S.',
    summary: '南苑演出经纪卖身约附件的担保主体落款出现缩写 M.S.。',
    isRedHerring: false,
    boundaryNote: '缩写重合不足以证明实际控制关系。',
    sourceLocation: '南苑剧场',
  },
  L1_CAMPUS_LIST: {
    id: 'L1_CAMPUS_LIST',
    title: '校企合作评审名单异常关联人',
    summary: '校内公示栏中一家中标供应商的联系地址与校外顾问机构高度重叠。',
    isRedHerring: false,
    boundaryNote: '仅提示存在关联嫌疑，不构成违规铁证。',
    sourceLocation: '图书馆 / 创协公示栏',
  },
  L1_RH_ALUMNI: {
    id: 'L1_RH_ALUMNI',
    title: '往届校友赞助商缩写 M.S.',
    summary: '创协往届赞助名录里有一家名为明盛文具的校友小店，英文缩写同样是 M.S.。',
    isRedHerring: true,
    boundaryNote: '仅见于往届社团鸣谢名录，未检索到与涉案账户的资金往来。',
    sourceLocation: '创协赞助名录',
  },
  L1_RH_SERVER: {
    id: 'L1_RH_SERVER',
    title: '308 机房年度外包维保单',
    summary: '一份机房空调与硬件除尘年度维保台账，签批流与结算单据齐全。',
    isRedHerring: true,
    boundaryNote: '属于常规硬件除尘与空调保养记录，暂未见接口变更或违规线索。',
    sourceLocation: '308 机房维保台账',
  },
};

export const L2_EVIDENCE_CATALOG: Record<string, L2EvidenceDef> = {
  L2_IP_AUDIT: {
    id: 'L2_IP_AUDIT',
    title: '教学云外部下载审计日志',
    summary: '信息中心出具的脱敏审计单，锁定课题终稿被校外商业网关整包拉取的准确时序。',
    dimensions: ['ACTION', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_SU_IP'],
    earliestSemester: 2,
    latestSemester: 3,
    energyCost: 10,
    wealthCost: 0,
    primaryHandler: 'su',
    altHandler: 'zhou',
    legalSource: '信息中心合规申请教学云审计日志',
    altLegalSource: '大二上助研身份与周子昂调取脱敏安全报告',
  },
  L2_OUTSOURCE_MATCH: {
    id: 'L2_OUTSOURCE_MATCH',
    title: '学术外包交付时间戳与代码哈希比对记录',
    summary: '将大一下课题代码哈希与铭盛系校外学术外包交付回执做逐行比对，直接锁定陈思远窃密与外包变现归因（严禁与大二商赛流水混用）。',
    dimensions: ['FINANCE', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_SU_IP', 'L1_CAMPUS_LIST'],
    earliestSemester: 2,
    latestSemester: 4,
    energyCost: 8,
    wealthCost: 4,
    primaryHandler: 'su',
    altHandler: 'gu',
    legalSource: '联合苏晚晴合规比对课题代码哈希与学术外包交付回执',
    altLegalSource: '联合顾知微核对铭盛系学术外包交付时间戳与代码指纹',
  },
  L2_CORP_EQUITY: {
    id: 'L2_CORP_EQUITY',
    title: '公开工商股权穿透图',
    summary: '公开工商年报与股东穿透记录，仅作实控主体关联映射（不能单独证明个案资金流向或侵权行为）。',
    dimensions: ['ENTITY', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_FIN_8842', 'L1_CAMPUS_LIST', 'L1_JIANG_MS'],
    earliestSemester: 4,
    latestSemester: 6,
    energyCost: 10,
    wealthCost: 6,
    entityMapOnly: true,
    primaryHandler: 'gu',
    altHandler: 'zhou',
    legalSource: '创协路演厅联合顾知微检索公开工商穿透库',
    altLegalSource: '图书馆经管数据库检索公开工商年报',
  },
  L2_BANK_TRACE: {
    id: 'L2_BANK_TRACE',
    title: '商赛咨询对公转账回单',
    summary: '经顾知微方合法留存的大二商赛咨询对公回单，证实陆明哲叛逃窗口的定向付款轨迹（仅作商赛线补强，不越界证明大一学术案）。',
    dimensions: ['FINANCE', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_FIN_8842'],
    earliestSemester: 4,
    latestSemester: 5,
    energyCost: 10,
    wealthCost: 6,
    primaryHandler: 'gu',
    altHandler: 'su',
    legalSource: '顾知微方合法留存大二商赛对公转账回单',
    altLegalSource: '凭公开工商穿透协助核对商赛对公付款主体',
  },
  L2_ART_TIMELINE: {
    id: 'L2_ART_TIMELINE',
    title: '原始底片公证与造谣压价时序表',
    summary: '林鹿鸣原始创作时间戳与水军发帖、周总监压价收购函的精确分钟级对照公证书（途径① S4 暗房公证；途径② S5/S6 经林鹿鸣自愿授权调阅其自主公证副本）。',
    dimensions: ['ACTION', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_FIN_8842'],
    earliestSemester: 4,
    latestSemester: 6,
    energyCost: 8,
    wealthCost: 4,
    primaryHandler: 'lin',
    legalSource: '途径①：EP.04 48h 调度亲赴老街暗房公证直接获取',
    altLegalSource: '途径②：S5/S6 消耗 1 行动日与精力，经林鹿鸣自愿授权调阅其自主公证副本',
  },
  L2_ART_PAYMENT: {
    id: 'L2_ART_PAYMENT',
    title: '水军公关采购对公发票',
    summary: '老街画廊配合维权整理的对公宣传服务发票附件，直接指向铭盛系公关采购资金流。',
    dimensions: ['FINANCE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_FIN_8842'],
    requiredL2All: ['L2_ART_TIMELINE'],
    earliestSemester: 4,
    latestSemester: 6,
    energyCost: 8,
    wealthCost: 6,
    primaryHandler: 'lin',
    legalSource: '老街画廊配合提供水军公关对公发票',
    altLegalSource: '林鹿鸣与画廊公开维权财务附件',
  },
  L2_TECH_AUDIT: {
    id: 'L2_TECH_AUDIT',
    title: '网关报错与外包变更审计链',
    summary: '合规导出的发布变更单与报错堆栈，证明劣质外包组件 ms_auth_v2 绕过评审强行上线。',
    dimensions: ['ACTION', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_XIA_API'],
    earliestSemester: 5,
    latestSemester: 6,
    energyCost: 7,
    wealthCost: 0,
    primaryHandler: 'xia',
    altHandler: 'zhou',
    legalSource: '大厂工区与夏柠合规导出网关变更审计链',
    altLegalSource: '308 机房与周子昂完成排错导出校企接口异常审计单',
  },
  L2_PROCUREMENT_FLOW: {
    id: 'L2_PROCUREMENT_FLOW',
    title: '违规采购审批与中标公示单',
    summary: '单一来源采购验收签字单与中标公示原件，锁定外包采购与关联方利益输送闭环。',
    dimensions: ['FINANCE', 'ENTITY', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_XIA_API', 'L1_CAMPUS_LIST'],
    requiredL2All: ['L2_TECH_AUDIT'],
    earliestSemester: 5,
    latestSemester: 6,
    energyCost: 7,
    wealthCost: 4,
    primaryHandler: 'xia',
    altHandler: 'zhou',
    legalSource: '夏柠调取合规采购审批流与验收签字单',
    altLegalSource: '校内采购中标公示与异常单一来源审批表',
  },
  L2_CONTRACT_AUDIT: {
    id: 'L2_CONTRACT_AUDIT',
    title: '皮包厂牌实控与霸王合约法务核验函',
    summary: '律所核验出具的违约条款审查函，确认担保主体与失衡赔付条款均指向铭盛系空壳公司。',
    dimensions: ['ACTION', 'ENTITY', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_JIANG_MS'],
    earliestSemester: 6,
    latestSemester: 7,
    energyCost: 10,
    wealthCost: 6,
    primaryHandler: 'jiang',
    altHandler: 'gu',
    legalSource: '南苑剧场法务核验皮包厂牌实控人与霸王条款',
    altLegalSource: '大四上引用江映月公开反诉起诉状副本',
  },
  L2_COERCION_LOG: {
    id: 'L2_COERCION_LOG',
    title: '拒发新歌违约与逼签催款时序记录',
    summary: '完整留存的老赵恶意冻结曲库、撤换舞台并连夜发三十万催款函的往来时序记录。',
    dimensions: ['ACTION', 'TIMELINE', 'LEGAL_SOURCE'],
    requiredL1Any: ['L1_JIANG_MS'],
    requiredL2All: ['L2_CONTRACT_AUDIT'],
    earliestSemester: 6,
    latestSemester: 7,
    energyCost: 8,
    wealthCost: 0,
    primaryHandler: 'jiang',
    legalSource: '琴行旧巷留存老赵违约通知与逼宫催款时序记录',
    altLegalSource: '经江映月乐队授权获取演出取消损失清单',
  },
};

/**
 * 4 条三级独立证据链：
 * - 每条链同时具备严格互斥的核心行为原件（coreActionEvidenceId）与专属涉案关联原件（coreLinkEvidenceId）；
 * - L3_ACAD 严禁拿大二商赛银行流水（L2_BANK_TRACE）硬证大一学术窃密，改用专属 L2_OUTSOURCE_MATCH；
 * - L2_CORP_EQUITY 仅作主体关联映射（entityMapOnly），不单独构成行为或资金证明，也不单独赋予联署资格。
 */
export const L3_CHAIN_CATALOG: L3ChainDef[] = [
  {
    id: 'L3_ACAD',
    title: '学术外包窃密链',
    coreActionEvidenceId: 'L2_IP_AUDIT',
    coreLinkEvidenceId: 'L2_OUTSOURCE_MATCH',
    requiredL2Ids: ['L2_IP_AUDIT', 'L2_OUTSOURCE_MATCH', 'L2_CORP_EQUITY'],
    requiredDimensions: ['ACTION', 'TIMELINE', 'FINANCE', 'ENTITY'],
    eligibleCosigners: ['su', 'gu', 'zhou'],
  },
  {
    id: 'L3_ART',
    title: '文创压价造谣链',
    coreActionEvidenceId: 'L2_ART_TIMELINE',
    coreLinkEvidenceId: 'L2_ART_PAYMENT',
    requiredL2Ids: ['L2_ART_TIMELINE', 'L2_ART_PAYMENT', 'L2_CORP_EQUITY'],
    requiredDimensions: ['ACTION', 'TIMELINE', 'FINANCE', 'ENTITY'],
    eligibleCosigners: ['lin'],
  },
  {
    id: 'L3_TECH',
    title: '外包采购输送链',
    coreActionEvidenceId: 'L2_TECH_AUDIT',
    coreLinkEvidenceId: 'L2_PROCUREMENT_FLOW',
    requiredL2Ids: ['L2_TECH_AUDIT', 'L2_PROCUREMENT_FLOW'],
    requiredDimensions: ['ACTION', 'TIMELINE', 'FINANCE', 'ENTITY'],
    eligibleCosigners: ['xia', 'zhou'],
  },
  {
    id: 'L3_MUSIC',
    title: '学生艺人霸王约链',
    coreActionEvidenceId: 'L2_CONTRACT_AUDIT',
    coreLinkEvidenceId: 'L2_COERCION_LOG',
    requiredL2Ids: ['L2_CONTRACT_AUDIT', 'L2_COERCION_LOG', 'L2_CORP_EQUITY'],
    requiredDimensions: ['ACTION', 'TIMELINE', 'ENTITY', 'LEGAL_SOURCE'],
    eligibleCosigners: ['jiang', 'gu'],
  },
];

export function hasEvidenceId(v27: V27ExtensionState, id: string): boolean {
  return v27.evidenceBag.some((e) => e.id === id);
}

/** 收集一级疑点（不消耗行动点，可自动记入单局 evidenceBag 与跨周目对照笔记） */
export function recordL1Anomaly(
  v27: V27ExtensionState,
  l1Id: string,
  semester: number,
  source?: string,
): boolean {
  const def = L1_ANOMALIES[l1Id];
  if (!def || hasEvidenceId(v27, l1Id)) return false;
  v27.evidenceBag.push({
    id: def.id,
    tier: 'L1_ANOMALY',
    dimensions: [],
    isRedHerring: def.isRedHerring,
    obtainedSemester: semester,
    obtainedSource: source ?? def.sourceLocation,
    legalityValid: true,
  });
  return true;
}

/** 校验某项 L2 证据当前是否满足本局合法获取条件（绝不读取跨周目 GlobalMeta 跳过前置 L1！） */
export function canAcquireL2Evidence(
  v27: V27ExtensionState,
  l2Id: string,
  semester: number,
): { ok: boolean; reason?: string } {
  const def = L2_EVIDENCE_CATALOG[l2Id];
  if (!def) return { ok: false, reason: '未知证据项' };
  if (hasEvidenceId(v27, l2Id)) return { ok: false, reason: '已在本局合法归档' };
  if (semester < def.earliestSemester || semester > def.latestSemester) {
    return { ok: false, reason: `该线索仅可在第 ${def.earliestSemester}–${def.latestSemester} 学期内合法调取` };
  }
  const hasL1 = def.requiredL1Any.some((id) => hasEvidenceId(v27, id));
  if (!hasL1) {
    return { ok: false, reason: '尚未在本局发现前置一级疑点，无法无据申请调档' };
  }
  if (def.requiredL2All) {
    const missingL2 = def.requiredL2All.find((id) => !hasEvidenceId(v27, id));
    if (missingL2) {
      return { ok: false, reason: `需先完成前置关联材料「${L2_EVIDENCE_CATALOG[missingL2]?.title ?? missingL2}」` };
    }
  }
  if (l2Id === 'L2_BANK_TRACE' && !v27.ep4GuNoAlert && !hasEvidenceId(v27, 'L2_CORP_EQUITY')) {
    return { ok: false, reason: 'EP.04 惊动了对方资金方，需先凭公开工商穿透走替代核对途径' };
  }
  // 路线 A 途径②：若 S4 未赴老街公证，在 S5/S6 调阅林鹿鸣自主公证副本需保持 FRIEND/CONFIDANT/PARTNER 且无未修复的越界控制
  if (l2Id === 'L2_ART_TIMELINE' && semester >= 5) {
    const lin = v27.relations.lin;
    const roleOk = lin.role === 'FRIEND' || lin.role === 'CONFIDANT' || lin.role === 'PARTNER';
    const noUnrepairedOverIntervention = !(lin.overInterventionCount > 0 && lin.quality === 'STRAINED');
    if (!roleOk || !noUnrepairedOverIntervention) {
      return {
        ok: false,
        reason: '需与林鹿鸣保持友人/知己以上关系且无未修复的越界控制，方能经她自愿授权调阅自主公证副本',
      };
    }
  }
  return { ok: true };
}

/** 合法归档 L2 证据，并自动更新经办角色的 knowsEvidenceIds、L3 证据链组装与联署资格 */
export function acquireL2Evidence(
  v27: V27ExtensionState,
  l2Id: string,
  semester: number,
  opts?: {
    useAlt?: boolean;
    handlers?: HelperNpcId[];
    legalityValid?: boolean;
  },
): { ok: boolean; newlyVerifiedChains: string[]; reason?: string } {
  const check = canAcquireL2Evidence(v27, l2Id, semester);
  if (!check.ok) return { ok: false, newlyVerifiedChains: [], reason: check.reason };

  const def = L2_EVIDENCE_CATALOG[l2Id];
  const record: EvidenceRecord = {
    id: def.id,
    tier: 'L2_CORROBORATED',
    dimensions: [...def.dimensions],
    isRedHerring: false,
    obtainedSemester: semester,
    obtainedSource: opts?.useAlt && def.altLegalSource ? def.altLegalSource : def.legalSource,
    legalityValid: opts?.legalityValid ?? true,
  };
  v27.evidenceBag.push(record);

  const handlers: HelperNpcId[] =
    opts?.handlers && opts.handlers.length > 0
      ? opts.handlers
      : opts?.useAlt && def.altHandler
        ? [def.altHandler]
        : [def.primaryHandler];

  for (const h of handlers) {
    grantEvidenceKnowledge(v27, h, l2Id);
  }

  const prevChains = new Set(v27.verifiedL3Chains);
  syncVerifiedL3AndCosigners(v27);
  const newlyVerifiedChains = v27.verifiedL3Chains.filter((c) => !prevChains.has(c));
  return { ok: true, newlyVerifiedChains };
}

/**
 * 重算所有合法且互不重叠的 L3 证据链，以及每位角色真实的联署意愿与有效联署名单：
 * - 每条 L3 链严格校验核心行为原件（coreActionEvidenceId）与专属关联原件（coreLinkEvidenceId）双互斥；
 * - L2_CORP_EQUITY（entityMapOnly）绝不单独赋予联署资格；
 * - 每位联署人须同时满足：亲自掌握已闭环 L3 链的至少 1 份核心 L2 原件 + 关系非决裂/受损 + 价值观吻合。
 */
export function syncVerifiedL3AndCosigners(v27: V27ExtensionState): {
  verifiedL3Chains: string[];
  eligibleCosigners: HelperNpcId[];
} {
  const validL2Map = new Map<string, EvidenceRecord>();
  for (const ev of v27.evidenceBag) {
    if (ev.tier === 'L2_CORROBORATED' && ev.legalityValid && !ev.isRedHerring) {
      validL2Map.set(ev.id, ev);
    }
  }

  const verifiedChains: string[] = [];
  const usedCoreActions = new Set<string>();
  const usedCoreLinks = new Set<string>();
  const activeCoreL2Ids = new Set<string>();

  for (const chain of L3_CHAIN_CATALOG) {
    if (usedCoreActions.has(chain.coreActionEvidenceId)) continue;
    if (usedCoreLinks.has(chain.coreLinkEvidenceId)) continue;
    const allPresent = chain.requiredL2Ids.every((id) => validL2Map.has(id));
    if (!allPresent) continue;

    // 维度闭环校验
    const coveredDims = new Set<ProofDimension>();
    for (const l2Id of chain.requiredL2Ids) {
      const ev = validL2Map.get(l2Id);
      ev?.dimensions.forEach((d) => coveredDims.add(d));
    }
    const dimsClosed = chain.requiredDimensions.every((d) => coveredDims.has(d));
    if (!dimsClosed) continue;

    usedCoreActions.add(chain.coreActionEvidenceId);
    usedCoreLinks.add(chain.coreLinkEvidenceId);
    verifiedChains.push(chain.id);
    activeCoreL2Ids.add(chain.coreActionEvidenceId);
    activeCoreL2Ids.add(chain.coreLinkEvidenceId);
  }

  v27.verifiedL3Chains = Array.from(new Set(verifiedChains));

  const hasCorruptDeal = v27.ledger.some((r) => r.tags.includes('CORRUPT_DEAL'));
  const eligible: HelperNpcId[] = [];

  const isValidCoreL2ForCosign = (evId: string): boolean => {
    if (!validL2Map.has(evId)) return false;
    if (L2_EVIDENCE_CATALOG[evId]?.entityMapOnly) return false;
    return activeCoreL2Ids.size === 0 ? true : activeCoreL2Ids.has(evId);
  };

  for (const id of CORE_HEROINE_IDS) {
    const rel = v27.relations[id];
    const hasRelevantCoreL2 = rel.knowsEvidenceIds.some((evId) => isValidCoreL2ForCosign(evId));
    const roleEligible = rel.role !== 'STRANGER' && rel.role !== 'ESTRANGED';
    const relationIntact = rel.quality !== 'STRAINED' && rel.windowOutcome !== 'MISSED_DAMAGED';
    const valuesAligned = !hasCorruptDeal && rel.respect >= 40;

    // 必须亲自掌握有效核心 L2 原件（不含仅主体映射的股权图）+ 关系非决裂/受损 + 价值观吻合
    rel.willingToCosign = Boolean(roleEligible && relationIntact && hasRelevantCoreL2 && valuesAligned);
    if (rel.willingToCosign) {
      eligible.push(id);
    }
  }

  // 非女主助手周子昂的独立联署判定
  const zhou = v27.zhouRelation;
  const zhouHasRelevantCoreL2 = zhou.knowsEvidenceIds.some((evId) => isValidCoreL2ForCosign(evId));
  zhou.willingToCosign = Boolean(
    zhou.role !== 'ESTRANGED' &&
      zhou.quality !== 'STRAINED' &&
      zhou.trust >= 45 &&
      zhouHasRelevantCoreL2 &&
      !hasCorruptDeal,
  );
  if (zhou.willingToCosign) {
    eligible.push('zhou');
  }

  const uniqueEligible = Array.from(new Set(eligible));
  v27.cosigners = uniqueEligible;
  return { verifiedL3Chains: v27.verifiedL3Chains, eligibleCosigners: uniqueEligible };
}

/**
 * 评估大四上 S7 四轮实景质询听证：
 * Round 1：程序合法性与红鲱鱼剔除（依据实际提交卷宗自动核验）
 * Round 2：主体与资金证明边界匹配
 * Round 3：联署人证言权限核验
 * Round 4：校园听证边界与合规移交诉求
 */
export function evaluateS7HearingRounds(
  v27: V27ExtensionState,
  submittedEvidenceIds: string[],
  answers: S7HearingRoundAnswers,
): { allPassed: boolean; roundsLog: S7HearingRoundResult[]; coveredChainsCount: number } {
  syncVerifiedL3AndCosigners(v27);
  const uniqueSubmitted = Array.from(new Set(submittedEvidenceIds));
  const submittedRecords = uniqueSubmitted
    .map((id) => v27.evidenceBag.find((e) => e.id === id))
    .filter((e): e is EvidenceRecord => Boolean(e));

  const hasRedHerring =
    submittedRecords.some((e) => e.isRedHerring) ||
    uniqueSubmitted.some((id) => Boolean(L1_ANOMALIES[id]?.isRedHerring));
  const hasIllegal = submittedRecords.some((e) => !e.legalityValid);
  const uniqueChains = Array.from(new Set(v27.verifiedL3Chains));
  const submittedSet = new Set(uniqueSubmitted);
  const coveredChains = L3_CHAIN_CATALOG.filter(
    (chain) =>
      uniqueChains.includes(chain.id) &&
      chain.requiredL2Ids.every((reqId) => submittedSet.has(reqId)),
  );

  const r1Pass = !hasRedHerring && !hasIllegal && coveredChains.length >= 3;
  const r1Feedback = hasRedHerring
    ? '卷宗混入了无关干扰项（校友赞助/常规维保单），主审认定举证越界，第一轮未通过。'
    : hasIllegal
      ? '卷宗含来源不合规材料，按程序被排除，第一轮未通过。'
      : coveredChains.length < 3
        ? `当前呈交材料仅覆盖 ${coveredChains.length} 条独立证据链（需 ≥ 3 条互不重叠闭环），第一轮未通过。`
        : `零红鲱鱼、全部来源合法，完整覆盖 ${coveredChains.length} 条互不重叠独立证据链，第一轮通过。`;

  const roundsLog: S7HearingRoundResult[] = [
    {
      round: 1,
      title: S7_HEARING_ROUNDS[0].title,
      passed: r1Pass,
      choiceId: `submitted:${coveredChains.map((c) => c.id).join('+') || 'none'}`,
      feedback: r1Feedback,
    },
  ];

  const roundSpecs: { idx: 1 | 2 | 3; choiceId: string; extraCheck?: boolean; extraFailMsg?: string }[] = [
    { idx: 1, choiceId: answers.r2ChoiceId },
    {
      idx: 2,
      choiceId: answers.r3ChoiceId,
      extraCheck: Array.from(new Set(v27.cosigners)).length >= 3,
      extraFailMsg: '实际具备核心 L2 经办权限且愿实名联署者不足 3 位，第三轮证言权限核验未达标。',
    },
    { idx: 3, choiceId: answers.r4ChoiceId },
  ];

  for (const spec of roundSpecs) {
    const def = S7_HEARING_ROUNDS[spec.idx];
    const picked = def.choices?.find((c) => c.id === spec.choiceId);
    const choiceValid = Boolean(picked?.isValid);
    const passed = choiceValid && (spec.extraCheck === undefined ? true : spec.extraCheck);
    const feedback = !picked
      ? '未作出有效回应，该轮质询未通过。'
      : !choiceValid
        ? picked.feedback
        : spec.extraCheck === false
          ? spec.extraFailMsg ?? '联署权限核验未通过。'
          : picked.feedback;
    roundsLog.push({
      round: def.round,
      title: def.title,
      passed,
      choiceId: spec.choiceId,
      feedback,
    });
  }

  return {
    allPassed: roundsLog.every((r) => r.passed),
    roundsLog,
    coveredChainsCount: coveredChains.length,
  };
}

/**
 * 大四上 S7 联合核查听证会裁决器（完整接入四轮实景质询 + 5 选 1 终局风险立场）：
 * - 任何红鲱鱼（L1_RH_ALUMNI / L1_RH_SERVER）或非法取证混入 → 直接判错（hearingPassed=false, REJECTED）
 * - 必须提交 >= 3 条唯一有效 L3 证据链、通过四轮实景质询，且具备 >= 3 位唯一合法联署人
 * - 严格按 ep7RiskChoice 白名单区分 FORMAL_INVESTIGATION / PARTIAL_AUDIT / NONE（绝不将理性自保打成背弃）
 */
export function adjudicateS7JointHearing(
  v27: V27ExtensionState,
  opts: {
    submittedEvidenceIds: string[];
    riskChoice: Ep7RiskChoice;
    roundAnswers?: S7HearingRoundAnswers;
  },
): {
  hearingPassed: boolean;
  investigationOutcome: InvestigationOutcome;
  roundsLog: S7HearingRoundResult[];
  reason: string;
} {
  syncVerifiedL3AndCosigners(v27);
  v27.ep7RiskChoice = opts.riskChoice;
  v27.hearingSubmittedIds = Array.from(new Set(opts.submittedEvidenceIds));

  // 理性自保 / 暂缓提交 / 接受灰产封口
  if (
    opts.riskChoice === 'RATIONAL_SELF_PROTECT' ||
    opts.riskChoice === 'DEFER_INVESTIGATION' ||
    opts.riskChoice === null
  ) {
    v27.hearingPassed = false;
    v27.s7HearingRoundsPassed = false;
    v27.s7HearingRoundsLog = [];
    v27.investigationOutcome = 'NONE';
    return {
      hearingPassed: false,
      investigationOutcome: 'NONE',
      roundsLog: [],
      reason: '你选择保护当下前程或暂缓提交材料，不构成任何道德污点，案件暂未进入正式核查程序。',
    };
  }

  if (opts.riskChoice === 'CORRUPT_DEAL') {
    v27.hearingPassed = false;
    v27.s7HearingRoundsPassed = false;
    v27.s7HearingRoundsLog = [];
    v27.investigationOutcome = 'NONE';
    return {
      hearingPassed: false,
      investigationOutcome: 'NONE',
      roundsLog: [],
      reason: '你接受了对方的封口利益交换，所有材料被压入抽屉。',
    };
  }

  const answers = opts.roundAnswers ?? S7_DEFAULT_PASSING_ROUND_ANSWERS;
  const evalRes = evaluateS7HearingRounds(v27, v27.hearingSubmittedIds, answers);
  v27.s7HearingRoundsLog = evalRes.roundsLog;

  const r1Passed = evalRes.roundsLog[0]?.passed ?? false;
  if (!r1Passed) {
    v27.hearingPassed = false;
    v27.s7HearingRoundsPassed = false;
    v27.investigationOutcome =
      opts.riskChoice === 'ANONYMOUS_TIP' && evalRes.coveredChainsCount >= 1 &&
      !v27.hearingSubmittedIds.some((id) => Boolean(L1_ANOMALIES[id]?.isRedHerring))
        ? 'PARTIAL_AUDIT'
        : 'REJECTED';
    return {
      hearingPassed: false,
      investigationOutcome: v27.investigationOutcome,
      roundsLog: evalRes.roundsLog,
      reason: evalRes.roundsLog[0]?.feedback ?? '第一轮卷宗核查未通过。',
    };
  }

  // 匿名提交：不要求第 3 轮 3 人实名联署，但仍要求第 1/2/4 轮边界与移交合规
  if (opts.riskChoice === 'ANONYMOUS_TIP') {
    const anonRoundsOk = Boolean(
      evalRes.roundsLog[0]?.passed && evalRes.roundsLog[1]?.passed && evalRes.roundsLog[3]?.passed,
    );
    v27.s7HearingRoundsPassed = anonRoundsOk;
    v27.hearingPassed = anonRoundsOk;
    v27.investigationOutcome = anonRoundsOk ? 'PARTIAL_AUDIT' : 'REJECTED';
    return {
      hearingPassed: anonRoundsOk,
      investigationOutcome: v27.investigationOutcome,
      roundsLog: evalRes.roundsLog,
      reason: anonRoundsOk
        ? '你通过了程序与证明边界核查并选择合规匿名提交：核查组启动了局部审计清查，但因缺乏多方实名联署，未上升至跨部门联合立案。'
        : evalRes.roundsLog.find((r) => !r.passed)?.feedback ?? '听证边界质询未通过。',
    };
  }

  // JOINT_REAL_NAME 必须全部 4 轮实景质询通过（含 >= 3 条独立 L3 与 >= 3 位合法核心联署人）
  if (!evalRes.allPassed) {
    const firstFail = evalRes.roundsLog.find((r) => !r.passed);
    v27.s7HearingRoundsPassed = false;
    v27.hearingPassed = false;
    v27.investigationOutcome = firstFail?.round === 3 ? 'PARTIAL_AUDIT' : 'REJECTED';
    return {
      hearingPassed: false,
      investigationOutcome: v27.investigationOutcome,
      roundsLog: evalRes.roundsLog,
      reason: firstFail?.feedback ?? '四轮听证质询存在未通过项，暂未移交联合立案。',
    };
  }

  v27.s7HearingRoundsPassed = true;
  v27.hearingPassed = true;
  v27.investigationOutcome = 'FORMAL_INVESTIGATION';
  return {
    hearingPassed: true,
    investigationOutcome: 'FORMAL_INVESTIGATION',
    roundsLog: evalRes.roundsLog,
    reason: '全部四轮实景质询通过！实证严守证明边界、零干扰项且完成多方实名联署，联合核查组当场封存卷宗，正式移交跨部门合规清查与立案追踪。',
  };
}
