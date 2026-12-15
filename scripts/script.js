// --- Smooth UI: skip DOM rewrites when markup is unchanged (only changed parts re-render) ---
(function(){const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,get:d.get,set(v){v=String(v);if(v.length>40&&this.__h===v)return;this.__h=v;d.set.call(this,v);}});})();
window.__receiptFresh=false;
// ============================================================================
// SESSION AUTHENTICATION CHECK - RUNS FIRST
// ============================================================================
(function() {
    // NOTE: Storage keys use the 'talisha' prefix (backend never reads them)
    const SESSION_TOKEN_KEY = 'talisha_session_token';
    const SESSION_EXPIRY_KEY = 'talisha_session_expiry';
    const LOGIN_PAGE = '/index';

    function getSessionToken() {
        return localStorage.getItem(SESSION_TOKEN_KEY);
    }

    function isSessionExpired() {
        const expiry = localStorage.getItem(SESSION_EXPIRY_KEY);
        if (!expiry) return true;
        return new Date().getTime() > parseInt(expiry);
    }
        function clearSession() {
        localStorage.removeItem(SESSION_TOKEN_KEY);
        localStorage.removeItem(SESSION_EXPIRY_KEY);
        localStorage.removeItem('talisha_sessionUser'); localStorage.removeItem('talisha_provider'); localStorage.removeItem('talisha_auth_email');
    }

    // Check session validity
    const sessionToken = getSessionToken();
    
    if (!sessionToken || isSessionExpired()) {
        clearSession();
        alert("Session expired or invalid. Please login again.");
        window.location.href = LOGIN_PAGE + '?redirect=' + encodeURIComponent(location.pathname);
        throw new Error("Authentication required"); // Stop script execution
    }

    // Store token globally for API calls
    window.TALISHA_SESSION_TOKEN = sessionToken;
})();

// ============================================================================
// TAILWIND CONFIGURATION
// ============================================================================
window.tailwind = window.tailwind || {};
tailwind.config = {
    darkMode: 'class', 
    theme: {
        extend: {
            colors: {
                brand: {
                    50: '#eef5fc',
                    100: '#d6e6f7',
                    500: '#3b82c4',
                    600: '#1f5ca3', // Talisha Blue 600
                    700: '#184a85',
                    800: '#123b6a',
                    900: '#0d2c50',
                }
            }
        }
    }
}

// ============================================================================
// THEME MANAGER
// ============================================================================
const ThemeManager = {
    init() {
        const savedTheme = localStorage.getItem('talisha_theme') || 'system';
        this.apply(savedTheme);
        
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
            if (localStorage.getItem('talisha_theme') === 'system') {
                this.applySystem(e.matches);
            }
        });
    },

    apply(theme) {
        if (!['light','dark','system'].includes(theme)) theme = 'system';
        localStorage.setItem('talisha_theme', theme);
        const html = document.documentElement;
        
        if (theme === 'dark') {
            html.classList.add('dark');
        } else if (theme === 'light') {
            html.classList.remove('dark');
        } else {
            this.applySystem(window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
        
        const selector = document.getElementById('themeSelect');
        if (selector) selector.value = theme;
    },

    applySystem(isDark) {
        const html = document.documentElement;
        if (isDark) html.classList.add('dark');
        else html.classList.remove('dark');
    }
};

ThemeManager.init();

// ============================================================================
// MAIN APPLICATION LOGIC
// ============================================================================
document.addEventListener('DOMContentLoaded', function() {
    
    // --- APP CONFIGURATION ---
    const APP_CONFIG = {
        ENABLE_DESKTOP_BLUR: false 
    };

    // --- SMART ALGORITHM: USAGE PATTERN LEARNING (TRUSTMANAGER) ---
    window.TrustManager = {
        init() {
            if (!localStorage.getItem('talisha_trust_data')) {
                localStorage.setItem('talisha_trust_data', JSON.stringify(['good', 'good', 'good', 'good', 'good'])); 
            }
            
            if (!localStorage.getItem('talisha_learning_notified')) {
                localStorage.setItem('talisha_learning_notified', 'true');
                setTimeout(() => {
                    if (window.addToInbox) {
                         window.addToInbox("📌 SYSTEM OPTIMIZATION NOTICE: Talisha Data & Insights Solutions uses adaptive learning to suit your usage patterns. Consistently saving verifies your data integrity. Frequent abandonment of receipts will trigger enhanced data protection measures.", "info");
                    }
                }, 3000);
            }
        },
        recordAction(type, context = 'Logged behavior') {
            let data = JSON.parse(localStorage.getItem('talisha_trust_data') || '["good", "good", "good"]');
            data.push(type);
            if (data.length > 10) data.shift(); 
            localStorage.setItem('talisha_trust_data', JSON.stringify(data));
            
            try {
                const goodCount = data.filter(a => a === 'good').length;
                const trustScore = Math.round((goodCount / data.length) * 100);
                
                authenticatedFetch('logUserBehavior', {
                    behaviorType: type,
                    context: context,
                    trustScore: trustScore
                }).catch(e => console.warn("Behavior log sync failed", e));
            } catch(e) {}

            if (window.updatePreview) window.updatePreview(); 
        },
        isTrusted() {
            let data = JSON.parse(localStorage.getItem('talisha_trust_data') || '["good", "good", "good"]');
            if (data.length === 0) return false;
            const goodCount = data.filter(a => a === 'good').length;
            return (goodCount / data.length) >= 0.7; 
        }
    };
    
    window.TrustManager.init();

    // --- BIND THEME SELECTOR ---
    const themeSelect = document.getElementById('themeSelect');
    if(themeSelect) {
        themeSelect.value = localStorage.getItem('talisha_theme') || 'system';
        themeSelect.addEventListener('change', (e) => {
            ThemeManager.apply(e.target.value);
        });
    }

    // --- THE BLUR TRAP: SMART DYNAMIC LOGIC WITH ASAX LOCAL BYPASS ---
    const previewWrapper = document.getElementById('receiptPreview');
    if (previewWrapper) {
        previewWrapper.style.transition = "filter 0.3s ease";
        previewWrapper.addEventListener('click', async function(e) {
            const isMobile = window.innerWidth <= 768;
            const enforceBlur = (isMobile || APP_CONFIG.ENABLE_DESKTOP_BLUR) && !window.TrustManager.isTrusted();

            // Do not block clicks if ASAX LOCAL is in use, to allow verification!
            if (!state.isTransactionSaved && enforceBlur && state.aiProvider !== 'asax_local') {
                const saveRequested = confirm("Security Restriction: Screenshot not captured. Data must be saved to database first. Save data now?");
                if (saveRequested) {
                    showNotification("Saving to database...", "info");
                    const saveResult = await saveTransaction();
                    if (saveResult && !saveResult.isDuplicate) {
                        window.TrustManager.recordAction('good', 'Saved via Security Prompt');
                        finalizeTransaction(saveResult.historyEntry);
                    }
                }
            }
        });
    }

    // --- CONSTANTS ---
    const CONFIG = {
         
        SHEET_URL: 'https://script.google.com/macros/s/AKfycbzQoj2jQpQMVTsTR9FpvdfnxfaW438pUu2WwV7jSsVpIq7WJikTb8XmKWJfYxfHMPfN/exec',
        STOCK_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxj6YQOkr7UA8pS7IEf-T-yvTPr4dqn28nxzPdWP7uMBGYuq0H6U6D3WKF8EOxzXyIf/exec',
        COMPANY_NAME: 'Talisha Data & Insights Solutions',
        SESSION_TOKEN_KEY: 'talisha_session_token',
        SESSION_EXPIRY_KEY: 'talisha_session_expiry',
        AI_PROVIDER_KEY: 'talisha_ai_provider', 
        LOGIN_PAGE: '/index'
    };

    // --- CLIENT INFO GATHERING (SECURITY FEATURE) ---
    let __ci=null,__cit=0;
    async function getFullClientInfo() {
        if(__ci && Date.now()-__cit<300000) return {...__ci, client_origin: window.location.href};
        __ci=await __ciRaw(); __cit=Date.now(); return __ci;
    }
    async function __ciRaw() {
        try {
            const response = await fetch('https://ipapi.co/json/');
            const data = await response.json();
            return {
                client_ip: data.ip,
                client_origin: window.location.href, 
                client_ua: navigator.userAgent,
                client_city: data.city,
                client_country: data.country_name,
                client_isp: data.org,
                client_timezone: data.timezone
            };
        } catch (error) {
            console.warn("Geo-lookup unavailable (Using fallback)");
            return {
                client_ip: 'unknown',
                client_origin: window.location.href,
                client_ua: navigator.userAgent
            };
        }
    }

    // --- API WRAPPER WITH SESSION VALIDATION ---

    // ========================================================================
    // PARTIAL SYNC ENGINE (ASAX ACCOUNT style): load everything once, then only
    // re-fetch the section whose server version stamp changed. Everything else stays put.
    // ========================================================================
    const SYNC_SECTIONS = ['receipts','users','logs','tokens','settings'];
    const SYNC_MAP = { getAllReceipts:'receipts', getUsers:'users', getLoginLogs:'logs', getTokens:'tokens', getSystemSettings:'settings' };
    const SYNC_SHAPE = {
        receipts: d => d,
        users:    d => ({ success:true, users:d }),
        logs:     d => ({ success:true, logs:d }),
        tokens:   d => ({ success:true, tokens:d }),
        settings: d => ({ success:true, settings:d })
    };
    const SYNC_WRITES = new Set(['createReceipt','updateReceipt','deleteReceipt','generateVerificationToken','resetVerificationToken','updateUserStatus','updateSystemSettings','logout']);
    const SYNC = { on:true, ready:false, ver:{}, data:{}, busy:null, lastFull:0 };

    async function syncPull(sections) {
        const r = await __authRaw('getSyncData', { sections });
        if (!r || r.status !== 'success' || !r.data) throw new Error('sync unsupported');
        sections.forEach(s => {
            if (r.data[s] !== null && r.data[s] !== undefined) { SYNC.data[s] = r.data[s]; SYNC.ver[s] = r.versions[s]; }
        });
    }
    async function syncTick() {
        if (!SYNC.on) return;
        if (SYNC.busy) { try { await SYNC.busy; } catch(e){} }
        SYNC.busy = (async () => {
            try {
                const v = await __authRaw('getSyncVersions');
                if (!v || v.status !== 'success') { SYNC.on = false; return; }
                const full = Date.now() - SYNC.lastFull > 300000;   // safety net: sheet edited by hand
                const changed = SYNC_SECTIONS.filter(s => full || SYNC.ver[s] === undefined || String(v.versions[s]) !== String(SYNC.ver[s]));
                if (changed.length) {
                    await syncPull(changed);
                    if (full) SYNC.lastFull = Date.now();
                    window.dispatchEvent(new CustomEvent('kh-sync', { detail: changed }));
                }
                SYNC.ready = true;
            } catch (e) { SYNC.on = false; }   // old backend → silently fall back to classic fetching
            finally { SYNC.busy = null; }
        })();
        return SYNC.busy;
    }
    async function authenticatedFetch(action, additionalData = {}) {
        const sec = SYNC_MAP[action];
        if (sec && SYNC.on && !(additionalData && Object.keys(additionalData).length)) {
            if (!SYNC.ready) await syncTick();
            if (SYNC.on && SYNC.data[sec] !== undefined) return SYNC_SHAPE[sec](SYNC.data[sec]);
        }
        const res = await __authCached(action, additionalData);
        if (SYNC.on && SYNC_WRITES.has(action)) { try { await syncTick(); } catch(e){} }
        return res;
    }
    setInterval(() => { if (!document.hidden) syncTick(); }, 8000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTick(); });

    const __READ=new Set(['getAllReceipts','getUsers','getLoginLogs','getTokens','getDashboardStats','getSystemSettings','getGlobalSyncErrors','getAuditData','checkNotifications']);
    const __cache=new Map();
    async function __authCached(action, additionalData = {}) {
        if(!__READ.has(action)){ __cache.clear(); return __authRaw(action, additionalData); }
        const key=action+JSON.stringify(additionalData), hit=__cache.get(key);
        if(hit && Date.now()-hit.t<5000) return hit.p;
        const p=__authRaw(action, additionalData); __cache.set(key,{t:Date.now(),p}); p.catch(()=>__cache.delete(key)); return p;
    }
    async function __authRaw(action, additionalData = {}) {
        const sessionToken = window.TALISHA_SESSION_TOKEN;
        
        if (action !== 'extendSession' && isSessionExpired()) {
            // Still working? Ask the server to extend before giving up. Idle? Show the expired screen.
            if (sessActive() && !SESS.ended) { try { await extendNow(true); } catch (e) {} }
            if (isSessionExpired()) { sessionExpired(); throw new Error("Session expired"); }
        }

        const clientSecurityData = await getFullClientInfo();

        try {
            const response = await fetch(CONFIG.SHEET_URL, {
                method: 'POST',
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                    action: action,
                    sessionToken: sessionToken,
                    ...clientSecurityData, 
                    ...additionalData
                })
            });

            const data = await response.json();

            if (data.reauth || (data.status === 'error' && String(data.message || '').includes('Session'))) {
                sessionExpired(data.maintenance ? data.message : null);
                throw new Error("Session invalidated by server");
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    function isSessionExpired() {
        const expiry = localStorage.getItem(CONFIG.SESSION_EXPIRY_KEY);
        if (!expiry) return true;
        return new Date().getTime() > parseInt(expiry);
    }

    function clearSession() {
        localStorage.removeItem(CONFIG.SESSION_TOKEN_KEY);
        localStorage.removeItem(CONFIG.SESSION_EXPIRY_KEY);
        localStorage.removeItem('talisha_sessionUser'); localStorage.removeItem('talisha_provider'); localStorage.removeItem('talisha_auth_email');
    }

    // ========================================================================
    // SESSION GUARD
    //  - Using the system  -> session is extended silently, island says "Session extended"
    //  - Idle, <= 3 min left -> warning card with countdown: "Stay signed in" / "Sign out"
    //  - Nobody answers     -> "Session expired" card with a sign-in button
    // "Using the system" = real input (tap, key, scroll, mouse) in ANY open tab.
    // Background polling (sync / notifications) does NOT count as activity.
    // ========================================================================
    const SESS = { WARN_MS: 180000, ACTIVE_MS: 90000, ACT_KEY: 'talisha_last_activity',
                   last: Date.now(), busy: null, retryAt: 0, ui: null, started: false, ended: false, pinged: false };
    let __actW = 0;
    function sessMark() {
        const n = Date.now(); SESS.last = n;
        if (n - __actW > 5000) { __actW = n; try { localStorage.setItem(SESS.ACT_KEY, String(n)); } catch (e) {} }
    }
    function sessLastActive() {
        let t = SESS.last;
        try { t = Math.max(t, parseInt(localStorage.getItem(SESS.ACT_KEY) || '0', 10)); } catch (e) {}
        return t;
    }
    function sessActive() { return Date.now() - sessLastActive() < SESS.ACTIVE_MS; }
    function sessExpiry() { return parseInt(localStorage.getItem(CONFIG.SESSION_EXPIRY_KEY) || '0', 10); }
    function sessToast(msg, type) {   // island + notification inbox
        try { showNotification(msg, type); } catch (e) { try { islandShow(msg, type); } catch (e2) {} }
    }
    function sessGoLogin() {
        clearSession();
        window.location.href = CONFIG.LOGIN_PAGE + '?redirect=' + encodeURIComponent(location.pathname);
    }

    function sessUi() {
        if (SESS.ui) return SESS.ui;
        let el = document.getElementById('sessGuard');   // native card lives in receipt.html
        if (!el) {                                        // fallback if the markup is missing
            el = document.createElement('div'); el.id = 'sessGuard'; el.setAttribute('role', 'alertdialog');
            el.innerHTML = '<div class="sg-ic"><i class="fas fa-hourglass-half" id="sgIc"></i></div><div class="sg-tx"><b id="sgT"></b><span id="sgS"></span></div><div class="sg-bt"><button type="button" id="sgOut">Sign out</button><button type="button" class="pri" id="sgStay">Stay signed in</button></div><div class="sg-bar"><i id="sgBar"></i></div>';
            el.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10001;display:none;gap:10px;padding:12px;border-radius:16px;background:#000;color:#fff';
            document.body.appendChild(el);
            new MutationObserver(() => { el.style.display = el.classList.contains('show') ? 'flex' : 'none'; }).observe(el, { attributes: true, attributeFilter: ['class'] });
        }
        el.querySelector('#sgStay').addEventListener('click', async () => {
            if (SESS.ended) return sessGoLogin();
            const b = el.querySelector('#sgStay'); b.disabled = true; b.textContent = 'Extending...';
            const ok = await extendNow(false);
            b.disabled = false; b.textContent = SESS.ended ? 'Sign in again' : 'Stay signed in';
            if (!ok && !SESS.ended) sessToast("Couldn't extend the session. Check your connection.", 'error');
        });
        el.querySelector('#sgOut').addEventListener('click', () => {
            const lb = document.getElementById('logoutBtn');
            if (lb) lb.click(); else sessGoLogin();
        });
        SESS.ui = { el, t: el.querySelector('#sgT'), s: el.querySelector('#sgS'), bar: el.querySelector('#sgBar'), stay: el.querySelector('#sgStay'), out: el.querySelector('#sgOut'), ic: el.querySelector('#sgIc') };
        return SESS.ui;
    }
    function sessShowWarn(left) {
        const u = sessUi(), sec = Math.max(0, Math.ceil(left / 1000));
        u.el.classList.remove('exp'); u.ic.className = 'fas fa-hourglass-half';
        u.t.textContent = 'Session ending soon';
        u.s.textContent = 'Signing out in ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' because you have been inactive';
        u.bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / SESS.WARN_MS)) + ')';
        u.out.style.display = ''; u.stay.textContent = 'Stay signed in';
        u.el.classList.add('show');
        if (!SESS.pinged) {
            SESS.pinged = true;
            if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
                try { new Notification('Session ending soon', { body: 'Open Talisha to stay signed in.' }); } catch (e) {}
            }
        }
    }
    function sessHideWarn() { SESS.pinged = false; if (SESS.ui && !SESS.ended) SESS.ui.el.classList.remove('show'); }

    function sessionExpired(msg) {
        if (SESS.ended) return;
        SESS.ended = true;
        clearSession();
        const u = sessUi();
        u.el.classList.add('exp', 'show'); u.ic.className = 'fas fa-lock';
        u.t.textContent = msg ? 'Signed out' : 'Session expired';
        u.s.textContent = msg || 'You were signed out for your security. Your draft stays on this device.';
        u.out.style.display = 'none'; u.stay.textContent = 'Sign in again';
    }

    function extendNow(auto) {
        if (SESS.busy) return SESS.busy;
        SESS.busy = (async () => {
            try {
                const r = await __authRaw('extendSession');
                if (r && r.status === 'success' && r.expiresIn) {
                    localStorage.setItem(CONFIG.SESSION_EXPIRY_KEY, String(Date.now() + r.expiresIn));
                    sessHideWarn();
                    sessToast('Session extended', 'success');
                    return true;
                }
                SESS.retryAt = Date.now() + 8000;
                return false;
            } catch (e) { SESS.retryAt = Date.now() + 8000; return false; }
            finally { SESS.busy = null; }
        })();
        return SESS.busy;
    }

    function sessTick() {
        if (SESS.ended || !localStorage.getItem(CONFIG.SESSION_TOKEN_KEY)) return;
        const exp = sessExpiry(); if (!exp) return;
        const left = exp - Date.now();
        if (left > SESS.WARN_MS) { sessHideWarn(); return; }          // plenty left (or extended in another tab)
        if (sessActive()) {                                            // still using it -> extend silently
            if (!SESS.busy && Date.now() >= SESS.retryAt) extendNow(true);
            if (left <= -60000) sessionExpired();                      // server unreachable far past expiry
            return;
        }
        if (left <= 0) { sessionExpired(); return; }                   // idle and out of time
        sessShowWarn(left);                                            // idle, <= 3 min left
    }

    function sessionGuardStart() {
        if (SESS.started) return; SESS.started = true;
        ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'mousemove'].forEach(ev =>
            window.addEventListener(ev, sessMark, { passive: true, capture: true }));
        sessMark();
        setInterval(sessTick, 1000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { sessMark(); sessTick(); } });
        window.addEventListener('focus', () => { sessMark(); sessTick(); });
        window.addEventListener('storage', e => { if (e.key === CONFIG.SESSION_EXPIRY_KEY || e.key === CONFIG.SESSION_TOKEN_KEY) sessTick(); });
    }

    // --- STATE ---
    let state = {
        searchResults: [],
        currentPage: 1,
        itemsPerPage: 8,
        html5QrCode: null,
        activeScanInput: null,
        viewMode: 'grid',
        salesChart: null,
        isTransactionSaved: false,
        isSavingTransaction: false, // Added to prevent rapid-click duplicate saves
        currentUser: '', 
        aiProvider: localStorage.getItem(CONFIG.AI_PROVIDER_KEY) || 'ASAX' 
    };

    let notificationTimeout;

    let AI_KEY = null;   // memory only: never saved to storage; gone on refresh, logout or session expiry

