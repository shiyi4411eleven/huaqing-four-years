import { useEffect, useRef } from 'react';

export interface ToastEvent {
  id: number;
  title: string;
  icon?: 'success' | 'error' | 'none' | 'loading';
  duration: number;
}

export interface LightboxEvent {
  current: string;
  urls: string[];
}

type ToastListener = (ev: ToastEvent) => void;
type LightboxListener = (ev: LightboxEvent | null) => void;

const toastListeners = new Set<ToastListener>();
const lightboxListeners = new Set<LightboxListener>();
let toastSeq = 0;

export function subscribeToast(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

export function subscribeLightbox(fn: LightboxListener): () => void {
  lightboxListeners.add(fn);
  return () => lightboxListeners.delete(fn);
}

export function closeImagePreview(): void {
  for (const fn of lightboxListeners) fn(null);
}

// Node 测试环境下优雅降级为内存存储，浏览器 / Electron / Android 走 localStorage
const memStorage = new Map<string, string>();

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function rawGet(key: string): string | null {
  if (hasLocalStorage()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memStorage.get(key) ?? null;
    }
  }
  return memStorage.get(key) ?? null;
}

function rawSet(key: string, value: string): void {
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      // fallback to memory
    }
  }
  memStorage.set(key, value);
}

function rawRemove(key: string): void {
  if (hasLocalStorage()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  memStorage.delete(key);
}

export interface PlatformAudioContext {
  src: string;
  autoplay: boolean;
  loop: boolean;
  volume: number;
  obeyMuteSwitch: boolean;
  paused: boolean;
  play(): void;
  pause(): void;
  stop(): void;
  seek(position: number): void;
  destroy(): void;
  onCanplay(cb: () => void): void;
  onPlay(cb: () => void): void;
  onPause(cb: () => void): void;
  onEnded(cb: () => void): void;
  onStop(cb: () => void): void;
  onError(cb: (err: unknown) => void): void;
  offPlay(): void;
  offCanplay(): void;
  offPause(): void;
  offEnded(): void;
  offStop(): void;
  offError(): void;
}

class WebAudioAdapter implements PlatformAudioContext {
  private el: HTMLAudioElement | null = null;
  private _src = '';
  private _autoplay = false;
  private _loop = false;
  private _volume = 0.52;
  obeyMuteSwitch = false;
  private listeners: {
    canplay?: () => void;
    play?: () => void;
    pause?: () => void;
    ended?: () => void;
    stop?: () => void;
    error?: (e: unknown) => void;
  } = {};

  constructor() {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      this.el = new Audio();
      this.el.preload = 'auto';
      this.el.addEventListener('canplay', () => this.listeners.canplay?.());
      this.el.addEventListener('play', () => this.listeners.play?.());
      this.el.addEventListener('pause', () => this.listeners.pause?.());
      this.el.addEventListener('ended', () => this.listeners.ended?.());
      this.el.addEventListener('error', (e) => this.listeners.error?.(e));
    }
  }

  get src(): string {
    return this._src;
  }
  set src(val: string) {
    this._src = val;
    if (this.el) {
      this.el.src = val;
      try {
        this.el.load();
      } catch {
        // ignore
      }
    }
  }

  get autoplay(): boolean {
    return this._autoplay;
  }
  set autoplay(val: boolean) {
    this._autoplay = val;
    if (this.el) this.el.autoplay = val;
  }

  get loop(): boolean {
    return this._loop;
  }
  set loop(val: boolean) {
    this._loop = val;
    if (this.el) this.el.loop = val;
  }

  get volume(): number {
    return this._volume;
  }
  set volume(val: number) {
    this._volume = Math.max(0, Math.min(1, val));
    if (this.el) this.el.volume = this._volume;
  }

  get paused(): boolean {
    return this.el ? this.el.paused : true;
  }

  play(): void {
    if (!this.el) return;
    const p = this.el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // 浏览器自动播放策略拦截时不报错，待用户轻触后由 wakeBgm 恢复
      });
    }
  }

  pause(): void {
    try {
      this.el?.pause();
    } catch {
      // ignore
    }
  }

  stop(): void {
    if (!this.el) return;
    try {
      this.el.pause();
      this.el.currentTime = 0;
      this.listeners.stop?.();
    } catch {
      // ignore
    }
  }

  seek(position: number): void {
    if (!this.el) return;
    try {
      this.el.currentTime = Math.max(0, position);
    } catch {
      // ignore
    }
  }

  destroy(): void {
    this.listeners = {};
    if (this.el) {
      try {
        this.el.pause();
        this.el.removeAttribute('src');
        this.el.load();
      } catch {
        // ignore
      }
      this.el = null;
    }
  }

  onCanplay(cb: () => void): void {
    this.listeners.canplay = cb;
  }
  onPlay(cb: () => void): void {
    this.listeners.play = cb;
  }
  onPause(cb: () => void): void {
    this.listeners.pause = cb;
  }
  onEnded(cb: () => void): void {
    this.listeners.ended = cb;
  }
  onStop(cb: () => void): void {
    this.listeners.stop = cb;
  }
  onError(cb: (err: unknown) => void): void {
    this.listeners.error = cb;
  }
  offPlay(): void {
    this.listeners.play = undefined;
  }
  offCanplay(): void {
    this.listeners.canplay = undefined;
  }
  offPause(): void {
    this.listeners.pause = undefined;
  }
  offEnded(): void {
    this.listeners.ended = undefined;
  }
  offStop(): void {
    this.listeners.stop = undefined;
  }
  offError(): void {
    this.listeners.error = undefined;
  }
}

