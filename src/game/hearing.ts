import type {
  HearingBranchSnapshot,
  HearingEvidenceId,
  HearingFocusEval,
  HearingFocusId,
  HearingPurposeId,
  HearingRuntimeState,
  HearingSubmission,
  HearingVerdictRecord,
  SagaState,
  SceneCard,
} from './types';

export interface HearingEvidenceDoc {
  id: HearingEvidenceId;
  shortTitle: string;
  deskLabel: string;
  xPercent: number;
  yPercent: number;
  tag: string;
  sceneKey: string;
  rawDocumentTitle: string;
  rawDocumentLines: string[];
  documentNote: string;
}

/**
 * 周五夜桌上的三份原始材料（直接锚定在书桌实景图的对应物件上，点物件看原件，零剧透）
 */
export const HEARING_EVIDENCE_DOCS: Record<HearingEvidenceId, HearingEvidenceDoc> = {
  git_log: {
    id: 'git_log',
    shortTitle: '教学云代码提交记录',
    deskLabel: '💻 电脑上的提交记录',
    xPercent: 66,
    yPercent: 28,
    tag: '电子记录',
    sceneKey: 'deskEvidence',
    rawDocumentTitle: '学校教学云仓库记录（课题组代码库）',
    rawDocumentLines: [
      '3月2日 — 4月9日：共 47 次提交，全部来自苏晚晴的实名学号（包含模型主干、报错修正和最终测试）。',
      '4月12日 22:15：陈思远首次整包下载代码压缩包，名下代码提交为 0 行。',
      '4月12日 23:41：下载后 86 分钟，陈思远以独立第一作者身份上传终稿。',
    ],
    documentNote: '',
  },
  lab_keycard: {
    id: 'lab_keycard',
    shortTitle: '308 机房夜间门禁单',
    deskLabel: '🪪 桌上的门禁流水单',
    xPercent: 66,
    yPercent: 45,
    tag: '机房刷卡单',
    sceneKey: 'labMidnight',
    rawDocumentTitle: '经管 308 机房近两周夜间刷卡记录',
    rawDocumentLines: [
      '3月30日 — 4月11日（共 13 晚，22:15–01:10）：苏晚晴刷卡进出 26 次，登录 07 号机。',
      '同一时段内，陈思远刷卡记录：0 次。',
    ],
    documentNote: '',
  },
  hand_draft: {
    id: 'hand_draft',
    shortTitle: '蓝墨手写草稿本',
    deskLabel: '📓 摊开的蓝墨草稿本',
    xPercent: 39,
    yPercent: 52,
    tag: '手写原稿',
    sceneKey: 'librarySunset',
    rawDocumentTitle: '苏晚晴的网格草稿本 · 第 7 页（4月6日夜）',
    rawDocumentLines: [
      '按旧讲义的参数 0.04 跑第 8000 组数据时，模型直接报错发散（下面写满三组手算反例）。',
      '她重新推了一遍上限，算出参数必须小于 0.0163，最后改成 0.015 才跑通。',
      '页边红笔标了一句：陈思远抢交的那份终稿，代码第 142 行留着 0.015，可正文公式还抄着旧讲义的 0.04。',
    ],
    documentNote: '',
  },
};

export const HEARING_EVIDENCE_ORDER: HearingEvidenceId[] = ['git_log', 'lab_keycard', 'hand_draft'];

export interface HearingFocusDef {
  id: HearingFocusId;
  orderLabel: string;
  shortTab: string;
  shortTitle: string;
  speaker: string;
  claimText: string;
  prompt: string;
}

export const HEARING_FOCUSES: HearingFocusDef[] = [
  {
    id: 'focus_origin',
    orderLabel: '第一问 · 谁写了代码',
    shortTab: '一·版本',
    shortTitle: '谁一直在推进课题代码',
    speaker: '陈思远',
    claimText:
      '“老师，大方向是我二月底口头定好的，苏晚晴只是拿自己云账号帮我存代码、照我意思跑个表。”',
    prompt: '递出哪份材料？你怎么跟老师说？',
  },
  {
    id: 'focus_presence',
    orderLabel: '第二问 · 深夜谁在机房',
    shortTab: '二·机房',
    shortTitle: '最后两周谁半夜守在 308',
    speaker: '陈思远',
    claimText:
      '“最后两周最累，每晚十一点后都是我一个人守在 308 机房盯 07 号机跑完的，苏晚晴早回宿舍睡了。”',
    prompt: '递出哪份材料？你怎么跟老师说？',
  },
  {
    id: 'focus_mechanism',
    orderLabel: '第三问 · 0.015 怎么来的',
    shortTab: '三·参数',
    shortTitle: '代码和正文参数对不上',
    speaker: '周教授',
    claimText:
      '“代码第 142 行写着 0.015，正文公式却还是 0.04。陈思远说是顺手调的，你们能说清 0.015 怎么算出来的吗？”',
    prompt: '递出哪份材料？你怎么跟老师说？',
  },
];

export interface HearingPurposeDef {
  id: HearingPurposeId;
  label: string;
}

/** 简洁自然口语选项（去 AI 申论腔、无剧透副标题、人物指向清晰、打乱顺序） */
export const HEARING_PURPOSES_BY_FOCUS: Record<HearingFocusId, HearingPurposeDef[]> = {
  focus_origin: [
    {
      id: 'origin_overclaim',
      label: '“光这份记录就够判陈思远抄袭了，没必要再听他辩解。”',
    },
    {
      id: 'origin_timeline_valid',
      label: '“三月起 47 次提交全是苏晚晴实名推的，陈思远截止前 86 分钟才下载，零提交。”',
    },
    {
      id: 'origin_sympathy',
      label: '“苏晚晴家里急着凑医药费，请老师在名额上照顾一下她。”',
    },
  ],
  focus_presence: [
    {
      id: 'presence_overclaim_authorship',
      label: '“这半个月深夜都是苏晚晴熬的，凭考勤就该把一作直接判给她。”',
    },
    {
      id: 'presence_logic_leap',
      label: '“陈思远一次机房都没进过，说明这项目代码他根本没碰过。”',
    },
    {
      id: 'presence_verify_valid',
      label: '“这十三晚陈思远刷卡零次，半夜守 07 号机的一直是苏晚晴，他刚才撒谎了。”',
    },
    {
      id: 'presence_sympathy',
      label: '“苏晚晴为了跑实验还兼着便利店夜班，请老师体谅一下她的难处。”',
    },
  ],
  focus_mechanism: [
    {
      id: 'mech_commit_bluff',
      label: '“提交记录里早写着‘改用 0.015’，这句就够说明苏晚晴懂了。”',
    },
    {
      id: 'mech_derivation_valid',
      label: '“这页草稿写了 0.04 报错反例和 0.015 怎么算的，也能解释陈思远正文漏改。”',
    },
    {
      id: 'mech_overclaim_authorship',
      label: '“谁草稿写得厚、字迹多，第一作者就该归谁。”',
    },
    {
      id: 'mech_sympathy',
      label: '“苏晚晴为了奖学金天天熬到后半夜，请老师把署名还给她吧。”',
    },
  ],
};