async function loadAiKey() {
    try {
        const r = await authenticatedFetch('getAiKey');
        if (r && r.status === 'success' && r.key) AI_KEY = r.key;
    } catch (e) { console.warn('AI key unavailable'); }
}


    let activeUploadType = null;

    // --- AI PROVIDER SELECTION & UI TOGGLES ---
    function toggleLocalUI(provider) {
        const warningAlert = document.getElementById('localWarningAlert');
        const extractionUI = document.getElementById('localExtractionUI');
        if (provider === 'asax_local') {
            if (warningAlert) warningAlert.classList.remove('hidden');
            if (extractionUI) extractionUI.classList.remove('hidden');
        } else {
            if (warningAlert) warningAlert.classList.add('hidden');
            if (extractionUI) extractionUI.classList.add('hidden');
        }
    }

    const aiProviderSelect = document.getElementById('aiProviderSelect');
    if (aiProviderSelect) {
        aiProviderSelect.value = state.aiProvider; 
        toggleLocalUI(state.aiProvider);

        aiProviderSelect.addEventListener('change', (e) => {
            state.aiProvider = e.target.value;
            localStorage.setItem(CONFIG.AI_PROVIDER_KEY, state.aiProvider);
            let providerName = 'Unknown';
            if (state.aiProvider === 'asax_cloud') providerName = 'ASAX CLOUD';
            else if (state.aiProvider === 'asax_local') providerName = 'ASAX LOCAL';
            else if (state.aiProvider === 'gemini' || state.aiProvider === 'ASAX') providerName = 'Gemini Direct';
            else providerName = 'CLOUD 2 (Puter)';
            showNotification(`Active Provider: ${providerName}`, 'success');
            
            toggleLocalUI(state.aiProvider);
            updatePreview(); // Re-evaluate blur state instantly
        });
    }

    // --- VALIDATE SESSION WITH BACKEND ---
    async function initializeSession() {
        try {
            const data = await authenticatedFetch('validateSession');
            
            if (data.valid) {
                state.currentUser = data.username;
                if (data.expires_in) localStorage.setItem(CONFIG.SESSION_EXPIRY_KEY, String(Date.now() + data.expires_in));
                sessionGuardStart();
                loadAiKey();
                document.getElementById('user').value = data.username;
                document.getElementById('welcomeUser').textContent = `Hi, ${data.username}`;
                if (data.provider === 'ASAX ACCOUNT') {
                    localStorage.setItem('talisha_provider', 'ASAX ACCOUNT');
                    if (data.auth_email) localStorage.setItem('talisha_auth_email', data.auth_email);
                    const wu = document.getElementById('welcomeUser');
                    if (wu && !document.getElementById('asaxBadge')) {
                        const b = document.createElement('span');
                        b.id = 'asaxBadge'; b.className = 'asax-badge';
                        b.title = 'Connected from ASAX ACCOUNT' + (data.auth_email ? ' (' + data.auth_email + ')' : '');
                        b.innerHTML = '<img src="https://accounts.asax.co.ke/asax-account.jpeg" alt="" onerror="this.remove()"><span>ASAX ACCOUNT</span>';
                        wu.insertAdjacentElement('afterend', b);
                    }
                }
                initializeNotificationSystem();
            } else {
                clearSession();
                alert("Session validation failed. Please login again.");
                window.location.href = CONFIG.LOGIN_PAGE;
            }
        } catch (error) {
            console.error("Session validation error:", error);
            clearSession();
            window.location.href = CONFIG.LOGIN_PAGE;
        }
    }

    initializeSession();

    // --- DYNAMIC ISLAND NOTIFICATIONS (ASAX ACCOUNT style) ---
    const ISL = { q: [], busy: false, timer: null, cur: null };
    function islandShow(msg, type, id, ts) {
        if (ISL.q.some(x => x.msg === msg) || (ISL.cur && ISL.cur.msg === msg && ISL.busy)) return;
        if (ISL.q.length > 6) ISL.q.shift();
        ISL.q.push({ msg: String(msg), type: type, id: id, ts: ts });
        if (!ISL.busy) islandNext();
    }
    function islandDone() {
        const el = document.getElementById('island');
        clearTimeout(ISL.timer);
        if (ISL.cur && ISL.cur.id) removeNotificationFromStorage(ISL.cur.id);
        el.classList.remove('open', 'go');
        el.classList.add('out');
        setTimeout(() => { el.classList.remove('show', 'in', 'out'); ISL.busy = false; ISL.cur = null; islandNext(); }, 380);
    }
    function islandNext() {
        const n = ISL.q.shift();
        if (!n) { ISL.busy = false; return; }
        ISL.busy = true; ISL.cur = n;
        const el = document.getElementById('island');
        const kind = n.type === 'error' ? 'err' : n.type === 'info' ? 'info' : 'ok';
        let sub = '';
        if (n.ts) { const d = new Date(n.ts); if (!isNaN(d.getTime())) sub = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
        el.className = 'show ' + kind;
        el.style.width = '96px'; el.style.height = '34px'; el.style.borderRadius = '17px';
        document.getElementById('isT').textContent = n.msg;
        const s = document.getElementById('isS'); s.textContent = sub; s.style.display = sub ? '' : 'none';
        const dur = Math.min(14000, (kind === 'err' ? 4500 : 3500) + n.msg.length * 55);
        el.style.setProperty('--dur', dur + 'ms');
        void el.offsetWidth;
        el.classList.add('in', 'go');
        if (navigator.vibrate && kind === 'err') { try { navigator.vibrate([14, 30, 10]); } catch (e) {} }
        setTimeout(() => {
            if (!ISL.cur) return;
            const row = el.querySelector('.irow');
            const maxW = Math.min(window.innerWidth - 24, 400);
            row.style.height = 'auto'; row.style.width = 'max-content'; row.style.maxWidth = maxW + 'px';
            const w = Math.min(maxW, Math.max(190, row.offsetWidth + 6));
            row.style.width = w + 'px';
            const h = Math.max(44, row.offsetHeight + 2);
            row.style.height = ''; row.style.width = ''; row.style.maxWidth = '';
            el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.borderRadius = Math.min(h / 2, 30) + 'px';
            el.classList.add('open');
            ISL.timer = setTimeout(islandDone, dur);
        }, 260);
    }
    document.getElementById('island').addEventListener('click', () => { if (ISL.busy) islandDone(); });

    // --- ASAX ACCOUNT LINKING (Settings) ---
    const __lt = /asax_ticket=([a-f0-9]+)/i.exec(location.hash);
    if (__lt) history.replaceState(null, '', location.pathname + location.search);

    window.asaxLinkRefresh = async function() {
        const st = document.getElementById('asaxLinkStatus');
        const btn = document.getElementById('asaxLinkBtn');
        if (!st || !btn) return;
        try {
            const r = await authenticatedFetch('getAsaxLink');
            if (r && r.status === 'success' && r.linked) {
                st.innerHTML = '<span class="dot on"></span>Connected · ' + (r.email || '');
                btn.textContent = 'Reconnect';
            } else if (r && r.status === 'success') {
                st.innerHTML = '<span class="dot"></span>Not connected';
                btn.textContent = 'Connect';
            } else {
                st.innerHTML = '<span class="dot"></span>Status unavailable (update backend)';
            }
        } catch (e) { st.innerHTML = '<span class="dot"></span>Status unavailable'; }
    };

    window.connectAsaxAccount = function() {
        location.href = 'https://accounts.asax.co.ke/?service=talisha&return=' + encodeURIComponent(location.origin + location.pathname);
    };

    async function completeAsaxLink(ticket) {
        showNotification('Linking ASAX ACCOUNT...', 'info');
        try {
            const r = await authenticatedFetch('linkAsaxAccount', { ticket: ticket, origin: location.origin });
            if (r && r.status === 'success') showNotification('ASAX ACCOUNT connected: ' + (r.email || ''), 'success');
            else showNotification((r && r.message ? r.message : 'Link failed').replace(/^ASAX CLOUD:\s*/, ''), 'error');
        } catch (e) { showNotification('Link failed: network error', 'error'); }
        window.asaxLinkRefresh();
    }
    if (__lt) setTimeout(() => completeAsaxLink(__lt[1]), 900);

    setInterval(() => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        document.getElementById('receiptTime').value = timeStr;
        document.getElementById('previewTime').textContent = timeStr;
    }, 1000);

    const todayStr = new Date().toISOString().split('T')[0];
    document.getElementById('receiptDate').value = todayStr;
    document.getElementById('statsDateInput').value = todayStr;
    document.getElementById('previewDate').textContent = new Date().toLocaleDateString('en-GB');

    // --- ITEM MANAGEMENT ---
    function addItemRow(desc = '', imei = '', price = '', qty = 1) {
        const id = 'item-' + Date.now() + Math.random().toString(36).substr(2, 5);
        const html = `
            <div class="item-row grid grid-cols-12 gap-2 items-center bg-white dark:bg-gray-800 p-2 rounded-lg border border-gray-100 dark:border-gray-700 shadow-sm relative group" id="${id}">
                <div class="col-span-12 md:col-span-4">
                    <input type="text" class="soft-input !py-1.5 !text-sm item-desc" placeholder="Product Name" value="${desc}">
                </div>
                <div class="col-span-12 md:col-span-4 flex">
                    <input type="text" class="soft-input !py-1.5 !text-sm !rounded-r-none item-imei font-mono text-gray-600 dark:text-gray-300" placeholder="IMEI/SN" value="${imei}">
                    <button type="button" class="bg-gray-100 dark:bg-gray-700 border border-l-0 border-gray-200 dark:border-gray-600 px-3 rounded-r-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400 scan-btn" title="Scan Barcode">
                        <i class="fas fa-barcode"></i>
                    </button>
                </div>
                <div class="col-span-4 md:col-span-1">
                    <input type="number" class="soft-input !py-1.5 !text-sm item-qty text-center" value="${qty}" min="1">
                </div>
                <div class="col-span-7 md:col-span-2">
                    <input type="number" class="soft-input !py-1.5 !text-sm item-price text-right" placeholder="0.00" value="${price}" step="0.01">
                </div>
                <div class="col-span-1 flex justify-center">
                    <button type="button" class="text-red-400 hover:text-red-600 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 transition" onclick="document.getElementById('${id}').remove(); updatePreview(); saveSession();">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
        `;
        document.getElementById('itemsContainer').insertAdjacentHTML('beforeend', html);

        const row = document.getElementById(id);
        row.querySelectorAll('input').forEach(inp => {
            inp.addEventListener('input', () => {
                state.isTransactionSaved = false; 
                updatePreview();
                saveSession();
            });
        });
        updatePreview();
        saveSession();
    }

    document.getElementById('addItemBtn').addEventListener('click', () => addItemRow());

        function qrFail(reason) {
        console.error('QR:', reason);
        showNotification('QR not shown: ' + String(reason).replace(/^ASAX CLOUD:\s*/, '') + ' Press "Show QR" to retry.', 'error');
    }

    // --- QR CODE GENERATION ---
    // QR helper: fetch a verification token and draw the QR for a saved receipt
