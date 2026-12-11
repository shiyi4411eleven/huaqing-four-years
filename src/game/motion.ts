import Taro from '@/platform/runtime';

/**
 * 三档自适应电影动效体系：
 * - full（标准电影）：完整立绘呼吸、光晕流光、平滑溶图与全量天气微粒
 * - lite（轻量流畅）：保留立绘呼吸、柔和溶图与核心天气粒子，减半同屏合成层数，老旧/入门手机也能稳帧省电
 * - static（省电静态）：仅用户手动切换，关闭持续粒子/呼吸/逐字动效
 */
export type MotionMode = 'full' | 'lite' | 'static';

const MOTION_MODE_KEY = 'hq_uni_sim_motion_mode_v3';
const LEGACY_REDUCED_KEY = 'hq_uni_sim_reduced_motion_v2';

function detectDefaultMotionMode(): MotionMode {
  try {
    const info = Taro.getSystemInfoSync?.() as
      | { benchmarkLevel?: number; deviceMemory?: number }
      | undefined;
    const bm = typeof info?.benchmarkLevel === 'number' ? info.benchmarkLevel : -1;
    const mem = typeof info?.deviceMemory === 'number' ? info.deviceMemory : -1;
    // 仅对明确极低算力/极小内存机型默认开启「轻量流畅」（依然保留完整活态动态，绝不关成静态死图）
    if ((bm > 0 && bm < 16) || (mem > 0 && mem <= 2)) {
      return 'lite';
    }
  } catch {
    // ignore
  }
  return 'full';
}

export function loadMotionMode(): MotionMode {
  try {
    const raw = Taro.getStorageSync(MOTION_MODE_KEY);
    if (raw === 'full' || raw === 'lite' || raw === 'static') {
      return raw;
    }
    const legacy = Taro.getStorageSync(LEGACY_REDUCED_KEY);
    if (legacy === '1') return 'static';
  } catch {
    // ignore
  }
  return detectDefaultMotionMode();
}

export function saveMotionMode(mode: MotionMode): void {
  try {
    Taro.setStorage({ key: MOTION_MODE_KEY, data: mode }).catch(() => {
      try {
        Taro.setStorageSync(MOTION_MODE_KEY, mode);
      } catch {
        // ignore
      }
    });
  } catch {
    // ignore
  }
}

export function nextMotionMode(cur: MotionMode): MotionMode {
  if (cur === 'full') return 'lite';
  if (cur === 'lite') return 'static';
  return 'full';
}

export function getMotionModeMeta(mode: MotionMode): {
  badge: string;
  desc: string;
  tone: 'amber' | 'sky' | 'emerald';
} {
  if (mode === 'lite') {
    return {
      badge: '轻量流畅',
      desc: '保留缓推镜头、呼吸立绘与精简流光粒子，低功耗高帧率',
      tone: 'sky',
    };
  }
  if (mode === 'static') {
    return {
      badge: '省电静态',
      desc: '已关闭镜头缓推、呼吸、飘叶与逐字动效，极致省电',
      tone: 'emerald',
    };
  }
  return {
    badge: '完整电影',
    desc: '电影级镜头缓推、呼吸立绘、斜照光柱与四季微粒全开',
    tone: 'amber',
  };
}