export function createDefaultHearingRuntimeState(sliceMode = false): HearingRuntimeState {
  return {
    sliceMode,
    verifiedEvidence: [],
    activeFocusIdx: 0,
    draftSubmissions: {
      focus_origin: { evidenceId: null, purposeId: null },
      focus_presence: { evidenceId: null, purposeId: null },
      focus_mechanism: { evidenceId: null, purposeId: null },
    },
    pendingZeroValidEvals: null,
    currentVerdict: null,
    responseStage: 'aftermath',
    branchHistory: [],
  };
}

export function ensureHearingState(state: SagaState): HearingRuntimeState {
  if (!state.hearing) {
    state.hearing = createDefaultHearingRuntimeState(false);
  }
  const h = state.hearing;
  if (typeof h.activeFocusIdx !== 'number' || h.activeFocusIdx < 0 || h.activeFocusIdx > 2) {
    h.activeFocusIdx = 0;
  }
  if (h.responseStage !== 'aftermath' && h.responseStage !== 'compare') {
    h.responseStage = 'aftermath';
  }
  if (!h.draftSubmissions) {
    h.draftSubmissions = createDefaultHearingRuntimeState(h.sliceMode).draftSubmissions;
  }
  for (const f of HEARING_FOCUSES) {
    const entry = h.draftSubmissions[f.id];
    const validPurposeIds = HEARING_PURPOSES_BY_FOCUS[f.id].map((p) => p.id);
    if (!entry) {
      h.draftSubmissions[f.id] = { evidenceId: null, purposeId: null };
    } else if (entry.purposeId && !validPurposeIds.includes(entry.purposeId)) {
      entry.purposeId = null;
    }
  }
  const mapOldFlag: [string, HearingEvidenceId][] = [
    ['hs_ev_git_log', 'git_log'],
    ['hs_ev_keycard', 'lab_keycard'],
    ['hs_ev_draft', 'hand_draft'],
  ];
  for (const [flag, evId] of mapOldFlag) {
    if (state.flags.includes(flag) && !h.verifiedEvidence.includes(evId)) {
      h.verifiedEvidence.push(evId);
    }
  }
  return h;
}

export function isHearingFocusFilled(h: HearingRuntimeState, focusId: HearingFocusId): boolean {
  const d = h.draftSubmissions[focusId];
  return Boolean(d && d.evidenceId !== null && d.purposeId !== null);
}

export function getIncompleteHearingFocusIndices(h: HearingRuntimeState): number[] {
  const missing: number[] = [];
  HEARING_FOCUSES.forEach((f, idx) => {
    if (!isHearingFocusFilled(h, f.id)) missing.push(idx);
  });
  return missing;
}

export function isHearingPanelComplete(h: HearingRuntimeState): boolean {
  return getIncompleteHearingFocusIndices(h).length === 0;
}

export function evaluateHearingSubmission(
  verifiedEvidence: HearingEvidenceId[],
  sub: HearingSubmission,
): HearingFocusEval {
  const isVerified =
    sub.evidenceId !== 'oral_only' && verifiedEvidence.includes(sub.evidenceId);

  if (
    sub.purposeId === 'origin_sympathy' ||
    sub.purposeId === 'presence_sympathy' ||
    sub.purposeId === 'mech_sympathy'
  ) {
    return {
      ...sub,
      valid: false,
      chairComment: '教务老师温和打断：“家里困难可以走资助通道，但署名复核只看客观事实。”',
    };
  }

  if (sub.evidenceId === 'oral_only' || !isVerified) {
    return {
      ...sub,
      valid: false,
      chairComment:
        sub.evidenceId === 'oral_only'
          ? '老师摇头：“光凭口头说、没有记录佐证，这一条没法记进笔录。”'
          : '昨晚没细看这份单据，现场答不出时间和页码，老师没能采纳。',
    };
  }

  if (sub.focusId === 'focus_origin') {
    if (sub.evidenceId === 'git_log' && sub.purposeId === 'origin_timeline_valid') {
      return {
        ...sub,
        valid: true,
        chairComment: '教务老师圈出时间线：“三月起 47 次实名提交归苏晚晴，陈思远 0 提交——记入笔录。”',
      };
    }
    if (sub.evidenceId === 'git_log' && sub.purposeId === 'origin_overclaim') {
      return {
        ...sub,
        valid: false,
        chairComment: '周教授抬手示意：“记录只能看推送时间，单凭它堵不住‘口头定架构’的说法，话别说满。”',
      };
    }
    if (sub.evidenceId === 'lab_keycard') {
      return {
        ...sub,
        valid: false,
        chairComment: '老师摇头：“门禁只管近两周的机房进出，说明不了三月初代码是谁写的。”',
      };
    }
    return {
      ...sub,
      valid: false,
      chairComment: '老师指出：“手写本没有系统时间，单凭它没法确认三月初代码是谁先建的。”',
    };
  }

  if (sub.focusId === 'focus_presence') {
    if (sub.evidenceId === 'lab_keycard' && sub.purposeId === 'presence_verify_valid') {
      return {
        ...sub,
        valid: true,
        chairComment: '教务老师看了陈思远一眼：“十三晚你刷卡 0 次，07 号机一直是苏晚晴在用，这点记下了。”',
      };
    }
    if (sub.evidenceId === 'lab_keycard' && sub.purposeId === 'presence_overclaim_authorship') {
      return {
        ...sub,
        valid: false,
        chairComment: '老师提醒：“门禁只能核对谁去过 308，不能直接拿来判一作，说话注意分寸。”',
      };
    }
    if (sub.evidenceId === 'lab_keycard' && sub.purposeId === 'presence_logic_leap') {
      return {
        ...sub,
        valid: false,
        chairComment: '老师摇头：“没进机房只能证明他刚才撒了谎，不能直接推出他没在自己电脑上写过。”',
      };
    }
    if (sub.evidenceId === 'git_log') {
      return {
        ...sub,
        valid: false,
        chairComment: '老师提醒：“宿舍连校园网也能提交代码，这份记录证明不了谁半夜去了 308。”',
      };
    }
    return {
      ...sub,
      valid: false,
      chairComment: '这份材料对不上“深夜谁在 308 机房”这个问题，老师摇了摇头。',
    };
  }

  if (sub.evidenceId === 'hand_draft' && sub.purposeId === 'mech_derivation_valid') {
    return {
      ...sub,
      valid: true,
      chairComment: '周教授对着代码点了点头：“反例和 0.015 的推导清清楚楚，正文漏改也解释得通了。”',
    };
  }
  if (sub.evidenceId === 'hand_draft' && sub.purposeId === 'mech_overclaim_authorship') {
    return {
      ...sub,
      valid: false,
      chairComment: '周教授合上本子：“草稿能证明她懂原理，但不能说谁字写得多一作就归谁。”',
    };
  }
  if (sub.purposeId === 'mech_commit_bluff' || sub.evidenceId === 'git_log') {
    return {
      ...sub,
      valid: false,
      chairComment: '周教授皱眉：“提交里只有一句备注，我问的是 0.015 怎么算出来的。”',
    };
  }
  return {
    ...sub,
    valid: false,
    chairComment: '门禁单答不出 0.015 是怎么推出来的，这轮没接上教授的追问。',
  };
}

