import './ui/style.css';
import { App } from './ui/app';

const app = new App(document.getElementById('game') as HTMLCanvasElement, document.getElementById('ui')!);
app.menu();
if (import.meta.env.DEV) (window as unknown as { app: App }).app = app;
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js');
    // uložit i soubory načtené dřív, než service worker převzal stránku
    void navigator.serviceWorker.ready.then(async () => {
      const cache = await caches.open('zlata-zelva');
      const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin));
      await cache.addAll([...new Set([location.href, ...urls])]);
    });
  });
}
