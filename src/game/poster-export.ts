import PlatformRuntime, { downloadAssetToDevice } from '@/platform/runtime';

export interface PosterSaveResult {
  ok: boolean;
  message: string;
  cancelled?: boolean;
  needSetting?: boolean;
}

/**
 * 全屏大图浏览（支持左右切换已解锁典藏海报与一键下载原图）
 */
export function previewCollectorPoster(currentUrl: string, galleryUrls?: string[]): void {
  const validUrls = (galleryUrls && galleryUrls.length > 0 ? galleryUrls : [currentUrl]).filter(
    (u) => typeof u === 'string' && u.length > 0,
  );
  if (validUrls.length === 0) return;
  const current = validUrls.includes(currentUrl) ? currentUrl : validUrls[0];
  PlatformRuntime.previewImage({
    current,
    urls: validUrls,
  });
}

/**
 * 将高清典藏海报直接保存至本地设备（Web 触发浏览器下载 / Windows 桌面保存 / Android 浏览器下载）
 */
export async function saveCollectorPosterToAlbum(posterUrl: string): Promise<PosterSaveResult> {
  if (!posterUrl) {
    return { ok: false, message: '海报地址为空，请稍后重试' };
  }
  const cleanName = posterUrl.split('/').pop() || 'huaqing_collector_poster.webp';
  const ok = await downloadAssetToDevice(posterUrl, cleanName);
  if (ok) {
    return { ok: true, message: '已开始保存高清典藏海报' };
  }
  return { ok: false, message: '请点开全屏海报后右键或长按保存' };
}