export function adjudicateHearingPanel(
  verifiedEvidence: HearingEvidenceId[],
  submissions: HearingSubmission[],
  hasLinPromise: boolean,
):
  | { needsZeroValidReviewChoice: true; focusEvals: HearingFocusEval[] }
  | { needsZeroValidReviewChoice: false; verdict: HearingVerdictRecord } {
  const focusEvals = submissions.map((s) => evaluateHearingSubmission(verifiedEvidence, s));
  const validFocusIds = focusEvals.filter((e) => e.valid).map((e) => e.focusId);

  if (validFocusIds.length === 0) {
    return {
      needsZeroValidReviewChoice: true,
      focusEvals,
    };
  }

  const hasOrigin = validFocusIds.includes('focus_origin');
  const hasPresence = validFocusIds.includes('focus_presence');
  const hasMechanism = validFocusIds.includes('focus_mechanism');
  const linApologyCost = hasLinPromise
    ? '提前发消息跟林鹿鸣道了歉，错过了周六上午老街外拍。'
    : '婉拒了林鹿鸣周六上午去老街拍猫的邀约。';

  // 1. 充分举证（3 环全对路）
  if (hasOrigin && hasPresence && hasMechanism) {
    return {
      needsZeroValidReviewChoice: false,
      verdict: {
        code: 'full_clear_award',
        title: '当场保住署名与科研专项奖',
        badge: '当场确权 · 保住科研专项奖',
        attended: true,
        verifiedEvidence: [...verifiedEvidence],
        submissions: [...submissions],
        focusEvals,
        validFocusIds,
        authorshipProvenInCourt: true,
        authorshipFinal: 'confirmed',
        authorshipLabel: '当场确认苏晚晴为第一作者',
        authorshipShort: '当场确权',
        scholarshipWon: true,
        scholarshipLabel: '赶上当天 17:00 公示，保住科研专项奖',
        scholarshipShort: '保住科研专项奖',
        keepsakeGranted: true,
        keepsakeLabel: '蓝墨网格草稿本',
        keepsakeShort: '获赠草稿本',
        keepsakeInscription:
          '大一下复核会当场帮苏晚晴保住了一作和科研专项奖。周日傍晚在图书馆三楼，她把这本写满批注的草稿本推到了你手边。',
        courtSummary:
          '代码时间线、308 机房门禁和手写推导三处全对上了。三位老师当场确认苏晚晴为独立一作，赶在下午五点前挂上了科研专项奖公示。',
        unresolvedQuestion: '三处疑点全部说清，当天就办完了公示。',
        whatChanged: '帮苏晚晴当场保住了第一作者和这笔科研专项奖，她不用再去排整月夜班了。',
        costPaid: linApologyCost,
        suNextSceneTitle: '周日傍晚 · 图书馆三楼',
        suNextSceneLocation: '华清图书馆三楼窗边',
        suNextSceneKey: 'librarySunset',
        suNextCgKey: 'suLibSoymilk',
        suNextMood: 'happy',
        suNextContext:
          '你推门进来时，靠窗桌角已经放着一杯温热的无糖豆浆。她把盖完章的回执折齐塞进笔袋，抬头看你，语气照旧淡淡的，耳尖却微微发红。',
        suNextLine:
          '“豆浆趁热喝，放凉了涩。……下个月我爸透析的钱不用再去凑夜班了。昨天在楼里，谢了。”',
        counterpartNote: hasLinPromise
          ? '林鹿鸣中午发来微信：“还好你一早说了，我拉室友去老街拍完了！下回请我喝汽水抵债。”'
          : '林鹿鸣回了句：“没事没事，我拉室友去拍啦，忙完记得吃饭。”',
      },
    };
  }

  // 2A. Git + 草稿（缺门禁）
  if (hasOrigin && hasMechanism && !hasPresence) {
    return {
      needsZeroValidReviewChoice: false,
      verdict: {
        code: 'authorship_clear_no_award',
        title: '署名拿回来了，科研专项奖没赶上',
        badge: '当场确权 · 错失科研专项奖',
        attended: true,
        verifiedEvidence: [...verifiedEvidence],
        submissions: [...submissions],
        focusEvals,
        validFocusIds,
        authorshipProvenInCourt: true,
        authorshipFinal: 'confirmed',
        authorshipLabel: '当场确认苏晚晴为第一作者',
        authorshipShort: '当场确权',
        scholarshipWon: false,
        scholarshipLabel: '周一补签机房记录，错过了当天公示',
        scholarshipShort: '错失科研专项奖',
        keepsakeGranted: true,
        keepsakeLabel: '蓝墨网格草稿本（便利店夜班）',
        keepsakeShort: '获赠草稿本',
        keepsakeInscription:
          '大一下复核会保住了她的一作署名，只是因为缺了门禁单补手续错过了科研专项奖。周日夜雨，她在东门便利店把这本草稿本递给了你。',
        courtSummary:
          '代码记录和手写推导已经把作者说清了，老师当场确认苏晚晴为一作；但没拿出 308 门禁单，周一还得补签机时核对，错过了周六下午五点的科研专项奖封榜。',
        unresolvedQuestion: '署名当场定下了，只差周一补签 308 机房机时单，耽误了当天科研专项奖公示。',
        whatChanged: '当场替她守住了一作署名，没让陈思远把两个月的心血端走。',
        costPaid: `${linApologyCost} 因为缺了门禁单补手续，她错过了这笔科研专项奖，这月还得继续排便利店夜班。`,
        suNextSceneTitle: '周日深夜 · 东门外便利店',
        suNextSceneLocation: '东门外 24 小时便利店',
        suNextSceneKey: 'convenienceInside',
        suNextCgKey: 'suStoreApron',
        suNextMood: 'normal',
        suNextContext:
          '窗外下着细雨。她刚补完冰柜，在深绿围裙上擦了擦手，从收银台底下拿出那本网格草稿本推过来。',
        suNextLine:
          '“别板着脸了，署名拿回来了，没让他把东西端走就行。奖学金差的那块，我这月多排几个班就补上了。雨大了，快回宿舍吧。”',
        counterpartNote: '收银台边贴着新排的四月夜班表。保住了名分，却没能替她省下这几个月的夜班。',
      },
    };
  }

  // 2B. 其余有效不足组合（门禁+草稿 缺 Git / Git+门禁 缺草稿 / 仅 1 环有效）
  let unresolvedDetail: string;
  let courtSummary: string;
  if (!hasOrigin && hasPresence && hasMechanism) {
    unresolvedDetail =
      '门禁和草稿揭穿了他的谎话，但缺了三月初的仓库版本时间线，老师暂时没法当场排除他“口头定架构”的说法，只能先叫停直推、转后台调档。';
    courtSummary =
      '老师当场暂停了陈思远的直推资格，但因缺少仓库版本时间线，宣布暂缓定案、转后台调档复核。';
  } else if (hasOrigin && hasPresence && !hasMechanism) {
    unresolvedDetail =
      '代码记录和 308 门禁都指向苏晚晴，但教授追问 0.015 怎么算出来时没拿出草稿本——老师先叫停了陈思远直推，要求一周内找导师组复核。';
    courtSummary =
      '老师暂停了陈思远的直推资格，但因为现场没说清 0.015 的推算过程，要求暂缓一周复核。';
  } else {
    const hitPoint = hasOrigin
      ? '仓库 0 提交记录'
      : hasPresence
        ? '308 机房 0 刷卡记录'
        : '正文 0.04 与代码 0.015 的参数矛盾';
    unresolvedDetail = `你靠「${hitPoint}」叫停了陈思远的直推，但其余两环论证缺口过大，只能先暂缓定案、等一周后台调档。`;
    courtSummary = `凭「${hitPoint}」这一处，老师先暂停了陈思远的直推资格，转交一周后台调档复核。`;
  }

  return {
    needsZeroValidReviewChoice: false,
    verdict: {
      code: 'disputed_saved_by_draft',
      title: '等了一周调档，署名保住了',
      badge: '调档保署名 · 错失科研专项奖',
      attended: true,
      verifiedEvidence: [...verifiedEvidence],
      submissions: [...submissions],
      focusEvals,
      validFocusIds,
      authorshipProvenInCourt: false,
      authorshipFinal: 'recovered_after_review',
      authorshipLabel: '暂停对方直推 · 一周后调档保住署名',
      authorshipShort: '调档保住',
      scholarshipWon: false,
      scholarshipLabel: '复核拖过封榜线，错失科研专项奖',
      scholarshipShort: '错失科研专项奖',
      keepsakeGranted: true,
      keepsakeLabel: '蓝墨网格草稿本（一周雨夜后）',
      keepsakeShort: '获赠草稿本',
      keepsakeInscription:
        '大一下复核会没能当场定案，熬过一周调档才保住署名却错失科研专项奖。经管楼公示栏前，苏晚晴把这本草稿本交给了你。',
      courtSummary,
      unresolvedQuestion: unresolvedDetail,
      whatChanged: '叫停了陈思远的直推，帮她撑到一周后调档落地，最终保住了第一作者。',
      costPaid: `${linApologyCost} 科研专项奖旁落，她还多熬了七天流言和夜班。`,
      suNextSceneTitle: '一周后雨夜 · 经管楼公示栏',
      suNextSceneLocation: '经管楼一楼公示栏',
      suNextSceneKey: 'bulletinRain',
      suNextMood: 'normal',
      suNextContext:
        '迟到七天的复核结果刚贴出来：确认她是第一作者，但科研专项奖已经顺延给了别人。她在灯下盯了半分钟，肩膀才松下来一点。',
      suNextLine:
        '“这一周楼里说话难听的人挺多，好几次在便利店站到后半夜，差点就想算了。……那天没能当场定下来，你也没走，我记着。”',
      counterpartNote: '雨点敲在玻璃门上。保住了署名，但那七天不好熬。',
    },
  };
}

