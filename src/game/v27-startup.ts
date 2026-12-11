import type {
  HelperNpcId,
  PillarLevel,
  StartupMetrics,
  StartupOutcome,
  StartupPillars,
} from './v27-types';

export function createInitialStartupPillars(): StartupPillars {
  return {
    product: 'RED',
    team: 'RED',
    capital: 'RED',
    market: 'RED',
  };
}

export function createInitialStartupMetrics(): StartupMetrics {
  return {
    monthlyRevenue: 0,
    monthlyBurn: 8,
    cashReserve: 12,
    validatedUsers: 0,
    investorTermSheetSigned: false,
    launched: false,
    helperUpgrades: [],
  };
}

export function pillarRank(level: PillarLevel): number {
  return level === 'GREEN' ? 2 : level === 'YELLOW' ? 1 : 0;
}

export function stepPillarUp(level: PillarLevel): PillarLevel {
  if (level === 'RED') return 'YELLOW';
  return 'GREEN';
}

/**
 * 角色协作升级创业支柱规则（严守红线）：
 * - 夏柠（技术压测）仅可将 product 从 YELLOW -> GREEN
 * - 顾知微（治理路演）仅可将 team 从 YELLOW -> GREEN
 * - 林鹿鸣 / 江映月（视觉与口碑）仅可将 market 从 YELLOW -> GREEN
 * - 任何角色均不能把 RED 凭空变为 GREEN，也不能替代 capital 现金流
 */
export function applyHelperStartupUpgrade(
  pillars: StartupPillars,
  helperId: HelperNpcId,
): { nextPillars: StartupPillars; upgradedPillar: keyof StartupPillars | null; reason: string } {
  const next: StartupPillars = { ...pillars };

  if (helperId === 'xia') {
    if (next.product === 'YELLOW') {
      next.product = 'GREEN';
      return { nextPillars: next, upgradedPillar: 'product', reason: '夏柠协助压测重构，产品稳定性升至绿灯。' };
    }
    return { nextPillars: next, upgradedPillar: null, reason: '产品尚未达到可压测原型阶段（RED 无法凭空跃升）。' };
  }

  if (helperId === 'gu') {
    if (next.team === 'YELLOW') {
      next.team = 'GREEN';
      return { nextPillars: next, upgradedPillar: 'team', reason: '顾知微完善股权治理与分工，团队支柱升至绿灯。' };
    }
    return { nextPillars: next, upgradedPillar: null, reason: '团队尚未搭起基础班底（RED 无法凭空跃升）。' };
  }

  if (helperId === 'lin' || helperId === 'jiang') {
    if (next.market === 'YELLOW') {
      next.market = 'GREEN';
      return {
        nextPillars: next,
        upgradedPillar: 'market',
        reason:
          helperId === 'lin'
            ? '林鹿鸣重塑品牌视觉与校园传播，市场验证升至绿灯。'
            : '江映月带来首批种子社群口碑，市场验证升至绿灯。',
      };
    }
    return { nextPillars: next, upgradedPillar: null, reason: '尚未完成基础市场调研（RED 无法凭空跃升）。' };
  }

  return { nextPillars: next, upgradedPillar: null, reason: '该角色不负责此支柱升级，现金流必须靠真实经营积累。' };
}

/**
 * 基于真实游玩状态（属性、副业、人脉与筹备动作）推导创业四支柱准备度与真实经营指标
 */
