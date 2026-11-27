/* Talisha PWA helper: registers the service worker, offers install + update, shows offline status,
   and handles ?tab=... shortcuts and shared text (?q=...). Add to BOTH pages: <script src="/scripts/pwa.js" defer></script> */
(function () {
  const css = 'position:fixed;left:50%;transform:translateX(-50%);z-index:99999;display:flex;gap:10px;align-items:center;padding:10px 14px;border-radius:999px;background:#000;color:#eceef2;border:1px solid rgba(255,255,255,.16);box-shadow:0 22px 50px -10px rgba(0,0,0,.85);font:500 13px/1.3 Inter,system-ui,sans-serif;max-width:calc(100vw - 24px)';
  const btn = 'border:0;border-radius:999px;padding:6px 12px;font:600 12px Inter,system-ui,sans-serif;background:linear-gradient(180deg,#fafbfd,#cfd3dc);color:#0c0d10;cursor:pointer';
  function bar(id, html, bottom) {
    let el = document.getElementById(id); if (el) el.remove();
    el = document.createElement('div'); el.id = id; el.setAttribute('role', 'status'); el.style.cssText = css + ';bottom:' + (bottom || 'max(16px,env(safe-area-inset-bottom))'); el.innerHTML = html; document.body.appendChild(el); return el;
  }

  /* service worker + updates */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        const ready = w => w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) {
            const b = bar('pwaUpdate', '<span>A new version is ready</span><button style="' + btn + '">Update</button>');
            b.querySelector('button').onclick = () => w.postMessage('SKIP_WAITING');
          }
        });
        if (reg.waiting && navigator.serviceWorker.controller) { const b = bar("pwaUpdate", "<span>A new version is ready</span><button style=\"" + btn + "\">Update</button>"); b.querySelector("button").onclick = () => reg.waiting.postMessage("SKIP_WAITING"); }
        reg.addEventListener('updatefound', () => reg.installing && ready(reg.installing));
        let reloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
        setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
      } catch (e) { console.warn('SW registration failed', e); }
    });
  }

  /* install prompt */
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    if (matchMedia('(display-mode: standalone)').matches || localStorage.getItem('pwa_dismissed') === '1') return;
    const b = bar('pwaInstall', '<span>Install Talisha on this device</span><button style="' + btn + '">Install</button><button data-x style="background:none;border:0;color:#a3a8b5;cursor:pointer;font-size:16px">&times;</button>', 'calc(max(16px,env(safe-area-inset-bottom)) + 56px)');
    b.querySelector('button').onclick = async () => { b.remove(); deferred.prompt(); await deferred.userChoice; deferred = null; };
    b.querySelector('[data-x]').onclick = () => { b.remove(); try { localStorage.setItem('pwa_dismissed', '1'); } catch (x) {} };
  });
  window.addEventListener('appinstalled', () => { const b = document.getElementById('pwaInstall'); if (b) b.remove(); });
  window.TalishaPWA = { install: async () => { if (!deferred) return false; deferred.prompt(); await deferred.userChoice; deferred = null; return true; }, canInstall: () => !!deferred };

  /* offline / back online */
  function net() {
    if (!navigator.onLine) bar('pwaNet', '<span style="width:8px;height:8px;border-radius:50%;background:#ff8a8a"></span><span>You are offline. Saved pages still work.</span>', 'max(16px,env(safe-area-inset-bottom))');
    else { const b = document.getElementById('pwaNet'); if (b) { b.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#9be6b4"></span><span>Back online</span>'; setTimeout(() => b.remove(), 2200); } }
  }
  window.addEventListener('offline', net); window.addEventListener('online', net);
  document.addEventListener('DOMContentLoaded', () => { if (!navigator.onLine) net(); });

  /* shortcuts (?tab=) and share target (?q=) */
  document.addEventListener('DOMContentLoaded', () => {
    const p = new URLSearchParams(location.search), tab = p.get('tab'), q = p.get('q') || p.get('text') || p.get('title');
    if (!tab && !q) return;
    let tries = 0;
    const t = setInterval(() => {
      const target = tab || 'search', btnEl = document.querySelector('[data-tab="' + target + '"]');
      if (btnEl) {
        clearInterval(t); btnEl.click();
        if (q) { const i = document.getElementById('searchInput'); if (i) { i.value = q.trim(); i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } }
        history.replaceState(null, '', location.pathname + location.hash);
      } else if (++tries > 30) clearInterval(t);
    }, 300);
  });
})();