window.ensureQr = async function(rn) {
    try {
        const t = await authenticatedFetch('generateVerificationToken', { receipt_no: rn });
        if (t && t.status === 'success' && t.token) { renderTinyQR(rn, t.token); return true; }
    } catch (e) {}
    return false;
};

    window.renderTinyQR = function(receiptNo, token) {
        const qrContainer = document.getElementById('receiptQrCode');
        if(!qrContainer) return;
        
        // Reset container and update classes to stack vertically without height limits
        qrContainer.innerHTML = ''; 
        qrContainer.className = 'rc-qr flex flex-col items-center justify-center bg-white';
        
        const VERIFY_BASE = window.location.origin + '/verify';   // Talisha's own verify page (verify.html); hard-code your domain here if you prefer
        const verifyUrl = `${VERIFY_BASE}?receipt=${encodeURIComponent(receiptNo)}&token=${encodeURIComponent(token)}`;
        
        // Create a specific wrapper just for the QR code
        const qrWrapper = document.createElement('div');
        qrContainer.appendChild(qrWrapper);
        
        new QRCode(qrWrapper, {
            text: verifyUrl,
            width: 256,
            height: 256,
            colorDark : "#000000",
            colorLight : "#ffffff",
            correctLevel : QRCode.CorrectLevel.L 
        });

        // Fill the <img> synchronously so html2canvas always captures the QR
        const cv = qrWrapper.querySelector('canvas'), im = qrWrapper.querySelector('img');
        if (cv && im) { im.src = cv.toDataURL('image/png'); im.style.display = 'block'; cv.style.display = 'none'; }
        
        // Safely append the text element so we don't wipe the canvas
        const textNode = document.createElement('div');
        textNode.className = "text-[6px] text-center mt-0.5 text-gray-500 font-mono tracking-tighter w-full";
        textNode.innerText = "SCAN TO VERIFY";
        qrContainer.appendChild(textNode);
    };

    // --- PREVIEW UPDATE WITH SMART BLUR BYPASS ---
    window.updatePreview = function() {
        document.getElementById('previewCustomer').textContent = document.getElementById('customerName').value || 'Guest';
        document.getElementById('previewPhone').textContent = document.getElementById('customerPhone').value || 'N/A';
        document.getElementById('previewId').textContent = document.getElementById('customerId').value || 'N/A';
        document.getElementById('previewReceiptNo').textContent = document.getElementById('receiptNumber').value;
        document.getElementById('previewUser').textContent = document.getElementById('user').value;
        document.getElementById('previewNotes').textContent = document.getElementById('notes').value;

        // --- NEXT OF KIN + WARRANTY ---
        document.getElementById('previewNokName').textContent = document.getElementById('nokName').value || 'N/A';
        document.getElementById('previewNokPhone').textContent = document.getElementById('nokPhone').value || 'N/A';
        document.getElementById('previewWarranty').textContent = document.getElementById('warranty').value || 'N/A';
        // Hide the Notes block entirely when there are no notes
        document.getElementById('previewNotes').parentElement.style.display = document.getElementById('notes').value.trim() ? '' : 'none';
        const nl = document.querySelector('.cx-notes-l');
        if (nl) nl.style.display = document.getElementById('notes').value.trim() ? '' : 'none';

        const dStr = document.getElementById('receiptDate').value;
        if (dStr) document.getElementById('previewDate').textContent = new Date(dStr).toLocaleDateString('en-GB');

        const container = document.getElementById('previewItems');
        container.innerHTML = '';
        let grandTotal = 0;
        let count = 0;

        document.querySelectorAll('.item-row').forEach(row => {
            const desc = row.querySelector('.item-desc').value || 'Item';
            const imei = row.querySelector('.item-imei').value;
            const qty = parseFloat(row.querySelector('.item-qty').value) || 0;
            const price = parseFloat(row.querySelector('.item-price').value) || 0;
            const total = qty * price;

            grandTotal += total;
            count += qty;

            container.innerHTML += `
                <div class="rc-item">
                    <div class="rc-item-top">
                        <span class="rc-item-name">${desc}</span>
                        <span class="rc-item-qty">&times;${qty}</span>
                        <span class="rc-item-amt">${total.toLocaleString()}</span>
                    </div>
                    ${imei ? `<div class="rc-imei">IMEI ${imei}</div>` : ''}
                </div>
            `;
        });

        document.getElementById('totalsContainer').innerHTML = `
            <div class="rc-total">
                <div>
                    <small>GROSS TOTAL &middot; ${count} item${count === 1 ? '' : 's'}</small>
                    <strong>${grandTotal.toLocaleString()}/=</strong>
                </div>
                <span class="rc-ksh">KSH</span>
            </div>
        `;

        // ==========================================
        // SMART SECURITY OVERRIDE (BLUR DISABLE)
        // ==========================================
        const previewDiv = document.getElementById('receiptPreview');
        if (previewDiv) {
            const isMobile = window.innerWidth <= 768;
            const isTrusted = window.TrustManager ? window.TrustManager.isTrusted() : true;
            const enforceBlur = (isMobile || APP_CONFIG.ENABLE_DESKTOP_BLUR) && !isTrusted;

            // CRITICAL: Force blur OFF if the transaction is saved OR if the user is using ASAX LOCAL for data verification
            if (state.isTransactionSaved || state.aiProvider === 'asax_local') {
                previewDiv.style.filter = 'none';
                previewDiv.style.userSelect = 'auto';
            } 
            // Otherwise, enforce the TrustManager behavior
            else if (enforceBlur) {
                previewDiv.style.filter = 'blur(8px)';
                previewDiv.style.userSelect = 'none';
            } 
            // Default safe fallback
            else {
                previewDiv.style.filter = 'none';
                previewDiv.style.userSelect = 'auto';
            }
        }

        // CLEAR QR IF UNSAVED OR EDITED
        if (!state.isTransactionSaved) {
            const qrContainer = document.getElementById('receiptQrCode');
            if (qrContainer) qrContainer.innerHTML = '';
        }
    }

    // --- SMART ALGORITHM: ABANDONMENT CHECK HELPER ---
    window.confirmUnsavedAbandonment = function() {
        const currentName = document.getElementById('customerName').value;
        const currentItems = document.querySelectorAll('.item-row');
        let hasSubstantialData = false;
        
        if (currentName && currentName.trim() !== '') hasSubstantialData = true;
        currentItems.forEach(row => {
            const desc = row.querySelector('.item-desc').value;
            const imei = row.querySelector('.item-imei').value;
            if ((desc && desc.trim() !== '') || (imei && imei.trim() !== '')) {
                hasSubstantialData = true;
            }
        });

        if (hasSubstantialData && !state.isTransactionSaved) {
            const confirmAbandon = confirm("⚠️ SECURITY WARNING: You have unsaved data on the current receipt!\n\nClearing or overriding this data without saving is logged by the Trust Algorithm. Frequent abandonment lowers your Trust Score and reactivates security restrictions.\n\n(If you are re-scanning due to an error, click OK to proceed).\n\nDiscard current unsaved data?");
            if (!confirmAbandon) {
                return false; 
            } else {
                window.TrustManager.recordAction('bad', 'Abandoned unsaved receipt data'); 
                return true; 
            }
        }
        return true; 
    };

    // --- AI EXTRACTION (DUAL MODELS WITH SILENT CAPTURE) ---
    async function geminiExtract(file, promptType) {
        
        const confidenceBadge = document.getElementById('confidenceBadge');
        const confidenceWarning = document.getElementById('confidenceWarning');
        const warningList = document.getElementById('warningList');
        if (confidenceBadge) confidenceBadge.classList.add('hidden');
        if (confidenceWarning) confidenceWarning.classList.add('hidden');
        if (warningList) warningList.innerHTML = '';

        const parseAI = (txt) => {
            try {
                const s = txt.indexOf('{');
                const e = txt.lastIndexOf('}');
                return JSON.parse(txt.substring(s, e + 1));
            } catch (e) {
                return null;
            }
        };

        const reader = new FileReader();
        reader.readAsDataURL(file);
        
        reader.onload = async () => {
            if (state.aiProvider === 'asax_cloud') {
                await extractWithAsaxCloud(reader.result.split(',')[1], file.type, promptType);
            } else if (state.aiProvider === 'asax_local') {
                await extractWithLocal(file, promptType);
            } else if (state.aiProvider === 'ASAX' || state.aiProvider === 'gemini') {
                await extractWithAsax(reader.result.split(',')[1], file.type, promptType);
            } else {
                await extractWithPuter(reader.result, promptType);
            }
        };

        // --- Method 4: ASAX LOCAL (Tesseract + Smart Regex) ---
        const extractWithLocal = async (fileObj, pType) => {
            try {
                const progressContainer = document.getElementById('progressContainer');
                const progressBar = document.getElementById('progressBar');
                const progressPercent = document.getElementById('progressPercent');
                const progressText = document.getElementById('progressText');
                const rawTextOutput = document.getElementById('rawTextOutput');
                const jsonOutput = document.getElementById('jsonOutput');
                
                if (progressContainer) progressContainer.classList.remove('hidden');
                if (rawTextOutput) rawTextOutput.value = '';
                if (jsonOutput) jsonOutput.textContent = 'Extracting text (Local OCR)...';

                const result = await Tesseract.recognize(
                    fileObj,
                    'eng',
                    {
                        logger: m => {
                            if (m.status === 'recognizing text') {
                                const pct = Math.round(m.progress * 100);
                                if (progressBar) progressBar.style.width = pct + '%';
                                if (progressPercent) progressPercent.textContent = pct + '%';
                                if (progressText) progressText.textContent = 'Analyzing patterns...';
                            } else {
                                if (progressText) progressText.textContent = m.status;
                            }
                        }
                    }
                );

                const rawText = result.data.text;
                if (rawTextOutput) rawTextOutput.value = rawText;

                const parsedResult = smartParseLocal(rawText, pType);

                if (jsonOutput) jsonOutput.textContent = JSON.stringify(parsedResult, null, 2);
                
                if (parsedResult.confidence) {
                    const conf = parsedResult.confidence;
                    if (confidenceBadge) {
                        confidenceBadge.classList.remove('hidden', 'bg-brand-100', 'text-brand-700', 'bg-yellow-100', 'text-yellow-700', 'bg-red-100', 'text-red-700');
                        confidenceBadge.textContent = `${conf.score}% Confident`;
                        if (conf.score >= 95) confidenceBadge.classList.add('bg-brand-100', 'text-brand-700');
                        else if (conf.score >= 70) confidenceBadge.classList.add('bg-yellow-100', 'text-yellow-700');
                        else confidenceBadge.classList.add('bg-red-100', 'text-red-700');
                    }

                    if (warningList && confidenceWarning) {
                        if (conf.warnings && conf.warnings.length > 0) {
                            warningList.innerHTML = conf.warnings.map(w => `<li>${w}</li>`).join('');
                            confidenceWarning.classList.remove('hidden');
                        } else {
                            confidenceWarning.classList.add('hidden');
                        }
                    }
                }

                handleExtractedJson(parsedResult.data, pType);

            } catch (error) {
                console.error("Local Extraction error:", error);
                handleExtractionError(error, pType);
            } finally {
                setTimeout(() => { 
                    const pc = document.getElementById('progressContainer');
                    if (pc) pc.classList.add('hidden'); 
                }, 1500);
            }
        };

        // --- Method 3: ASAX CLOUD ---
        const extractWithAsaxCloud = async (base64, mimeType, pType) => {
            const API_KEY = "asax_live_qralacpo_4gna9u6h";
            let prompt = "";
            if (pType === 'general') {
                prompt = `Extract receipt data JSON: { "customerName": string, "phone": string, "frontOfficer": string, "items": [{ "model": string, "imei": string, "price": number }] }. Look for 'Front officer' or similar label. Output strictly as JSON.`;
            } else {
                prompt = `Extract ID number as JSON: { "id": string }. Output strictly as JSON.`;
            }

            try {
                const response = await fetch("https://ai.asax.co.ke/api/v1/generate", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${API_KEY}`
                    },
                    body: JSON.stringify({
                        prompt: prompt,
                        model: "asax-v4-turbo",
                        images: [base64], 
                        messages: [       
                            {
                                role: "user",
                                content: [
                                    { type: "text", text: prompt },
                                    { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } }
                                ]
                            }
                        ]
                    })
                });
                
                const data = await response.json();
                
                let text = "";
                if (data.choices && data.choices.length > 0 && data.choices[0].message) {
                    text = data.choices[0].message.content || "{}"; 
                } else if (data.response) {
                    text = data.response; 
                } else if (data.message && data.message.content) {
                    text = data.message.content; 
                } else {
                    text = JSON.stringify(data);
                }
                
                handleExtractedJson(parseAI(text), pType);
            } catch (e) {
                handleExtractionError(e, pType);
            }
        };

        // --- Method 1: ASAX AI (Direct) ---
       const extractWithAsax = async (base64, mimeType, pType) => {
    let prompt = "";
    if (pType === 'general') {
        prompt = `Extract receipt data JSON: { "customerName": string, "phone": string, "frontOfficer": string, "items": [{ "model": string, "imei": string, "price": number }] }. Look for 'Front officer' or similar label.`;
    } else {
        prompt = `Extract ID number as JSON: { "id": string }`;
    }

    try {
        if (!AI_KEY) await loadAiKey();          // only if it was not loaded at start
        if (!AI_KEY) throw new Error('AI key unavailable');

        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AI_KEY },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: mimeType, data: base64 } }] }]
            })
        });
        const data = await res.json();
        const text = data.candidates[0].content.parts[0].text;
        handleExtractedJson(parseAI(text), pType);
    } catch (e) {
        handleExtractionError(e, pType);
    }
};

        // --- Method 2: CLOUD 2 (Puter) ---
        const extractWithPuter = async (fullDataUrl, pType) => {
            let prompt = "";
            if (pType === 'general') {
                prompt = `Extract receipt data JSON: { "customerName": string, "phone": string, "frontOfficer": string, "items": [{ "model": string, "imei": string, "price": number }] }. Look for 'Front officer' or similar label.`;
            } else {
                prompt = `Extract ID number as JSON: { "id": string }`;
            }

            try {
                const response = await puter.ai.chat(prompt, fullDataUrl, { model: 'gemini-2.5-flash' });
                const text = typeof response === 'object' ? response.message?.content || response.toString() : response;
                handleExtractedJson(parseAI(text), pType);
            } catch (e) {
                handleExtractionError(e, pType);
            }
        };

        // --- Universal Handlers ---
        const handleExtractedJson = (json, pType) => {
            
            const animateFill = (id, val) => {
                const el = document.getElementById(id);
                if (el && val) {
                    el.value = val;
                    el.classList.remove('flash-fill');
                    void el.offsetWidth; 
                    el.classList.add('flash-fill');
                }
            };

            if (json) {
                if (pType === 'general') {
                    if (json.customerName) animateFill('customerName', json.customerName);
                    if (json.phone) animateFill('customerPhone', json.phone);
                    
                    if (json.frontOfficer) {
                        document.getElementById('frontOfficer').value = json.frontOfficer;
                    }

                    if (json.items && json.items.length) {
                        document.getElementById('itemsContainer').innerHTML = '';
                        json.items.forEach(i => {
                            addItemRow(i.model, i.imei, i.price);
                            setTimeout(() => {
                                const rows = document.querySelectorAll('.item-row');
                                const lastRow = rows[rows.length - 1];
                                if(lastRow) {
                                    lastRow.querySelectorAll('input').forEach(inp => {
                                        if(inp.value) inp.classList.add('flash-fill');
                                    });
                                }
                            }, 50);
                        });
                    }
                    document.getElementById('aiStatus').innerHTML = `<span class="text-brand-600"><i class="fas fa-check"></i> Scanned successfully</span>`;
                } else {
                    if (json.id) animateFill('customerId', json.id);
                    document.getElementById('idStatus').innerHTML = `<span class="text-brand-600"><i class="fas fa-check"></i> ID Captured</span>`;
                }
                updatePreview();
                saveSession();
            } else {
                throw new Error("JSON parsing failed");
            }
        };

        const handleExtractionError = (e, pType) => {
            console.error(e);
            const statusEl = pType === 'general' ? 'aiStatus' : 'idStatus';
            document.getElementById(statusEl).innerHTML = `<span class="text-red-500">Scan failed. Switch Cloud Provider?</span>`;
        };
    }

    // ====================================================================
    // LOCAL OCR PARSER (v1.6.0 Adaptive Fusion Logic)
    // ====================================================================
    function smartParseLocal(text, pType) {
        let cleanText = text.replace(/\n/g, '  ').replace(/\s{2,}/g, ' ');

        const removeArtifacts = (str) => {
            if (!str) return null;
            return str.replace(/\(e\)/ig, '').replace(/@/g, '')
                      .replace(/®\)/g, '').replace(/®/g, '')
                      .replace(/©/g, '').replace(/[\[\]&]/g, '')
                      .replace(/DATA CHECK/ig, '')
                      .replace(/SIGNING AGREEMENT/ig, '')
                      .replace(/PAYMENT DATA/ig, '')
                      .replace(/DEVICE DATA/ig, '')
                      .replace(/ETR DATA/ig, '')
                      .replace(/\b4[A-Z0-9]{8,10}\b/ig, '') 
                      .replace(/\s{2,}/g, ' ').trim();
        };

        let result = {};
        let confidenceScore = 100;
        let warnings = [];

        const isIdCard = /ID NUMBER|NATIONAL IDENTITY|REPUBLIC OF KENYA/i.test(text) || pType === 'id';

        if (isIdCard) {
            result.type = "ID Card";
            const idMatch = text.match(/ID NUMBER\s*(\d+)/i) || text.match(/\b(\d{7,9})\b/);
            
            if (!idMatch) {
                confidenceScore -= 50;
                warnings.push("Could not locate a valid 7 to 9 digit ID Number.");
            }

            result.data = { id: idMatch ? idMatch[1] : null };
            result.confidence = { score: Math.max(0, confidenceScore), warnings: warnings };
            return result;
        }

        result.type = "ETR Record";

        // 1. SPACE-RESILIENT ANCHORS 
        const rawPhoneMatch = cleanText.match(/(?:\+?254|0)(?:7|1|2|5|8|9)(?:[\s-]*\d){8}/);
        let finalPhone = null;
        if (rawPhoneMatch) {
            finalPhone = rawPhoneMatch[0].replace(/[\s-]/g, '');
            if (finalPhone.startsWith('254')) finalPhone = '+' + finalPhone;
            if (finalPhone.startsWith('0')) finalPhone = '+254' + finalPhone.substring(1);
        }

        const rawImeiMatch = cleanText.match(/\b\d(?:[\s-]*\d){14}\b/);
        let finalImei = null;
        if (rawImeiMatch) {
            finalImei = rawImeiMatch[0].replace(/[\s-]/g, '');
        }

        const priceMatch = cleanText.match(/\b([\d,]+)\s*KES/i) || cleanText.match(/Price.*?([\d,]{4,})/i);
        let finalPrice = priceMatch ? priceMatch[1].replace(/,/g, '').trim() : null;

        if (!finalPhone) { confidenceScore -= 15; warnings.push("Missing valid Phone Number (+254 or 07xx)."); }
        if (!finalImei) { confidenceScore -= 30; warnings.push("Missing valid 15-digit IMEI Number."); }
        if (!finalPrice) { confidenceScore -= 15; warnings.push("Missing Price formatting."); }

        // 2. MODEL EXTRACTION
        let finalModel = null;
        let orphanedNameStr = "";
        const brandsRegexStr = "Samsung|Tecno|Infinix|Itel|Oppo|Vivo|Nokia|Realme|Apple|iPhone|Redmi|Xiaomi|Huawei|Neon|Wiko|Orao";
        const brandsRegex = new RegExp(`(${brandsRegexStr})`, "i");
        const brandMatch = cleanText.match(brandsRegex);

        if (brandMatch) {
            const modelBlock = cleanText.substring(cleanText.indexOf(brandMatch[0]));
            const stopRegex = new RegExp(`\\s+(?:Price|IMEI|\\b\\d(?:[\\s-]*\\d){14}\\b|\\b[\\d,]+\\s*KES\\b|Front officer|Back officer)`, "i");
            const stopMatch = modelBlock.match(stopRegex);

            let rawModelZone = stopMatch ? modelBlock.substring(0, stopMatch.index) : modelBlock.substring(0, 100);

            const tokens = rawModelZone.split(/\s+/);
            const modelTokens = [];
            const orphanedNameTokens = [];

            tokens.forEach(token => {
                const t = removeArtifacts(token);
                if (!t) return;
                if (/^(and|or|with|for)$/i.test(t)) return; 
                
                if (new RegExp(`^(${brandsRegexStr})$`, 'i').test(t) || /\d/.test(t) || /[()\/]/.test(t) || /GB|MB|ROM|RAM/i.test(t)) {
                    modelTokens.push(t);
                } else {
                    orphanedNameTokens.push(t);
                }
            });

            finalModel = modelTokens.join(' ');
            orphanedNameStr = orphanedNameTokens.join(' ');
        }

        if (!finalModel) { confidenceScore -= 15; warnings.push("Could not identify a standard Device Brand/Model."); }

        // 3. ADAPTIVE NAME EXTRACTION
        let finalName = null;
        
        const horizNameRegex = /Client name\s*Model\s*([\s\S]+?)(?=\s+(?:Price|IMEI|Front officer|Last update|$))/i;
        const vertNameRegex = /Client name\s+([\s\S]+?)(?=\s+(?:Model|Price|IMEI|Front officer|Last update|$))/i;

        let nameMatch = cleanText.match(horizNameRegex);
        let isHorizName = !!nameMatch;
        if (!nameMatch) nameMatch = cleanText.match(vertNameRegex);

        if (nameMatch) {
            let extracted = removeArtifacts(nameMatch[1]);
            if (isHorizName && finalModel) {
                 extracted = extracted.replace(finalModel, '');
            }
            extracted = extracted.replace(/\d{2}\.\d{2}\.\d{4}/g, '').replace(/\d{2}:\d{2}:\d{2}/g, '');
            finalName = extracted.replace(/\s{2,}/g, ' ').trim();
        } else if (rawPhoneMatch && brandMatch) {
            const pIndex = cleanText.indexOf(rawPhoneMatch[0]) + rawPhoneMatch[0].length;
            const mIndex = cleanText.indexOf(brandMatch[0]);
            if (pIndex < mIndex && pIndex > 0) {
                let nameZone = cleanText.substring(pIndex, mIndex);
                nameZone = nameZone.replace(/Client name/ig, '').replace(/Model/ig, '')
                           .replace(/\d{2}\.\d{2}\.\d{4}/g, '').replace(/\d{2}:\d{2}:\d{2}/g, '')
                           .replace(/Last update/ig, '');
                finalName = removeArtifacts(nameZone);
            }
        }

        if (finalName && orphanedNameStr) {
             if (!finalName.includes(orphanedNameStr)) {
                 finalName = `${finalName} ${orphanedNameStr}`.trim();
             }
        } else if (!finalName && orphanedNameStr) {
             finalName = orphanedNameStr;
        }

        if (!finalName || finalName.length < 3) { confidenceScore -= 15; warnings.push("Could not reliably determine Customer Name."); }

        // 4. ADAPTIVE OFFICER EXTRACTION
        let finalOfficer = null;
        
        const horizOfficerRegex = /Front officer\s*Back officer\s*([\s\S]+?)(?=\s+(?:Price|IMEI|Client name|Last update|$))/i;
        const vertOfficerRegex = /Front officer\s+([\s\S]+?)(?=\s+(?:Back officer|Price|IMEI|Client name|Last update|$))/i;

        let offMatch = cleanText.match(horizOfficerRegex);
        let isHorizOff = !!offMatch;
        if (!offMatch) offMatch = cleanText.match(vertOfficerRegex);

        if (offMatch) {
            let extracted = removeArtifacts(offMatch[1]);
            if (isHorizOff) {
                 const words = extracted.split(/\s+/);
                 finalOfficer = words.length >= 2 ? words.slice(0, 2).join(' ') : extracted;
            } else {
                 finalOfficer = extracted;
            }
        } else {
            let bottomStart = Math.max(
                priceMatch ? cleanText.indexOf(priceMatch[0]) + priceMatch[0].length : 0,
                rawImeiMatch ? cleanText.indexOf(rawImeiMatch[0]) + rawImeiMatch[0].length : 0
            );

            if (bottomStart > 0 && bottomStart < cleanText.length) {
                let bottomZone = cleanText.substring(bottomStart);
                bottomZone = bottomZone.replace(/Front officer/ig, '').replace(/Back officer/ig, '').replace(/Price/ig, '').replace(/IMEI#?/ig, '');
                let oMatch = bottomZone.match(/\s*([A-Za-z]{3,}\s+[A-Za-z]{3,})/);
                if (oMatch) finalOfficer = removeArtifacts(oMatch[1]);
            }
        }

        if (!finalOfficer) { confidenceScore -= 10; warnings.push("Could not locate Front Officer name."); }

        result.data = {
            customerName: finalName,
            phone: finalPhone,
            frontOfficer: finalOfficer,
            items: []
        };

        if (finalImei || finalModel || finalPrice) {
            result.data.items.push({
                model: finalModel,
                imei: finalImei,
                price: finalPrice
            });
        }

        result.confidence = { score: Math.max(0, confidenceScore), warnings: warnings };
        return result;
    }

    // --- UPLOAD MODAL ---
    const getStatusMsg = () => {
        if (state.aiProvider === 'asax_cloud') return 'Processing via ASAX CLOUD...';
        if (state.aiProvider === 'asax_local') return 'Processing locally (Offline)...';
        if (state.aiProvider === 'gemini' || state.aiProvider === 'ASAX') return 'Processing via Gemini Vision...';
        return 'Processing via Puter AI...';
    };

    document.getElementById('triggerAiScanBtn').addEventListener('click', () => {
        activeUploadType = 'general';
        document.getElementById('uploadChoiceModal').classList.remove('hidden');
    });

    document.getElementById('triggerIdScanBtn').addEventListener('click', () => {
        activeUploadType = 'id';
        document.getElementById('uploadChoiceModal').classList.remove('hidden');
    });

    document.getElementById('closeUploadChoiceBtn').addEventListener('click', () => {
        document.getElementById('uploadChoiceModal').classList.add('hidden');
    });

    document.getElementById('choiceUploadBtn').addEventListener('click', () => {
        document.getElementById('uploadChoiceModal').classList.add('hidden');
        if (activeUploadType === 'general') {
            document.getElementById('photoInput').click();
        } else {
            document.getElementById('idCaptureInput').click();
        }
    });

    document.getElementById('choicePasteBtn').addEventListener('click', async () => {
        document.getElementById('uploadChoiceModal').classList.add('hidden');
        
        if (!window.confirmUnsavedAbandonment()) return; 

        try {
            const clipboardItems = await navigator.clipboard.read();
            let imageFound = false;

            for (const item of clipboardItems) {
                if (item.types.some(type => type.startsWith('image/'))) {
                    const blob = await item.getType(item.types.find(type => type.startsWith('image/')));
                    const file = new File([blob], "pasted_image.png", { type: blob.type });

                    const statusMsg = getStatusMsg();

                    if (activeUploadType === 'general') {
                        document.getElementById('aiStatus').innerHTML = `<span class="text-brand-600 animate-pulse">${statusMsg}</span>`;
                    } else {
                        document.getElementById('idStatus').innerHTML = statusMsg;
                    }

                    geminiExtract(file, activeUploadType);
                    imageFound = true;
                    break;
                }
            }

            if (!imageFound) {
                showNotification('No image found in clipboard', 'error');
            }
        } catch (err) {
            console.error(err);
            showNotification('Clipboard access denied or failed: ' + err.message, 'error');
        }
    });

    document.getElementById('photoInput').addEventListener('change', (e) => {
        if (e.target.files[0]) {
            if (!window.confirmUnsavedAbandonment()) {
                e.target.value = ''; 
                return;
            }
            const statusMsg = getStatusMsg();
            document.getElementById('aiStatus').innerHTML = `<span class="text-brand-600 animate-pulse">${statusMsg}</span>`;
            geminiExtract(e.target.files[0], 'general');
        }
    });

    document.getElementById('idCaptureInput').addEventListener('change', (e) => {
        if (e.target.files[0]) {
            if (!window.confirmUnsavedAbandonment()) {
                e.target.value = '';
                return;
            }
            const statusMsg = getStatusMsg();
            document.getElementById('idStatus').innerHTML = statusMsg;
            geminiExtract(e.target.files[0], 'id');
        }
    });

    // --- COPY / DOWNLOAD GATE: only usable once a NEW receipt number has been loaded ---
    function setSaveGate(open) {
        ['copyBtn','downloadBtn'].forEach(id => {
            const b = document.getElementById(id); if (!b) return;
            b.disabled = !open; b.setAttribute('aria-disabled', String(!open));
            b.classList.toggle('gate-locked', !open);
            b.title = open ? '' : 'Waiting for a new receipt number…';
        });
    }
    window.__setSaveGate = setSaveGate;
    let __freshRetry = null;

    // --- BACKEND SYNC WITH AUTH & RAPID MODE OFFSET ---
    async function fetchLastReceipt() {
        window.__receiptFresh=false; setSaveGate(false); clearTimeout(__freshRetry);
        try {
            const data = await authenticatedFetch('getLastReceiptNumber');
            if (data.status === 'success') {
                let nextReceipt = data.next_receipt;
                
                // RAPID MODE OFFSET FIX
                // Ensures we don't accidentally overwrite receipts currently queueing
                if (window.RapidSyncManager) {
                    const queue = window.RapidSyncManager.getQueue();
                    if (queue.length > 0) {
                        let baseStr = nextReceipt.replace(/[0-9]/g, '');
                        let numStr = nextReceipt.replace(/[^0-9]/g, '');
                        let num = parseInt(numStr, 10);
                        
                        while(queue.some(q => q.payload && q.payload[0] && q.payload[0].receipt_no === nextReceipt)) {
                            num++;
                            nextReceipt = baseStr + num.toString().padStart(numStr.length, '0');
                        }
                    }
                }
                
                document.getElementById('receiptNumber').value = nextReceipt;
                window.__receiptFresh=true; setSaveGate(true);
                updatePreview();
            } else { __freshRetry = setTimeout(fetchLastReceipt, 3000); }
        } catch (e) {
            console.error("Sync error", e);
            __freshRetry = setTimeout(fetchLastReceipt, 3000);
        }
    }

    // --- SAVE TRANSACTION WITH AUTH ---
    async function saveTransaction() {
        if (state.isSavingTransaction) return null; // Prevent double firing from rapid clicks
        state.isSavingTransaction = true;

        if (!document.getElementById('customerName').value) {
            showNotification("Customer Name required", "error");
            state.isSavingTransaction = false;
            return null;
        }
        if (!document.querySelectorAll('.item-row').length) {
            showNotification("Add at least 1 item", "error");
            state.isSavingTransaction = false;
            return null;
        }

        const items = [];
        let total = 0;
        document.querySelectorAll('.item-row').forEach(row => {
            const q = parseFloat(row.querySelector('.item-qty').value) || 0;
            const p = parseFloat(row.querySelector('.item-price').value) || 0;
            total += (q * p);
            items.push({
                model: row.querySelector('.item-desc').value,
                imei: row.querySelector('.item-imei').value,
                qty: q,
                price: p,
                amount: q * p,
                name: document.getElementById('customerName').value,
                phone: document.getElementById('customerPhone').value,
                id: document.getElementById('customerId').value,
                user: document.getElementById('user').value,
                date: document.getElementById('receiptDate').value,
                time: document.getElementById('receiptTime').value,
                receipt_no: document.getElementById('receiptNumber').value,
                notes: document.getElementById('notes').value,
                front_officer: document.getElementById('frontOfficer').value,
                nok_name: document.getElementById('nokName').value,
                nok_phone: document.getElementById('nokPhone').value,
                warranty: document.getElementById('warranty').value,
                total_receipt: 0
            });
        });

        items.forEach(i => i.total = total);

        const historyEntry = {
            name: items[0].name,
            phone: items[0].phone,
            receipt_no: items[0].receipt_no,
            date: items[0].date,
            time: items[0].time,
            total: total,
            items: items,
            timestamp: Date.now()
        };

        if (state.isTransactionSaved) {
            state.isSavingTransaction = false;
            return { historyEntry };
        }

        // --- INJECT RAPID MODE ---
        if (window.RapidSyncManager && window.RapidSyncManager.isActive()) {
            const rapidResult = await window.RapidSyncManager.handleRapidSave(items, historyEntry);
            state.isSavingTransaction = false;
            return rapidResult;
        }
        // -------------------------

        try {
            const data = await authenticatedFetch('createReceipt', { data: items });

            if (data.status === 'success') {
                showNotification("Receipt Saved to Database!");
                state.isTransactionSaved = true;
                saveSession();

                // --- NEW: GENERATE VERIFICATION TOKEN & QR ---
                try {
                    const tokenData = await authenticatedFetch('generateVerificationToken', { receipt_no: document.getElementById('receiptNumber').value });
                                        if(tokenData.status === 'success') {
                        renderTinyQR(document.getElementById('receiptNumber').value, tokenData.token);
                    } else {
                        qrFail(tokenData.message || 'the server did not return a token');
                    }
                } catch(e) {
                    qrFail(e.message || 'network error');
                }
                // ---------------------------------------------

                // REMOVE BLUR ON SAVE
                const previewDiv = document.getElementById('receiptPreview');
                if (previewDiv) {
                    previewDiv.style.filter = 'none';
                    previewDiv.style.userSelect = 'auto';
                }

                if (items.some(i => i.imei && i.imei.trim() !== '')) {
                    StockSyncManager.queueReceipt(items);
                }

                state.isSavingTransaction = false;
                return { historyEntry };
            } else if (data.isDuplicateWarning) {
                showNotification("⚠️ Duplicate detected! You can copy/download but cannot save to database.", "error");
                
                // REMOVE BLUR ON DUPLICATE
                const previewDiv = document.getElementById('receiptPreview');
                if (previewDiv) {
                    previewDiv.style.filter = 'none';
                    previewDiv.style.userSelect = 'auto';
                }
                state.isTransactionSaved = true;
                saveSession();
                await window.ensureQr(document.getElementById('receiptNumber').value);

                state.isSavingTransaction = false;
                return { historyEntry, isDuplicate: true };
            } else {
                throw new Error(data.message);
            }
        } catch (e) {
            showNotification("Save Failed: " + e.message, "error");
            state.isSavingTransaction = false;
            return null;
        }
    }

    // --- FINALIZE TRANSACTION ---
    function finalizeTransaction(historyEntry) {
        window.__receiptFresh=false; // number is consumed; buttons stay enabled while this receipt is saved
        if (!historyEntry) return;
        saveToLocalHistory(historyEntry);
        if (document.querySelector('[data-tab="stats"]').classList.contains('active')) {
            updateStatsDashboard(document.getElementById('statsDateInput').value);
        }
    }

    // --- SESSION PERSISTENCE ---
    window.saveSession = function() {
        const data = {
            name: document.getElementById('customerName').value,
            phone: document.getElementById('customerPhone').value,
            id: document.getElementById('customerId').value,
            notes: document.getElementById('notes').value,
            frontOfficer: document.getElementById('frontOfficer').value, 
            nokName: document.getElementById('nokName').value,
            nokPhone: document.getElementById('nokPhone').value,
            warranty: document.getElementById('warranty').value,
            isSaved: state.isTransactionSaved,
            items: []
        };
        document.querySelectorAll('.item-row').forEach(row => {
            data.items.push({
                desc: row.querySelector('.item-desc').value,
                imei: row.querySelector('.item-imei').value,
                qty: row.querySelector('.item-qty').value,
                price: row.querySelector('.item-price').value
            });
        });
        localStorage.setItem('talishaSession', JSON.stringify(data));
    };

    function loadSession() {
        const saved = JSON.parse(localStorage.getItem('talishaSession'));
        if (saved) {
            document.getElementById('customerName').value = saved.name || '';
            document.getElementById('customerPhone').value = saved.phone || '';
            document.getElementById('customerId').value = saved.id || '';
            document.getElementById('notes').value = saved.notes || '';
            document.getElementById('frontOfficer').value = saved.frontOfficer || ''; 
            document.getElementById('nokName').value = saved.nokName || '';
            document.getElementById('nokPhone').value = saved.nokPhone || '';
            document.getElementById('warranty').value = saved.warranty || '';
            document.getElementById('itemsContainer').innerHTML = '';
            
            if (typeof saved.isSaved !== 'undefined') {
                state.isTransactionSaved = saved.isSaved;
            }

            if (saved.items && saved.items.length) {
                saved.items.forEach(i => addItemRow(i.desc, i.imei, i.price, i.qty));
            } else {
                addItemRow();
            }
        } else {
            addItemRow();
        }
    }

    // --- LOCAL HISTORY ---
    document.getElementById('historyFab').addEventListener('click', () => {
        renderHistory();
        document.getElementById('historyModal').classList.remove('hidden');
    });

    document.getElementById('closeHistoryModalBtn').addEventListener('click', () => {
        document.getElementById('historyModal').classList.add('hidden');
    });

    function saveToLocalHistory(data) {
        const history = JSON.parse(localStorage.getItem('talishaLocalHistory') || '[]');
        
        const existsIndex = history.findIndex(h => h.receipt_no === data.receipt_no);
        if (existsIndex > -1) {
            history[existsIndex] = data; 
        } else {
            history.unshift(data); 
            if (history.length > 200) history.pop();
        }
        
        localStorage.setItem('talishaLocalHistory', JSON.stringify(history));
    }

    function renderHistory(query = '') {
        const history = JSON.parse(localStorage.getItem('talishaLocalHistory') || '[]');
        const container = document.getElementById('historyList');
        container.innerHTML = '';

        const filtered = history.filter(h => {
            const modelStr = h.items ? h.items.map(i => i.model).join(' ') : '';
            const imeiStr = h.items ? h.items.map(i => i.imei || '').join(' ') : '';
            const searchStr = (h.name + h.receipt_no + h.phone + modelStr + imeiStr).toLowerCase();
            return searchStr.includes(query.toLowerCase());
        });

        if (filtered.length === 0) {
            container.innerHTML = '<div class="text-center text-gray-400 py-8 italic">No matching receipts found locally.</div>';
            return;
        }

        filtered.forEach(h => {
            const div = document.createElement('div');
            div.className = "history-item group cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 rounded-lg transition border border-transparent hover:border-gray-200 dark:hover:border-gray-600";
            div.innerHTML = `
                <div class="flex justify-between items-start mb-1">
                    <div>
                        <span class="text-xs font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">#${h.receipt_no}</span>
                        <span class="text-xs text-gray-500 ml-2">${new Date(h.timestamp || Date.now()).toLocaleDateString()}</span>
                    </div>
                    <span class="font-bold text-gray-800 dark:text-gray-200">Ksh ${h.total.toLocaleString()}</span>
                </div>
                <div class="font-medium text-gray-700 dark:text-gray-300">${h.name}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400 truncate mt-1">
                    ${h.items ? h.items.map(i => i.model).join(', ') : 'Items'}
                </div>
                <div class="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-end">
                    <span class="text-xs font-semibold text-brand-600 group-hover:underline">Load Receipt <i class="fas fa-arrow-right ml-1"></i></span>
                </div>
            `;
            div.addEventListener('click', () => {
                loadReceiptFromHistory(h);
                document.getElementById('historyModal').classList.add('hidden');
            });
            container.appendChild(div);
        });
    }

    function loadReceiptFromHistory(data) {
        const first = (data.items && data.items[0]) || {};
        document.getElementById('customerName').value = data.name;
        document.getElementById('customerPhone').value = data.phone;
        document.getElementById('customerId').value = first.id || '';
        document.getElementById('nokName').value = first.nok_name || '';
        document.getElementById('nokPhone').value = first.nok_phone || '';
        document.getElementById('warranty').value = first.warranty || '';
        document.getElementById('receiptNumber').value = data.receipt_no;
        document.getElementById('itemsContainer').innerHTML = '';
        
        state.isTransactionSaved = true; 

        if (data.items && data.items.length) {
            data.items.forEach(i => addItemRow(i.model, i.imei, i.price, i.qty));
        } else {
            addItemRow();
        }
        updatePreview();
        saveSession();
        showNotification(`Restored Receipt #${data.receipt_no}`);
        // --- NEW: FETCH OR GENERATE QR TOKEN FOR LOADED RECEIPT ---
        authenticatedFetch('generateVerificationToken', { receipt_no: data.receipt_no })
            .then(tokenData => {
                if(tokenData.status === 'success') {
                    renderTinyQR(data.receipt_no, tokenData.token);
                }
                        }).catch(e => qrFail(e.message || 'network error'));
        // ----------------------------------------------------------
    }

    document.getElementById('historySearchInput').addEventListener('input', (e) => {
        renderHistory(e.target.value);
    });

    document.getElementById('clearHistoryBtn').addEventListener('click', () => {
        if (confirm("Are you sure you want to clear your local history? This cannot be undone.")) {
            localStorage.removeItem('talishaLocalHistory');
            renderHistory();
            updateStatsDashboard(document.getElementById('statsDateInput').value);
            showNotification("History cleared.");
        }
    });

    // --- STATS DASHBOARD WITH AUTH & PROFESSIONAL LEADERBOARD ---
    async function updateStatsDashboard(dateStr) {
        document.getElementById('statCount').innerText = '...';
        document.getElementById('statRevenue').innerText = '...';
        document.getElementById('statAvg').innerText = '...';
        document.getElementById('statsList').innerHTML = '<div class="text-center py-4"><div class="loader inline-block border-brand-200 border-t-brand-600"></div><p class="text-gray-400 text-xs mt-2">Fetching data...</p></div>';
        document.getElementById('officerLeaderboard').innerHTML = '<div class="text-center py-4"><div class="loader inline-block border-brand-200 border-t-brand-600"></div></div>';

        try {
            const data = await authenticatedFetch('searchReceipts', { query: dateStr });

            let dayData = [];
            if (data.status === 'success') {
                dayData = data.results.filter(r => r.date && r.date.includes(dateStr));
            }

            const receiptsMap = {};
            const officerMap = {}; 

            dayData.forEach(item => {
                if (!receiptsMap[item.receipt_no]) {
                    receiptsMap[item.receipt_no] = {
                        receipt_no: item.receipt_no,
                        name: item.name,
                        time: item.time,
                        front_officer: item.front_officer || 'Unknown',
                        total: 0,
                        items: []
                    };
                }
                const itemTotal = (parseFloat(item.qty) || 0) * (parseFloat(item.price) || 0);
                receiptsMap[item.receipt_no].total += itemTotal;
                receiptsMap[item.receipt_no].items.push(item);

                const officerName = item.front_officer || 'General/Unknown';
                if (!officerMap[officerName]) {
                    officerMap[officerName] = { 
                        name: officerName, 
                        revenue: 0, 
                        count: new Set(), 
                        transactions: []
                    };
                }
                officerMap[officerName].revenue += itemTotal;
                officerMap[officerName].count.add(item.receipt_no);
                officerMap[officerName].transactions.push(item);
            });

            const receipts = Object.values(receiptsMap);
            const count = receipts.length;
            const totalRevenue = receipts.reduce((sum, r) => sum + r.total, 0);
            const avgValue = count > 0 ? (totalRevenue / count) : 0;

            document.getElementById('statCount').innerText = count;
            document.getElementById('statRevenue').innerText = `Ksh ${totalRevenue.toLocaleString()}`;
            document.getElementById('statAvg').innerText = `Ksh ${Math.round(avgValue).toLocaleString()}`;

            const listContainer = document.getElementById('statsList');
            listContainer.innerHTML = '';
            if (count === 0) {
                listContainer.innerHTML = '<p class="text-gray-400 text-sm italic text-center py-4">No receipts found for this date.</p>';
            } else {
                receipts.sort((a, b) => {
                    const rA = parseInt(a.receipt_no.replace(/\D/g, '')) || 0;
                    const rB = parseInt(b.receipt_no.replace(/\D/g, '')) || 0;
                    return rB - rA;
                });
                receipts.forEach(r => {
                    const div = document.createElement('div');
                    div.className = "flex justify-between items-center bg-gray-50 dark:bg-gray-700 p-2 rounded-lg border-l-2 border-brand-500 mb-1.5";
                    div.innerHTML = `
                        <div>
                            <div class="text-[10px] font-bold text-gray-700 dark:text-gray-200">#${r.receipt_no} <span class="text-gray-400 dark:text-gray-500 font-normal">| ${r.time || 'N/A'}</span></div>
                            <div class="text-[10px] text-gray-500 dark:text-gray-400 truncate w-24">${r.name}</div>
                        </div>
                        <div class="font-bold text-gray-800 dark:text-gray-100 text-xs">Ksh ${r.total.toLocaleString()}</div>
                    `;
                    listContainer.appendChild(div);
                });
            }

            updateSalesChart(receipts);
            renderOfficerLeaderboard(officerMap);

        } catch (e) {
            console.error("Stats Fetch Error", e);
            document.getElementById('statsList').innerHTML = '<p class="text-red-400 text-sm text-center">Failed to connect to database.</p>';
        }
    }

    function renderOfficerLeaderboard(officerMap) {
        const container = document.getElementById('officerLeaderboard');
        container.innerHTML = '';
        
        const officers = Object.values(officerMap).sort((a, b) => b.revenue - a.revenue);
        
        if (officers.length === 0) {
            container.innerHTML = '<p class="text-gray-400 text-sm italic">No sales data recorded.</p>';
            return;
        }

        officers.forEach((officer, index) => {
            const el = document.createElement('div');
            el.className = "flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-white dark:hover:bg-gray-700 border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition cursor-pointer group";
            
            let rankIcon = `<span class="text-gray-400 font-mono w-6 text-center text-sm font-bold">#${index + 1}</span>`;
            if (index === 0) rankIcon = `<i class="fas fa-medal text-yellow-500 w-6 text-center text-lg"></i>`;
            if (index === 1) rankIcon = `<i class="fas fa-medal text-gray-400 w-6 text-center text-lg"></i>`;
            if (index === 2) rankIcon = `<i class="fas fa-medal text-amber-700 w-6 text-center text-lg"></i>`;

            el.innerHTML = `
                <div class="flex items-center gap-3">
                    ${rankIcon}
                    <div>
                        <div class="font-bold text-gray-800 dark:text-gray-100 text-sm">${officer.name}</div>
                        <div class="text-xs text-gray-500 dark:text-gray-400">${officer.count.size} Receipt(s)</div>
                    </div>
                </div>
                <div class="flex items-center gap-3">
                    <div class="text-right">
                        <div class="font-bold text-brand-600 dark:text-brand-400 text-sm">Ksh ${officer.revenue.toLocaleString()}</div>
                    </div>
                    <i class="fas fa-chevron-right text-gray-300 group-hover:text-brand-500 transition text-xs"></i>
                </div>
            `;
            
            el.addEventListener('click', () => {
                showOfficerDetails(officer);
            });
            
            container.appendChild(el);
        });
    }

    function showOfficerDetails(officer) {
        document.getElementById('modalOfficerName').textContent = officer.name;
        document.getElementById('modalOfficerRevenue').textContent = `Ksh ${officer.revenue.toLocaleString()}`;
        document.getElementById('modalOfficerCount').textContent = officer.count.size;
        
        const list = document.getElementById('modalOfficerList');
        list.innerHTML = '';
        
        officer.transactions.sort((a,b) => b.receipt_no.localeCompare(a.receipt_no));
        
        officer.transactions.forEach(tx => {
            const itemTotal = (parseFloat(tx.qty) || 0) * (parseFloat(tx.price) || 0);
            
            const item = document.createElement('div');
            item.className = "bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-100 dark:border-gray-600 text-xs";
            item.innerHTML = `
                <div class="flex justify-between items-center mb-1 pb-1 border-b border-gray-200 dark:border-gray-600">
                    <span class="font-bold text-brand-600 dark:text-brand-400 font-mono">#${tx.receipt_no}</span>
                    <span class="text-gray-400">${tx.date}</span>
                </div>
                <div class="flex justify-between mb-1">
                     <span class="text-gray-800 dark:text-gray-200 font-semibold">${tx.name}</span>
                     <span class="text-gray-500 dark:text-gray-400 font-mono">${tx.phone || 'No Phone'}</span>
                </div>
                <div class="bg-white dark:bg-gray-800 p-2 rounded border border-dashed border-gray-200 dark:border-gray-600">
                    <div class="flex justify-between">
                         <span class="font-bold text-gray-700 dark:text-gray-300">${tx.model}</span>
                         <span class="font-bold text-gray-800 dark:text-gray-100">Ksh ${itemTotal.toLocaleString()}</span>
                    </div>
                    ${tx.imei ? `<div class="text-[10px] text-gray-400 font-mono mt-0.5">IMEI: ${tx.imei}</div>` : ''}
                </div>
            `;
            list.appendChild(item);
        });
        
        document.getElementById('officerModal').classList.remove('hidden');
    }

    function updateSalesChart(data) {
        const ctx = document.getElementById('dailySalesChart').getContext('2d');
        if (state.salesChart) state.salesChart.destroy();

        const hours = Array(12).fill(0);
        const labels = [];

        for (let i = 8; i <= 20; i++) {
            const suffix = i >= 12 ? 'PM' : 'AM';
            const h = i > 12 ? i - 12 : i;
            labels.push(`${h}${suffix}`);
        }

        data.forEach(item => {
            if (item.time) {
                let h = 0;
                const parts = item.time.split(/[:\s]/);
                let hourVal = parseInt(parts[0]);
                const ampm = parts.length > 2 ? parts[2] : null;

                if (ampm && ampm.toUpperCase() === 'PM' && hourVal !== 12) hourVal += 12;
                if (ampm && ampm.toUpperCase() === 'AM' && hourVal === 12) hourVal = 0;

                const index = hourVal - 8;
                if (index >= 0 && index < hours.length) {
                    hours[index] += item.total;
                }
            }
        });

        state.salesChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Revenue (Ksh)',
                    data: hours,
                    backgroundColor: 'rgba(59, 130, 196, 0.6)', 
                    borderColor: 'rgba(31, 92, 163, 1)',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { 
                        beginAtZero: true, 
                        grid: { color: 'rgba(200, 200, 200, 0.1)' },
                        ticks: { color: '#9ca3af' }
                    },
                    x: { 
                        grid: { display: false },
                        ticks: { color: '#9ca3af' }
                    }
                }
            }
        });
    }

    document.getElementById('statsDateInput').addEventListener('change', (e) => {
        updateStatsDashboard(e.target.value);
    });

    // --- DRAFTS ---
    document.getElementById('saveDraftBtn').addEventListener('click', () => {
        const name = document.getElementById('customerName').value;
        if (!name) return showNotification("Enter Name to Save Draft", "error");

        const drafts = JSON.parse(localStorage.getItem('talishaDrafts') || '[]');
        const currentSession = JSON.parse(localStorage.getItem('talishaSession'));
        currentSession.timestamp = new Date();
        currentSession.draftId = Date.now();

        drafts.push(currentSession);
        localStorage.setItem('talishaDrafts', JSON.stringify(drafts));
        updateDraftBadge();
        showNotification("Draft Saved to Local Storage");
    });

    document.getElementById('loadDraftsBtn').addEventListener('click', () => {
        const drafts = JSON.parse(localStorage.getItem('talishaDrafts') || '[]');
        const list = document.getElementById('draftsList');
        list.innerHTML = '';

        if (!drafts.length) list.innerHTML = '<p class="text-gray-400 text-center py-4">No drafts found.</p>';

        drafts.forEach((d, idx) => {
            const el = document.createElement('div');
            el.className = "flex justify-between items-center bg-gray-50 dark:bg-gray-700 p-3 rounded-lg border border-gray-100 dark:border-gray-600";
            el.innerHTML = `
                <div>
                    <p class="font-bold text-gray-800 dark:text-gray-200">${d.name}</p>
                    <p class="text-xs text-gray-500 dark:text-gray-400">${new Date(d.timestamp).toLocaleString()}</p>
                </div>
                <div>
                    <button class="text-brand-600 font-bold text-sm mr-3 hover:underline load-trigger">Load</button>
                    <button class="text-red-400 hover:text-red-600 delete-trigger"><i class="fas fa-trash"></i></button>
                </div>
            `;
            el.querySelector('.load-trigger').onclick = () => {
                localStorage.setItem('talishaSession', JSON.stringify(d));
                loadSession();
                document.getElementById('draftsModal').classList.add('hidden');
                showNotification("Draft Loaded");
            };
            el.querySelector('.delete-trigger').onclick = () => {
                drafts.splice(idx, 1);
                localStorage.setItem('talishaDrafts', JSON.stringify(drafts));
                document.getElementById('loadDraftsBtn').click();
                updateDraftBadge();
            };
            list.appendChild(el);
        });
        document.getElementById('draftsModal').classList.remove('hidden');
    });

    function updateDraftBadge() {
        const len = JSON.parse(localStorage.getItem('talishaDrafts') || '[]');
        const bg = document.getElementById('draftsBadge');
        if (len.length) {
            bg.textContent = len.length;
            bg.classList.remove('hidden');
        } else {
            bg.classList.add('hidden');
        }
    }
    document.getElementById('closeDraftsModalBtn').addEventListener('click', () => document.getElementById('draftsModal').classList.add('hidden'));

    // --- NEW SALE ---
    document.getElementById('newSaleBtn').addEventListener('click', () => {
        if (!window.confirmUnsavedAbandonment()) return;

        localStorage.removeItem('talishaSession');

        // OPTIMISTIC LOCAL ADVANCEMENT FOR RAPID MODE
        // This solves the race condition of clicking 'save' before the server responds
        const currentReceipt = document.getElementById('receiptNumber').value;
        if (currentReceipt && currentReceipt !== '...') {
            const baseStr = currentReceipt.replace(/[0-9]/g, '');
            const numStr = currentReceipt.replace(/[^0-9]/g, '');
            if (numStr) {
                const nextNum = parseInt(numStr, 10) + 1;
                document.getElementById('receiptNumber').value = baseStr + nextNum.toString().padStart(numStr.length, '0');
            }
        } else {
            document.getElementById('receiptNumber').value = '...';
        }

        document.getElementById('customerName').value = '';
        document.getElementById('customerPhone').value = '';
        document.getElementById('customerId').value = '';
        document.getElementById('notes').value = '';
        document.getElementById('photoInput').value = '';
        document.getElementById('frontOfficer').value = ''; 
        document.getElementById('nokName').value = '';
        document.getElementById('nokPhone').value = '';
        document.getElementById('warranty').value = '';
        document.getElementById('aiStatus').innerHTML = '';
        document.getElementById('itemsContainer').innerHTML = '';
        addItemRow();
        fetchLastReceipt();
        document.getElementById('receiptDate').value = new Date().toISOString().split('T')[0];
        
        state.isTransactionSaved = false; 
        updatePreview();
    });

    document.getElementById('printBtn').addEventListener('click', () => window.print());

    // --- DOWNLOAD WITH AUTH ---
    document.getElementById('downloadBtn').addEventListener('click', async function() {
        if(!window.__receiptFresh && !state.isTransactionSaved){ showNotification('Fetching a fresh receipt number… try again in a moment.','error'); fetchLastReceipt(); return; }
        const btn = this;
        const originalBtn = btn.innerHTML;

        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Saving...`;
        const saveResult = await saveTransaction();

        if (!saveResult) {
            btn.innerHTML = originalBtn;
            return;
        }

        if (saveResult.isDuplicate) {
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Rendering (Duplicate - Not Saved)...`;
        } else {
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Rendering...`;
        }

        const el = document.getElementById('receiptPreview');

        html2canvas(el, {
            scale: 4,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff'
        }).then(canvas => {
            const a = document.createElement('a');
            a.download = `Talisha_Receipt_${document.getElementById('receiptNumber').value}.png`;
            a.href = canvas.toDataURL('image/png', 1.0);
            a.click();
            btn.innerHTML = originalBtn;
            
            if (!saveResult.isDuplicate) {
                window.TrustManager.recordAction('good', 'Saved via Download Button');
                finalizeTransaction(saveResult.historyEntry);
            } else {
                showNotification("Downloaded! (Not saved to database due to duplicate)", "error");
            }
        }).catch(err => {
            console.error("Image generation failed:", err);
            showNotification("Image generation failed. Try standard print.", "error");
            btn.innerHTML = originalBtn;
        });
    });

    // --- COPY WITH AUTH ---
    document.getElementById('copyBtn').addEventListener('click', async function() {
        if(!window.__receiptFresh && !state.isTransactionSaved){ showNotification('Fetching a fresh receipt number… try again in a moment.','error'); fetchLastReceipt(); return; }
        const btn = this;
        const originalText = btn.innerHTML;

        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        const saveResult = await saveTransaction();

        if (!saveResult) {
            btn.innerHTML = originalText;
            return;
        }

        if (saveResult.isDuplicate) {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Copying (Duplicate - Not Saved)...';
        } else {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Copying...';
        }

        const receipt = document.getElementById('receiptPreview');

        html2canvas(receipt, {
            scale: 3,
            logging: false,
            useCORS: true,
            backgroundColor: '#ffffff'
        }).then(canvas => {
            canvas.toBlob(blob => {
                try {
                    const item = new ClipboardItem({ "image/png": blob });
                    navigator.clipboard.write([item]).then(() => {
                        if (saveResult.isDuplicate) {
                            showNotification('Image copied! (Not saved to database due to duplicate)', 'error');
                        } else {
                            showNotification('Image copied to clipboard!');
                            window.TrustManager.recordAction('good', 'Saved via Copy Button');
                            finalizeTransaction(saveResult.historyEntry);
                        }
                    }).catch(err => {
                        console.error('Clipboard write failed:', err);
                        showNotification('Failed to copy. Try downloading instead.', 'error');
                    });
                } catch (err) {
                    console.error('Clipboard Item creation failed:', err);
                    showNotification('Browser not supported for direct copy.', 'error');
                }
                btn.innerHTML = originalText;
            });
        }).catch(err => {
            console.error('Canvas capture failed:', err);
            showNotification('Failed to capture receipt.', 'error');
            btn.innerHTML = originalText;
        });
    });

           // --- FORCE QR FETCH BUTTON (in development) ---
    document.getElementById('forceQrBtn').addEventListener('click', async function () {
        const btn = this;
        if (btn.disabled) return;
        const orig = btn.innerHTML, t0 = Date.now();

        // spinner starts instantly so the click always feels registered
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Fetching QR...</span><span class="dev-tag">In development</span>';

        try {
            const rn = document.getElementById('receiptNumber').value;
            console.log('[ShowQR] clicked. receipt:', rn, 'saved:', state.isTransactionSaved);

            if (!rn || rn === '...') return showNotification('QR not shown: no receipt number yet.', 'error');
            if (!state.isTransactionSaved) return showNotification('QR not shown: save this receipt first (Download or Copy), then press Show QR.', 'error');
            if (typeof QRCode === 'undefined') return showNotification('QR not shown: the QR library did not load. Refresh the page.', 'error');

            const queued = window.RapidSyncManager && window.RapidSyncManager.getQueue().some(q => q.payload && q.payload[0] && q.payload[0].receipt_no === rn);
            if (queued) showNotification('Note: this receipt is still syncing, so scanning the QR may say "not found" until it finishes.', 'info');

                        const t = await Promise.race([
                __authRaw('generateVerificationToken', { receipt_no: rn }),
                new Promise((_, rej) => setTimeout(() => rej(new Error('the server took too long to respond')), 30000))
            ]);
            console.log('[ShowQR] server reply:', t);

            if (!t || t.status !== 'success' || !t.token) { qrFail((t && t.message) || 'the server did not return a token'); return; }
            renderTinyQR(rn, t.token);
            const box = document.getElementById('receiptQrCode');
            if (!box || !box.querySelector('canvas,img')) { qrFail('the QR could not be drawn'); return; }
            showNotification('QR loaded.', 'success');
        } catch (e) {
            console.error('[ShowQR] error:', e);
            qrFail(e.message || 'network error');
        } finally {
            const wait = 700 - (Date.now() - t0);
            if (wait > 0) await new Promise(r => setTimeout(r, wait));
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    });

    // --- SEARCH TABS ---
    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-content').forEach(d => d.classList.add('hidden'));
            document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));

            const tabId = btn.dataset.tab;
            document.getElementById(tabId).classList.remove('hidden');
            btn.classList.add('active');

            if (tabId === 'stats') {
                updateStatsDashboard(document.getElementById('statsDateInput').value);
            }
            if (tabId === 'stock-sync') {
                StockSyncManager.renderLog();
            }
        });
    });

    document.getElementById('searchInput').addEventListener('keypress', function(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            document.getElementById('doSearchBtn').click();
        }
    });

    // --- SEARCH WITH AUTH ---
    document.getElementById('doSearchBtn').addEventListener('click', async () => {
        const q = document.getElementById('searchInput').value;
        if (!q) return;

        document.getElementById('searchLoader').classList.remove('hidden');
        document.getElementById('searchResultsContainer').classList.add('hidden');
        document.getElementById('searchMessage').classList.add('hidden');
        document.getElementById('searchResultsTitle').classList.remove('hidden');

        try {
            const data = await authenticatedFetch('searchReceipts', { query: q });

            if (data.status === 'success' && data.results.length) {
                state.searchResults = data.results;
                renderSearch();
            } else {
                document.getElementById('searchMessage').textContent = "No receipts found.";
                document.getElementById('searchMessage').classList.remove('hidden');
            }
        } catch (e) {
            document.getElementById('searchMessage').textContent = "Connection Error.";
            document.getElementById('searchMessage').classList.remove('hidden');
        } finally {
            document.getElementById('searchLoader').classList.add('hidden');
        }
    });

    // --- RENDER SEARCH ---
    function renderSearch() {
        const flatData = state.searchResults;
        const grouped = {};
        flatData.forEach(r => {
            if (!grouped[r.receipt_no]) {
                grouped[r.receipt_no] = { ...r, items: [], total: 0 };
            }
            grouped[r.receipt_no].items.push(r);
            grouped[r.receipt_no].total += (parseFloat(r.qty) * parseFloat(r.price));
        });

        const container = document.getElementById('searchResultsContainer');
        container.innerHTML = '';
        container.classList.remove('hidden');

        if (state.viewMode === 'grid') {
            container.className = "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6";
            Object.values(grouped).forEach(r => {
                let itemsHtml = '';
                r.items.forEach(item => {
                    itemsHtml += `
                        <div class="flex justify-between text-xs py-1 border-b border-gray-50 dark:border-gray-700 last:border-0">
                            <div>
                                <span class="font-bold text-gray-700 dark:text-gray-300">${item.qty}x</span> 
                                <span class="text-gray-600 dark:text-gray-400">${item.model}</span>
                                ${item.imei ? `<div class="text-[10px] text-gray-400 dark:text-gray-500 font-mono mt-0.5">IMEI: ${item.imei}</div>` : ''} 
                            </div>
                            <div class="text-gray-800 dark:text-gray-200 font-medium">${(item.qty * item.price).toLocaleString()}</div>
                        </div>
                    `;
                });

                const card = document.createElement('div');
                card.className = "bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 result-card flex flex-col h-full";
                card.innerHTML = `
                    <div class="flex justify-between items-start mb-3 pb-3 border-b border-gray-100 dark:border-gray-700">
                        <div><span class="inline-block bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 text-xs font-bold px-2 py-1 rounded-md mb-1">#${r.receipt_no}</span><div class="text-xs text-gray-400">${new Date(r.date).toLocaleDateString()}</div></div>
                        <div class="text-right"><div class="text-xs font-bold text-gray-700 dark:text-gray-300">Served By</div><div class="text-xs text-gray-500 dark:text-gray-400">${r.user || 'Admin'}</div></div>
                    </div>
                    <div class="mb-3">
                        <div class="font-bold text-sm text-gray-800 dark:text-gray-100 uppercase">${r.name}</div>
                        <div class="text-[11px] text-gray-500 dark:text-gray-400 font-medium">Phone: ${r.phone || 'N/A'}</div>
                        <div class="text-[11px] text-gray-500 dark:text-gray-400 font-medium">ID: ${r.id || 'N/A'}</div>
                    </div>
                    <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-2 mb-3 flex-grow overflow-y-auto max-h-[120px]">${itemsHtml}</div>
                    <div class="mt-auto pt-2 border-t border-gray-100 dark:border-gray-700">
                        <div class="flex justify-between items-end mb-3"><span class="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Total Paid</span><span class="text-lg font-bold text-brand-600 dark:text-brand-400">Ksh ${r.total.toLocaleString()}</span></div>
                        <button class="w-full brand-btn !py-2 text-sm load-btn bg-gray-800 dark:bg-gray-600">View & Load</button>
                    </div>
                `;
                card.querySelector('.load-btn').onclick = () => loadReceiptToForm(r);
                container.appendChild(card);
            });
        } else {
            container.className = "bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-x-auto min-w-full";
            let tableHtml = `
                <table class="min-w-full text-sm text-left">
                    <thead class="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 font-bold uppercase text-[10px] tracking-wider">
                        <tr>
                            <th class="px-6 py-4">Receipt</th>
                            <th class="px-6 py-4">Date / Server</th>
                            <th class="px-6 py-4">Customer Details</th>
                            <th class="px-6 py-4">Products Breakdown</th>
                            <th class="px-6 py-4 text-right">Total</th>
                            <th class="px-6 py-4 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100 dark:divide-gray-700">
            `;
            Object.values(grouped).forEach(r => {
                let productsSummary = r.items.map(i => `
                    <div class="mb-1">
                        <b>${i.qty}x</b> ${i.model}
                        ${i.imei ? `<br><span class="text-[9px] text-gray-400 dark:text-gray-500 font-mono">SN: ${i.imei}</span>` : ''}
                    </div>`).join('');

                tableHtml += `
                    <tr class="hover:bg-gray-50 dark:hover:bg-gray-700 transition border-b border-gray-50 dark:border-gray-700 last:border-0">
                        <td class="px-6 py-4 align-top">
                            <span class="bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 px-2 py-1 rounded font-bold font-mono">#${r.receipt_no}</span>
                        </td>
                        <td class="px-6 py-4 align-top">
                            <div class="text-gray-800 dark:text-gray-200 font-medium">${new Date(r.date).toLocaleDateString()}</div>
                            <div class="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase mt-1">By: ${r.user || 'Admin'}</div>
                        </td>
                        <td class="px-6 py-4 align-top">
                            <div class="font-bold text-gray-800 dark:text-gray-200 uppercase">${r.name}</div>
                            <div class="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">Ph: ${r.phone || 'N/A'}</div>
                            <div class="text-[11px] text-gray-500 dark:text-gray-400">ID: ${r.id || 'N/A'}</div>
                        </td>
                        <td class="px-6 py-4 align-top">
                            <div class="text-[11px] text-gray-600 dark:text-gray-300">${productsSummary}</div>
                        </td>
                        <td class="px-6 py-4 align-top text-right font-bold text-brand-600 dark:text-brand-400">
                            Ksh ${r.total.toLocaleString()}
                        </td>
                        <td class="px-6 py-4 align-top text-center">
                            <button class="text-brand-600 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-200 text-xs font-bold uppercase view-table-btn" data-id="${r.receipt_no}">View</button>
                        </td>
                    </tr>
                `;
            });
            tableHtml += `</tbody></table>`;
            container.innerHTML = tableHtml;
            container.querySelectorAll('.view-table-btn').forEach(btn => {
                btn.onclick = () => {
                    const r = grouped[btn.dataset.id];
                    loadReceiptToForm(r);
                }
            });
        }
    }

    document.getElementById('viewGridBtn').addEventListener('click', function() {
        state.viewMode = 'grid';
        this.classList.add('active');
        document.getElementById('viewTableBtn').classList.remove('active');
        if (state.searchResults.length) renderSearch();
    });

    document.getElementById('viewTableBtn').addEventListener('click', function() {
        state.viewMode = 'table';
        this.classList.add('active');
        document.getElementById('viewGridBtn').classList.remove('active');
        if (state.searchResults.length) renderSearch();
    });

    function loadReceiptToForm(r) {
        document.querySelector('[data-tab="receipts"]').click();
        document.getElementById('customerName').value = r.name;
        document.getElementById('customerPhone').value = r.phone;
        document.getElementById('receiptNumber').value = r.receipt_no;
        document.getElementById('user').value = r.user;
        document.getElementById('customerId').value = r.id || '';
        document.getElementById('frontOfficer').value = r.front_officer || ''; 
        document.getElementById('nokName').value = r.nok_name || '';
        document.getElementById('nokPhone').value = r.nok_phone || '';
        document.getElementById('warranty').value = r.warranty || '';
        document.getElementById('itemsContainer').innerHTML = '';
        
        state.isTransactionSaved = true; 
        
        r.items.forEach(i => addItemRow(i.model, i.imei, i.price, i.qty));
        updatePreview();
        saveSession();
        showNotification(`Loaded Receipt #${r.receipt_no}`);
        // --- NEW: FETCH OR GENERATE QR TOKEN FOR LOADED RECEIPT ---
        authenticatedFetch('generateVerificationToken', { receipt_no: r.receipt_no })
            .then(tokenData => {
                if(tokenData.status === 'success') {
                    renderTinyQR(r.receipt_no, tokenData.token);
                }
                       }).catch(e => qrFail(e.message || 'network error'));
        // ----------------------------------------------------------
    }

    // --- SCANNER ---
    document.getElementById('itemsContainer').addEventListener('click', (e) => {
        const btn = e.target.closest('.scan-btn');
        if (btn) {
            state.activeScanInput = btn.previousElementSibling;
            document.getElementById('scannerModal').classList.remove('hidden');

            if (!state.html5QrCode) state.html5QrCode = new Html5Qrcode("qr-reader");

            state.html5QrCode.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: 250 },
                (txt) => {
                    state.activeScanInput.value = txt;
                    updatePreview();
                    saveSession();
                    state.html5QrCode.stop();
                    document.getElementById('scannerModal').classList.add('hidden');
                }
            ).catch(err => console.log(err));
        }
    });

    document.getElementById('closeScannerBtn').addEventListener('click', () => {
        if (state.html5QrCode) state.html5QrCode.stop();
        document.getElementById('scannerModal').classList.add('hidden');
    });

    // --- LOGOUT WITH SESSION CLEANUP ---
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try {
            await authenticatedFetch('logout');
        } catch (e) {
            console.error("Logout error:", e);
        } finally {
            clearSession();
            window.location.href = CONFIG.LOGIN_PAGE;
        }
    });

    // --- INITIALIZE ---
    fetchLastReceipt();
    loadSession();
    updateDraftBadge();

    ['customerName', 'customerPhone', 'receiptDate', 'user', 'notes', 'customerId', 'nokName', 'nokPhone', 'warranty'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            state.isTransactionSaved = false; 
            updatePreview();
            saveSession();
        });
    });
    // <select> fires "change" reliably across browsers
    document.getElementById('warranty').addEventListener('change', () => {
        state.isTransactionSaved = false;
        updatePreview();
        saveSession();
    });

    // =================================================================
    // ===       PERSISTENT NOTIFICATION SYSTEM (LOCAL STORAGE)      ===
    // =================================================================

    const POLLING_INTERVAL_MS = 45000;
    const LOCAL_NOTIF_KEY = 'talisha_persistent_notifications';

    function initializeNotificationSystem() {
        if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
                if (permission === "granted") {
                    console.log("Notification permission granted!");
                }
            });
        }

        renderPersistentNotifications();

        if (window.TALISHA_SESSION_TOKEN) {
            pollForNotifications();
            setInterval(() => {
                if (window.TALISHA_SESSION_TOKEN) {
                    pollForNotifications();
                }
            }, POLLING_INTERVAL_MS);
        }
    }

    async function pollForNotifications() {
        try {
            const data = await authenticatedFetch('checkNotifications');
            
            if (data.status === 'success' && data.notifications.length > 0) {
                const existing = getStoredNotifications();
                const newItems = [];

                data.notifications.forEach(notif => {
                    notif.id = notif.id || 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
                    if (!existing.find(e => e.id === notif.id)) {
                        newItems.push(notif);
                    }
                });

                if (newItems.length > 0) {
                    saveNotificationsToStorage([...newItems, ...existing]); 
                    renderPersistentNotifications();
                    playBeep();
                    
                    if (Notification.permission === "granted") {
                        const timeStr = newItems[0].timestamp ? new Date(newItems[0].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                        new Notification(newItems[0].title, { 
                            body: newItems[0].body + (timeStr ? ` (${timeStr})` : ''), 
                            icon: '/images/icon-192.png' 
                        });
                    }
                }
            }
        } catch (error) {
            console.warn("Polling skipped");
        }
    }

    function getStoredNotifications() {
        return JSON.parse(localStorage.getItem(LOCAL_NOTIF_KEY) || '[]');
    }

    function saveNotificationsToStorage(items) {
        localStorage.setItem(LOCAL_NOTIF_KEY, JSON.stringify(items));
    }

    function removeNotificationFromStorage(id) {
        const items = getStoredNotifications();
        const filtered = items.filter(i => i.id !== id);
        saveNotificationsToStorage(filtered);
    }

    function renderPersistentNotifications() {
        const items = getStoredNotifications();
        
        items.forEach(item => {
            if (!document.querySelector(`.notification-toast[data-id="${item.id}"]`)) {
                showNotification(
                    `🔔 ${item.title}: ${item.body}`, 
                    item.type || 'success', 
                    item.id,
                    item.timestamp 
                );
            }
        });
    }

    function playBeep() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = 800;
            gain.gain.value = 0.05;
            osc.start();
            osc.stop(ctx.currentTime + 0.2);
        } catch(e) {}
    }

    // ============================================================================
    // MODIFIED NOTIFICATION UI FUNCTION (WITH INBOX HOOK)
    // ============================================================================
    function showNotification(msg, type = 'success', id = null, timestamp = null) {
        
        if(window.addToInbox) {
             window.addToInbox(msg, type, timestamp);
             islandShow(msg, type, id, timestamp);
             return;
        }

        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = "fixed top-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none";
            document.body.appendChild(container);
        }

        const el = document.createElement('div');
        el.className = `notification-toast pointer-events-auto min-w-[300px] max-w-sm w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border-l-4 transform transition-all duration-300 translate-x-full opacity-0 flex items-start p-4 ${type === 'success' ? 'border-brand-500' : type === 'info' ? 'border-blue-500' : 'border-red-500'}`;
        
        let iconClass = 'fa-check-circle text-brand-500';
        if (type === 'error') iconClass = 'fa-exclamation-circle text-red-500';
        if (type === 'info') iconClass = 'fa-info-circle text-blue-500';

        const toastId = id || 'toast-' + Date.now();
        el.dataset.id = toastId;

        let timeHtml = '';
        if (timestamp) {
            try {
                const dateObj = new Date(timestamp);
                if (!isNaN(dateObj.getTime())) {
                    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    timeHtml = `<p class="text-xs text-gray-400 mt-1 text-right border-t border-gray-100 dark:border-gray-700 pt-1">${timeStr}</p>`;
                }
            } catch(e) {}
        }

        el.innerHTML = `
            <div class="flex-shrink-0 pt-0.5">
                <i class="fas ${iconClass} text-lg"></i>
            </div>
            <div class="ml-3 w-0 flex-1">
                <p class="text-sm font-medium text-gray-900 dark:text-gray-100 break-words">${msg}</p>
                ${timeHtml}
            </div>
            <div class="ml-4 flex-shrink-0 flex">
                <button class="bg-white dark:bg-gray-800 rounded-md inline-flex text-gray-400 hover:text-gray-500 focus:outline-none close-toast-btn">
                    <span class="sr-only">Close</span>
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        container.appendChild(el);

        requestAnimationFrame(() => {
            el.classList.remove('translate-x-full', 'opacity-0');
        });

        el.querySelector('.close-toast-btn').addEventListener('click', () => {
            closeNotification(el, id);
        });

        if (!id) {
             setTimeout(() => closeNotification(el, null), 3000); 
        }
    }

    function closeNotification(el, storageId) {
        el.classList.add('translate-x-full', 'opacity-0');
        setTimeout(() => {
            if(el.parentNode) el.parentNode.removeChild(el);
        }, 300);

        if (storageId) {
            removeNotificationFromStorage(storageId);
        }
    }

    // ============================================================================
    // NEW: INBOX FUNCTIONALITY
    // ============================================================================
    let inboxData = [];

    window.toggleInbox = function() {
        const panel = document.getElementById('inboxPanel');
        const overlay = document.getElementById('inboxOverlay');
        
        if (panel.style.right === '0px') {
            panel.style.right = '-450px';
            overlay.classList.add('hidden');
        } else {
            panel.style.right = '0px';
            overlay.classList.remove('hidden');
            renderInbox(); 
        }
    };

    window.addToInbox = function(msg, type, timestamp = null) {
        const lastItem = inboxData[0];
        if (lastItem && lastItem.message === msg && (Date.now() - lastItem.receivedAt) < 2000) {
            return;
        }

        const newItem = {
            id: Date.now() + Math.random(),
            message: msg,
            type: type,
            read: false, 
            timestamp: timestamp ? new Date(timestamp) : new Date(),
            receivedAt: Date.now()
        };
        
        inboxData.unshift(newItem);
        if (inboxData.length > 50) inboxData.pop();

        updateInboxBadge();
        
        const panel = document.getElementById('inboxPanel');
        if (panel && panel.style.right === '0px') {
            renderInbox();
        }
    };

    function updateInboxBadge() {
        const unreadCount = inboxData.filter(i => !i.read).length;
        const badge = document.getElementById('inboxBadge');
        const textCount = document.getElementById('inboxCountText');

        if (unreadCount > 0) {
            badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
            badge.classList.remove('hidden');
            if(textCount) textCount.textContent = `${unreadCount} Unread`;
        } else {
            badge.classList.add('hidden');
            if(textCount) textCount.textContent = `All caught up`;
        }
    }

    function renderInbox() {
        const container = document.getElementById('inboxList');
        if (!container) return;
        
        container.innerHTML = '';

        if (inboxData.length === 0) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center h-40 text-gray-400">
                    <i class="fas fa-bell-slash text-2xl mb-2 opacity-50"></i>
                    <p class="text-sm italic">No notifications yet</p>
                </div>`;
            return;
        }

        inboxData.forEach(item => {
            const div = document.createElement('div');
            div.className = `inbox-item ${!item.read ? 'unread' : 'read'}`;
            
            let iconHtml = '<i class="fas fa-check-circle text-brand-500 mr-2"></i>';
            if (item.type === 'error') iconHtml = '<i class="fas fa-exclamation-circle text-red-500 mr-2"></i>';
            if (item.type === 'info') iconHtml = '<i class="fas fa-info-circle text-blue-500 mr-2"></i>';

            div.innerHTML = `
                <div class="inbox-msg text-sm leading-tight">
                    ${iconHtml} ${item.message}
                </div>
                <div class="inbox-time">
                    ${item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            `;

            div.addEventListener('click', () => {
                if (!item.read) {
                    item.read = true;
                    updateInboxBadge();
                    renderInbox(); 
                }
            });

            container.appendChild(div);
        });
    }

    window.markAllRead = function() {
        inboxData.forEach(i => i.read = true);
        updateInboxBadge();
        renderInbox();
    };

    window.clearInbox = function() {
        if (inboxData.length === 0) return;
        if (confirm("Are you sure you want to clear all notifications?")) {
            inboxData = [];
            updateInboxBadge();
            renderInbox();
        }
    };

