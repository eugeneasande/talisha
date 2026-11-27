/* Talisha login — password · passkey · ASAX ACCOUNT */
document.addEventListener('DOMContentLoaded', () => {
  const CONFIG = {
    BACKEND_URL: 'https://script.google.com/macros/s/AKfycbzQoj2jQpQMVTsTR9FpvdfnxfaW438pUu2WwV7jSsVpIq7WJikTb8XmKWJfYxfHMPfN/exec',
    REDIRECT_PATH: '/receipt.html',
    SESSION_TOKEN_KEY: 'talisha_session_token',
    SESSION_EXPIRY_KEY: 'talisha_session_expiry',
    VAULT_KEY: 'talisha_vault',
    LAST_USER_KEY: 'talisha_last_user',
    PROVIDER_KEY: 'talisha_provider',
    AUTH_EMAIL_KEY: 'talisha_auth_email',
    REDIRECT_STASH: 'talisha_redirect_after'
  };
  const ASAX = { service: 'talisha', accounts: 'https://accounts.asax.co.ke' };

  const qs = new URLSearchParams(location.search);
  const safePath = p => (typeof p === 'string' && p.charAt(0) === '/' && p.charAt(1) !== '/' && p.indexOf('\\') === -1 && !/\s/.test(p)) ? p : null;   // same-site paths only
  const wanted = safePath(qs.get('redirect') || qs.get('next'));
  if (wanted) { CONFIG.REDIRECT_PATH = wanted; try { sessionStorage.setItem(CONFIG.REDIRECT_STASH, wanted); } catch (e) {} }
  else { try { const s = safePath(sessionStorage.getItem(CONFIG.REDIRECT_STASH)); if (s) CONFIG.REDIRECT_PATH = s; } catch (e) {} }

  const $ = id => document.getElementById(id);
  const terminal = $('terminal'), loginForm = $('loginForm'), bioView = $('bioView'), mainCard = $('mainCard');
  const usernameWrapper = $('usernameWrapper'), profileChip = $('profileChip'), usernameInput = $('usernameInput'), authBtnText = $('authBtnText');
  let vaultData = null, audioCtx;

  const hr = new Date().getHours();
  if (hr >= 7 && hr < 9) authBtnText.textContent = 'START SHIFT';
  else if (hr >= 21 && hr < 23) authBtnText.textContent = 'FINAL STRETCH';
  if (hr >= 17 || hr < 6) { $('ambientOrb1').style.background = '#ea580c'; $('ambientOrb2').style.background = '#581c87'; }

  const rawVault = localStorage.getItem(CONFIG.VAULT_KEY), lastUser = localStorage.getItem(CONFIG.LAST_USER_KEY);
  log((rawVault || lastUser) ? 'Resuming previous session...' : 'Talisha_Data_SECURE_BOOT...', 'info');
  setTimeout(() => {
    const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    const hol = (m === 6 && day === 1) ? 'Madaraka Day' : (m === 10 && day === 20) ? 'Mashujaa Day' : (m === 12 && day === 12) ? 'Jamhuri Day' : '';
    log(hol ? `Happy ${hol}!` : `Hope you're having a great ${new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(d)}!`, 'success');
  }, 300);

  /* ---------- session helpers ---------- */
  const saveSession = (t, ms) => { localStorage.setItem(CONFIG.SESSION_TOKEN_KEY, t); localStorage.setItem(CONFIG.SESSION_EXPIRY_KEY, String(Date.now() + ms)); };
  const getSessionToken = () => localStorage.getItem(CONFIG.SESSION_TOKEN_KEY);
  const isSessionExpired = () => { const e = localStorage.getItem(CONFIG.SESSION_EXPIRY_KEY); return !e || Date.now() > parseInt(e, 10); };
  const clearSession = () => { localStorage.removeItem(CONFIG.SESSION_TOKEN_KEY); localStorage.removeItem(CONFIG.SESSION_EXPIRY_KEY); };
  const vibrate = p => { if ('vibrate' in navigator) navigator.vibrate(p); };
  const goApp = (ms) => setTimeout(() => { try { sessionStorage.removeItem(CONFIG.REDIRECT_STASH); } catch (e) {} location.href = CONFIG.REDIRECT_PATH; }, ms);
  const shake = () => { mainCard.classList.add('shake'); setTimeout(() => mainCard.classList.remove('shake'), 400); };

  /* ---------- ASAX ACCOUNT progress overlay ---------- */
  const AX = (() => {
    let root, fill, pctEl, titleEl, subEl, listEl, backBtn, steps = [], idx = 0, pct = 0, cap = 0, timer = null, open = false;
    function build() {
      if (root) return;
      const st = document.createElement('style');
      st.textContent = `
.ax-ov{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:20px;background:rgba(2,6,23,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s .25s}
.ax-ov.on{opacity:1;visibility:visible;transition:opacity .25s}
.ax-panel{width:min(380px,100%);padding:26px 22px 20px;border-radius:24px;text-align:center;color:#f1f5f9;background:linear-gradient(180deg,rgba(30,41,59,.9),rgba(15,23,42,.95));border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 70px -20px rgba(0,0,0,.8);font-family:Inter,system-ui,sans-serif}
.ax-logo{position:relative;width:68px;height:68px;margin:0 auto 14px;border-radius:20px;display:grid;place-items:center;background:#0f172a;border:1px solid rgba(255,255,255,.12)}
.ax-logo img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.ax-logo::after{content:"";position:absolute;inset:-6px;border-radius:26px;border:2px solid transparent;border-top-color:#34d399;border-right-color:rgba(52,211,153,.35);animation:axspin 1s linear infinite}
.ax-ov.ok .ax-logo::after{animation:none;border-color:#34d399}
.ax-ov.bad .ax-logo::after{animation:none;border-color:#f87171}
@keyframes axspin{to{transform:rotate(360deg)}}
.ax-panel h2{margin:0 0 4px;font-size:17px;font-weight:700;letter-spacing:-.01em}
.ax-panel p{margin:0 0 16px;font-size:13px;color:#94a3b8;min-height:18px}
.ax-track{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden}
.ax-fill{height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,#10b981,#34d399);box-shadow:0 0 14px rgba(52,211,153,.55);transition:width .35s ease}
.ax-ov.bad .ax-fill{background:#f87171;box-shadow:0 0 14px rgba(248,113,113,.5)}
.ax-pct{display:flex;justify-content:flex-end;margin:6px 0 12px;font:600 12px 'JetBrains Mono',monospace;color:#34d399}
.ax-ov.bad .ax-pct{color:#f87171}
.ax-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;text-align:left}
.ax-steps li{display:flex;align-items:center;gap:10px;font-size:13px;color:#64748b;transition:color .25s}
.ax-steps li i{flex:none;width:18px;height:18px;border-radius:50%;border:2px solid #334155;display:grid;place-items:center;font-size:9px;font-style:normal;color:transparent;transition:all .25s}
.ax-steps li.act{color:#f1f5f9}.ax-steps li.act i{border-color:#34d399;border-top-color:transparent;animation:axspin .8s linear infinite}
.ax-steps li.done{color:#cbd5e1}.ax-steps li.done i{background:#34d399;border-color:#34d399;color:#04130d}
.ax-back{margin-top:16px;width:100%;padding:11px;border:0;border-radius:14px;font:600 13px Inter,system-ui,sans-serif;color:#0c0d10;background:linear-gradient(180deg,#fafbfd,#cfd3dc);cursor:pointer}
@media(prefers-reduced-motion:reduce){.ax-logo::after,.ax-steps li.act i{animation:none}}`;
      document.head.appendChild(st);
      root = document.createElement('div'); root.className = 'ax-ov'; root.setAttribute('role', 'status'); root.setAttribute('aria-live', 'polite');
      root.innerHTML = '<div class="ax-panel"><div class="ax-logo"><img src="https://accounts.asax.co.ke/asax-account.jpeg" alt="" onerror="this.remove()"></div>' +
        '<h2></h2><p></p><div class="ax-track"><div class="ax-fill"></div></div><div class="ax-pct">0%</div><ul class="ax-steps"></ul>' +
        '<button type="button" class="ax-back" hidden>Back to sign in</button></div>';
      document.body.appendChild(root);
      fill = root.querySelector('.ax-fill'); pctEl = root.querySelector('.ax-pct'); titleEl = root.querySelector('h2');
      subEl = root.querySelector('p'); listEl = root.querySelector('.ax-steps'); backBtn = root.querySelector('.ax-back');
      backBtn.addEventListener('click', hide);
    }
    function paint() {
      fill.style.width = pct + '%'; pctEl.textContent = Math.round(pct) + '%';
      [...listEl.children].forEach((li, i) => { li.className = i < idx ? 'done' : i === idx ? 'act' : ''; li.firstChild.textContent = i < idx ? '✓' : ''; });
    }
    function creep() {
      clearInterval(timer);
      timer = setInterval(() => { if (pct < cap) { pct += Math.max(.15, (cap - pct) * .05); paint(); } }, 120);   // keeps moving while we wait on the server
    }
    function show(title, sub, list) {
      build(); open = true; steps = list; idx = 0; pct = 2; cap = 100 / steps.length - 4;
      root.classList.remove('ok', 'bad'); backBtn.hidden = true;
      titleEl.textContent = title; subEl.textContent = sub || '';
      listEl.innerHTML = steps.map(t => '<li><i></i><span>' + t + '</span></li>').join('');
      paint(); root.classList.add('on'); creep();
    }
    function step(i, sub) {
      if (!open) return; idx = i; pct = Math.max(pct, i / steps.length * 100); cap = (i + 1) / steps.length * 100 - 4;
      if (sub) subEl.textContent = sub; paint(); creep();
    }
    function done(title, sub) {
      if (!open) return; clearInterval(timer); idx = steps.length; pct = 100; root.classList.add('ok');
      titleEl.textContent = title; subEl.textContent = sub || ''; paint();
    }
    function error(msg) {
      if (!open) return; clearInterval(timer); root.classList.add('bad');
      titleEl.textContent = 'Could not sign in'; subEl.textContent = msg; backBtn.hidden = false; paint();
    }
    function hide() { clearInterval(timer); open = false; if (root) root.classList.remove('on', 'ok', 'bad'); }
    return { show, step, done, error, hide, visible: () => open };
  })();
  const AX_RETURN_STEPS = ['Ticket received', 'Checking network', 'Verifying with ASAX CLOUD', 'Signing you in'];

  /* ---------- ASAX ACCOUNT ticket coming back in the URL hash? (handled BEFORE the auto-redirect) ---------- */
  const tk = /asax_ticket=([a-f0-9]+)/i.exec(location.hash), asaxTicket = tk ? tk[1] : null;
  if (tk) { history.replaceState(null, '', location.pathname + location.search); AX.show('Signing in with ASAX ACCOUNT', 'Ticket received. Connecting...', AX_RETURN_STEPS); AX.step(0); }

  const existing = getSessionToken();
  if (existing && !isSessionExpired() && !asaxTicket) { log('Active session found. Redirecting...', 'success'); goApp(500); return; }
  if (existing && !asaxTicket) { clearSession(); log('Previous session expired.', 'info'); }

  if (rawVault) {
    try { vaultData = JSON.parse(rawVault); setupPersonalizedView(vaultData.u, 'bio'); log('Passkey Vault Found.', 'success'); }
    catch (e) { localStorage.removeItem(CONFIG.VAULT_KEY); }
  } else if (lastUser) setupPersonalizedView(lastUser, 'chip');
  else $('switchToPassBtn').classList.add('hidden');
  wireUi();
  try { fetch(CONFIG.BACKEND_URL, { mode: 'no-cors', cache: 'no-store' }).catch(() => {}); } catch (e) {}   // wake the backend early so sign-in feels faster

  /* ---------- sound ---------- */
  function playSound(type) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.connect(g); g.connect(audioCtx.destination);
      if (type === 'click') { o.frequency.setValueAtTime(800, t); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.01, t + .05); o.start(); o.stop(t + .05); }
      else if (type === 'success') { o.frequency.setValueAtTime(600, t); o.frequency.setValueAtTime(1000, t + .1); g.gain.setValueAtTime(.05, t); g.gain.linearRampToValueAtTime(0, t + .3); o.start(); o.stop(t + .3); }
      else { o.type = 'square'; o.frequency.setValueAtTime(150, t); g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.01, t + .2); o.start(); o.stop(t + .2); }
    } catch (e) {}
  }

  function setupPersonalizedView(u, type) {
    const ini = u.substring(0, 2).toUpperCase();
    if (type === 'bio') { $('bioUsernameDisplay').textContent = u; $('bioInitials').textContent = ini; toggleView('bio'); }
    else { usernameInput.value = u; $('chipUsername').textContent = u; $('chipInitials').textContent = ini; usernameWrapper.classList.add('hidden'); profileChip.classList.remove('hidden'); }
  }
  function toggleView(v) {
    if (v === 'bio') { loginForm.classList.add('hidden'); bioView.classList.remove('hidden'); bioView.classList.add('flex'); }
    else { bioView.classList.add('hidden'); bioView.classList.remove('flex'); loginForm.classList.remove('hidden'); }
  }

  /* ---------- passkeys (local) ---------- */
  const WebAuthn = {
    async register(username) {
      if (!window.PublicKeyCredential) return null;
      const ch = crypto.getRandomValues(new Uint8Array(32)), id = crypto.getRandomValues(new Uint8Array(16));
      try {
        const c = await navigator.credentials.create({ publicKey: { challenge: ch, rp: { name: 'Talisha Data & Insights Solutions', id: location.hostname }, user: { id, name: username, displayName: username },
          pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }], authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' }, timeout: 60000, attestation: 'none' } });
        return c ? Array.from(new Uint8Array(c.rawId)).map(b => b.toString(16).padStart(2, '0')).join('') : null;
      } catch (e) { return null; }
    },
    async verify(credId) {
      if (!window.PublicKeyCredential) return false;
      const ch = crypto.getRandomValues(new Uint8Array(32)), ids = new Uint8Array(credId.match(/.{1,2}/g).map(b => parseInt(b, 16)));
      try { return !!(await navigator.credentials.get({ publicKey: { challenge: ch, rpId: location.hostname, allowCredentials: [{ id: ids, type: 'public-key' }], userVerification: 'required', timeout: 60000 } })); }
      catch (e) { return false; }
    }
  };

  async function getFullClientInfo(timeoutMs) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs || 4000);
      const d = await (await fetch('https://ipapi.co/json/', { signal: ctl.signal })).json(); clearTimeout(t);
      return { client_ip: d.ip, client_origin: location.href, client_ua: navigator.userAgent, client_city: d.city, client_country: d.country_name, client_isp: d.org, client_timezone: d.timezone };
    } catch (e) { return { client_ip: 'unknown', client_origin: location.href, client_ua: navigator.userAgent }; }
  }

  const setBusy = on => document.querySelectorAll('button').forEach(b => b.disabled = on);
  async function post(body) {
    const res = await fetch(CONFIG.BACKEND_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const text = await res.text(); try { return JSON.parse(text); } catch (e) { throw new Error('Invalid response'); }
  }
  function fail(msg) { vibrate([100, 100, 100]); playSound('error'); shake(); log('✗ ' + msg, 'error'); if (AX.visible()) AX.error(msg); setBusy(false); }

  /* ---------- password / passkey login ---------- */
  async function attemptLogin(username, password, enableBio) {
    setBusy(true); log('Analyzing network signature...', 'process');
    const info = await getFullClientInfo(); log('Connecting to Backend...', 'send');
    try {
      const data = await post({ action: 'login', username, password, ...info });
      if (!data.success) return fail('Login Failed: ' + data.message);
      if (!(data.sessionToken && data.expiresIn)) throw new Error('No token');
      vibrate([100, 50, 100]); playSound('success'); log('✓ Access granted :-)', 'success');
      saveSession(data.sessionToken, data.expiresIn);
      localStorage.setItem(CONFIG.LAST_USER_KEY, username); localStorage.removeItem(CONFIG.PROVIDER_KEY); localStorage.removeItem(CONFIG.AUTH_EMAIL_KEY);
      if (enableBio) {
        log('Setting up Biometric...', 'process');
        const cid = await WebAuthn.register(username);
        if (cid) { localStorage.setItem(CONFIG.VAULT_KEY, JSON.stringify({ u: username, p: password, credId: cid })); log('✓ Biometric Enabled', 'success'); }
      }
      goApp(1200);
    } catch (e) { fail('Error: Network/Server'); }
  }

  /* ---------- ASAX ACCOUNT ---------- */
  async function completeAsaxLogin(ticket) {
    setBusy(true); log('ASAX ACCOUNT ticket received.', 'info');
    AX.step(1, 'Checking your network...'); log('Checking network...', 'process');
    const info = await getFullClientInfo(2500);
    AX.step(2, 'Verifying with ASAX CLOUD...'); log('Verifying with ASAX CLOUD...', 'process');
    try {
      const data = await post({ action: 'asaxLogin', ticket, origin: location.origin, ...info });
      if (!data.success) return fail(String(data.message || 'ASAX sign-in failed').replace(/^ASAX CLOUD:\s*/, ''));
      AX.step(3, 'Almost there...');
      saveSession(data.sessionToken, data.expiresIn);
      localStorage.setItem(CONFIG.LAST_USER_KEY, data.user);
      localStorage.setItem(CONFIG.PROVIDER_KEY, 'ASAX ACCOUNT');
      if (data.asax && data.asax.email) localStorage.setItem(CONFIG.AUTH_EMAIL_KEY, data.asax.email);
      vibrate([100, 50, 100]); playSound('success');
      AX.done('Signed in with ASAX ACCOUNT', 'Welcome, ' + data.user);
      log('✓ Signed in with ASAX ACCOUNT', 'success'); log('Welcome, ' + data.user, 'success');
      goApp(1100);
    } catch (e) { fail('Error: Network/Server'); }
  }
  function asaxSignIn() {
    log('Redirecting to ASAX ACCOUNT...', 'send');
    location.href = ASAX.accounts + '/?service=' + ASAX.service + '&return=' + encodeURIComponent(location.origin + location.pathname);
  }

  /* ---------- UI wiring ---------- */
  function wireUi() {
    $('asaxBtn').addEventListener('click', () => {
      playSound('click');
      AX.show('Connecting to ASAX ACCOUNT', 'Opening secure sign-in...', ['Preparing secure request', 'Opening ASAX ACCOUNT']);
      AX.step(1);
      setTimeout(asaxSignIn, 450);   // let the progress paint before leaving the page
    });
    window.addEventListener('pageshow', e => { if (e.persisted && !asaxTicket) { AX.hide(); setBusy(false); } });   // came back with the browser Back button
    $('enableBioCheck').addEventListener('change', () => { playSound('click'); vibrate([50]); });
    $('switchUserBtn').addEventListener('click', () => { usernameInput.value = ''; usernameWrapper.classList.remove('hidden'); profileChip.classList.add('hidden'); usernameInput.focus(); });
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      const u = usernameInput.value.trim(), p = $('passwordInput').value.trim();
      if (!u || !p) { shake(); playSound('error'); vibrate([100, 100, 100]); return log('Credentials missing', 'error'); }
      attemptLogin(u, p, $('enableBioCheck').checked);
    });
    $('scanBioBtn').addEventListener('click', async () => {
      if (!vaultData || !vaultData.credId) return log('No passkey found.', 'error');
      log('Requesting Auth...', 'info');
      if (await WebAuthn.verify(vaultData.credId)) { vibrate([100, 50, 100]); log('✓ Identity Verified.', 'success'); attemptLogin(vaultData.u, vaultData.p, false); }
      else { vibrate([100, 100, 100]); playSound('error'); shake(); log('✗ Authentication Failed.', 'error'); }
    });
    $('switchToPassBtn').addEventListener('click', () => { toggleView('pass'); if (vaultData) setupPersonalizedView(vaultData.u, 'chip'); });
    $('togglePasswordBtn').addEventListener('click', () => {
      const i = $('passwordInput'), ic = $('eyeIcon'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; ic.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
    });
  }

  function log(msg, type = 'info') {
    const c = { send: '#60a5fa', success: '#34d399', error: '#f87171', process: '#facc15', info: '#9ca3af' }[type] || '#9ca3af';
    const d = document.createElement('div'); d.className = 'log-entry';
    const a = document.createElement('span'); a.style.color = '#4b5563'; a.textContent = type === 'send' ? '➜' : '>';
    const b = document.createElement('span'); b.style.color = c; b.textContent = msg;
    d.append(a, b); terminal.appendChild(d); terminal.scrollTop = terminal.scrollHeight;
  }

  if (asaxTicket) completeAsaxLogin(asaxTicket);
});