export function deriveStartupSnapshotFromRun(params: {
  academic: number;
  career: number;
  wealth: number;
  network: number;
  charm: number;
  sideIncomeActive: boolean;
  sideHustleCount: number;
  currentPillars: StartupPillars;
  currentMetrics: StartupMetrics;
}): { pillars: StartupPillars; metrics: StartupMetrics } {
  const p: StartupPillars = { ...params.currentPillars };
  const m: StartupMetrics = { ...params.currentMetrics };

  // Product: 源自技术/学业积累 + 校园工具迭代
  if (p.product === 'RED' && (params.career >= 48 || params.academic >= 56 || params.sideHustleCount >= 1)) {
    p.product = 'YELLOW';
  }
  if (p.product === 'YELLOW' && params.career >= 72 && (params.academic >= 62 || params.sideHustleCount >= 2)) {
    p.product = 'GREEN';
  }

  // Team: 源自人脉与协作履历
  if (p.team === 'RED' && (params.network >= 42 || params.career >= 52)) {
    p.team = 'YELLOW';
  }
  if (p.team === 'YELLOW' && params.network >= 66 && params.career >= 64) {
    p.team = 'GREEN';
  }

  // Capital: 严守真实资金储备与副业现金流（任何角色无法替代）
  if (p.capital === 'RED' && (params.wealth >= 36 || (params.sideIncomeActive && params.wealth >= 28))) {
    p.capital = 'YELLOW';
  }
  if (p.capital === 'YELLOW' && params.wealth >= 60 && params.sideIncomeActive) {
    p.capital = 'GREEN';
  }

  // Market: 源自真实用户/副业订单/魅力传播
  if (p.market === 'RED' && (params.sideIncomeActive || params.charm >= 50 || params.network >= 50)) {
    p.market = 'YELLOW';
  }
  if (p.market === 'YELLOW' && params.sideIncomeActive && (params.charm >= 62 || params.network >= 64)) {
    p.market = 'GREEN';
  }

  // 同步真实经营指标（仅根据真实副业/用户验证推演：无副业回款且仅全黄支柱时绝不自动盈利）
  const baseRevenue =
    (params.sideIncomeActive ? 12 : 2) +
    params.sideHustleCount * 5 +
    (p.market === 'GREEN' ? 14 : p.market === 'YELLOW' ? 5 : 0) +
    (p.product === 'GREEN' ? 10 : p.product === 'YELLOW' ? 3 : 0);
  const baseBurn = 12 + (p.team === 'GREEN' ? 6 : 4) + (p.product === 'RED' ? 8 : 0);
  const baseUsers =
    (p.market === 'GREEN' ? 620 : p.market === 'YELLOW' ? (params.sideIncomeActive ? 140 : 65) : 20) +
    params.sideHustleCount * 110;
  const baseCash = Math.max(0, params.wealth - (p.capital === 'RED' ? 28 : 8));

  m.monthlyRevenue = Math.max(m.monthlyRevenue, baseRevenue);
  m.monthlyBurn = Math.max(m.monthlyBurn, baseBurn);
  m.cashReserve = Math.max(m.cashReserve, baseCash);
  m.validatedUsers = Math.max(m.validatedUsers, baseUsers);
  m.launched = m.launched || p.product !== 'RED';

  return { pillars: p, metrics: m };
}

/**
 * 创业四支柱全组合（81 种）+ 真实经营/融资双层校验判定引擎：
 * - 不传 metrics 时：严格按规格书 §6 优先级对 3^4=81 种支柱准备组合输出基准结果；
 * - 传入真实 metrics 时（实际游戏结算）：将「准备度」「真实经营现金流/用户验证」与「融资签约结果」解耦判定：
 *   1. 四支柱全 YELLOW 若未实际跑通正向现金流或未达有效用户门槛，不会误判为持续盈利；
 *   2. 四支柱全 GREEN 若未实际完成融资签约（investorTermSheetSigned=false），判为自负盈亏持续盈利（PROFITABLE_MICRO）而非凭空获得投资！
 */