export function finalizeZeroValidHearingReview(
  verifiedEvidence: HearingEvidenceId[],
  submissions: HearingSubmission[],
  focusEvals: HearingFocusEval[],
  accompanied: boolean,
  hasLinPromise: boolean,
): HearingVerdictRecord {
  const linApologyCost = hasLinPromise
    ? '提前跟林鹿鸣道了歉，错过了老街外拍；'
    : '错过了林鹿鸣周六上午的临时邀约；';

  if (accompanied) {
    return {
      code: 'zero_valid_accompanied',
      title: '熬完三天补件，追回了署名',
      badge: '陪跑 72h 追回署名 · 无缘科研专项奖',
      attended: true,
      verifiedEvidence: [...verifiedEvidence],
      submissions: [...submissions],
      focusEvals,
      validFocusIds: [],
      authorshipProvenInCourt: false,
      authorshipFinal: 'recovered_after_review',
      authorshipLabel: '当场未采信 · 耗费三天补交备份追回署名',
      authorshipShort: '72h 追回',
      scholarshipWon: false,
      scholarshipLabel: '科研专项奖按期封榜，彻底无缘',
      scholarshipShort: '无缘科研专项奖',
      keepsakeGranted: true,
      keepsakeLabel: '磨破边角的蓝墨草稿本',
      keepsakeShort: '患难草稿本',
      keepsakeInscription:
        '周六复核会没说动老师后，你推掉下周安排陪苏晚晴熬满七十二小时跑技术科对备份追回署名。教务楼台阶下，她把磨破边角的这本草稿塞进了你手里。',
      reviewAccompanied: true,
      courtSummary:
        '周六复核会上三轮都没说服老师，科研专项奖当天就封了榜。散会后你留下来，陪她跑了三天技术科比对底层备份，终于在截止前追回了署名。',
      unresolvedQuestion: '周六现场没递出有效材料，署名全靠下周搭上三天时间补件扳回来的。',
      whatChanged: '最狼狈的时候没撒手，陪她跑完三天复核，没让她被迫签下屈辱的“共同一作”。',
      costPaid: `${linApologyCost} 科研专项奖泡汤，你还搭上了下周大半课余时间和精力。`,
      suNextSceneTitle: '周二黄昏 · 教务楼台阶下',
      suNextSceneLocation: '教务楼外石阶',
      suNextSceneKey: 'adminStepsDusk',
      suNextCgKey: 'suStepsDusk',
      suNextMood: 'worried',
      suNextContext:
        '交完最后一摞卷宗走下台阶，她眼下青黑很重，拧了两下才拧开矿泉水瓶盖，嗓子有点哑。',
      suNextLine:
        '“周六散会那会儿，陈思远在走廊拦着我，说签个共同一作算了，别折腾。要不是这三天你跟着我在技术科门口一页页对备份，我可能真签了。……欠你这顿饭，等我缓过来请。”',
      counterpartNote: '404 室友替你向任课老师请了假。周六那场没赢下来，但人没散。',
    };
  }

  return {
    code: 'zero_valid_left_early',
    title: '周六散会后的各自轨迹',
    badge: '课题撤项 · 暂缓评奖',
    attended: true,
    verifiedEvidence: [...verifiedEvidence],
    submissions: [...submissions],
    focusEvals,
    validFocusIds: [],
    authorshipProvenInCourt: false,
    authorshipFinal: 'unresolved',
    authorshipLabel: '当场未采信 · 课题按争议撤项',
    authorshipShort: '撤项收尾',
    scholarshipWon: false,
    scholarshipLabel: '科研专项奖按期封榜，本季未获评',
    scholarshipShort: '未获评',
    keepsakeGranted: false,
    keepsakeLabel: '未收下信物',
    keepsakeShort: '各自回程',
    reviewAccompanied: false,
    courtSummary:
      '复核会上没能当场定案，散会后你先回了宿舍。她后续难以独自走完跨部门调档，最终办理了撤项。',
    unresolvedQuestion: '后续材料未能补齐，这篇课题以撤项告一段落。',
    whatChanged: '周六上午去了一趟复核室，随后各自回到原本的课程节奏里。',
    costPaid: `${linApologyCost}这件课题以撤项收尾，之后与苏晚晴保持着客气的同学距离。`,
    suNextSceneTitle: '周三午后 · 图书馆二楼连廊',
    suNextSceneLocation: '图书馆二楼连廊',
    suNextSceneKey: 'libCorridor',
    suNextMood: 'worried',
    suNextContext:
      '她怀里抱着一摞没用完的打印件，迎面撞见时脚步顿了半秒，很客气地往墙边让开半步。',
    suNextLine:
      '“周六那天麻烦你跑一趟了。后面补材料太折腾，我办了撤项，好歹没留处分。不耽误你去上课了。”',
    counterpartNote: '她说完便抱着材料进了阅览室，各自重新忙起了下半学期的课业。',
  };
}

