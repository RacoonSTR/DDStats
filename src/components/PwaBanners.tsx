import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaBanners() {
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (!needRefresh && !offline) return null;

  return (
    <div className="pwa-banners">
      {needRefresh && (
        <div className="pwa-banner card">
          <span>Доступна новая версия</span>
          <button type="button" onClick={() => updateServiceWorker(true)}>Обновить</button>
          <button type="button" onClick={() => setNeedRefresh(false)}>Позже</button>
        </div>
      )}
      {offline && (
        <div className="pwa-banner card">
          <span>Офлайн — данные сохраняются локально</span>
        </div>
      )}
    </div>
  );
}