// ============================================================================
// UPDATED: STOCK SYNC MANAGER (WITH GLOBAL DASHBOARD & DEEP AUDIT)
// ============================================================================
window.StockSyncManager = {
    STORAGE_KEY: 'talisha_stock_sync_queue',

    getQueue: function() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
    },

    setQueue: function(queue) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(queue));
        this.renderLog();
        this.updateStats();
    },

    queueReceipt: function(items) {
        const queue = this.getQueue();
        const receiptNo = document.getElementById('receiptNumber').value;
        
        items.forEach(item => {
            if (item.imei && item.imei.trim() !== '') {
                queue.unshift({
                    id: Date.now() + Math.random(),
                    receiptNo: receiptNo,
                    imei: item.imei,
                    timestamp: new Date().toISOString(),
                    status: 'pending', 
                    message: 'Queued for sync',
                    attempts: 0
                });
            }
        });
        
        this.setQueue(queue);
        this.processQueue();
    },

    processQueue: function() {
        const queue = this.getQueue();
        const pending = queue.filter(item => item.status === 'pending');

        if (pending.length === 0) {
             this.updateStats(); 
             return; 
        }

        const item = pending[0]; 
        item.status = 'processing';
        item.message = 'Syncing...';
        this.setQueue(queue); 

        this.syncItem(item); 
    },

    syncItem: async function(item) {
        try {
            const response = await fetch(CONFIG.STOCK_SCRIPT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({
                    action: 'markImeiSold',
                    imei: item.imei
                })
            });

            const result = await response.json();
            const queue = this.getQueue();
            const currentItem = queue.find(i => i.id === item.id);

            if (!currentItem) return;

            const isAlreadySold = result.message && result.message.toLowerCase().includes("sold");

            if (result.status === 'success' || isAlreadySold) {
                currentItem.status = 'success';
                currentItem.message = isAlreadySold ? 'Already Sold (Skipped)' : 'Synced Successfully';
                
                if (currentItem.attempts > 0) {
                    this.reportToCloud(item, 'FIXED', 'Recovered by Deep Audit');
                }
            } else {
                currentItem.status = 'failed';
                currentItem.message = result.message || 'Unknown Error';
                currentItem.attempts++;
            }
            
            this.setQueue(queue);
            setTimeout(() => this.processQueue(), 50); 

        } catch (error) {
            const queue = this.getQueue();
            const currentItem = queue.find(i => i.id === item.id);
            if (currentItem) {
                currentItem.status = 'failed'; 
                currentItem.message = 'Network Error (Skipped)';
            }
            this.setQueue(queue);
            setTimeout(() => this.processQueue(), 1000); 
        }
    },

    reportToCloud: async function(item, status, message) {
        try {
            await authenticatedFetch('logSyncEvent', {
                receipt_no: item.receiptNo,
                imei: item.imei,
                status: status,
                message: message
            });
        } catch (e) {
            console.warn("Could not report sync status to cloud:", e);
        }
    },

    fetchGlobalFailures: async function() {
        showNotification("Fetching cloud logs...", "info");
        try {
            const result = await authenticatedFetch('getGlobalSyncErrors', {});
            
            if (result.status === 'success' && result.logs && result.logs.length > 0) {
                this.renderGlobalLog(result.logs);
                showNotification(`Found ${result.logs.length} remote failures.`);
            } else {
                showNotification("No global failures found.");
                document.getElementById('globalLogContainer').classList.add('hidden');
            }
        } catch (e) {
            console.error(e);
            showNotification("Failed to fetch global logs.", "error");
        }
    },

    renderGlobalLog: function(logs) {
        const container = document.getElementById('globalLogContainer');
        const tbody = document.getElementById('globalLogBody');
        
        container.classList.remove('hidden');
        
        tbody.innerHTML = logs.map(item => `
            <tr class="border-b border-red-100 hover:bg-red-50 transition">
                <td class="px-2 py-2 font-bold text-gray-700">${item.user}</td>
                <td class="px-2 py-2 font-mono text-gray-600 text-[10px]">${item.receipt_no}</td>
                <td class="px-2 py-2 font-mono text-gray-800 text-xs">${item.imei}</td>
                <td class="px-2 py-2 text-red-500 text-[10px] italic">${item.message}</td>
                <td class="px-2 py-2 text-right">
                    <button onclick="StockSyncManager.retryRemote('${item.imei}', '${item.receipt_no}', '${item.user}')" 
                    class="bg-white border border-red-300 text-red-600 px-2 py-1 rounded text-[10px] font-bold hover:bg-red-600 hover:text-white transition shadow-sm">
                        FIX
                    </button>
                </td>
            </tr>
        `).join('');
    },

    retryRemote: async function(imei, receiptNo, user) {
        if(!confirm(`Are you sure you want to fix ${user}'s error for IMEI ${imei}?`)) return;

        showNotification(`Retrying ${imei}...`, 'info');

        try {
            const response = await fetch(CONFIG.STOCK_SCRIPT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'markImeiSold', imei: imei })
            });
            const result = await response.json();

            if (result.status === 'success') {
                await this.reportToCloud({ receiptNo: receiptNo, imei: imei }, 'FIXED', `Fixed remotely by ${this.getCurrentUser()}`);
                showNotification(`Successfully fixed ${user}'s error!`, 'success');
                this.fetchGlobalFailures(); 
            } else {
                showNotification(`Failed: ${result.message}`, 'error');
            }
        } catch (e) {
            showNotification("Network Error on Retry", "error");
        }
    },

    getCurrentUser: function() {
        return document.getElementById('user').value || 'Admin';
    },

    retryAllFailed: function() {
        const queue = this.getQueue();
        let count = 0;
        queue.forEach(item => {
            if (item.status === 'failed') {
                item.status = 'pending';
                item.message = 'Retrying...';
                count++;
            }
        });
        if (count > 0) {
            this.setQueue(queue);
            this.processQueue();
            showNotification(`Retrying ${count} failed syncs...`);
        } else {
            showNotification("No local failed syncs to retry.", "error");
        }
    },

    clearSuccessful: function() {
        const queue = this.getQueue();
        const filtered = queue.filter(item => item.status !== 'success');
        this.setQueue(filtered);
        showNotification("Cleared successful logs.");
    },

    renderLog: function() {
        const queue = this.getQueue();
        const tbody = document.getElementById('syncLogBody');
        const emptyDiv = document.getElementById('emptySyncLog');

        if (!tbody) return;

        if (queue.length === 0) {
            tbody.innerHTML = '';
            emptyDiv.classList.remove('hidden');
            return;
        }

        emptyDiv.classList.add('hidden');
        tbody.innerHTML = queue.map(item => `
            <tr class="hover:bg-gray-50 dark:hover:bg-gray-700 transition border-b border-gray-50 dark:border-gray-700">
                <td class="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
                    ${new Date(item.timestamp).toLocaleTimeString()}
                </td>
                <td class="px-4 py-3 font-mono text-xs font-bold text-gray-700 dark:text-gray-300">
                    ${item.receiptNo}
                </td>
                <td class="px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-400">
                    ${item.imei}
                </td>
                <td class="px-4 py-3">
                    <span class="sync-badge ${item.status}">${item.status}</span>
                </td>
                <td class="px-4 py-3 text-xs text-gray-500 truncate max-w-[150px]" title="${item.message}">
                    ${item.message}
                </td>
                <td class="px-4 py-3 text-right">
                    ${item.status === 'failed' ? 
                        `<button onclick="StockSyncManager.retrySingle(${item.id})" class="text-blue-500 hover:text-blue-700 text-xs font-bold">Retry</button>` : 
                        `<i class="fas fa-check text-brand-500 opacity-50"></i>`
                    }
                </td>
            </tr>
        `).join('');
        
        window.StockSyncManager.retrySingle = (id) => {
            const q = this.getQueue();
            const i = q.find(x => x.id === id);
            if (i) {
                i.status = 'pending';
                this.setQueue(q);
                this.processQueue();
            }
        };
    },

    updateStats: function() {
        const queue = this.getQueue();
        const pending = queue.filter(i => i.status === 'pending' || i.status === 'processing').length;
        const success = queue.filter(i => i.status === 'success').length;
        const failed = queue.filter(i => i.status === 'failed').length;

        const pEl = document.getElementById('sync-stat-pending');
        const sEl = document.getElementById('sync-stat-success');
        const fEl = document.getElementById('sync-stat-failed');

        if (pEl) pEl.innerText = pending;
        if (sEl) sEl.innerText = success;
        if (fEl) fEl.innerText = failed;
    },

    runDeepAudit: async function() {
        if (!confirm("⚠️ DEEP SYSTEM AUDIT\n\nThis will re-check all IMEIs in your sales history.\nProceed?")) return;

        showNotification("Fetching Master History...", "info");

        try {
            const response = await authenticatedFetch('getAuditData');
            
            if (response.status !== 'success' || !response.results) {
                throw new Error(response.message || "Failed to fetch audit data.");
            }

            const history = response.results;
            const queue = this.getQueue();
            const existingIds = new Set(queue.map(q => q.imei));
            let addedCount = 0;

            history.forEach(item => {
                const imei = String(item.i).trim();
                
                if (imei && imei.length > 5 && !existingIds.has(imei)) {
                    queue.push({
                        id: Date.now() + Math.random(),
                        receiptNo: item.r,
                        imei: imei,
                        timestamp: new Date().toISOString(),
                        status: 'pending', 
                        message: 'Audit Sync Queued',
                        attempts: 0
                    });
                    existingIds.add(imei);
                    addedCount++;
                }
            });

            if (addedCount > 0) {
                this.setQueue(queue);
                this.processQueue();
                showNotification(`Deep Audit Started: ${addedCount} items added to queue.`);
            } else {
                showNotification("Audit Complete: All history is already synced.", "success");
            }

        } catch (e) {
            console.error(e);
            showNotification("Audit Error: " + e.message, "error");
        }
    }
};

    StockSyncManager.updateStats();

