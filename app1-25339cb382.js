
const APP_VERSION = '2026.10.10.1';
const SITE_BUILD = '129'; // ⚠️ لازم يساوي الرقم اللي في version.json — بيتغيّروا مع بعض في كل تحديث

const SUPABASE_URL = 'https://bqiryyoanqleobzlztbl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_448IML0Iapk-ujEb9N0Vyg_QZrt8PGA';
const ADMIN_HASH = '16b08bd9aad77d1afa634fc2ce6d9b1e3202eb782e6fe02721d9ab53b129a971';
function __sha256(s){var b=Array.from(new TextEncoder().encode(s)),l=b.length*8,K=[],H=[],p=0,c=2;while(p<64){var o=1;for(var d=2;d*d<=c;d++)if(c%d===0){o=0;break}if(o){if(p<8)H[p]=(Math.pow(c,.5)%1)*4294967296>>>0;K[p++]=(Math.pow(c,1/3)%1)*4294967296>>>0}c++}b.push(128);while(b.length%64!==56)b.push(0);b.push(0,0,0,0,l>>>24&255,l>>>16&255,l>>>8&255,l&255);var r=function(x,n){return x>>>n|x<<32-n};for(var i=0;i<b.length;i+=64){var w=[];for(var t=0;t<64;t++){if(t<16)w[t]=(b[i+4*t]<<24|b[i+4*t+1]<<16|b[i+4*t+2]<<8|b[i+4*t+3])>>>0;else{var a0=w[t-15],a1=w[t-2];w[t]=w[t-16]+(r(a0,7)^r(a0,18)^a0>>>3)+w[t-7]+(r(a1,17)^r(a1,19)^a1>>>10)>>>0}}var h=H.slice();for(t=0;t<64;t++){var T1=h[7]+(r(h[4],6)^r(h[4],11)^r(h[4],25))+(h[4]&h[5]^~h[4]&h[6])+K[t]+w[t]>>>0,T2=(r(h[0],2)^r(h[0],13)^r(h[0],22))+(h[0]&h[1]^h[0]&h[2]^h[1]&h[2])>>>0;h=[T1+T2>>>0,h[0],h[1],h[2],h[3]+T1>>>0,h[4],h[5],h[6]]}for(t=0;t<8;t++)H[t]=H[t]+h[t]>>>0}return H.map(function(v){return("00000000"+v.toString(16)).slice(-8)}).join("")}
// 🔒 إيميل الأدمن مبيظهرش على الشاشة في أي مكان
const __MAIL_MASK = '••••••••@••••••';
const __mailMemo = {};
window.__mailView = function(e) { var k = String(e || '').trim().toLowerCase(); if (!k || k === '-') return e || ''; if (__mailMemo[k] === undefined) __mailMemo[k] = __sha256('smc:' + k) === ADMIN_HASH; return __mailMemo[k] ? __MAIL_MASK : e; };
// 🔒 كود لوحة الأدمن مش موجود في ملفات الموقع — بيتحمّل من تخزين خاص للأدمن بس بعد تسجيل الدخول
const ADMIN_BUNDLE_V = '15', ADMIN_BUNDLE_SHA = 'e597dc2ff1722ab318b3c5444ed8d08700ad7cf1881075a5a21a682f32ed92f1';
window.__esc = function(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
window.__safeUrl = function(u) { return /^https?:\/\//i.test(String(u || '').trim()) ? window.__esc(String(u).trim()) : '#'; };
document.addEventListener('click', function(e) {
const btn = e.target.closest && e.target.closest('.password-toggle');
if (!btn) return;
e.preventDefault();
const targetId = btn.getAttribute('data-target');
const input = document.getElementById(targetId);
if (!input) return;
if (input.type === 'password') { input.type = 'text'; btn.innerHTML = '<i class="fas fa-eye-slash"></i>'; }
else { input.type = 'password'; btn.innerHTML = '<i class="fas fa-eye"></i>'; }
});
window.__adminBundleReady = false;
window.__dropAdminCache = function() { try { localStorage.removeItem('smcole_admin_bundle'); } catch (e) {} };
window.__applyAdminBundle = function(txt) {
if (window.__adminBundleReady) return;
if (__sha256(txt) !== ADMIN_BUNDLE_SHA) throw new Error('admin bundle mismatch');
const b = JSON.parse(txt);
const sup = document.getElementById('adminSectionSupport');
sup.insertAdjacentHTML('beforebegin', b.a);
sup.insertAdjacentHTML('afterend', b.b);
document.getElementById('adminToast').insertAdjacentHTML('beforebegin', b.m);
const s = document.createElement('script'); s.textContent = b.js; document.body.appendChild(s);
window.__adminBundleReady = true;
if (window.__adminBindMoved) window.__adminBindMoved();
if (window.applyMaintenance) window.applyMaintenance();
const at = document.querySelector('.admin-main-tab.active');
const tab = at ? at.getAttribute('data-admin-tab') : 'users';
const secId = 'adminSection' + tab.charAt(0).toUpperCase() + tab.slice(1);
document.querySelectorAll('.admin-section').forEach(function(x) { x.classList.toggle('active', x.id === secId); });
const ap = document.getElementById('adminPanelPage');
if (at && ap && ap.classList.contains('active')) at.click();
};
window.__loadAdminBundle = function() {
if (window.__adminBundleReady) return Promise.resolve();
if (window.__adminBundleP) return window.__adminBundleP;
window.__adminBundleP = (async function() {
let cached = null;
try { const c = JSON.parse(localStorage.getItem('smcole_admin_bundle') || 'null'); if (c && c.v === ADMIN_BUNDLE_V) cached = c.t; } catch (e) {}
if (cached) { try { window.__applyAdminBundle(cached); return; } catch (e) { if (window.__adminBundleReady) throw e; window.__dropAdminCache(); } }
const dl = getSupabase().storage.from('admin-private').download('admin-bundle-' + ADMIN_BUNDLE_V + '.json');
const res = await Promise.race([dl, new Promise(function(_, rej) { setTimeout(function() { rej(new Error('timeout')); }, 25000); })]);
if (res.error || !res.data) throw (res.error || new Error('no data'));
const txt = await res.data.text();
window.__applyAdminBundle(txt);
try { localStorage.setItem('smcole_admin_bundle', JSON.stringify({ v: ADMIN_BUNDLE_V, t: txt })); } catch (e) {}
})().catch(function(e) { window.__adminBundleP = null; throw e; });
return window.__adminBundleP;
};
let _supabaseClient = null;
function getSupabase() {
if (!_supabaseClient) {
// الجلسة بتتحفظ على الجهاز وبتتجدد تلقائياً → العميل يفضل مسجل لحد ما يضغط "تسجيل الخروج" بنفسه
// ⚡ إصلاح "الموقع بيهنّج لما ترجعله": لما الموبايل يقفل الصفحة في الخلفية وترجع، قفل الجلسة الداخلي
// (navigator.locks) ساعات بيعلق وكل الطلبات (شراء/تحميل/أزرار) تفضل مستنية للأبد → بنلغيه
// + أي طلب للسيرفر ليه حد أقصى للانتظار بدل ما الزرار يفضل واقف
// 🔐 قفل بين التابات/التطبيق: تجديد الجلسة بيحصل في مكان واحد بس في نفس الوقت
// (من غيره تابين بيجددوا مع بعض → Supabase بيلغي واحد → تسجيل خروج/دخول لوحده)
// ولو القفل علق أكتر من 5 ثواني بنكمل من غيره (عشان الموقع ميهنجش زي زمان)
const smAuthLock = async (name, acquireTimeout, fn) => {
if (!(navigator.locks && navigator.locks.request)) return await fn();
const ctrl = new AbortController();
const t = setTimeout(() => ctrl.abort(), 5000);
try {
return await navigator.locks.request(name, { mode: 'exclusive', signal: ctrl.signal }, async () => { clearTimeout(t); return await fn(); });
} catch (e) {
clearTimeout(t);
if (e && e.name === 'AbortError') return await fn();
throw e;
}
};
const smFetch = (url, opts) => {
const ms = /\/functions\/v1\//.test(String(url)) ? 120000 : 25000;
const ctrl = new AbortController();
const t = setTimeout(() => ctrl.abort(), ms);
if (opts && opts.signal) { try { opts.signal.addEventListener('abort', () => ctrl.abort()); } catch (e) {} }
return fetch(url, Object.assign({}, opts, { signal: ctrl.signal })).finally(() => clearTimeout(t));
};
_supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storage: window.localStorage, lock: smAuthLock },
global: { fetch: smFetch }
});
// لما العميل يرجع للموقع: نجدد الجلسة والاتصال اللحظي فوراً (من غير ما الصفحة تعلق)
document.addEventListener('visibilitychange', () => {
if (document.visibilityState !== 'visible' || !_supabaseClient) return;
try { _supabaseClient.auth.startAutoRefresh(); } catch (e) {}
try { if (_supabaseClient.realtime && !_supabaseClient.realtime.isConnected()) _supabaseClient.realtime.connect(); } catch (e) {}
});
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden' && _supabaseClient) { try { _supabaseClient.auth.stopAutoRefresh(); } catch (e) {} }
});
// 📉 توفير: التاب فضلت في الخلفية أكتر من دقيقتين → الاتصال اللحظي بيتقفل (نفس اللي الموبايل بيعمله لوحده)
//    أول ما العميل يرجع: الاتصال بيرجع وكل القنوات بتشترك تاني فوراً + اللي اتغير وهو برّه بيتجاب مرة واحدة
//    (الأدمن مستثنى: لوحته بتفضل متصلة على طول زي الأول)
let rtPauseT = null, rtPaused = false;
document.addEventListener('visibilitychange', () => {
const rt = _supabaseClient && _supabaseClient.realtime;
if (!rt) return;
if (document.visibilityState === 'hidden') {
clearTimeout(rtPauseT);
rtPauseT = setTimeout(() => {
if (document.visibilityState !== 'hidden' || window.isAdminUser || rtPaused) return;
try { if (!rt.isConnected()) return; rt.disconnect(); rt._triggerChanError(); rtPaused = true; } catch (e) {}
}, 600000);
return;
}
clearTimeout(rtPauseT);
if (!rtPaused) return;
rtPaused = false;
try { rt.connect(); } catch (e) {}
let n = 0;
const iv = setInterval(() => {
let open = false; try { open = rt.isConnected(); } catch (e) {}
if (!open && ++n < 150) return;
clearInterval(iv);
if (open) (rt.channels || []).forEach(ch => { try { if (ch.state === 'errored') { ch.rejoinTimer.reset(); ch._rejoin(); } } catch (e) {} });
if (window.__rtResync) { try { window.__rtResync(); } catch (e) {} }
}, 100);
});
}
return _supabaseClient;
}
window.openAdminLogin = function() {
try { history.pushState({ __sm: true, route: 'admin-login' }, '', '#admin-login'); } catch(e) {}
document.getElementById('adminLoginPage').classList.add('active');
document.getElementById('adminPanelPage').classList.remove('active');
};
window.openAdminPanel = function(user, tab) {
if (!window.isAdminUser) return;

if (!window.__adminBundleReady) { window.__loadAdminBundle().then(function() { window.openAdminPanel(user, tab); }).catch(function(e) { console.warn('admin bundle:', e.message); }); return; }
// tab جاي من adminGoTab: التبويب نفسه بيحمّل بياناته → منحمّلش المستخدمين على الفاضي (كانت بتتحمل مرتين وبتعطّل الصفحة)
var goTab = tab || 'users', loadUsers = !tab;
if (window.__histGo) window.__histGo('admin-panel');
window.__currentRoute = 'admin-panel';
var mc = document.getElementById('mainContent'); if (mc) mc.style.display = 'none';
document.querySelectorAll('.overlay-page').forEach(function(p) { p.style.display = 'none'; });
document.getElementById('adminLoginPage').classList.remove('active');
document.getElementById('adminPanelPage').classList.add('active');
var ue = document.getElementById('adminUserEmail');
if (ue) ue.innerText = user && user.email ? window.__mailView(user.email) : '';
if (window.setAdminNavActive) window.setAdminNavActive(goTab === 'transactions' ? 'deposits' : goTab);
document.querySelectorAll('.admin-main-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-admin-tab') === goTab));
var secId = 'adminSection' + goTab.charAt(0).toUpperCase() + goTab.slice(1);
document.querySelectorAll('.admin-section').forEach(s => s.classList.toggle('active', s.id === secId));
if (loadUsers && window.loadAdminUsers) window.loadAdminUsers();
};