export function buildAbsentHearingVerdict(
  route: 'old_street' | 'self_project',
  verifiedEvidence: HearingEvidenceId[],
  hasLinPromise: boolean,
): HearingVerdictRecord {
  if (route === 'old_street') {
    return {
      code: 'absent_old_street',
      title: '老街红砖墙的一卷胶片',
      badge: '周六上午 · 赴老街拍摄',
      attended: false,
      verifiedEvidence: [...verifiedEvidence],
      submissions: [],
      focusEvals: [],
      validFocusIds: [],
      authorshipProvenInCourt: false,
      authorshipFinal: 'unresolved',
      authorshipLabel: '未到场 · 课题按争议撤项',
      authorshipShort: '课题撤项',
      scholarshipWon: false,
      scholarshipLabel: '本季科研专项奖未获评',
      scholarshipShort: '未获评',
      keepsakeGranted: false,
      keepsakeLabel: '获得林鹿鸣老街胶片',
      keepsakeShort: '获老街胶片',
      courtSummary:
        '周六上午你去老街红砖墙陪林鹿鸣拍完了这卷胶片；同一时间，经管楼的复核会以课题撤项收尾。',
      unresolvedQuestion: '复核会缺少旁证，苏晚晴最终以撤项处理结束了这次争议。',
      whatChanged: '帮林鹿鸣在胶片机到期前拍完了画展用的整卷校猫底片。',
      costPaid: '周六上午未能赶往经管楼复核室，之后与苏晚晴回到了普通同学的距离。',
      suNextSceneTitle: '周日晚 · 东门便利店收银台',
      suNextSceneLocation: '东门外 24 小时便利店',
      suNextSceneKey: 'convenienceInside',
      suNextMood: 'normal',
      suNextContext:
        '你揣着刚洗出来的老街胶片进门买热饮。收银机嘀了一声，她穿着工装围裙抬起头，眼神在你脸上停了半秒，很快垂回扫码枪。',
      suNextLine: '“同学，一共三块五，扫码在这边。……小票要吗？慢走。”',
      counterpartNote: '口袋里装着林鹿鸣刚送你的老街胶片；柜台另一边，苏晚晴轻声叫了你一声“同学”。',
    };
  }

  return {
    code: 'absent_self_project',
    title: '梧桐 404 的创客立项书',
    badge: '周六上午 · 留 404 做项目',
    attended: false,
    verifiedEvidence: [...verifiedEvidence],
    submissions: [],
    focusEvals: [],
    validFocusIds: [],
    authorshipProvenInCourt: false,
    authorshipFinal: 'unresolved',
    authorshipLabel: '未到场 · 课题按争议撤项',
    authorshipShort: '课题撤项',
    scholarshipWon: false,
    scholarshipLabel: '本季科研专项奖未获评',
    scholarshipShort: '未获评',
    keepsakeGranted: false,
    keepsakeLabel: '拿下校园创客立项经费',
    keepsakeShort: '创客立项',
    courtSummary:
      '你留在梧桐 404 赶完了创客申报书并顺利通过立项初审；同一上午的复核室与老街拍摄你均未前往。',
    unresolvedQuestion: '经管楼那头缺少旁证，课题最终办理了撤项。',
    whatChanged: '拿下了自己第一份校园创客项目立项与启动经费，走出了独立起步的一步。',
    costPaid: hasLinPromise
      ? '专注自己项目的这一上午没能顾上复核室与老街之约，各自回到了更安静的日常节奏。'
      : '这一上午把精力全押在了自己的项目上，经管楼与老街那头都各自沿着原本的轨迹走了下去。',
    suNextSceneTitle: '周一早八 · 经管楼阶梯走廊',
    suNextSceneLocation: '经管教学楼走廊',
    suNextSceneKey: 'teachingMorning',
    suNextMood: 'normal',
    suNextContext:
      '早八散场的人流里迎面错身，陈思远在后排跟人说笑，她神色平静得像什么都没发生过，只朝你极轻地点了下头。',
    suNextLine: '“早。听说你那个创客种子过初审了，挺好的。”',
    counterpartNote: hasLinPromise
      ? '手机里静静躺着林鹿鸣周六下午发来的消息：“我在老街等到还相机都没等到你回消息。”'
      : '走出教学楼，书包里装着刚批下来的创客立项回执，新学期的风正往另一条路上吹。',
  };
}

