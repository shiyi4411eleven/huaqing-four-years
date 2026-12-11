import Taro from '@/platform/runtime';

const MAX_CACHE_SIZE = 96;
const preloadedUrlSet = new Set<string>();
const inflightUrlSet = new Set<string>();

export function markStageImageLoaded(url?: string | null): void {
  if (!url) return;
  if (preloadedUrlSet.size >= MAX_CACHE_SIZE) {
    const oldest = preloadedUrlSet.values().next().value;
    if (oldest) preloadedUrlSet.delete(oldest);
  }
  preloadedUrlSet.add(url);
}

export function isStageImageLoaded(url?: string | null): boolean {
  return Boolean(url && preloadedUrlSet.has(url));
}

/**
 * 轻量前瞻预载（普通预载并发上限 2，高优先级切景直通，有界缓存 96）：
 * - 普通预载静默预热下一句即将切入的背景或 CG；
 * - urgent=true 时绕过普通并发上限，确保快速连点场景切换不排队阻塞。
 */
export function prefetchStageImage(url?: string | null, urgent = false): void {
  if (!url || preloadedUrlSet.has(url) || inflightUrlSet.has(url)) return;
  if (!urgent && inflightUrlSet.size >= 2) return;

  const runtime = Taro as unknown as {
    getImageInfo?: (opts: {
      src: string;
      success?: () => void;
      fail?: () => void;
      complete?: () => void;
    }) => unknown;
  };
  if (typeof runtime.getImageInfo !== 'function') return;

  inflightUrlSet.add(url);
  try {
    runtime.getImageInfo({
      src: url,
      success: () => {
        markStageImageLoaded(url);
      },
      complete: () => {
        inflightUrlSet.delete(url);
      },
    });
  } catch {
    inflightUrlSet.delete(url);
  }
}