export async function downloadAssetToDevice(url: string, filename = 'huaqing_poster.webp'): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const blob = await resp.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
    return true;
  } catch {
    return false;
  }
}

export const PlatformRuntime = {
  getStorageSync<T = unknown>(key: string): T | '' {
    const raw = rawGet(key);
    if (raw === null) return '';
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  },

  setStorageSync(key: string, data: unknown): void {
    const serialized = typeof data === 'string' ? data : JSON.stringify(data);
    rawSet(key, serialized);
  },

  async setStorage(opts: { key: string; data: unknown }): Promise<void> {
    PlatformRuntime.setStorageSync(opts.key, opts.data);
  },

  removeStorageSync(key: string): void {
    rawRemove(key);
  },

  createInnerAudioContext(): PlatformAudioContext {
    return new WebAudioAdapter();
  },

  async showToast(opts: {
    title: string;
    icon?: 'success' | 'error' | 'none' | 'loading';
    duration?: number;
  }): Promise<void> {
    const ev: ToastEvent = {
      id: ++toastSeq,
      title: opts.title,
      icon: opts.icon ?? 'none',
      duration: opts.duration ?? 2000,
    };
    for (const fn of toastListeners) fn(ev);
  },

  async showLoading(opts: { title?: string; mask?: boolean }): Promise<void> {
    if (opts?.title) {
      await PlatformRuntime.showToast({ title: opts.title, icon: 'loading', duration: 1500 });
    }
  },

  hideLoading(): void {
    // toast auto-dismisses cleanly
  },

  async showModal(opts: {
    title?: string;
    content?: string;
    confirmText?: string;
    cancelText?: string;
    showCancel?: boolean;
    success?: (res: { confirm: boolean; cancel: boolean }) => void;
  }): Promise<{ confirm: boolean; cancel: boolean }> {
    const ok =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(`${opts.title ? `${opts.title}\n` : ''}${opts.content ?? ''}`)
        : true;
    const res = { confirm: ok, cancel: !ok };
    opts.success?.(res);
    return res;
  },

  async openSetting(): Promise<void> {
    await PlatformRuntime.showToast({ title: '请在浏览器或系统设置中允许文件下载', icon: 'none' });
  },

  async setClipboardData(opts: { data: string }): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(opts.data);
      return;
    }
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = opts.data;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
  },

  vibrateShort(_opts?: { type?: string }): void {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(14);
      }
    } catch {
      // ignore
    }
  },

  getSystemInfoSync(): {
    windowWidth: number;
    windowHeight: number;
    statusBarHeight: number;
    deviceMemory?: number;
    benchmarkLevel?: number;
  } {
    if (typeof window === 'undefined') {
      return { windowWidth: 390, windowHeight: 844, statusBarHeight: 0 };
    }
    const nav = navigator as Navigator & { deviceMemory?: number };
    return {
      windowWidth: Math.min(window.innerWidth, 460),
      windowHeight: window.innerHeight,
      statusBarHeight: 0,
      deviceMemory: nav.deviceMemory,
      benchmarkLevel: 30,
    };
  },

  getWindowInfo() {
    return PlatformRuntime.getSystemInfoSync();
  },

  getImageInfo(opts: {
    src: string;
    success?: () => void;
    fail?: (err: unknown) => void;
    complete?: () => void;
  }): void {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      opts.complete?.();
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      opts.success?.();
      opts.complete?.();
    };
    img.onerror = (err) => {
      opts.fail?.(err);
      opts.complete?.();
    };
    img.src = opts.src;
  },

  previewImage(opts: {
    current?: string;
    urls: string[];
    success?: (res: unknown) => void;
    fail?: (err: unknown) => void;
  }): void {
    const valid = (opts.urls || []).filter(Boolean);
    if (valid.length === 0) {
      opts.fail?.(new Error('empty urls'));
      return;
    }
    const current = opts.current && valid.includes(opts.current) ? opts.current : valid[0];
    for (const fn of lightboxListeners) fn({ current, urls: valid });
    opts.success?.({ ok: true });
  },

  async saveImageToPhotosAlbum(opts: {
    filePath: string;
    success?: () => void;
    fail?: (err: unknown) => void;
  }): Promise<void> {
    const cleanName = opts.filePath.split('/').pop() || 'huaqing_collector_poster.webp';
    const ok = await downloadAssetToDevice(opts.filePath, cleanName);
    if (ok) opts.success?.();
    else opts.fail?.(new Error('download failed'));
  },
};

export function useDidShow(cb: () => void): void {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        cbRef.current();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVis);
      return () => document.removeEventListener('visibilitychange', onVis);
    }
    return undefined;
  }, []);
}

export function useDidHide(cb: () => void): void {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        cbRef.current();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVis);
      return () => document.removeEventListener('visibilitychange', onVis);
    }
    return undefined;
  }, []);
}

export function useReady(cb: () => void): void {
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    cbRef.current();
  }, []);
}

export default PlatformRuntime;