export function buildHearingDiffPills(
  origin: HearingVerdictRecord,
  current: HearingVerdictRecord,
): { label: string; changed: boolean }[] {
  const pills: { label: string; changed: boolean }[] = [];
  if (origin.authorshipShort !== current.authorshipShort) {
    pills.push({
      label: `署名：${origin.authorshipShort} → ${current.authorshipShort}`,
      changed: true,
    });
  } else {
    pills.push({ label: `署名：同为${current.authorshipShort}`, changed: false });
  }

  if (origin.scholarshipShort !== current.scholarshipShort) {
    pills.push({
      label: `科研专项奖：${origin.scholarshipShort} → ${current.scholarshipShort}`,
      changed: true,
    });
  } else {
    pills.push({ label: `科研专项奖：同为${current.scholarshipShort}`, changed: false });
  }

  if (origin.keepsakeShort !== current.keepsakeShort) {
    pills.push({
      label: `关系：${origin.keepsakeShort} → ${current.keepsakeShort}`,
      changed: true,
    });
  }
  return pills;
}

/**
 * 纯规则场景构建器：所有场景 1 对 1 匹配专属 2D 背景与剧情 CG
 */
export function buildHearingSceneForNode(nodeId: string, state: SagaState): SceneCard | null {
  const h = ensureHearingState(state);
  const pName = state.playerName || '林晨';
  const linCh = state.characters.lin;
  const metLinBeforeEp2 =
    h.sliceMode ||
    Boolean(
      linCh &&
        (linCh.promisedSemester === 2 ||
          linCh.affinity > 18 ||
          linCh.memories.length > 0 ||
          linCh.keepsakes.length > 0 ||
          state.flags.includes('met_lin_before_ep2') ||
          state.v27?.relations.lin.dailyBondCount),
    );
  const hasLinPromise = h.sliceMode || linCh?.promisedSemester === 2;

  // 0. 周五夜 21:40 冲突前情
  if (nodeId === 'hearing_cold_open') {
    const conflictBeat = metLinBeforeEp2
      ? {
          speakerName: '林鹿鸣（微信消息）',
          speakerId: 'lin' as const,
          mood: 'happy' as const,
          location: '微信来信附照 · 经管楼深夜收信',
          sceneKey: 'springAlley',
          cgKey: 'linSpringWall',
          sfxTag: '微信附照 · 周五 21:38',
          text: hasLinPromise
            ? `手机亮起，弹出林鹿鸣发来的一张白日老街试拍图和语音转文字：“${pName}！胶片机只借到明早九点到中午十二点，上周说好去老街红砖墙拍校猫的，赶周日画展洗印，明早老街口不见不散呀！”`
            : `手机亮起，弹出林鹿鸣发来的一张白日老街试拍图和消息：“${pName}！我好不容易借到胶片机，明早九点到中午想去老街红砖墙拍校猫赶画展，你有空来帮我举下反光板吗？”`,
        }
      : {
          speakerName: '周子昂（宿舍微信）',
          speakerId: 'zhou' as const,
          mood: 'happy' as const,
          location: '宿舍微信群 · 梧桐 0 号楼 404 创客初审',
          sceneKey: 'dormDeskCoding',
          sfxTag: '宿舍微信 · 周五 21:38',
          text: `手机亮起，周子昂连发三条语音：“${pName}！咱俩报的校园创客项目刚进初审答辩，时间偏偏排在明早九点到十一点半！今晚把演示脚本顺一遍，明早缺人直接弃权！”`,
        };

    return {
      id: 'hearing_cold_open',
      tag: '四月中旬 · 周五夜 21:40',
      title: '明早九点',
      location: '经管楼深夜走廊',
      sceneKey: 'corridorNight',
      speakerId: 'su',
      mood: 'worried',
      beats: [
        conflictBeat,
        {
          speakerName: '周子昂',
          speakerId: 'zhou',
          mood: 'worried',
          sceneKey: 'corridorNight',
          sfxTag: '周五 21:40',
          text: '“出事了！陈思远刚才把课题全套代码署自己一作交上去了，反咬苏晚晴只是帮他存代码！教务通知明早九点开复核会，下午五点春季科研拔尖专项奖就封榜！”',
        },
        {
          speakerName: '苏晚晴',
          speakerId: 'su',
          mood: 'worried',
          sceneKey: 'deskEvidence',
          sfxTag: '经管自习室',
          text: '走廊尽头的自习室还亮着灯。她把单据和蓝墨草稿本按在桌沿，指尖发白：“没了这笔春季科研拔尖专项奖，下月我爸的透析费我得连排整月夜班……老师明早只认摆上桌的硬记录。”',
        },
      ],
      story: '自习桌上摊着三份还没理顺的原始记录。先看看里面都写了什么。',
      options: [
        {
          id: 'hcold_enter_desk',
          label: '坐到桌前，翻看这三份材料',
          sub: '',
          resolve: (st) => {
            st.activeNodeId = 'hearing_s1_desk';
            return {
              title: '经管楼深夜自习室',
              story: '',
              sceneKey: 'deskEvidence',
            };
          },
        },
      ],
    };
  }

  // 1. 周五夜书桌实景探索核验（直接在书桌画面的 3 个物件上点开原文）
  if (nodeId === 'hearing_s1_desk') {
    return {
      id: 'hearing_s1_desk',
      tag: '周五夜 · 书桌翻查',
      title: '桌上的三份记录',
      location: '经管楼深夜自习室',
      sceneKey: 'deskEvidence',
      speakerId: 'su',
      mood: 'worried',
      story: '点击桌上的电脑、门禁单或草稿本翻看原文。',
      options: [
        {
          id: 'hdesk_to_fork',
          label:
            h.verifiedEvidence.length === 0
              ? '不看了，直接等到明早'
              : '收好翻看过的记录，明早见',
          sub: '',
          resolve: (st) => {
            st.activeNodeId = 'hearing_s2_fork';
            return {
              title: '周六清晨 08:45',
              story: '',
              sceneKey: 'adminHallway',
            };
          },
        },
      ],
    };
  }

  // 2. 周六清晨 08:45 去向抉择（未结识林鹿鸣时自动切换为「404 周子昂创客立项初审」替代撞期事件！）
  if (nodeId === 'hearing_s2_fork') {
    const count = h.verifiedEvidence.length;
    const bagText =
      count === 0 ? '包里空着，昨晚没来得及收进任何材料' : '包里装着昨晚翻看收好的材料';
    const forkOptions = [
      {
        id: 'hfork_attend_hearing',
        label: '推门进复核室，帮苏晚晴作证',
        sub: '',
        resolve: (st: SagaState) => {
          st.activeNodeId = 'hearing_s3_panel';
          return {
            title: '教务楼复核室',
            story: '',
            sceneKey: 'reviewRoom',
          };
        },
      },
      ...(metLinBeforeEp2
        ? [
            {
              id: 'hfork_go_old_street',
              label: '转身去老街，陪林鹿鸣拍胶片',
              sub: '',
              resolve: (st: SagaState) => {
                const hh = ensureHearingState(st);
                const promised = hh.sliceMode || st.characters.lin?.promisedSemester === 2;
                hh.currentVerdict = buildAbsentHearingVerdict('old_street', hh.verifiedEvidence, promised);
                st.activeNodeId = 'hearing_s5_su_response';
                return {
                  title: '四月老街红砖墙',
                  story: '',
                  sceneKey: 'springAlley',
                };
              },
            },
          ]
        : []),
      {
        id: 'hfork_stay_dorm_project',
        label: metLinBeforeEp2
          ? '回梧桐 404，关机赶自己的创客申报'
          : '回梧桐 404 陪周子昂参加创客立项初审答辩',
        sub: '',
        resolve: (st: SagaState) => {
          const hh = ensureHearingState(st);
          const promised = hh.sliceMode || st.characters.lin?.promisedSemester === 2;
          hh.currentVerdict = buildAbsentHearingVerdict('self_project', hh.verifiedEvidence, promised);
          st.activeNodeId = 'hearing_s5_su_response';
          return {
            title: '梧桐 404',
            story: '',
            sceneKey: 'dormDeskCoding',
          };
        },
      },
    ];

    return {
      id: 'hearing_s2_fork',
      tag: '周六清晨 08:45',
      title: '你往哪边走？',
      location: '华清教务楼一楼廊道',
      sceneKey: 'adminHallway',
      speakerId: 'su',
      mood: 'worried',
      story: !metLinBeforeEp2
        ? `离九点还有一刻钟。${bagText}，手机里周子昂正催着你赶去 404 创客立项初审答辩。`
        : hasLinPromise
          ? `离九点还有一刻钟。${bagText}，手机屏幕亮着林鹿鸣发来的老街定位。`
          : `离九点还有一刻钟。${bagText}，手机里还有林鹿鸣的拍照邀约。`,
      options: forkOptions,
    };
  }

  // 3. 复核室内三轮对质（专属院系小会议室背景 + 全屏锁脸对质 CG！）
  if (nodeId === 'hearing_s3_panel') {
    return {
      id: 'hearing_s3_panel',
      tag: '周六 09:00 · 复核室',
      title: '当面核对',
      location: '院系复核会议室',
      sceneKey: 'reviewRoom',
      cgKey: 'hearingPanelVerdict',
      speakerId: 'su',
      mood: 'worried',
      story: '两位专业课老师和教务老师坐在对面。针对三处争议，选好递出的材料和怎么说。',
      options: [],
    };
  }

  // 4. 到场但 0 份有效支撑 → 走廊 72h 复核抉择
  if (nodeId === 'hearing_s4_zero_review') {
    return {
      id: 'hearing_s4_zero_review',
      tag: '周六 10:15 · 散会后',
      title: '七十二小时复核窗口',
      location: '教务楼走廊',
      sceneKey: 'adminHallway',
      speakerId: 'su',
      mood: 'worried',
      story:
        '刚才三轮都没说服老师，科研专项奖已经按期封榜。苏晚晴签了 72 小时复核申请——下周三天得跑技术科一页页对底层备份。',
      options: [
        {
          id: 'hzero_accompany_review',
          label: '“下周三天我陪你跑完复核。”',
          sub: '',
          resolve: (st) => {
            const hh = ensureHearingState(st);
            const promised = hh.sliceMode || st.characters.lin?.promisedSemester === 2;
            const subs: HearingSubmission[] = HEARING_FOCUSES.map((f) => {
              const entry = hh.draftSubmissions[f.id];
              const ev =
                entry?.evidenceId &&
                entry.evidenceId !== 'oral_only' &&
                hh.verifiedEvidence.includes(entry.evidenceId)
                  ? entry.evidenceId
                  : 'oral_only';
              const fallbackPurpose = HEARING_PURPOSES_BY_FOCUS[f.id][0].id;
              return {
                focusId: f.id,
                evidenceId: ev,
                purposeId: entry?.purposeId ?? fallbackPurpose,
              };
            });
            hh.currentVerdict = finalizeZeroValidHearingReview(
              hh.verifiedEvidence,
              subs,
              hh.pendingZeroValidEvals ?? [],
              true,
              promised,
            );
            st.activeNodeId = 'hearing_s5_su_response';
            return {
              title: '七十二小时',
              story: '',
              sceneKey: 'adminStepsDusk',
            };
          },
        },
        {
          id: 'hzero_leave_early',
          label: '安慰两句，先回宿舍忙自己的课',
          sub: '',
          resolve: (st) => {
            const hh = ensureHearingState(st);
            const promised = hh.sliceMode || st.characters.lin?.promisedSemester === 2;
            const subs: HearingSubmission[] = HEARING_FOCUSES.map((f) => {
              const entry = hh.draftSubmissions[f.id];
              const ev =
                entry?.evidenceId &&
                entry.evidenceId !== 'oral_only' &&
                hh.verifiedEvidence.includes(entry.evidenceId)
                  ? entry.evidenceId
                  : 'oral_only';
              const fallbackPurpose = HEARING_PURPOSES_BY_FOCUS[f.id][0].id;
              return {
                focusId: f.id,
                evidenceId: ev,
                purposeId: entry?.purposeId ?? fallbackPurpose,
              };
            });
            hh.currentVerdict = finalizeZeroValidHearingReview(
              hh.verifiedEvidence,
              subs,
              hh.pendingZeroValidEvals ?? [],
              false,
              promised,
            );
            st.activeNodeId = 'hearing_s5_su_response';
            return {
              title: '擦肩而过',
              story: '',
              sceneKey: 'libCorridor',
            };
          },
        },
      ],
    };
  }

  // 5. 苏晚晴的下一句回应与结果对照
  if (nodeId === 'hearing_s5_su_response' && h.currentVerdict) {
    const v = h.currentVerdict;
    return {
      id: 'hearing_s5_su_response',
      tag: v.badge,
      title: v.suNextSceneTitle,
      location: v.suNextSceneLocation,
      sceneKey: v.suNextSceneKey,
      cgKey: v.suNextCgKey,
      speakerId: 'su',
      mood: v.suNextMood,
      story: `${v.suNextContext}\n\n苏晚晴：${v.suNextLine}`,
      options: [],
    };
  }

  return null;
}