// ============================================================================
// NEW: RAPID SYNC MANAGER (BACKGROUND SAVE)
// ============================================================================
window.RapidSyncManager = {
    STORAGE_KEY: 'talisha_rapid_sync_queue',
    isProcessing: false,
    
    init() {
        this.updateUI();
        this.checkAutoActivation();
        
        // Process immediately on load if there's anything pending
        setTimeout(() => this.processQueue(), 2000);
        
        // Polling checks
        setInterval(() => this.checkAutoActivation(), 60000); 
        setInterval(() => this.processQueue(), 10000); 
        
        window.addEventListener('online', () => this.processQueue());
        
        const toggle = document.getElementById('rapidModeToggle');
        if (toggle) {
            toggle.addEventListener('change', (e) => {
                localStorage.setItem('talisha_rapid_override', e.target.checked);
                this.applyMode(e.target.checked, false);
            });
        }

        // Bind the yellow "Syncing" header button to open the status queue modal
        const btn = document.getElementById('rapidSyncLogBtn');
        if (btn) {
            btn.addEventListener('click', () => {
                this.renderQueueModal();
                document.getElementById('rapidSyncModal').classList.remove('hidden');
            });
        }
        
        const closeBtn = document.getElementById('closeRapidSyncModalBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                document.getElementById('rapidSyncModal').classList.add('hidden');
            });
        }
    },
    
    getQueue() {
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
        } catch(e) {
            return []; // Failsafe against corruption
        }
    },
    
    setQueue(q) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(q));
        this.updateUI();
    },
    
    queueTransaction(itemsPayload) {
        const q = this.getQueue();
        q.push({
            id: Date.now() + Math.random().toString(36).substr(2, 5),
            payload: itemsPayload,
            timestamp: new Date().toISOString(),
            attempts: 0,
            failed: false
        });
        this.setQueue(q);

        // Robust secondary local backup
        try {
            const backup = JSON.parse(localStorage.getItem('talisha_rapid_backup') || '[]');
            backup.unshift({ date: new Date().toISOString(), payload: itemsPayload });
            if (backup.length > 100) backup.pop();
            localStorage.setItem('talisha_rapid_backup', JSON.stringify(backup));
        } catch(e) {}

        this.processQueue(); 
    },
    
    removeFromQueue(id) {
        const q = this.getQueue();
        this.setQueue(q.filter(item => item.id !== id));
    },

    updateItem(updatedItem) {
        const q = this.getQueue();
        const idx = q.findIndex(item => item.id === updatedItem.id);
        if (idx !== -1) {
            q[idx] = updatedItem;
            this.setQueue(q);
        }
    },
    
    checkAutoActivation() {
        const override = localStorage.getItem('talisha_rapid_override');
        if (override !== null) {
            this.applyMode(override === 'true', false);
            return;
        }
        
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        // Auto activate between 9:30 PM (21:30) and 11:59 PM (23:59)
        const isRushHour = (hours === 21 && minutes >= 30) || (hours >= 22);
        
        this.applyMode(isRushHour, true);
    },
    
    applyMode(isActive, isAuto) {
        const toggle = document.getElementById('rapidModeToggle');
        const container = document.getElementById('rapidModeContainer');
        const icon = document.getElementById('rapidModeIcon');
        const badge = document.getElementById('rapidAutoBadge');
        
        if (toggle) toggle.checked = isActive;
        
        if (isActive) {
            if (container) {
                container.classList.add('rapid-glow', 'rapid-bg');
                container.classList.remove('bg-gray-50', 'dark:bg-gray-800');
            }
            if (icon) icon.classList.add('text-yellow-500');
            if (badge) isAuto ? badge.classList.remove('hidden') : badge.classList.add('hidden');
        } else {
            if (container) {
                container.classList.remove('rapid-glow', 'rapid-bg');
                container.classList.add('bg-gray-50', 'dark:bg-gray-800');
            }
            if (icon) icon.classList.remove('text-yellow-500');
            if (badge) badge.classList.add('hidden');
        }
    },
    
    isActive() {
        const toggle = document.getElementById('rapidModeToggle');
        return toggle ? toggle.checked : false;
    },
    
    async handleRapidSave(items, historyEntry) {
        this.queueTransaction(items);
        showNotification("Rapid Mode: Saved locally. Syncing in background...", "info");
        
        state.isTransactionSaved = true;
        if (window.saveSession) window.saveSession();
        
        // Ensure no QR code is shown during Rapid Mode
        const qrContainer = document.getElementById('receiptQrCode');
        if (qrContainer) qrContainer.innerHTML = '';
        
        // Remove Blur immediately
        const previewDiv = document.getElementById('receiptPreview');
        if (previewDiv) {
            previewDiv.style.filter = 'none';
            previewDiv.style.userSelect = 'auto';
        }
        
        // Let stock sync queue locally too
        if (items.some(i => i.imei && i.imei.trim() !== '')) {
            if (window.StockSyncManager) window.StockSyncManager.queueReceipt(items);
        }
        
        return { historyEntry };
    },
    
    async processQueue() {
        if (this.isProcessing) return;
        if (!navigator.onLine) return; 

        const initialQueue = this.getQueue();
        if (initialQueue.length === 0) return;
        
        this.isProcessing = true;
        
        try {
            // Re-evaluating items directly inside a while loop ensures safe array mutation over await phases
            while (true) {
                const queue = this.getQueue();
                const item = queue.find(q => !q.failed && !q.locked);
                if (!item) break; // Terminate if no unlocked and unfailed items are left

                item.locked = true;
                this.updateItem(item);
                
                try {
                    const data = await authenticatedFetch('createReceipt', { data: item.payload });
                    
                    if (data.status === 'success' || data.isDuplicateWarning) {
                        this.removeFromQueue(item.id);
                        
                        if (data.isDuplicateWarning) {
                            showNotification(`⚠️ Background Sync: Duplicate detected for Receipt #${item.payload[0].receipt_no}! Not saved to DB.`, "error");
                        } else {
                            showNotification(`Receipt #${item.payload[0].receipt_no} Saved to Database!`, "success");
                            if (document.getElementById('receiptNumber').value === item.payload[0].receipt_no && state.isTransactionSaved) {
                                window.ensureQr(item.payload[0].receipt_no);
                            }
                        }
                    } else {
                        item.attempts = (item.attempts || 0) + 1;
                        item.locked = false;
                        if (item.attempts > 10) {
                            showNotification(`Rapid Sync Warning: Receipt #${item.payload[0].receipt_no} failed 10 times.`, "error");
                            item.failed = true;
                        }
                        this.updateItem(item); 
                        break; 
                    }
                } catch (e) {
                    item.attempts = (item.attempts || 0) + 1;
                    item.locked = false;
                    this.updateItem(item); 
                    break; 
                }
            }
        } finally {
            // Unlock all stuck items when finishing up iteration phase
            const q = this.getQueue();
            let modified = false;
            q.forEach(i => {
                if(i.locked) {
                    i.locked = false;
                    modified = true;
                }
            });
            if (modified) this.setQueue(q);

            this.isProcessing = false;
            this.updateUI();
        }
    },
    
    updateUI() {
        const queue = this.getQueue();
        const btn = document.getElementById('rapidSyncLogBtn');
        const badge = document.getElementById('rapidQueueBadge');
        
        if (queue.length > 0) {
            if (btn) btn.classList.remove('hidden');
            if (badge) badge.textContent = queue.length;
        } else {
            if (btn) btn.classList.add('hidden');
        }
    },

    renderQueueModal() {
        const queue = this.getQueue();
        const container = document.getElementById('rapidSyncList');
        if (!container) return;

        container.innerHTML = '';

        if (queue.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-400 italic">
                    <i class="fas fa-check-double text-2xl text-blue-500 mb-2 block"></i>
                    All rapid sales successfully synced to database!
                </div>`;
            return;
        }

        queue.forEach(item => {
            const rcptNo = item.payload && item.payload[0] ? item.payload[0].receipt_no : 'Unknown';
            const customer = item.payload && item.payload[0] ? item.payload[0].name : 'Unknown';
            
            let statusBadgeClass = 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
            let statusText = 'Pending Sync';

            if (item.locked) {
                statusBadgeClass = 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 animate-pulse';
                statusText = 'Syncing...';
            } else if (item.failed) {
                statusBadgeClass = 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400';
                statusText = 'Sync Failed';
            }

            const div = document.createElement('div');
            div.className = "p-3 rounded-lg border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 space-y-2 relative group shadow-sm";
            div.innerHTML = `
                <div class="flex justify-between items-center border-b border-gray-50 dark:border-gray-700 pb-1.5 text-xs">
                    <div>
                        <span class="font-mono font-bold text-gray-700 dark:text-gray-300">#${rcptNo}</span>
                        <span class="text-gray-400 text-[10px] ml-2">${new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${statusBadgeClass}">${statusText}</span>
                </div>
                <div class="flex justify-between text-xs font-medium">
                    <span class="text-gray-600 dark:text-gray-400">Client: <b class="text-gray-800 dark:text-gray-200 uppercase">${customer}</b></span>
                    <span class="text-gray-400">Attempts: ${item.attempts || 0}/10</span>
                </div>
                <div class="flex justify-end gap-3 pt-1 border-t border-gray-50 dark:border-gray-700/50">
                    ${item.failed ? `
                        <button onclick="window.RapidSyncManager.retrySingle('${item.id}')" class="text-xs font-bold text-blue-500 hover:text-blue-700 hover:underline">
                            <i class="fas fa-redo-alt mr-1"></i> Force Retry
                        </button>` : ''}
                    <button onclick="window.RapidSyncManager.deleteSingle('${item.id}')" class="text-xs font-bold text-red-400 hover:text-red-600 hover:underline">
                        <i class="fas fa-trash-alt mr-1"></i> Discard
                    </button>
                </div>
            `;
            container.appendChild(div);
        });
    },

    retrySingle(id) {
        const q = this.getQueue();
        const item = q.find(x => x.id === id);
        if (item) {
            item.failed = false;
            item.attempts = 0;
            item.locked = false;
            this.setQueue(q);
            this.processQueue();
            this.renderQueueModal();
            showNotification(`Forced sync retry for Receipt #${item.payload[0].receipt_no}`, "info");
        }
    },

    deleteSingle(id) {
        if (confirm("⚠️ Warning: Discarding this item means this sale will NOT be saved to the database. Proceed?")) {
            const q = this.getQueue();
            const item = q.find(x => x.id === id);
            const rcptNo = item && item.payload && item.payload[0] ? item.payload[0].receipt_no : '';
            this.removeFromQueue(id);
            this.renderQueueModal();
            showNotification(`Receipt #${rcptNo} discarded from sync queue.`, "error");
        }
    }
};

RapidSyncManager.init();

});
