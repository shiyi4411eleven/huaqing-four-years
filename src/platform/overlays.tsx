import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  closeImagePreview,
  downloadAssetToDevice,
  PlatformRuntime,
  subscribeLightbox,
  subscribeToast,
  type LightboxEvent,
  type ToastEvent,
} from './runtime';

export function PlatformOverlays() {
  const [toast, setToast] = useState<ToastEvent | null>(null);
  const [lightbox, setLightbox] = useState<LightboxEvent | null>(null);
  const [idx, setIdx] = useState<number>(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubToast = subscribeToast((ev) => {
      setToast(ev);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setToast(null), ev.duration);
    });
    const unsubLightbox = subscribeLightbox((ev) => {
      setLightbox(ev);
      if (ev) {
        const found = ev.urls.indexOf(ev.current);
        setIdx(found >= 0 ? found : 0);
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsubToast();
      unsubLightbox();
    };
  }, []);

  const curUrl = lightbox?.urls[idx] ?? '';

  return (
    <>
      {toast && (
        <div
          className="fixed left-1/2 top-16 z-[120] -translate-x-1/2 rounded-full border border-amber-300/35 bg-slate-950/92 px-4 py-2 text-xs font-medium text-amber-50 shadow-2xl backdrop-blur-md transition-opacity"
          role="status"
        >
          {toast.title}
        </div>
      )}

      {lightbox && curUrl && (
        <div
          className="fixed inset-0 z-[130] flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-md"
          onClick={() => closeImagePreview()}
        >
          <div
            className="flex w-full max-w-[460px] items-center justify-between pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs text-slate-300">
              {lightbox.urls.length > 1 ? `${idx + 1} / ${lightbox.urls.length}` : '高清典藏原图'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/30"
                onClick={async () => {
                  const ok = await downloadAssetToDevice(
                    curUrl,
                    curUrl.split('/').pop() || 'huaqing_poster.webp',
                  );
                  PlatformRuntime.showToast({
                    title: ok ? '已保存高清海报到本地' : '请右键或长按图片保存',
                    icon: ok ? 'success' : 'none',
                  });
                }}
              >
                <Download size={14} />
                <span>保存原图</span>
              </button>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                onClick={() => closeImagePreview()}
                aria-label="关闭预览"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div
            className="relative flex max-h-[82vh] w-full max-w-[460px] flex-1 items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={curUrl}
              alt="典藏海报预览"
              className="max-h-[80vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            {lightbox.urls.length > 1 && (
              <>
                <button
                  type="button"
                  className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  onClick={() => setIdx((i) => (i - 1 + lightbox.urls.length) % lightbox.urls.length)}
                  aria-label="上一张"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  onClick={() => setIdx((i) => (i + 1) % lightbox.urls.length)}
                  aria-label="下一张"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