export function formatHearingRouteSummary(v: HearingVerdictRecord): string {
  if (!v.attended) {
    return v.code === 'absent_old_street' ? '未到场 · 去老街拍摄' : '未到场 · 留 404 做项目';
  }
  if (v.code === 'full_clear_award') {
    return '充分举证（三处全对上）';
  }
  if (v.code === 'authorship_clear_no_award') {
    return '版本 + 草稿（缺门禁单）';
  }
  if (v.code === 'disputed_saved_by_draft') {
    const hasGit = v.validFocusIds.includes('focus_origin');
    const hasPresence = v.validFocusIds.includes('focus_presence');
    const hasMech = v.validFocusIds.includes('focus_mechanism');
    if (!hasGit && hasPresence && hasMech) return '门禁 + 草稿（缺代码记录）';
    if (hasGit && hasPresence && !hasMech) return '代码 + 门禁（缺草稿本）';
    return '仅对上 1 处（转调档）';
  }
  if (v.code === 'zero_valid_accompanied') {
    return '到场 0 有效 → 陪跑三天复核';
  }
  return '到场 0 有效 → 先行离开';
}

export function buildHearingBranchKey(v: HearingVerdictRecord): string {
  const validKey = [...v.validFocusIds].sort().join('+');
  const verifiedKey = [...v.verifiedEvidence].sort().join('+');
  return `${v.code}__v:${validKey}__d:${verifiedKey}`;
}