export function evaluateStartupOutcome(
  pillars: StartupPillars,
  metrics?: StartupMetrics,
): StartupOutcome {
  const { product, team, capital, market } = pillars;

  // 优先级 1：真实资金链断裂（唯一触发 NO.22 的创业破产态）
  if (capital === 'RED' || (metrics && metrics.cashReserve <= 0 && metrics.monthlyRevenue < metrics.monthlyBurn)) {
    return 'BANKRUPT';
  }
  // 优先级 2：产品红灯 → 延期上线（未破产）
  if (product === 'RED' || (metrics && !metrics.launched)) {
    return 'DELAYED_LAUNCH';
  }
  // 优先级 3：市场红灯 → 战略转型做外包/定制服务
  if (market === 'RED') {
    return 'PIVOT_SERVICES';
  }
  // 优先级 4：团队红灯 → 收缩为小工作室求生
  if (team === 'RED') {
    return 'DOWNSIZED_STUDIO';
  }

  // 至此四支柱均无 RED
  const greenCount = [product, team, capital, market].filter((x) => x === 'GREEN').length;

  // 优先级 6 显式边界：仅有钱有团队（team=GREEN, capital=GREEN）但产品与市场均未跑通（双 YELLOW）
  if (greenCount === 2 && product === 'YELLOW' && market === 'YELLOW') {
    return 'DELAYED_LAUNCH';
  }

  // 优先级 5：达到天使轮准入支柱（>=3 GREEN 或 product+market 双 GREEN）
  const angelPillarReady = greenCount >= 3 || (greenCount === 2 && product === 'GREEN' && market === 'GREEN');
  if (angelPillarReady) {
    if (!metrics) {
      return 'ANGEL_FUNDED';
    }
    // 有真实经营/融资数据时：必须实际签约融资才判 ANGEL_FUNDED，否则按真实盈利能力落位
    if (metrics.investorTermSheetSigned && metrics.validatedUsers >= 150) {
      return 'ANGEL_FUNDED';
    }
    if (metrics.monthlyRevenue >= metrics.monthlyBurn && metrics.validatedUsers >= 100) {
      return 'PROFITABLE_MICRO';
    }
    return 'DELAYED_LAUNCH';
  }

  // 优先级 7：其余无 RED 组合（如全 YELLOW、单 GREEN 等）
  if (!metrics) {
    return 'PROFITABLE_MICRO';
  }
  // 实际游戏内必须靠真实收入覆盖成本 + 真实市场验证才算持续盈利
  if (metrics.monthlyRevenue >= metrics.monthlyBurn && metrics.validatedUsers >= 100) {
    return 'PROFITABLE_MICRO';
  }
  if (metrics.validatedUsers < 100) {
    return 'PIVOT_SERVICES';
  }
  return 'DELAYED_LAUNCH';
}

export const STARTUP_OUTCOME_META: Record<
  StartupOutcome,
  { label: string; tone: 'emerald' | 'sky' | 'amber' | 'rose'; summary: string }
> = {
  NONE: { label: '未开启创业', tone: 'sky', summary: '本局未选择创业赛道。' },
  ANGEL_FUNDED: {
    label: '获得机构天使轮融资',
    tone: 'emerald',
    summary: '产品与市场均经受住尽调考验，与投资机构正式签下天使轮协议。',
  },
  PROFITABLE_MICRO: {
    label: '持续盈利小微创业',
    tone: 'emerald',
    summary: '未依赖外部烧钱融资，靠真实客户复购与正向现金流稳步盈利。',
  },
  PIVOT_SERVICES: {
    label: '战略转型定制服务',
    tone: 'sky',
    summary: '原产品市场验证不及预期，果断切入 B 端定制/技术服务保住现金流。',
  },
  DOWNSIZED_STUDIO: {
    label: '收缩规模小工作室',
    tone: 'amber',
    summary: '团队磨合出现短板，主动缩编聚焦核心交付，轻装维持运转。',
  },
  DELAYED_LAUNCH: {
    label: '延期上线继续打磨',
    tone: 'amber',
    summary: '研发或合规验证尚未完全闭环，暂缓正式发布，未发生资金链断裂。',
  },
  BANKRUPT: {
    label: '资金链断裂体面止损',
    tone: 'rose',
    summary: '现金流见底无法覆盖支出，你结清了兼职学弟的工资并亲手关停服务器。',
  },
};
