import React from 'react';
import ReactDOM from 'react-dom/client';
import './app.css';
import UniversitySimulatorPage from './pages/index/index';
import { PlatformOverlays } from './platform/overlays';

// 注册轻量 PWA Service Worker（仅在常规网页 HTTPS / localhost 生效，Electron 与 Android Capacitor 自动跳过）
const isNativeShell =
  typeof window !== 'undefined' &&
  ('Capacitor' in window || 'huaqingDesktop' in window || /Electron/i.test(navigator.userAgent));

if (
  typeof window !== 'undefined' &&
  !isNativeShell &&
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // ignore SW registration failure in restricted environments
    });
  });
}

function DesktopCinemaShell() {
  return (
    <div className="hq-desktop-backdrop">
      <main className="hq-stage-frame">
        <UniversitySimulatorPage />
      </main>
      <PlatformOverlays />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DesktopCinemaShell />
  </React.StrictMode>,
);