export function archiveHearingBranchMut(state: SagaState, verdict: HearingVerdictRecord): HearingBranchSnapshot {
  const h = ensureHearingState(state);
  const key = buildHearingBranchKey(verdict);
  const routeSummary = formatHearingRouteSummary(verdict);

  const dupIdx = h.branchHistory.findIndex((b) => b.branchKey === key);
  if (dupIdx >= 0) {
    h.branchHistory[dupIdx] = {
      ...h.branchHistory[dupIdx],
      routeSummary,
      verdict: JSON.parse(JSON.stringify(verdict)) as HearingVerdictRecord,
    };
    return h.branchHistory[dupIdx];
  }

  const nextNum = h.branchHistory.length + 1;
  const label = h.branchHistory.length === 0 ? '原结果' : `改选 #${nextNum}`;
  const snap: HearingBranchSnapshot = {
    branchId: `hb_${nextNum}_${verdict.code}`,
    branchKey: key,
    branchLabel: label,
    routeSummary,
    verdict: JSON.parse(JSON.stringify(verdict)) as HearingVerdictRecord,
  };
  h.branchHistory.push(snap);

  if (h.branchHistory.length > 8) {
    h.branchHistory = [h.branchHistory[0], ...h.branchHistory.slice(-7)];
  }
  return snap;
}
