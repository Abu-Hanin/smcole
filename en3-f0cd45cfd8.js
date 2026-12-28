
window.sendOrder = function() {};

(function(){
'use strict';
const sb = getSupabase();

let currentUser = null;
let currentProfile = null;
window.currentProfile = null;
let pendingBuyAfterAuth = null;

// أسماء طرق الدفع بالعربي للسجلات
const METHOD_AR = {
vodafone: 'محافظ كاش',
binance: 'باينانس باي',
usdt: 'USDT',
instapay: 'إنستا باي',
redot: 'ريدوت باي',
admin_manual: 'الإدارة',
order_refund: 'استرجاع طلب',
vfcash_auto: 'فودافون كاش (تلقائي)',
instapay_auto: 'إنستاباي (تلقائي)',
cryptomus: 'العملات الرقمية (تلقائي)',
okx: 'OKX بالمعرّف (تلقائي)',
crypto: 'العملات الرقمية USDT (تلقائي)',
bnchain: 'العملات الرقمية باينانس (تلقائي)',
visa: 'فيزا / ماستركارد',
arab: 'تحويل من الدول العربية'
};

function userToast(msg, type) {
let t = document.getElementById('userToast');
if (!t) {
t = document.createElement('div');
t.id = 'userToast';
t.style.cssText = 'position:fixed;bottom:30px;left:50%;transform:translateX(-50%) translateY(100px);background:#7C3AED;color:#07040F;padding:14px 26px;border-radius:40px;font-weight:700;z-index:99999;transition:0.3s;opacity:0;font-family:Cairo,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,0.5);max-width:90vw;text-align:center;font-size:0.9rem;line-height:1.5;';
document.body.appendChild(t);
}
t.innerText = msg;
if (type === 'err') { t.style.background = '#e83e5c'; t.style.color = '#fff'; }
else if (type === 'warn') { t.style.background = '#A855F7'; t.style.color = '#07040F'; }
else if (type === 'ok') { t.style.background = '#7C3AED'; t.style.color = '#07040F'; }
else { t.style.background = '#120C22'; t.style.color = '#EAECEF'; t.style.border = '1px solid #A855F7'; }
t.style.opacity = '1';
t.style.transform = 'translateX(-50%) translateY(0)';
clearTimeout(t._timer);
t._timer = setTimeout(() => {
t.style.opacity = '0';
t.style.transform = 'translateX(-50%) translateY(100px)';
}, 3500);
}
window.userToast = userToast;

window.copyToClipboard = function(text) {
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(() => {
userToast('✅ تم النسخ: ' + text, 'ok');
}).catch(() => fallbackCopy(text));
} else fallbackCopy(text);
};
function fallbackCopy(text) {
const ta = document.createElement('textarea');
ta.value = text;
ta.style.position = 'fixed';
ta.style.opacity = '0';
document.body.appendChild(ta);
ta.select();
try { document.execCommand('copy'); userToast('✅ تم النسخ', 'ok'); } catch(e) { userToast('الرقم: ' + text); }
document.body.removeChild(ta);
}

// ===== بوابة الدخول: الموقع لا يفتح إلا بعد تسجيل الدخول =====
// ===== نافذة الدخول / إنشاء حساب (الصفحة الرئيسية تظهر للجميع أولاً) =====
// قبل أي خطوة محتاجة الحساب (زي فتح وسيلة دفع): لو العميل مسجل وبياناته لسه بتحمّل → نستنى ثواني بدل ما نطلّع رسالة
// ⚡ مسجل (عميل أو أدمن) → تفتح على طول من غير أي انتظار — والسيرفر بيتأكد من الحساب وقت الدفع نفسه
window.__needProfile = async function () {
if (window.currentProfile || window.isAdminUser || currentUser) return true;
if (window.__loggedIn && window.__loggedIn()) return true;
showAuthModal();
return false;
};
function showAuthModal(mode) {
if (currentUser) {
// مسجل دخول بالفعل بس بيانات الحساب لسه بتحمّل → نحمّلها من غير أي رسالة تقنية
userToast('⏳ ثواني، بنجهّز حسابك...', 'warn');
try { if (window.refreshUserUI) window.refreshUserUI(); } catch (e) {}
return;
}
const tabBtn = document.getElementById(mode === 'register' ? 'registerTabBtn' : 'loginTabBtn');
if (tabBtn) tabBtn.click();
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
document.getElementById('authModalBg').classList.add('show');
document.body.classList.add('auth-locked');
}
function hideAuthModal() {
document.getElementById('authModalBg').classList.remove('show');
document.body.classList.remove('auth-locked');
}
window.showAuthModal = showAuthModal;
window.hideAuthModal = hideAuthModal;
document.querySelectorAll('[data-auth-open]').forEach(b => b.addEventListener('click', (e) => {
e.preventDefault();
showAuthModal(b.getAttribute('data-auth-open'));
}));

function isAdminEmail(email) {
return !!email && __sha256('smc:' + String(email).trim().toLowerCase()) === ADMIN_HASH;
}

// تحديث واجهة الأدمن / المستخدم (القائمة الجانبية + الشريط السفلي)
function applyRoleUI() {
const isAdmin = !!window.isAdminUser;
document.body.classList.toggle('is-admin', isAdmin);
document.body.classList.toggle('is-guest', !currentUser);
if (!currentUser) {
const n = document.getElementById('drawerUserName'); if (n) n.innerText = 'مرحباً بك 👋';
const s = document.getElementById('drawerUserSub'); if (s) s.innerText = 'سجّل دخولك للطلب والشحن';
const a = document.getElementById('drawerAvatar'); if (a) a.innerHTML = '<i class="fas fa-user"></i>';
}
const nameEl = document.getElementById('drawerUserName');
const subEl = document.getElementById('drawerUserSub');
const avEl = document.getElementById('drawerAvatar');
if (currentProfile) {
if (nameEl) nameEl.innerText = currentProfile.name || currentProfile.username || 'مستخدم';
if (subEl) subEl.innerText = '@' + (currentProfile.username || '');
if (avEl) {
if (false && currentProfile.avatar) avEl.innerHTML = '<img src="' + String(currentProfile.avatar).replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" alt="">';
else avEl.innerText = (currentProfile.name || currentProfile.username || '?').trim().charAt(0).toUpperCase();
}
} else if (currentUser) {
if (nameEl) nameEl.innerText = isAdmin ? 'الأدمن' : 'مستخدم';
if (subEl) subEl.innerText = window.__mailView(currentUser.email || '');
if (avEl) avEl.innerHTML = isAdmin ? '<i class="fas fa-user-shield"></i>' : '?';
}
if (nameEl && isAdmin) nameEl.innerHTML = nameEl.innerText + ' <span class="admin-pill">أدمن</span>';
if (isAdmin) refreshAdminBadges();
// الشات والإشعارات اللحظية
try {
if (currentProfile) startUserExtras(); else stopUserExtras();
if (isAdmin) { startAdminSupportRealtime(); if (window.__startAdminMoneyRealtime) window.__startAdminMoneyRealtime(); } else stopAdminSupportRealtime();
} catch (e) { console.warn('extras', e); }
}
async function refreshAdminBadges() {
try {
let ab = window.__smTake('ab');
if (!ab) { const pk = await window.__smPack({ ab: 1 }); ab = pk && pk.ab; }
const { count: o } = ab ? { count: ab.o } : await sb.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending');
const { count: d } = ab ? { count: ab.d } : await sb.from('deposit_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending');
const ob = document.getElementById('abnOrdersBadge'); if (ob) ob.innerText = o ? (o > 99 ? '99+' : o) : '';
const db = document.getElementById('abnDepositsBadge'); if (db) db.innerText = d ? (d > 99 ? '99+' : d) : '';
} catch(e) {}
}
window.refreshAdminBadges = refreshAdminBadges;
window.applyRoleUI = applyRoleUI;

// ============================================================
// sendToTelegram — يستقبل photo_base64 لإرسال الصورة منفصلة
// ============================================================
async function sendToTelegram() { return false; } // 🔒 الدالة القديمة اتقفلت — الإرسال كله من support-chat
window.__sendToTelegram = sendToTelegram;

function round2(n) {
return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function getUnifiedBalance() {
if (!currentProfile) return 0;
const egp = parseFloat(currentProfile.balance_egp || 0);
const usd = parseFloat(currentProfile.balance_usd || 0);
if (currentCurrency === 'EGP') return egp + (usd * exchangeRate);
return usd + (egp / exchangeRate);
}
function getCurrencyLabel() { return currentCurrency === 'USD' ? '$' : 'جنيه'; }
function formatBalance(val) {
if (currentCurrency === 'USD') return val.toFixed(2);
return Number.isInteger(val) ? val.toString() : val.toFixed(2);
}

window.refreshBalanceUI = function() {
if (!currentProfile) return;
const unified = getUnifiedBalance();
const valEl = document.getElementById('dropdownBalance');
if (valEl) valEl.innerText = currentCurrency === 'USD' ? '$' + formatBalance(unified) : formatBalance(unified) + ' ج';
const pbVal = document.getElementById('profileBalanceVal');
if (pbVal) pbVal.innerHTML = currentCurrency === 'USD' ? '<span class="pb-cur">$</span>' + formatBalance(unified) : formatBalance(unified) + ' <span class="pb-cur">' + getCurrencyLabel() + '</span>';
// نسخة على الجهاز: بعد الريفريش الاسم والرصيد بيظهروا فوراً لحد ما البيانات الحقيقية توصل
try { localStorage.setItem('smcole_ui', JSON.stringify({ n: currentProfile.name || currentProfile.username || '', u: currentProfile.username || '', b: '', be: valEl ? valEl.innerText : '' })); } catch (e) {}
};
// عرض الاسم والرصيد المحفوظين فوراً بعد الريفريش (لو الجلسة محفوظة)
window.__smShowCachedUser = function () {
try {
if (currentProfile || !(window.__smHasToken && window.__smHasToken())) return;
const c = JSON.parse(localStorage.getItem('smcole_ui') || 'null'); if (!c) return;
const n = document.getElementById('drawerUserName'); if (n && c.n) n.innerText = c.n;
const s = document.getElementById('drawerUserSub'); if (s && c.u) s.innerText = '@' + c.u;
const a = document.getElementById('drawerAvatar'); if (a && c.n) a.innerText = String(c.n).trim().charAt(0).toUpperCase();
const v = document.getElementById('dropdownBalance'); if (v && c.be) v.innerText = c.be;
const chip = document.getElementById('userBalanceChip'); if (chip && c.be) chip.style.display = 'flex';
} catch (e) {}
};

window.refreshCurrencyButtons = function() {
window.dispatchEvent(new Event('sm-fx'));
document.querySelectorAll('.profile-currency-btn').forEach(btn => {
const c = btn.getAttribute('data-currency');
if (c === currentCurrency) btn.classList.add('active');
else btn.classList.remove('active');
});
};

window.__refreshProfileFromDB = async function() {
if (!currentUser) return;
try {
// maybeSingle: لو الحساب ملوش صف (زي الأدمن) مبيطلعش خطأ في الكونسول
const meId = currentUser.id, pk = await window.__smPack({ me: 1 });
const { data: profile, error } = pk && pk.me && pk.me.auth_id === meId ? { data: pk.me, error: null } : await sb.from('users').select('*').eq('auth_id', meId).maybeSingle();
if (error || !profile) return;
currentProfile = profile;
window.currentProfile = profile;
window.refreshBalanceUI();
window.refreshCurrencyButtons();
} catch(e) {}
};

// تحديث حالة الحساب: مرة واحدة في نفس الوقت (لو اتطلب تاني وهو شغال بيتعاد بعده مرة واحدة بس)
function refreshUserUI() {
if (window.__ruiBusy) { window.__ruiAgain = true; return window.__ruiBusy; }
window.__ruiBusy = refreshUserUIOnce().finally(() => {
window.__ruiBusy = null;
if (window.__ruiAgain) { window.__ruiAgain = false; refreshUserUI(); }
});
return window.__ruiBusy;
}
async function refreshUserUIOnce() {
try {
let { data: { session } } = await sb.auth.getSession();
// الجلسة قربت تخلص (رجعت للموقع بعد فترة) → نجددها الأول، عشان الطلب ميرجعش فاضي ونفتكر الحساب مش موجود
if (session && session.expires_at && session.expires_at * 1000 < Date.now() + 30000) {
try { const r = await sb.auth.refreshSession(); if (r && r.data && r.data.session) session = r.data.session; } catch (e) {}
}
if (!session || !session.user) {
// الجلسة لسه محفوظة على الجهاز (التجديد اتأخر / نت ضعيف) → دي مش خروج: نفضل مسجلين ونحاول تاني
if (window.__smHasToken && window.__smHasToken() && (window.__noSessTries = (window.__noSessTries || 0) + 1) <= 6) {
clearTimeout(window.__profileRetry);
window.__profileRetry = setTimeout(refreshUserUI, 2500);
return;
}
window.__noSessTries = 0;
window.__authGaveUp = true;
try { localStorage.removeItem('smcole_ui'); } catch (e) {}
currentUser = null; currentProfile = null; window.currentProfile = null;
window.isAdminUser = false;
const chip = document.getElementById('userBalanceChip');
if (chip) chip.style.display = 'none';
if (window.__userRealtimeChannel) {
try { sb.removeChannel(window.__userRealtimeChannel); } catch(e) {}
window.__userRealtimeChannel = null;
}
applyRoleUI();
if (!window.__routeRestored && window.__restoreRoute && window.__userSystemReady) window.__restoreRoute();
return;
}
window.__noSessTries = 0;
currentUser = session.user;
window.isAdminUser = isAdminEmail(session.user.email); if (window.isAdminUser) window.__meEmail = session.user.email;
// علامة على الجهاز (شكل بس — البيانات نفسها محمية في قاعدة البيانات): بعد الريفريش لوحة الأدمن تظهر على طول
try { if (window.isAdminUser) localStorage.setItem('smcole_last_admin', '1'); else { localStorage.removeItem('smcole_last_admin'); window.__dropAdminCache(); } } catch (e) {}
// 📉 بيانات الحساب + الإشعارات + رسايل الدعم في طلب واحد وقت الفتح
const pk = await window.__smPack(Object.assign({ me: 1 }, extrasForProfile ? {} : { n: 0, m: 0 }, window.isAdminUser ? { ab: 1, ai: 1 } : {}));
const pkOk = !!(pk && pk.me && pk.me.auth_id === session.user.id);
window.__smStash(pkOk ? pk : null);
const { data: profile, error } = pkOk ? { data: pk.me, error: null } : await sb.from('users').select('*').eq('auth_id', session.user.id).maybeSingle();
if (window.isAdminUser) {
try { await window.__loadAdminBundle(); } catch (e) { console.warn('admin bundle:', e.message); }
// الأدمن يدخل حتى لو مالوش صف في جدول المستخدمين
currentProfile = profile || null;
window.currentProfile = currentProfile;
const chip = document.getElementById('userBalanceChip');
if (chip) chip.style.display = currentProfile ? 'flex' : 'none';
if (currentProfile) { window.refreshBalanceUI(); window.refreshCurrencyButtons(); subscribeToUserRealtime(); }
applyRoleUI();
hideAuthModal();
if (!window.__routeRestored && window.__restoreRoute && window.__userSystemReady) window.__restoreRoute();
return;
}
if (error) {
// خطأ مؤقت (نت ضعيف / تجديد الجلسة): منسجلش خروج أبداً — نحاول تاني بعد شوية
console.warn('profile load (retrying):', error.message);
applyRoleUI();
clearTimeout(window.__profileRetry);
window.__profileRetry = setTimeout(refreshUserUI, 4000);
return;
}
if (!profile) {
// 🔵 أول دخول بجوجل → نعمل بيانات العميل تلقائياً على السيرفر
const u = session.user, am = u.app_metadata || {};
const viaGoogle = am.provider === 'google' || (am.providers || []).indexOf('google') >= 0 || (u.identities || []).some(i => i.provider === 'google');
if (viaGoogle && window.__oauthTried) return; // في محاولة شغالة دلوقتي بتعمل الحساب → منسجلش خروج
if (viaGoogle) {
window.__oauthTried = true;
let res = null;
try { const r = await sb.functions.invoke('smm-api', { body: { action: 'oauth_profile' } }); res = r.data; if (r.error) { try { res = await r.error.context.json(); } catch (er) {} } } catch (er) {}
if (res && res.ok) { if (res.created) userToast('🎉 تم إنشاء حسابك بجوجل! مرحباً بك', 'ok'); window.__oauthTried = false; window.__oauthJustIn = true; return refreshUserUIOnce(); }
try { await sb.auth.signOut({ scope: 'local' }); } catch(e) {}
window.__oauthTried = false;
userToast('❌ ' + ((res && res.message) || 'تعذر الدخول بجوجل — حاول تاني'), 'err');
return;
}
// قبل ما نقول "الحساب اتمسح" نتأكد من السيرفر نفسه — ولو فيه أي شك (نت/جلسة) نحاول تاني بدل تسجيل الخروج
let confirmedGone = false;
try {
const { data: gu, error: guErr } = await sb.auth.getUser();
if (!guErr && gu && gu.user && gu.user.id === session.user.id) {
const { data: again, error: aErr } = await sb.from('users').select('id').eq('auth_id', session.user.id).maybeSingle();
if (!aErr && again) { clearTimeout(window.__profileRetry); window.__profileRetry = setTimeout(refreshUserUI, 300); return; }
confirmedGone = !aErr && !again;
}
} catch (e) {}
if (!confirmedGone) {
applyRoleUI();
clearTimeout(window.__profileRetry);
window.__profileRetry = setTimeout(refreshUserUI, 5000);
return;
}
// الحساب اتمسح فعلاً من قاعدة البيانات (السيرفر أكد)
try { await sb.auth.signOut({ scope: 'local' }); } catch(e) {}
currentProfile = null; window.currentProfile = null;
const chip = document.getElementById('userBalanceChip');
if (chip) chip.style.display = 'none';
return;
}
if (profile.is_banned) {
try { await sb.auth.signOut({ scope: 'local' }); } catch(e) {}
userToast('🚫 هذا الحساب محظور', 'err');
currentProfile = null; window.currentProfile = null;
const chip = document.getElementById('userBalanceChip');
if (chip) chip.style.display = 'none';
return;
}
currentProfile = profile;
window.currentProfile = profile;
rememberAccount(profile.id);
const chip = document.getElementById('userBalanceChip');
if (chip) chip.style.display = 'flex';
window.refreshBalanceUI();
window.refreshCurrencyButtons();
subscribeToUserRealtime();
applyRoleUI();
hideAuthModal();
// الحساب حمّل متأخر (بعد الريفريش) → نكمّل فتح الصفحة اللي كان فيها
if (!window.__routeRestored && window.__restoreRoute && window.__userSystemReady) window.__restoreRoute();
if (window.__oauthJustIn || /[#&?](access_token|code)=/.test(location.href)) {
window.__oauthJustIn = false;
try { history.replaceState({ __sm: true, route: 'home', d: 0 }, '', location.pathname); } catch(e) {}
setTimeout(() => { afterAuthSuccess(); }, 300);
}
} catch(e) { console.warn(e); }
}
window.refreshUserUI = refreshUserUI;

// 🔵 الدخول / إنشاء حساب بجوجل
async function signInWithGoogle(btn) {
if (btn) { btn.disabled = true; btn.classList.add('loading'); }
try {
const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/', queryParams: { prompt: 'select_account' } } });
if (error) throw error;
} catch (e) {
if (btn) { btn.disabled = false; btn.classList.remove('loading'); }
userToast('❌ الدخول بجوجل مش متاح دلوقتي — استخدم الإيميل وكلمة المرور', 'err');
}
}
document.querySelectorAll('.google-auth-btn').forEach(b => b.addEventListener('click', () => signInWithGoogle(b)));
// لو الرجوع من جوجل فيه خطأ → نعرضه بوضوح وننضف الرابط
(function () {
try {
const q = new URLSearchParams(location.search + '&' + (location.hash || '').replace(/^#/, ''));
const err = q.get('error_description') || q.get('error');
if (err) {
history.replaceState(null, '', location.pathname);
setTimeout(() => userToast('❌ الدخول بجوجل: ' + decodeURIComponent(String(err).replace(/\+/g, ' ')).slice(0, 160), 'err'), 800);
}
} catch (e) {}
})();

function subscribeToUserRealtime() {
try {
if (!currentProfile || !currentProfile.id) return;
// نفس الحساب ومتوصل بالفعل → منقفلش ونفتح الاتصال من جديد (كان بيعمل تقطيع)
if (window.__userRealtimeChannel && window.__userRealtimeFor === currentProfile.id) return;
if (window.__userRealtimeChannel) {
try { sb.removeChannel(window.__userRealtimeChannel); } catch(e) {}
window.__userRealtimeChannel = null;
}
window.__userRealtimeFor = currentProfile.id;
window.__userRealtimeChannel = sb.channel('user-profile-' + currentProfile.id + '-' + Date.now())
.on('postgres_changes', {
event: 'UPDATE', schema: 'public', table: 'users',
filter: 'id=eq.' + currentProfile.id
}, (payload) => {
if (!payload || !payload.new) return;
currentProfile = Object.assign({}, currentProfile, payload.new);
window.currentProfile = currentProfile;
window.refreshBalanceUI();
window.refreshCurrencyButtons();
if (window.__currentRoute === 'profile') {
try {
const nameEl = document.getElementById('profileName');
const emailEl = document.getElementById('profileEmail');
const phoneEl = document.getElementById('profilePhone');
if (nameEl && document.activeElement !== nameEl) nameEl.value = currentProfile.name || '';
if (emailEl && document.activeElement !== emailEl) { emailEl.value = window.__mailView(currentProfile.email || ''); emailEl.readOnly = !!window.isAdminUser; }
if (phoneEl && document.activeElement !== phoneEl) phoneEl.value = currentProfile.phone || '';
if (window.__updateProfileAvatarUI) window.__updateProfileAvatarUI();
} catch(e) {}
}
})
.on('postgres_changes', {
event: 'UPDATE', schema: 'public', table: 'transactions',
filter: 'user_id=eq.' + currentProfile.id
}, (payload) => {
if (!payload || !payload.new) return;
if (window.loadUserTransactions) window.loadUserTransactions();
})
.on('postgres_changes', {
event: 'INSERT', schema: 'public', table: 'transactions',
filter: 'user_id=eq.' + currentProfile.id
}, (payload) => {
if (!payload || !payload.new) return;
if (window.loadUserTransactions) window.loadUserTransactions();
})
.subscribe();
} catch(e) { console.warn('realtime sub failed', e); }
}

document.getElementById('authCloseBtn').addEventListener('click', hideAuthModal);
document.getElementById('authModalBg').addEventListener('click', (e) => {
if (e.target === document.getElementById('authModalBg')) hideAuthModal();
});
document.getElementById('loginTabBtn').addEventListener('click', () => {
document.getElementById('loginTabBtn').classList.add('active');
document.getElementById('registerTabBtn').classList.remove('active');
document.getElementById('loginForm').style.display = 'flex';
document.getElementById('registerForm').style.display = 'none';
});
document.getElementById('registerTabBtn').addEventListener('click', () => {
document.getElementById('registerTabBtn').classList.add('active');
document.getElementById('loginTabBtn').classList.remove('active');
document.getElementById('registerForm').style.display = 'flex';
document.getElementById('loginForm').style.display = 'none';
});

function afterAuthSuccess() {
hideAuthModal();
const hash = (window.location.hash || '').replace('#','');
if (hash === 'profile') { setTimeout(() => openProfilePage(), 150); return; }
if (hash === 'orders') { setTimeout(() => openMyOrdersPage(), 150); return; }
if (/^deposit-(vodafone|binance|usdt|instapay|redot|vfauto|ipauto|kashier|cryptomus|okx|crypto|bnchain|visa|arab)$/.test(hash)) {
setTimeout(() => { window.__navigateTo(hash, document.getElementById('depositPage'), true); }, 150);
return;
}
// بعد تسجيل الدخول: الصفحة الأساسية للعميل هي الخدمات
if (window.openServicesPage) window.openServicesPage();
else if (window.showHomePage) window.showHomePage();
if (pendingBuyAfterAuth) {
const cb = pendingBuyAfterAuth;
pendingBuyAfterAuth = null;
setTimeout(cb, 300);
}
}

document.getElementById('registerForm').addEventListener('submit', async (e) => {
e.preventDefault();
const name = document.getElementById('regName').value.trim();
const username = document.getElementById('regUsername').value.trim().toLowerCase();
const email = document.getElementById('regEmail').value.trim();
const phone = document.getElementById('regPhone').value.trim();
const password = document.getElementById('regPassword').value;
const msg = document.getElementById('registerMsg');
msg.className = 'auth-msg'; msg.innerText = 'جاري إنشاء الحساب...';
const btn = e.target.querySelector('button[type="submit"]');
if (btn && btn.disabled) return;
if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
msg.className = 'auth-msg err'; msg.innerText = 'اسم المستخدم لازم 3 حروف أو أكتر — إنجليزي أو أرقام أو _ من غير مسافات'; return;
}
// ⚡ إنشاء الحساب في خطوة واحدة على السيرفر → العميل بيدخل على طول (من غير تأكيد إيميل)
if (btn) btn.disabled = true;
try {
let res = null;
try {
const { data, error } = await sb.functions.invoke('smm-api', { body: { action: 'register', name, username, email, phone, password } });
res = data;
if (error) { try { res = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { res = null; } }
} catch (er) { res = null; }
if (res && res.ok === false && res.message && res.error !== 'unknown action') { msg.className = 'auth-msg err'; msg.innerText = res.message; return; }
if (res && res.ok) {
const { data: inData, error: inErr } = await sb.auth.signInWithPassword({ email, password });
if (inErr) { msg.className = 'auth-msg err'; msg.innerText = 'تم إنشاء الحساب — سجّل دخول بالإيميل وكلمة المرور'; return; }
msg.className = 'auth-msg ok'; msg.innerText = '✅ تم إنشاء الحساب بنجاح';
userToast('🎉 تم إنشاء حسابك بنجاح! مرحباً بك', 'ok');
// ⚡ الحساب بيفتح على طول — وبياناته (الرصيد/الإشعارات) بتكمل تتحمّل في الخلفية
if (inData && inData.user) currentUser = inData.user;
refreshUserUI();
afterAuthSuccess();
return;
}
} finally { if (btn) btn.disabled = false; }
// احتياطي (لو دالة smm-api لسه متحدثتش): الطريقة القديمة
try {
// التحقق من اسم المستخدم من غير ما نكشف بيانات العملاء التانيين
const { data: available, error: avErr } = await sb.rpc('smcole_username_available', { u: username });
if (!avErr && available === false) { msg.className = 'auth-msg err'; msg.innerText = 'اسم المستخدم مستخدم بالفعل'; return; }
if (avErr) {
const { data: existing } = await sb.from('users').select('id').eq('username', username).maybeSingle();
if (existing) { msg.className = 'auth-msg err'; msg.innerText = 'اسم المستخدم مستخدم بالفعل'; return; }
}
} catch(e) {}
const { data: signData, error: signErr } = await sb.auth.signUp({ email, password });
if (signErr) { msg.className = 'auth-msg err'; msg.innerText = signErr.message; return; }
if (!signData.user) { msg.className = 'auth-msg err'; msg.innerText = 'فشل إنشاء الحساب'; return; }
const { error: insertErr } = await sb.from('users').insert({
auth_id: signData.user.id, name, username, email, phone: phone || null
});
if (insertErr) { msg.className = 'auth-msg err'; msg.innerText = 'خطأ: ' + insertErr.message; return; }
await sb.auth.signInWithPassword({ email, password });
msg.className = 'auth-msg ok'; msg.innerText = '✅ تم إنشاء الحساب بنجاح';
userToast('🎉 تم إنشاء حسابك بنجاح! مرحباً بك', 'ok');
refreshUserUI();
afterAuthSuccess();
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
e.preventDefault();
const email = document.getElementById('loginEmail').value.trim();
const password = document.getElementById('loginPassword').value;
const msg = document.getElementById('loginMsg');
msg.className = 'auth-msg'; msg.innerText = 'جاري الدخول...';
const { data, error } = await sb.auth.signInWithPassword({ email, password });
if (error) { msg.className = 'auth-msg err'; msg.innerText = '❌ ' + (error.message === 'Invalid login credentials' ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : error.message); return; }
// ✅ الأدمن يسجل من نفس الشاشة بالإيميل وكلمة السر
if (isAdminEmail(data.user.email)) {
msg.className = 'auth-msg ok'; msg.innerText = '✅ مرحباً بك يا أدمن';
userToast('👑 تم تسجيل الدخول كأدمن', 'ok');
// ⚡ من غير ما نستنى تحميل الحساب — الصلاحيات بتتظبط على طول وباقي البيانات بتكمل في الخلفية
currentUser = data.user; window.isAdminUser = true;
try { localStorage.setItem('smcole_last_admin', '1'); } catch (er) {}
applyRoleUI();
refreshUserUI();
afterAuthSuccess();
return;
}
const { data: profile, error: profErr } = await sb.from('users').select('*').eq('auth_id', data.user.id).maybeSingle();
if (profErr) {
// خطأ مؤقت (نت/سيرفر) — الدخول نفسه نجح، منطلعوش برا: نكمل والحساب هيتحمل لوحده
msg.className = 'auth-msg ok'; msg.innerText = '✅ تم تسجيل الدخول';
await refreshUserUI();
setTimeout(() => { afterAuthSuccess(); }, 400);
return;
}
if (!profile) {
await sb.auth.signOut({ scope: 'local' });
msg.className = 'auth-msg err'; msg.innerText = '🚫 لا يوجد حساب مسجل بهذا البريد';
userToast('🚫 هذا الحساب غير موجود أو تم حذفه', 'err');
return;
}
if (profile.is_banned) {
await sb.auth.signOut({ scope: 'local' });
msg.className = 'auth-msg err'; msg.innerText = '🚫 هذا الحساب محظور، تواصل مع الدعم';
userToast('🚫 حسابك محظور من قبل الإدارة', 'err');
return;
}
msg.className = 'auth-msg ok'; msg.innerText = '✅ تم تسجيل الدخول';
userToast('✅ تم تسجيل الدخول بنجاح', 'ok');
// ⚡ الحساب اتجاب خلاص → الدخول بيكمل على طول، وباقي التحديث (الرصيد/الإشعارات) بيكمل في الخلفية
currentUser = data.user; currentProfile = profile; window.currentProfile = profile;
refreshUserUI();
afterAuthSuccess();
});

async function openProfilePage() {
if (!currentProfile) { showAuthModal(); return; }
await window.__refreshProfileFromDB();
document.getElementById('profileName').value = currentProfile.name || '';
document.getElementById('profileUsername').value = currentProfile.username || '';
document.getElementById('profileEmail').value = window.__mailView(currentProfile.email || ''); document.getElementById('profileEmail').readOnly = !!window.isAdminUser;
document.getElementById('profilePhone').value = currentProfile.phone || '';
updateProfileAvatarUI();
window.refreshBalanceUI();
window.refreshCurrencyButtons();
document.getElementById('profileMsg').innerText = '';
if (window.__loadApiKeyInfo) window.__loadApiKeyInfo();
document.getElementById('profilePasswordMsg').innerText = '';
document.getElementById('profileCurrentPassword').value = '';
document.getElementById('profileNewPassword').value = '';
try {
const { count: ordersCount } = await sb.from('orders').select('*', { count: 'exact', head: true }).eq('user_id', currentProfile.id);
const el = document.getElementById('profileStatOrders');
if (el) el.innerText = ordersCount || 0;
} catch(e) {}
const favEl = document.getElementById('profileStatFavs');
if (favEl) favEl.innerText = favorites.length || 0;
const daysEl = document.getElementById('profileStatDays');
if (daysEl && currentProfile.created_at) {
const created = new Date(currentProfile.created_at);
const days = Math.max(1, Math.floor((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)) + 1);
daysEl.innerText = days;
}
window.__navigateTo('profile', document.getElementById('profilePage'), true);
}
window.openProfilePage = openProfilePage;

function updateProfileAvatarUI() {
const avatarEl = document.getElementById('profileAvatar');
const nameEl = document.getElementById('profileDisplayName');
const usernameEl = document.getElementById('profileDisplayUsername');
if (nameEl) nameEl.innerText = currentProfile.name || 'مستخدم';
if (usernameEl) usernameEl.innerText = '@' + (currentProfile.username || 'user');
if (avatarEl) {
if (false && currentProfile.avatar) {
avatarEl.innerHTML = '<img src="' + String(currentProfile.avatar).replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" alt="avatar">';
} else {
avatarEl.innerHTML = (currentProfile.name || currentProfile.username || '?').trim().charAt(0).toUpperCase();
}
}
}
window.__updateProfileAvatarUI = updateProfileAvatarUI;

// 🖼️ رفع صور البروفايل اتلغى (الصور كانت بتتحمّل مع بيانات الحساب وبتستهلك من Supabase كتير) — كل حساب بيظهر بأول حرف من اسمه

document.getElementById('profileSaveBtn').addEventListener('click', async () => {
if (!currentProfile) return;
const msg = document.getElementById('profileMsg');
msg.className = 'profile-msg'; msg.innerText = 'جاري الحفظ...';
const newName = document.getElementById('profileName').value.trim();
const newEmail = window.isAdminUser ? currentUser.email : document.getElementById('profileEmail').value.trim();
const newPhone = document.getElementById('profilePhone').value.trim();
if (!newName) { msg.className = 'profile-msg err'; msg.innerText = 'الاسم مطلوب'; return; }
const { error } = await sb.from('users').update({ name: newName, email: newEmail, phone: newPhone || null }).eq('id', currentProfile.id);
if (error) { msg.className = 'profile-msg err'; msg.innerText = 'خطأ: ' + error.message; return; }
if (newEmail && newEmail !== currentUser.email) {
const { error: authErr } = await sb.auth.updateUser({ email: newEmail });
if (authErr) msg.innerText = '✅ تم الحفظ (قد تحتاج تأكيد الإيميل الجديد)';
else msg.innerText = '✅ تم الحفظ — راجع إيميلك لتأكيد التغيير';
} else msg.innerText = '✅ تم حفظ التعديلات';
await refreshUserUI();
updateProfileAvatarUI();
});

document.getElementById('profilePasswordBtn').addEventListener('click', async () => {
const msg = document.getElementById('profilePasswordMsg');
const curr = document.getElementById('profileCurrentPassword').value;
const nw = document.getElementById('profileNewPassword').value;
msg.className = 'profile-msg'; msg.innerText = '';
if (!curr || !nw) { msg.className = 'profile-msg err'; msg.innerText = 'اكتب كلمة المرور الحالية والجديدة'; return; }
if (nw.length < 6) { msg.className = 'profile-msg err'; msg.innerText = 'كلمة المرور الجديدة 6 أحرف على الأقل'; return; }
msg.innerText = 'جاري التحقق...';
const { error: signErr } = await sb.auth.signInWithPassword({ email: currentUser.email, password: curr });
if (signErr) { msg.className = 'profile-msg err'; msg.innerText = '❌ كلمة المرور الحالية خاطئة'; return; }
const { error: updateErr } = await sb.auth.updateUser({ password: nw });
if (updateErr) { msg.className = 'profile-msg err'; msg.innerText = 'خطأ: ' + updateErr.message; return; }
msg.innerText = '✅ تم تغيير كلمة المرور';
document.getElementById('profileCurrentPassword').value = '';
document.getElementById('profileNewPassword').value = '';
});

document.querySelectorAll('.profile-currency-btn').forEach(btn => {
btn.addEventListener('click', () => {
const c = btn.getAttribute('data-currency');
if (c === currentCurrency) return;
setCurrency(c);
window.refreshCurrencyButtons();
});
});

async function doLogout() {
if (!await smConfirm('هل تريد تسجيل الخروج؟')) return;
// ⚡ الخروج بيظهر على طول — وإلغاء إشعارات الجهاز + إنهاء الجلسة بيكملوا في الخلفية (بالترتيب)
(async () => {
try { if (window.__unsubscribeDeviceRow) await window.__unsubscribeDeviceRow(); } catch (e) {}
try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
})();
currentUser = null; currentProfile = null; window.currentProfile = null;
window.isAdminUser = false;
window.__dropAdminCache();
sessionStorage.removeItem('smcole_admin_mode');
const apPage = document.getElementById('adminPanelPage');
if (apPage) apPage.classList.remove('active');
applyRoleUI();
if (window.__userRealtimeChannel) {
try { sb.removeChannel(window.__userRealtimeChannel); } catch(e) {}
window.__userRealtimeChannel = null;
}
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
if (window.__histGo) window.__histGo('home');
if (window.routeToPage) window.routeToPage('home');
else if (window.__setPageVisibility) window.__setPageVisibility(null);
window.__currentRoute = 'home';
userToast('تم تسجيل الخروج', 'ok');
}
document.getElementById('profileLogoutBtn').addEventListener('click', doLogout);
document.getElementById('logoutMenuLink').addEventListener('click', (e) => { e.preventDefault(); doLogout(); });
document.getElementById('drawerAddFundsBtn').addEventListener('click', () => {
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
window.__navigateTo('payment', document.getElementById('paymentPage'), true);
});

// ===== أزرار الأدمن (القائمة الجانبية + الشريط السفلي) =====
function adminGoTab(tab) {
if (!window.isAdminUser) return;
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
if (tab !== 'home' && !window.__adminBundleReady) { window.__loadAdminBundle().then(function() { adminGoTab(tab); }).catch(function() { userToast('⚠️ تعذر تحميل لوحة الأدمن — حدّث الصفحة', 'err'); }); return; }
if (tab === 'home') {
const ap = document.getElementById('adminPanelPage');
if (ap) ap.classList.remove('active');
window.__currentRoute = 'admin-left';
if (window.openServicesPage) window.openServicesPage();
setAdminNavActive('home');
return;
}
if (!document.getElementById('adminPanelPage').classList.contains('active')) {
window.openAdminPanel(currentUser || { email: window.__meEmail || '' }, tab);
}
const tabBtn = document.querySelector('.admin-main-tab[data-admin-tab="' + tab + '"]');
if (tabBtn) tabBtn.click();
try { sessionStorage.setItem('smcole_admin_tab', tab); } catch (e) {}
setAdminNavActive(tab === 'transactions' ? 'deposits' : tab);
window.scrollTo(0, 0);
document.getElementById('adminPanelPage').scrollTop = 0;
}
window.adminGoTab = adminGoTab;
// ✕ زرار مسح البحث: بيظهر لما يكون فيه كلام — بيمسح الخانة مرة واحدة ويرجّع القايمة كلها
function setAdminNavActive(tab) {
document.querySelectorAll('.abn-item').forEach(b => b.classList.toggle('active', b.getAttribute('data-abn') === tab));
}
window.setAdminNavActive = setAdminNavActive;
document.querySelectorAll('.abn-item').forEach(b => b.addEventListener('click', () => adminGoTab(b.getAttribute('data-abn'))));
window.__adminBindMoved = function() {
['adminUserSearch', 'adminSvcSearch', 'adminOrderSearch', 'adminDepositSearch'].forEach(id => {
const inp = document.getElementById(id);
if (!inp || inp.parentElement.classList.contains('srch-wrap')) return;
const wrap = document.createElement('span'); wrap.className = 'srch-wrap';
inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
const x = document.createElement('button'); x.type = 'button'; x.className = 'srch-x'; x.title = 'مسح البحث'; x.setAttribute('aria-label', 'مسح البحث');
x.innerHTML = '<i class="fas fa-xmark"></i>';
wrap.appendChild(x);
const sync = () => wrap.classList.toggle('has-val', inp.value.length > 0);
inp.addEventListener('input', sync);
x.addEventListener('click', () => { inp.value = ''; sync(); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); });
sync();
});
document.querySelectorAll('[data-admin-sub]').forEach(b => b.addEventListener('click', () => {
const t = document.querySelector('.admin-main-tab[data-admin-tab="' + b.getAttribute('data-admin-sub') + '"]');
if (t) t.click();
}));
};
document.getElementById('adminPanelMenuLink').addEventListener('click', (e) => { e.preventDefault(); adminGoTab('users'); });

// ============================================================
// 💬 شات الدعم الفني (مستخدم ↔ أدمن عبر بوت التليجرام)
// 🔔 الإشعارات (لكل مستخدم لوحده — لحظية)
// ============================================================
const SUPPORT_FN = 'support-chat';
let supportMsgs = [];
let notifItems = [];
let extrasForProfile = null;
let supportChannel = null, notifChannel = null, adminSupportChannel = null;
let chatImageData = null;

function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function linkify(s) { return escHtml(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>'); }
function fmtTime(d) { try { return new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
function dayLabel(d) {
const dt = new Date(d), now = new Date();
const y = new Date(now); y.setDate(now.getDate() - 1);
if (dt.toDateString() === now.toDateString()) return 'اليوم';
if (dt.toDateString() === y.toDateString()) return 'أمس';
return dt.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
}
function timeAgo(d) {
const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000));
if (s < 60) return 'الآن';
if (s < 3600) return 'منذ ' + Math.floor(s / 60) + ' دقيقة';
if (s < 86400) return 'منذ ' + Math.floor(s / 3600) + ' ساعة';
return 'منذ ' + Math.floor(s / 86400) + ' يوم';
}
function setBadge(id, n) { const el = document.getElementById(id); if (el) el.innerText = n > 0 ? (n > 99 ? '99+' : n) : ''; }

// ⭐ طلب تقييم من الدعم (نفس النص اللي في زرار التليجرام بالظبط)
window.SM_REVIEW_ASK = '💜 سعداء إننا ساعدناك! قيّم تجربتك مع SMCOLE ⭐';
const RV_CHIPS = ['سريع جداً 🚀', 'خدمة ممتازة 👌', 'الدعم محترم 💜', 'جودة عالية ✨', 'أسعار حلوة 💰', 'هتعامل تاني أكيد 🔁'];
function rvAskDone(id) { try { return localStorage.getItem('smcole_rvask_' + id) === '1'; } catch (e) { return false; } }
function reviewAskCard(m, viewer) {
const meta = '<div class="msg-meta">' + fmtTime(m.created_at) + '</div>';
if (viewer !== 'user') {
return '<div class="msg mine" data-id="' + m.id + '"><div class="bubble rvq-sent"><i class="fas fa-star"></i> طلب تقييم اتبعت للعميل' + meta + '</div></div>';
}
if (rvAskDone(m.id)) {
return '<div class="msg theirs" data-id="' + m.id + '"><div class="bubble rvq"><div class="rvq-done"><i class="fas fa-circle-check"></i> شكراً ليك 💜 تقييمك وصل وهيظهر بعد المراجعة</div>' + meta + '</div></div>';
}
return '<div class="msg theirs" data-id="' + m.id + '"><div class="bubble rvq" data-rvq="' + m.id + '">' +
'<div class="msg-who"><i class="fas fa-headset"></i> الدعم الفني</div>' +
'<div class="rvq-title">💜 سعداء إننا ساعدناك!</div><div class="rvq-sub">قيّم تجربتك مع SMCOLE</div>' +
'<div class="rvq-stars">' + [1, 2, 3, 4, 5].map(v => '<button type="button" data-rvs="' + v + '" aria-label="' + v + ' نجوم"><i class="fas fa-star"></i></button>').join('') + '</div>' +
'<div class="rvq-chips">' + RV_CHIPS.map(c => '<button type="button" data-rvc="' + escHtml(c) + '">' + escHtml(c) + '</button>').join('') + '</div>' +
'<textarea class="rvq-text" maxlength="500" rows="2" placeholder="اكتب رأيك بكلامك… (أو اختار من الجمل اللي فوق)"></textarea>' +
'<button type="button" class="rvq-send" data-rvsend="1"><i class="fas fa-paper-plane"></i> <span>إرسال التقييم</span></button>' +
'<div class="rvq-msg"></div>' + meta + '</div></div>';
}
// تفاعل كارت التقييم (النجوم / الجمل الجاهزة / الإرسال)
document.addEventListener('click', async (e) => {
const box = e.target.closest && e.target.closest('[data-rvq]');
if (!box) return;
const star = e.target.closest('[data-rvs]'), chip = e.target.closest('[data-rvc]'), send = e.target.closest('[data-rvsend]');
const ta = box.querySelector('.rvq-text'), msg = box.querySelector('.rvq-msg');
if (star) {
const v = Number(star.dataset.rvs); box.dataset.rating = v;
box.querySelectorAll('[data-rvs]').forEach(b => b.classList.toggle('on', Number(b.dataset.rvs) <= v));
msg.textContent = ''; return;
}
if (chip) {
const c = chip.dataset.rvc; chip.classList.toggle('on');
const parts = ta.value.split(' — ').map(x => x.trim()).filter(Boolean);
const i = parts.indexOf(c);
if (i >= 0) parts.splice(i, 1); else parts.push(c);
ta.value = parts.join(' — ').slice(0, 500); return;
}
if (send) {
const rating = Number(box.dataset.rating || 0), comment = ta.value.trim();
msg.className = 'rvq-msg err';
if (!rating) { msg.textContent = 'اختار عدد النجوم الأول ⭐'; return; }
if (comment.length < 5) { msg.textContent = 'اكتب رأيك أو اختار جملة من اللي فوق'; return; }
if (send.disabled) return;
send.disabled = true; send.querySelector('span').textContent = 'جاري الإرسال...';
let d = null;
try {
const r = await sb.functions.invoke('support-chat', { body: { action: 'review_submit', rating, comment } });
d = r.data; if (r.error) { try { d = await r.error.context.json(); } catch (x) { d = null; } }
} catch (x) { d = null; }
send.disabled = false; send.querySelector('span').textContent = 'إرسال التقييم';
if (d && d.ok) {
try { localStorage.setItem('smcole_rvask_' + box.dataset.rvq, '1'); } catch (x) {}
box.innerHTML = '<div class="rvq-done"><i class="fas fa-circle-check"></i> شكراً ليك 💜 تقييمك وصل وهيظهر بعد المراجعة</div>';
} else msg.textContent = (d && d.message) || 'تعذر إرسال التقييم — حاول تاني';
}
});

// ⚡ بطاقة تقييم بعد الطلبات السريعة (اتنفذت في 12 ساعة أو أقل) — بتظهر في صفحة الخدمات
//    مرة واحدة كل يومين مهما كان عدد الطلبات، ولو قفلها بتظهر تاني بعد 3 ساعات لحد ما يقيّم
//    نفس كارت التقييم بتاع الدعم (نفس الإرسال: بيوصل للأدمن على تليجرام وفي اللوحة «نشر / رفض»)
(function () {
const FAST_MS = 12 * 3600e3, COOL_MS = 2 * 86400e3, SNOOZE_MS = 3 * 3600e3, NONE_MS = 10 * 60e3;
const uid = () => (window.currentProfile && window.currentProfile.id) || null;
const key = () => 'smcole_fastrv_' + uid();
const st = () => { try { return JSON.parse(localStorage.getItem(key()) || '{}') || {}; } catch (e) { return {}; } };
const save = (o) => { try { localStorage.setItem(key(), JSON.stringify(Object.assign(st(), o))); } catch (e) {} };
let busy = false;
async function check() {
if (busy || !uid() || window.isAdminUser || window.__currentRoute !== 'services') return;
if (document.getElementById('fastRvBg') || document.querySelector('.auth-modal-bg.show, .svc-modal-bg.show')) return;
const s = st(), now = Date.now();
if (s.rated && now - s.rated < COOL_MS) return;     // قيّم من أقل من يومين
if (s.snooze && now < s.snooze) return;             // قفلها من شوية
if (s.none && now < s.none) return;                 // اتفحص من شوية ومفيش (توفير استهلاك)
busy = true;
try {
const since = new Date(Math.max(now - COOL_MS, s.rated || 0)).toISOString();
const { data, error } = await sb.from('orders').select('id,created_at,completed_at').eq('user_id', uid()).eq('status', 'completed').gt('completed_at', since).order('completed_at', { ascending: false }).limit(30);
if (error || !data) return;
const fast = data.filter(o => o.completed_at && o.created_at && new Date(o.completed_at) - new Date(o.created_at) <= FAST_MS);
if (!fast.length) { save({ none: now + NONE_MS }); return; }
if (window.__currentRoute === 'services' && !document.getElementById('fastRvBg')) show(fast.length);
} catch (e) {} finally { busy = false; }
}
function show(n) {
const id = 'fast_' + uid() + '_' + Date.now();
const bg = document.createElement('div');
bg.id = 'fastRvBg'; bg.className = 'frv-bg';
bg.innerHTML = '<div class="frv-card" role="dialog" aria-label="قيّم تجربتك"><button type="button" class="frv-x" aria-label="إغلاق"><i class="fas fa-xmark"></i></button>' +
'<div class="frv-ico"><i class="fas fa-bolt"></i></div>' +
'<div data-rvq="' + id + '">' +
'<div class="rvq-title">طلبك اتنفذ بسرعة! ⚡</div>' +
'<div class="rvq-sub">' + (n > 1 ? 'اتنفذلك ' + n + ' طلبات في أقل من 12 ساعة' : 'طلبك اتنفذ في أقل من 12 ساعة') + ' — قيّم تجربتك مع SMCOLE</div>' +
'<div class="rvq-stars">' + [1, 2, 3, 4, 5].map(v => '<button type="button" data-rvs="' + v + '" aria-label="' + v + ' نجوم"><i class="fas fa-star"></i></button>').join('') + '</div>' +
'<div class="rvq-chips">' + RV_CHIPS.map(c => '<button type="button" data-rvc="' + escHtml(c) + '">' + escHtml(c) + '</button>').join('') + '</div>' +
'<textarea class="rvq-text" maxlength="500" rows="2" placeholder="اكتب رأيك بكلامك… (أو اختار من الجمل اللي فوق)"></textarea>' +
'<button type="button" class="rvq-send" data-rvsend="1"><i class="fas fa-paper-plane"></i> <span>إرسال التقييم</span></button>' +
'<div class="rvq-msg"></div></div>' +
'<button type="button" class="frv-later">مش دلوقتي</button></div>';
document.body.appendChild(bg);
requestAnimationFrame(() => bg.classList.add('show'));
const close = (snooze) => {
if (snooze) save({ snooze: Date.now() + SNOOZE_MS });
bg.classList.remove('show'); setTimeout(() => bg.remove(), 300);
};
bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('.frv-x') || e.target.closest('.frv-later')) close(true); });
// أول ما التقييم يتبعت بنجاح → مفيش بطاقة تانية غير بعد يومين
new MutationObserver((m, ob) => {
if (bg.querySelector('.rvq-done')) { ob.disconnect(); save({ rated: Date.now(), snooze: 0, none: 0 }); const l = bg.querySelector('.frv-later'); if (l) l.remove(); setTimeout(() => close(false), 2600); }
}).observe(bg, { childList: true, subtree: true });
}
window.__fastRvCheck = () => setTimeout(check, 1400);
setInterval(check, 30000);
})();

// رسم الرسائل (viewer = مين اللي بيشوف: user أو admin)
function renderMessages(list, container, viewer) {
let html = '', lastDay = '';
list.forEach(m => {
const day = dayLabel(m.created_at);
if (day !== lastDay) { html += '<div class="msg-day"><span>' + day + '</span></div>'; lastDay = day; }
const mine = m.sender === viewer;
const ticks = mine ? ' <i class="fas ' + (m.is_read ? 'fa-check-double seen' : 'fa-check') + '"></i>' : '';
const who = (!mine && viewer === 'user') ? '<div class="msg-who"><i class="fas fa-headset"></i> الدعم الفني</div>' : '';
// ⭐ رسالة "طلب تقييم" من الدعم → كارت تفاعلي (العميل يقيّم ويكتب رأيه من جوه الشات)
if (m.sender === 'admin' && m.body === window.SM_REVIEW_ASK) { html += reviewAskCard(m, viewer); return; }
html += '<div class="msg ' + (mine ? 'mine' : 'theirs') + (m._pending ? ' pending' : '') + '" data-id="' + m.id + '"><div class="bubble">' + who +
(m.image_url ? '<img class="msg-img" src="' + escHtml(m.image_url) + '" loading="lazy" alt="صورة">' : '') +
(m.body ? '<div class="msg-text">' + linkify(m.body) + '</div>' : '') +
'<div class="msg-meta">' + (viewer === 'admin' && m.by_ai ? '<i class="fas fa-robot msg-ai-tag" title="رد آلي"></i>' : '') + (m._pending ? '<i class="fas fa-clock"></i>' : fmtTime(m.created_at) + ticks) + '</div></div></div>';
});
container.innerHTML = html;
}
function scrollChat(el) { if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; }); }
// فتح الصورة كبيرة
document.addEventListener('click', (e) => {
const img = e.target.closest && e.target.closest('.msg-img');
if (!img) return;
document.getElementById('screenshotModalImg').src = img.src;
document.getElementById('screenshotModalBg').classList.add('show');
});

// ---------- العميل ----------
function renderUserChat() {
const box = document.getElementById('chatMessages');
if (!box) return;
renderMessages(supportMsgs, box, 'user');
const w = document.querySelector('#supportPage .chat-welcome');
if (w) w.style.display = supportMsgs.length ? 'none' : '';
scrollChat(document.getElementById('chatBody'));
}
function updateSupportBadge() {
const unread = supportMsgs.filter(m => m.sender === 'admin' && !m.is_read).length;
setBadge('drawerSupportBadge', unread);
setBadge('supportFabBadge', unread);
updateMenuDot();
}
function updateMenuDot() {
const n = notifItems.filter(x => !x.is_read).length + supportMsgs.filter(m => m.sender === 'admin' && !m.is_read).length;
const mb = document.getElementById('menuButton');
if (mb) mb.classList.toggle('has-dot', n > 0);
}
async function loadSupport() {
if (!currentProfile) return;
try {
// 📉 الرسايل موجودة عندنا بالفعل → نجيب الجديد بس (بعد آخر رسالة) بدل الـ 300 كلهم من الأول
const known = supportMsgs.filter(m => typeof m.id === 'number' && String(m.user_id) === String(currentProfile.id));
if (known.length) {
const maxId = known.reduce((a, m) => Math.max(a, m.id), 0);
const pk = await window.__smPack({ uid: currentProfile.id, m: maxId });
if (!currentProfile) return;
const { data: fresh, error: fErr } = pk && pk.m ? { data: pk.m, error: null } : await sb.from('support_messages').select('*').eq('user_id', currentProfile.id).gt('id', maxId).order('created_at', { ascending: true }).limit(300);
if (fErr) { console.warn('support load:', fErr.message); return; }
(fresh || []).forEach(m => { if (!supportMsgs.some(x => x.id === m.id)) supportMsgs.push(m); });
renderUserChat();
updateSupportBadge();
return;
}
let pm0 = window.__smTake('m', currentProfile.id);
if (!pm0) { const pk = await window.__smPack({ uid: currentProfile.id, m: 0 }); pm0 = pk && pk.m; if (!currentProfile) return; }
const { data, error } = pm0 ? { data: pm0, error: null } : await sb.from('support_messages').select('*').eq('user_id', currentProfile.id).order('created_at', { ascending: true }).limit(300);
if (error) { console.warn('support load:', error.message); return; }
supportMsgs = data || [];
renderUserChat();
updateSupportBadge();
} catch (e) { console.warn(e); }
}
async function markSupportRead() {
if (!currentProfile) return;
const unread = supportMsgs.filter(m => m.sender === 'admin' && !m.is_read);
if (!unread.length) return;
unread.forEach(m => m.is_read = true);
updateSupportBadge();
try { await sb.from('support_messages').update({ is_read: true }).eq('user_id', currentProfile.id).eq('sender', 'admin').eq('is_read', false); } catch (e) {}
// إشعارات "رد جديد من الدعم" تتعلم كمقروءة
markNotifsReadByLink('support');
}
document.getElementById('supportFab').addEventListener('click', () => window.openSupportChat());
// يستخبى وانت بتنزل في الصفحة ويرجع لما تطلع أو تقف (عشان ميغطيش على المحتوى في الموبايل)
(function () {
const fab = document.getElementById('supportFab');
let lastY = 0, idle = null;
const onScroll = (e) => {
const t = e && e.target && e.target.nodeType === 1 ? e.target : null;
const y = t ? t.scrollTop : window.scrollY;
if (y > lastY + 6 && y > 120) fab.classList.add('fab-hide');
else if (y < lastY - 6) fab.classList.remove('fab-hide');
lastY = y;
clearTimeout(idle);
idle = setTimeout(() => fab.classList.remove('fab-hide'), 900);
};
window.addEventListener('scroll', onScroll, { passive: true });
document.querySelectorAll('.overlay-page').forEach(p => p.addEventListener('scroll', onScroll, { passive: true }));
})();
// 📍 رسالة نتيجة الإيداع بقت فوق كارت التأكيد → أول ما تظهر الصفحة بتنزل/تطلع لها عشان العميل يشوفها
['kpayMsg', 'vfaPageMsg', 'ipaPageMsg', 'vodafoneMsg', 'binanceMsg', 'usdtMsg', 'instapayMsg', 'redotMsg', 'okxpMsg', 'cryptopMsg', 'bnchainpMsg'].forEach(id => {
const el = document.getElementById(id);
if (!el || !window.MutationObserver) return;
let last = '';
new MutationObserver(() => {
const t = el.textContent.trim();
if (t && t !== last) { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {} }
last = t;
}).observe(el, { childList: true, characterData: true, subtree: true });
});
// 🔢 الأرقام في الإشعارات من غير أصفار زيادة بعد العلامة (10.000000 → 10 | 10.50 → 10.5) — عرض بس
function smTrimNum(t) { return String(t == null ? '' : t).replace(/(\d+)\.(\d*?)0+(?!\d)/g, (m, a, b) => b ? a + '.' + b : a); }
window.smTrimNum = smTrimNum;
window.openSupportChat = async function () {
// الحساب لسه بيحمّل (بعد فتح الموقع على طول) → نستناه ثواني بدل ما نطلع رسالة غلط
if (!currentProfile && window.__loggedIn() && !window.isAdminUser) {
if (window.refreshUserUI) window.refreshUserUI();
for (let i = 0; i < 32 && !currentProfile; i++) await new Promise(r => setTimeout(r, 250));
}
if (!currentProfile) { if (currentUser && window.isAdminUser) userToast('⚠️ الدعم الفني متاح لحسابات العملاء', 'warn'); else if (!window.__loggedIn()) showAuthModal('login'); else userToast('⏳ ثواني، بنجهّز حسابك... جرّب تاني', 'warn'); return; }
window.__navigateTo('support', document.getElementById('supportPage'), true);
};
// 🔇 الأدمن وقّف رسايل العميل ده → مكان الكتابة بيبقى فيه التنبيه (والسيرفر نفسه بيرفض أي رسالة)
const CHAT_BLOCK_TXT = '🔒 حظر مؤقت من إرسال الرسائل';
function paintChatBlock() {
const f = document.getElementById('chatForm'), t = document.getElementById('chatInput');
if (!f || !t) return;
const on = !!(currentProfile && currentProfile.chat_blocked === true);
if (f.classList.contains('chat-blocked') === on) return;
f.classList.toggle('chat-blocked', on);
t.disabled = on;
t.placeholder = on ? CHAT_BLOCK_TXT : 'اكتب رسالتك...';
if (on) { t.value = ''; autoGrow(t); chatImageData = null; const p = document.getElementById('chatPreview'); if (p) p.style.display = 'none'; }
}
async function checkChatBlock() {
if (!currentProfile) return;
const uid = currentProfile.id;
try {
const pk = await window.__smPack({ uid: uid, cb: 1 });
const { data, error } = pk && pk.cb ? { data: pk.cb, error: null } : await sb.from('users').select('chat_blocked').eq('id', uid).maybeSingle();
if (!error && data && currentProfile && currentProfile.id === uid) currentProfile.chat_blocked = data.chat_blocked === true;
} catch (e) {}
paintChatBlock();
}
window.__onSupportOpen = async function () {
paintChatBlock();
checkChatBlock();
await loadSupport();
markSupportRead();
if (!isMobile()) setTimeout(() => { const i = document.getElementById('chatInput'); if (i) i.focus(); }, 250);
};
function isMobile() { return window.matchMedia('(max-width: 760px)').matches; }

// اختيار صورة (للعميل والأدمن)
function bindImagePicker(btnId, inputId, previewWrapId, previewImgId, removeId, setter) {
const btn = document.getElementById(btnId), input = document.getElementById(inputId);
const wrap = document.getElementById(previewWrapId), img = document.getElementById(previewImgId), rm = document.getElementById(removeId);
if (!btn || !input) return;
btn.addEventListener('click', () => input.click());
const take = (file) => {
if (!file || !file.type || file.type.indexOf('image/') !== 0) { userToast('⚠️ اختار صورة بس', 'warn'); return; }
if (file.size > 10 * 1024 * 1024) { userToast('⚠️ الصورة أكبر من 10 ميجا', 'warn'); return; }
const r = new FileReader();
r.onload = (ev) => { setter(ev.target.result); img.src = ev.target.result; wrap.style.display = 'flex'; };
r.readAsDataURL(file);
};
input.addEventListener('change', () => { take(input.files && input.files[0]); input.value = ''; });
rm.addEventListener('click', () => { setter(null); img.src = ''; wrap.style.display = 'none'; });
return take;
}
const takeUserImage = bindImagePicker('chatAttachBtn', 'chatFileInput', 'chatPreview', 'chatPreviewImg', 'chatPreviewRemove', v => { chatImageData = v; });
function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; }
function bindComposer(textareaId, formId, takeImage) {
const t = document.getElementById(textareaId), f = document.getElementById(formId);
if (!t || !f) return;
t.addEventListener('input', () => autoGrow(t));
t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !isMobile()) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })); } });
t.addEventListener('paste', (e) => {
const items = (e.clipboardData && e.clipboardData.items) || [];
for (const it of items) { if (it.type && it.type.indexOf('image/') === 0) { e.preventDefault(); takeImage && takeImage(it.getAsFile()); break; } }
});
}
bindComposer('chatInput', 'chatForm', takeUserImage);

document.getElementById('chatForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal('login'); return; }
const input = document.getElementById('chatInput');
const sendBtn = document.getElementById('chatSendBtn');
const text = input.value.trim();
if (currentProfile.chat_blocked === true) { paintChatBlock(); return; }
if (!text && !chatImageData) return;
if (sendBtn.disabled) return;
sendBtn.disabled = true;
sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
// رسالة مؤقتة لحد ما تتحفظ
const temp = { id: 'tmp' + Date.now(), sender: 'user', body: text || null, image_url: chatImageData, created_at: new Date().toISOString(), _pending: true };
supportMsgs.push(temp); renderUserChat();
const imgData = chatImageData;
input.value = ''; autoGrow(input);
chatImageData = null; document.getElementById('chatPreview').style.display = 'none';
try {
let imageUrl = null, compressed = null;
if (imgData) {
compressed = await compressImage(imgData, 1400, 0.8);
imageUrl = await uploadChatImage(compressed, 'support');
if (!imageUrl) throw new Error('فشل رفع الصورة — اتأكد من الإنترنت وجرب تاني');
}
const { data: row, error } = await sb.from('support_messages').insert({ user_id: currentProfile.id, sender: 'user', body: text || null, image_url: imageUrl }).select().single();
if (error) throw error;
supportMsgs = supportMsgs.filter(m => m !== temp);
if (!supportMsgs.some(m => m.id === row.id)) supportMsgs.push(row);
renderUserChat();
// إرسال لبوت التليجرام
let sent = false;
try {
const { data: res, error: fnErr } = await sb.functions.invoke(SUPPORT_FN, { body: { message_id: row.id } });
sent = !fnErr && res && res.ok;
} catch (er) {}
if (!sent) {
// احتياطي: نفس دالة الطلبات والإيداع الحالية
const tgText = '💬 رسالة دعم فني جديدة\n👤 العميل: ' + currentProfile.name + ' (@' + currentProfile.username + ')\n━━━━━━━━━━━━\n' + (text || '📷 صورة') + (imageUrl ? '\n🖼️ ' + imageUrl : '') + '\n━━━━━━━━━━━━\n↩️ اعمل Reply على الرسالة دي عشان ترد على العميل\n#SUP' + currentProfile.id;
sent = await sendToTelegram(tgText, { type: 'support' });
}
if (!sent) userToast('⚠️ الرسالة اتحفظت، والإدارة هتشوفها من لوحة التحكم', 'warn');
} catch (err) {
supportMsgs = supportMsgs.filter(m => m !== temp);
renderUserChat();
if (/SMC_CHAT_BLOCKED/.test(err.message || '')) { if (currentProfile) currentProfile.chat_blocked = true; paintChatBlock(); userToast(CHAT_BLOCK_TXT, 'err'); return; }
input.value = text;
userToast('❌ فشل الإرسال: ' + (err.message || ''), 'err');
} finally {
sendBtn.disabled = false;
sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
}
});

// ---------- الإشعارات ----------
const NOTIF_ICONS = {
order_done: ['fa-circle-check', 'ok'], order_processing: ['fa-hourglass-half', 'info'], order_cancelled: ['fa-circle-xmark', 'err'],
deposit_approved: ['fa-wallet', 'ok'], deposit_rejected: ['fa-ban', 'err'], support_reply: ['fa-headset', 'info'], balance_added: ['fa-coins', 'ok'],
broadcast: ['fa-bullhorn', 'info'], free_points: ['fa-gift', 'ok']
};
function renderNotifs() {
const list = document.getElementById('notifList');
if (!list) return;
if (!notifItems.length) { list.innerHTML = '<div class="np-empty"><i class="fas fa-bell-slash"></i>لا توجد إشعارات بعد</div>'; }
else {
list.innerHTML = notifItems.map(n => {
const ic = NOTIF_ICONS[n.type] || ['fa-bell', 'info'];
return '<button type="button" class="np-item' + (n.is_read ? '' : ' unread') + '" data-id="' + n.id + '">' +
'<span class="np-ico ' + ic[1] + '"><i class="fas ' + ic[0] + '"></i></span>' +
'<span class="np-txt"><b>' + escHtml(smTrimNum(n.title)) + '</b>' + (n.body ? '<small>' + escHtml(smTrimNum(n.body)) + '</small>' : '') + '<em>' + timeAgo(n.created_at) + '</em></span>' +
(n.is_read ? '' : '<span class="np-dot"></span>') + '</button>';
}).join('');
list.querySelectorAll('.np-item').forEach(b => b.addEventListener('click', () => openNotif(b.dataset.id)));
}
const unread = notifItems.filter(n => !n.is_read).length;
setBadge('notifBadge', unread);
setBadge('drawerNotifBadge', unread);
updateMenuDot();
const box = document.getElementById('notifEnableBox');
if (box) box.style.display = ('Notification' in window && Notification.permission === 'default') ? 'flex' : 'none';
}
async function loadNotifs() {
if (!currentProfile) return;
try {
// 📉 الإشعارات موجودة عندنا بالفعل → نجيب الجديد بس (بعد آخر إشعار)
const prevMax = notifItems.filter(n => String(n.user_id) === String(currentProfile.id)).reduce((a, n) => Math.max(a, Number(n.id) || 0), 0);
let q = sb.from('notifications').select('*').eq('user_id', currentProfile.id);
if (prevMax > 0) q = q.gt('id', prevMax);
let pn = prevMax > 0 ? null : window.__smTake('n', currentProfile.id);
if (!pn) { const pk = await window.__smPack({ uid: currentProfile.id, n: prevMax }); pn = pk && pk.n; if (!currentProfile) return; }
const { data, error } = pn ? { data: pn, error: null } : await q.order('created_at', { ascending: false }).limit(50);
if (error) { console.warn('notif load:', error.message); return; }
// 💰 فيه إشعار جديد ممكن يغيّر الرصيد (إيداع اتأكد / رصيد اتضاف / طلب اتلغى أو اتنفذ) → نحدّث الرصيد مرة واحدة بس
const moneyNew = prevMax > 0 && (data || []).some(n => n.type !== 'support_reply');
if (prevMax > 0) { if (!(data || []).length) return; const seen = new Set(notifItems.map(n => n.id)); notifItems = (data || []).filter(n => !seen.has(n.id)).concat(notifItems).slice(0, 50); }
else notifItems = data || [];
renderNotifs();
if (moneyNew && window.__refreshProfileFromDB) window.__refreshProfileFromDB();
} catch (e) {}
}
async function markNotifsReadByLink(link) {
const ids = notifItems.filter(n => !n.is_read && n.link === link).map(n => n.id);
if (!ids.length) return;
notifItems.forEach(n => { if (ids.includes(n.id)) n.is_read = true; });
renderNotifs();
try { await sb.from('notifications').update({ is_read: true }).in('id', ids); } catch (e) {}
}
function goNotifLink(link) {
closeNotifPanel();
if (link === 'orders') openMyOrdersPage();
else if (link === 'services') window.openServicesPage();
else if (link === 'support') window.openSupportChat();
else if (link === 'deposit') window.__navigateTo('payment', document.getElementById('paymentPage'), true);
else if (link === 'affiliate') window.__navigateTo('affiliate', document.getElementById('affiliatePage'), true);
else if (link === 'free' && window.__goFree) window.__goFree();
}
async function openNotif(id) {
const n = notifItems.find(x => String(x.id) === String(id));
if (!n) return;
if (!n.is_read) { n.is_read = true; renderNotifs(); try { await sb.from('notifications').update({ is_read: true }).eq('id', n.id); } catch (e) {} }
goNotifLink(n.link);
}
function closeNotifPanel() { const p = document.getElementById('notifPanel'); if (p) p.classList.remove('show'); }
function toggleNotifPanel() {
const p = document.getElementById('notifPanel');
if (!p) return;
p.classList.toggle('show');
if (p.classList.contains('show')) renderNotifs();
}
document.getElementById('notifBellBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleNotifPanel(); });
document.getElementById('notifMenuLink').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); document.getElementById('dropdownMenu').classList.remove('show-dropdown'); toggleNotifPanel(); });
document.addEventListener('click', (e) => {
const p = document.getElementById('notifPanel');
if (p && p.classList.contains('show') && !p.contains(e.target) && !e.target.closest('#notifBellBtn')) closeNotifPanel();
});
document.getElementById('notifReadAllBtn').addEventListener('click', async () => {
if (!currentProfile) return;
notifItems.forEach(n => n.is_read = true);
renderNotifs();
try { await sb.from('notifications').update({ is_read: true }).eq('user_id', currentProfile.id).eq('is_read', false); } catch (e) {}
});
document.getElementById('notifEnableBtn').addEventListener('click', () => enableNotifications());
// ---------- 📲 إشعارات الجهاز (Web Push) — توصل حتى لو التطبيق مقفول ----------
let pushActive = false;
function urlB64ToUint8Array(b64) {
const pad = '='.repeat((4 - b64.length % 4) % 4);
const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
return Uint8Array.from(raw, c => c.charCodeAt(0));
}
function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
async function subscribeDevice() {
if (!currentProfile || !pushSupported() || Notification.permission !== 'granted') return false;
try {
const { data, error } = await sb.functions.invoke('smm-api', { body: { action: 'push_vapid' } });
if (error || !data || !data.publicKey) return false;
const reg = await navigator.serviceWorker.ready;
const key = urlB64ToUint8Array(data.publicKey);
let sub = await reg.pushManager.getSubscription();
if (sub && sub.options && sub.options.applicationServerKey) {
const cur = new Uint8Array(sub.options.applicationServerKey);
if (cur.length !== key.length || cur.some((v, i) => v !== key[i])) { await sub.unsubscribe(); sub = null; }
}
if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
const j = sub.toJSON();
const { error: upErr } = await sb.from('push_subscriptions').upsert({
user_id: currentProfile.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200)
}, { onConflict: 'endpoint' });
pushActive = !upErr;
try { if (pushActive) localStorage.setItem('smcole_push_ok', JSON.stringify({ u: String(currentProfile.id), e: j.endpoint, t: Date.now() })); } catch (e) {}
return pushActive;
} catch (e) { console.warn('push subscribe:', e); return false; }
}
// 📉 الجهاز ده متسجل بنفس الحساب ونفس الاشتراك من أقل من 12 ساعة → مفيش داعي نسجله تاني مع كل فتحة
async function pushStillOk() {
try {
const c = JSON.parse(localStorage.getItem('smcole_push_ok') || 'null'), age = c ? Date.now() - Number(c.t) : -1;
if (!c || !currentProfile || c.u !== String(currentProfile.id) || !(age >= 0 && age < 12 * 3600e3)) return false;
const reg = await navigator.serviceWorker.getRegistration();
const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
return !!sub && sub.endpoint === c.e;
} catch (e) { return false; }
}
async function unsubscribeDeviceRow() {
try { localStorage.removeItem('smcole_push_ok'); } catch (e) {}
try {
if (!('serviceWorker' in navigator)) return;
const reg = await navigator.serviceWorker.getRegistration();
const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
if (sub) await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
} catch (e) {}
pushActive = false;
}
window.__unsubscribeDeviceRow = unsubscribeDeviceRow;
async function enableNotifications() {
// البطاقة تختفي فوراً ومترجعش تاني
hidePushPrompt();
window.__pushPromptDone = true;
try { localStorage.setItem('smcole_push_prompt', String(Date.now() + 3650 * 24 * 3600 * 1000)); } catch (e) {}
if (!('Notification' in window)) { userToast('⚠️ المتصفح ده مش بيدعم الإشعارات', 'warn'); return; }
let p = Notification.permission;
if (p === 'denied') {
const standalone = window.matchMedia('(display-mode: standalone)').matches;
await smAlert('🔔 عشان تفعّل الإشعارات:\n\n' + (standalone
? '1. اضغط ضغطة طويلة على أيقونة التطبيق\n2. اختار "معلومات التطبيق" (App info)\n3. الإشعارات ← تشغيل'
: '1. اضغط على علامة القفل 🔒 جنب رابط الموقع فوق\n2. اختار "الأذونات" أو "الإشعارات"\n3. خليها "سماح" (Allow)\n4. حدّث الصفحة'));
return;
}
if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) {} }
if (p !== 'granted') { userToast('⚠️ الإشعارات مقفولة من إعدادات المتصفح', 'warn'); renderNotifs(); hidePushPrompt(); return; }
const ok = await subscribeDevice();
userToast(ok ? '🔔 تم تفعيل الإشعارات على الجهاز ده' : '🔔 تم تفعيل الإشعارات', 'ok');
hidePushPrompt();
renderNotifs();
}
function hidePushPrompt() { const b = document.getElementById('pushPrompt'); if (b) b.classList.remove('show'); clearTimeout(window.__pushPromptTimer); }
// بطاقة تفعيل الإشعارات: للعملاء بس (مش للأدمن) — بتظهر كل ما يفتح الموقع/التطبيق (مرة في الزيارة) لحد ما يفعّلها
function pushPromptAllowed() {
if (window.__pushPromptDone || !currentProfile || !pushSupported()) return false;
if (window.isAdminUser || document.body.classList.contains('is-admin')) return false;
if (Notification.permission === 'granted') return false;
try { if (sessionStorage.getItem('smcole_push_prompt_session')) return false; } catch (e) {}
return true;
}
function markPushPromptSeen() { window.__pushPromptDone = true; try { sessionStorage.setItem('smcole_push_prompt_session', '1'); } catch (e) {} }
// لو العميل كان قافل الإشعارات من المتصفح: البطاقة بتشرحله يفتحها إزاي (المتصفح مش بيسمح نطلبها تاني)
function preparePushPromptText() {
const t = document.querySelector('#pushPrompt .pp-txt');
const yes = document.getElementById('pushPromptYes');
if (!t || !yes) return;
if (Notification.permission === 'denied') {
t.innerHTML = '<b>الإشعارات مقفولة 🔕</b><small>فعّلها عشان يوصلك تنبيه أول ما طلبك يتنفذ أو الإيداع يتأكد أو الدعم يرد عليك</small>';
yes.textContent = 'إزاي أفعّلها؟';
} else {
t.innerHTML = '<b>فعّل الإشعارات 🔔</b><small>يوصلك تنبيه فوري أول ما طلبك يتنفذ أو الإيداع يتأكد أو الدعم يرد عليك — حتى لو التطبيق مقفول</small>';
yes.textContent = 'تفعيل الإشعارات';
}
}
function maybeShowPushPrompt() {
if (!currentProfile || !pushSupported()) return;
if (Notification.permission === 'granted') { pushStillOk().then(ok => { if (ok) pushActive = true; else subscribeDevice(); }); return; }
if (!pushPromptAllowed()) return;
clearTimeout(window.__pushPromptTimer);
// بنتأكد تاني وقت الظهور (يمكن يكون فعّلها أو قفلها في الوقت ده)
window.__pushPromptTimer = setTimeout(() => { const b = document.getElementById('pushPrompt'); if (b && pushPromptAllowed()) { preparePushPromptText(); b.classList.remove('gone'); b.classList.add('show'); markPushPromptSeen(); } }, 2500);
}
document.getElementById('pushPromptYes').addEventListener('click', enableNotifications);
document.getElementById('pushPromptLater').addEventListener('click', () => { markPushPromptSeen(); hidePushPrompt(); });
// لو الأدمن دخل والبطاقة ظاهرة → تختفي على طول
new MutationObserver(() => { if (document.body.classList.contains('is-admin')) hidePushPrompt(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

function showSystemNotif(n, force) {
if (!('Notification' in window) || Notification.permission !== 'granted') return;
if (pushActive && !force) return; // السيرفر هيبعته للجهاز بنفسه — منعاً للتكرار
if (!force && document.visibilityState === 'visible') return; // لو الموقع مفتوح قدامه، كفاية الإشعار اللي جوه الموقع
const opts = { body: smTrimNum(n.body || ''), icon: '/app-icon-192.png', badge: '/app-icon-192.png', tag: 'smcole-' + n.id, data: { link: n.link || '' }, dir: 'rtl', lang: 'ar' };
if (navigator.serviceWorker && navigator.serviceWorker.ready) {
navigator.serviceWorker.ready.then(reg => reg.showNotification(smTrimNum(n.title), opts)).catch(() => { try { new Notification(smTrimNum(n.title), opts); } catch (e) {} });
} else { try { new Notification(smTrimNum(n.title), opts); } catch (e) {} }
}
// لما العميل يضغط على إشعار الجهاز، الـ Service Worker بيفتح الموقع على الصفحة المطلوبة
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (ev) => { if (ev.data && ev.data.type === 'smcole-open') goNotifLink(ev.data.link); });
// فتح الرابط لو الموقع اتفتح من إشعار (?open=orders)
try {
const op = new URLSearchParams(location.search).get('open');
if (op) setTimeout(() => { if (currentProfile) goNotifLink(op); }, 2500);
} catch (e) {}

// ---------- تشغيل/إيقاف القنوات اللحظية حسب المستخدم ----------
function stopUserExtras() {
[supportChannel, notifChannel].forEach(ch => { if (ch) { try { sb.removeChannel(ch); } catch (e) {} } });
supportChannel = notifChannel = null;
extrasForProfile = null;
supportMsgs = []; notifItems = [];
renderNotifs(); updateSupportBadge();
hidePushPrompt();
clearTimeout(window.__appPromptT);
const apc = document.getElementById('appPrompt'); if (apc) apc.classList.remove('show');
}
function startUserExtras() {
if (!currentProfile) { stopUserExtras(); return; }
if (extrasForProfile === currentProfile.id) return;
stopUserExtras();
extrasForProfile = currentProfile.id;
if (window.__freePointsArrived) window.__freePointsArrived(); // القسم المجاني اتفتح قبل ما بيانات الحساب توصل → العداد يتحدث
loadNotifs();
loadSupport();
maybeShowPushPrompt();
if (window.__applyPendingReferral) setTimeout(() => window.__applyPendingReferral(), 1500);
if (window.__currentRoute === 'affiliate' && window.__onAffiliateOpen) window.__onAffiliateOpen();
if (window.__maybeShowAppPrompt) window.__maybeShowAppPrompt();
const uid = currentProfile.id;
supportChannel = sb.channel('support-' + uid + '-' + Date.now())
.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: 'user_id=eq.' + uid }, (p) => {
const m = p.new; if (!m) return;
if (supportMsgs.some(x => x.id === m.id)) return;
supportMsgs.push(m);
if (window.__currentRoute === 'support' && document.visibilityState === 'visible') { renderUserChat(); if (m.sender === 'admin') markSupportRead(); }
else updateSupportBadge();
})
.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'support_messages', filter: 'user_id=eq.' + uid }, (p) => {
const m = p.new; if (!m) return;
const i = supportMsgs.findIndex(x => x.id === m.id);
if (i !== -1) { supportMsgs[i] = Object.assign(supportMsgs[i], m); if (window.__currentRoute === 'support') renderUserChat(); }
})
.subscribe();
notifChannel = sb.channel('notif-' + uid + '-' + Date.now())
.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + uid }, (p) => {
const n = p.new; if (!n || notifItems.some(x => x.id === n.id)) return;
// لو العميل فاتح الشات، إشعار "رد الدعم" يتعلم مقروء على طول
if (n.link === 'support' && window.__currentRoute === 'support' && document.visibilityState === 'visible') { n.is_read = true; sb.from('notifications').update({ is_read: true }).eq('id', n.id).then(() => {}); }
notifItems.unshift(n);
renderNotifs();
if (!n.is_read) { userToast('🔔 ' + smTrimNum(n.title), 'ok'); ringBell(); }
showSystemNotif(n);
// تحديث الصفحات المفتوحة
if (n.type === 'free_points' && window.__freePointsArrived) window.__freePointsArrived();
if (n.link === 'orders' && window.__currentRoute === 'orders' && window.loadMyOrders) window.loadMyOrders(true);
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
})
.subscribe();
}
function ringBell() { const b = document.getElementById('notifBellBtn'); if (!b) return; b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); }
// لما العميل يرجع للموقع، نحدّث (لو الاتصال اللحظي اتقطع)
// 🔄 بعد ما الاتصال اللحظي رجع (كان متوقف والتاب في الخلفية): نجيب اللي ممكن يكون اتغير مرة واحدة
//    الإعدادات (صيانة/سعر الدولار/طرق الدفع) + رصيد العميل + الصفحة اللي فاتحها (الإشعارات والدعم بيتحدثوا لوحدهم تحت)
//    📉 خفيفة: الصيانة بتتشيك لوحدها عند الرجوع، والرصيد بيتحدّث لما يوصل إشعار جديد (فلوس) — هنا صفحة الطلبات بس لو مفتوحة
window.__rtResync = async function () {
if (!window.currentProfile) return;
const r = String(window.__currentRoute || '');
if (r === 'orders' && window.loadMyOrders) window.loadMyOrders(true);
};
// 📉 توفير: لو رجع بعد أقل من دقيقة والاتصال اللحظي شغال → اللي جه وهو برّه وصله فعلاً، فمنحمّلش القايمة كلها تاني
let __xHiddenAt = 0;
const __xLive = () => { try { return !!(supportChannel && notifChannel && supportChannel.state === 'joined' && notifChannel.state === 'joined' && sb.realtime && sb.realtime.isConnected()); } catch (e) { return false; } };
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden') { __xHiddenAt = Date.now(); return; }
if (document.visibilityState === 'visible' && currentProfile) {
const away = __xHiddenAt ? Date.now() - __xHiddenAt : Infinity;
if (away >= 0 && away < 60000 && __xLive()) {
// نفس اللي كان بيحصل بعد التحميل — من البيانات اللي عندنا (من غير طلب للسيرفر)
if (window.__currentRoute === 'support') { renderUserChat(); markSupportRead(); } else updateSupportBadge();
return;
}
loadNotifs(); if (window.__currentRoute === 'support') window.__onSupportOpen(); else loadSupport();
}
});
window.__startUserExtras = startUserExtras;
window.__stopUserExtras = stopUserExtras;

// ---------- 🛠️ صندوق الدعم في لوحة الأدمن ----------
let adminConvs = [], adminThreadUser = null, adminThreadMsgs = [], adminImageData = null, adminUsersMap = {};
// 📉 توفير الاستهلاك: القايمة (آخر 1000 رسالة) بتتحمّل مرة واحدة، وبعدها بنجيب الجديد بس
let adminLastAt = null, adminSeenIds = new Set();
function adminMergeMsg(m) {
if (!m || adminSeenIds.has(m.id)) return;
adminSeenIds.add(m.id);
if (!adminLastAt || new Date(m.created_at) > new Date(adminLastAt)) adminLastAt = m.created_at;
let c = adminConvs.find(x => String(x.user_id) === String(m.user_id));
if (!c) { c = { user_id: m.user_id, last: m, unread: 0, count: 0 }; adminConvs.push(c); }
c.count++;
if (new Date(m.created_at) >= new Date(c.last.created_at)) c.last = m;
if (m.sender === 'admin') c.unread = 0; // قاعدة البيانات بتعلّم رسايل العميل مقروءة أول ما نرد
else if (!m.is_read) c.unread++;
}
async function loadAdminUserNames() {
const ids = adminConvs.map(c => c.user_id).filter(id => !adminUsersMap[String(id)]);
if (!ids.length) return;
const { data: us } = await sb.from('users').select('id,name,username,phone').in('id', ids);
(us || []).forEach(u => adminUsersMap[String(u.id)] = u);
}
async function loadAdminSupport(forceFull) {
if (!window.isAdminUser) return;
const listEl = document.getElementById('adminSupportList');
try {
if (!forceFull && adminLastAt) {
const { data: fresh, error: e2 } = await sb.from('support_messages').select('*').gt('created_at', adminLastAt).order('created_at', { ascending: true }).limit(200);
if (!e2 && fresh && fresh.length < 200) {
fresh.forEach(adminMergeMsg);
await loadAdminUserNames();
renderAdminConvs();
return;
}
}
const { data, error } = await sb.from('support_messages').select('*').order('created_at', { ascending: false }).limit(1000);
if (error) { listEl.innerHTML = '<div class="admin-empty">⚠️ ' + escHtml(error.message) + '<br><small>اتأكد إنك شغلت ملف SQL الخاص بالدعم الفني</small></div>'; return; }
const byUser = {};
adminSeenIds = new Set();
(data || []).forEach(m => {
adminSeenIds.add(m.id);
const k = String(m.user_id);
if (!byUser[k]) byUser[k] = { user_id: m.user_id, last: m, unread: 0, count: 0 };
byUser[k].count++;
if (m.sender === 'user' && !m.is_read) byUser[k].unread++;
});
adminLastAt = data && data.length ? data[0].created_at : null;
adminConvs = Object.values(byUser);
await loadAdminUserNames();
renderAdminConvs();
} catch (e) { listEl.innerHTML = '<div class="admin-empty">خطأ: ' + escHtml(e.message) + '</div>'; }
}
window.__loadAdminSupport = () => loadAdminSupport();
function renderAdminConvs() {
const listEl = document.getElementById('adminSupportList');
const total = adminConvs.reduce((s, c) => s + c.unread, 0);
setBadge('adminSupportBadge', total);
if (!adminConvs.length) { listEl.innerHTML = '<div class="admin-empty"><i class="fas fa-inbox" style="font-size:2rem;color:#A855F7;display:block;margin-bottom:8px;"></i>لا توجد رسائل دعم بعد</div>'; return; }
adminConvs.sort((a, b) => new Date(b.last.created_at) - new Date(a.last.created_at));
listEl.innerHTML = adminConvs.map(c => {
const u = adminUsersMap[String(c.user_id)] || {};
const name = u.name || u.username || ('عميل #' + c.user_id);
const av = false ? '<img src="' + escHtml(u.avatar) + '" alt="">' : escHtml(name.trim().charAt(0).toUpperCase());
const prev = (c.last.sender === 'admin' ? (c.last.by_ai ? '🤖 ' : 'أنت: ') : '') + (c.last.body ? c.last.body.slice(0, 60) : '📷 صورة');
return '<button type="button" class="as-conv' + (String(adminThreadUser) === String(c.user_id) ? ' active' : '') + (c.unread ? ' unread' : '') + '" data-uid="' + escHtml(c.user_id) + '">' +
'<span class="as-av">' + av + '</span><span class="as-info"><b>' + escHtml(name) + '</b>' + (u.username ? '<span class="as-copy" role="button" tabindex="0" data-copy="' + escHtml(u.username) + '" title="اضغط لنسخ اسم المستخدم"><i class="far fa-copy"></i> ' + escHtml(u.username) + '</span>' : '') + '<small>' + escHtml(prev) + '</small></span>' +
'<span class="as-side"><em>' + timeAgo(c.last.created_at) + '</em>' + (c.unread ? '<i>' + c.unread + '</i>' : '') + '</span></button>';
}).join('');
listEl.querySelectorAll('.as-conv').forEach(b => b.addEventListener('click', (e) => { if (e.target.closest('.as-copy')) return; openAdminThread(b.dataset.uid); }));
}
// 📋 نسخ رقم الطلب بنقرة واحدة (صفحة "طلباتي")
document.addEventListener('click', async (e) => {
const c = e.target.closest('.oc-copy'); if (!c) return;
e.preventDefault(); e.stopPropagation();
const v = String(c.dataset.copy || '');
try { await navigator.clipboard.writeText(v); } catch (er) { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove(); }
c.classList.add('copied'); setTimeout(() => c.classList.remove('copied'), 1200);
userToast('📋 تم نسخ رقم الطلب: ' + v, 'ok');
}, true);
// 📋 نسخ اسم المستخدم بنقرة واحدة (من غير @) — في قايمة المحادثات وفي رأس المحادثة
document.addEventListener('click', async (e) => {
const c = e.target.closest('.as-copy'); if (!c) return;
e.preventDefault(); e.stopPropagation();
const v = String(c.dataset.copy || '').replace(/^@+/, '');
try { await navigator.clipboard.writeText(v); } catch (er) { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove(); }
c.classList.add('copied'); setTimeout(() => c.classList.remove('copied'), 1200);
userToast('📋 تم نسخ اسم المستخدم: ' + v, 'ok');
}, true);
async function openAdminThread(uid) {
adminThreadUser = uid;
const u = adminUsersMap[String(uid)] || {};
document.getElementById('adminSupportThreadHead').innerHTML = '<i class="fas fa-user"></i> ' + escHtml(u.name || ('عميل #' + uid)) + (u.username ? ' <span class="as-copy" role="button" tabindex="0" data-copy="' + escHtml(u.username) + '" title="اضغط لنسخ اسم المستخدم"><i class="far fa-copy"></i> ' + escHtml(u.username) + '</span>' : '') + (u.phone ? ' <small dir="ltr">' + escHtml(u.phone) + '</small>' : '');
document.getElementById('adminChatForm').style.display = 'flex';
document.querySelector('.admin-support-wrap').classList.add('thread-open');
if (typeof loadAiForThread === 'function') loadAiForThread(uid);
if (typeof loadMuteForThread === 'function') loadMuteForThread(uid);
const { data } = await sb.from('support_messages').select('*').eq('user_id', uid).order('created_at', { ascending: true }).limit(500);
adminThreadMsgs = data || [];
renderAdminThread();
// تعليم رسائل العميل كمقروءة
const conv = adminConvs.find(c => String(c.user_id) === String(uid));
if (conv && conv.unread) {
conv.unread = 0; renderAdminConvs();
try { await sb.from('support_messages').update({ is_read: true }).eq('user_id', uid).eq('sender', 'user').eq('is_read', false); } catch (e) {}
} else renderAdminConvs();
}
function renderAdminThread() {
const el = document.getElementById('adminSupportThread');
renderMessages(adminThreadMsgs, el, 'admin');
scrollChat(el);
refreshAiChatBtn();
}
const takeAdminImage = bindImagePicker('adminChatAttachBtn', 'adminChatFileInput', 'adminChatPreview', 'adminChatPreviewImg', 'adminChatPreviewRemove', v => { adminImageData = v; });
bindComposer('adminChatInput', 'adminChatForm', takeAdminImage);
document.getElementById('adminChatForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!adminThreadUser || !window.isAdminUser) return;
const input = document.getElementById('adminChatInput');
const text = input.value.trim();
if (!text && !adminImageData) return;
const btn = e.target.querySelector('.chat-send');
if (btn.disabled) return;
btn.disabled = true;
try {
let imageUrl = null;
if (adminImageData) {
const c = await compressImage(adminImageData, 1400, 0.8);
imageUrl = await uploadChatImage(c, 'support_admin');
if (!imageUrl) throw new Error('فشل رفع الصورة');
}
const { data: row, error } = await sb.from('support_messages').insert({ user_id: adminThreadUser, sender: 'admin', body: text || null, image_url: imageUrl }).select().single();
if (error) throw error;
const aiWasOn = aiGlobalOn !== false && aiUserOff === false && !aiPauseLeft(row.id);
if (!adminThreadMsgs.some(m => m.id === row.id)) adminThreadMsgs.push(row);
renderAdminThread();
if (aiWasOn && aiPauseLeft()) aiToast('🤖 الرد الآلي وقف مع العميل ده نص ساعة — اضغط على الروبوت لو عايز تشغّله دلوقتي');
input.value = ''; autoGrow(input);
adminImageData = null; document.getElementById('adminChatPreview').style.display = 'none';
const conv = adminConvs.find(c => String(c.user_id) === String(adminThreadUser));
if (conv) { conv.last = row; renderAdminConvs(); }
} catch (err) {
if (window.__adminToast) window.__adminToast('❌ ' + (err.message || 'فشل الإرسال'), true);
} finally { btn.disabled = false; }
});
// ⭐ زرار "اطلب تقييم": بيبعت للعميل كارت تقييم تفاعلي في الشات (نفس زرار التليجرام)
document.getElementById('adminChatReviewBtn').addEventListener('click', async () => {
if (!adminThreadUser || !window.isAdminUser) return;
const btn = document.getElementById('adminChatReviewBtn');
if (btn.disabled) return;
btn.disabled = true;
try {
const { data: row, error } = await sb.from('support_messages').insert({ user_id: adminThreadUser, sender: 'admin', body: window.SM_REVIEW_ASK }).select().single();
if (error) throw error;
if (!adminThreadMsgs.some(m => m.id === row.id)) adminThreadMsgs.push(row);
renderAdminThread();
const conv = adminConvs.find(c => String(c.user_id) === String(adminThreadUser));
if (conv) { conv.last = row; renderAdminConvs(); }
if (window.__adminToast) window.__adminToast('⭐ طلب التقييم اتبعت للعميل');
} catch (err) {
if (window.__adminToast) window.__adminToast('❌ ' + (err.message || 'فشل الإرسال'), true);
} finally { btn.disabled = false; }
});
// 🤖 الرد الآلي: زرار عام (لكل العملاء) جنب "المحادثات" + زرار لكل عميل لوحده جنب النجمة
const aiGlobalBtn = document.getElementById('adminAiGlobalBtn'), aiChatBtn = document.getElementById('adminChatAiBtn');
let aiGlobalOn = null, aiUserOff = null;
const aiToast = (t, bad) => { if (window.__adminToast) window.__adminToast(t, bad); else userToast(t, bad ? 'err' : 'ok'); };
function paintAiBtn(btn, on, tOn, tOff) {
if (!btn) return;
btn.classList.toggle('ai-on', on === true);
btn.classList.toggle('ai-off', on === false);
if (on === true) btn.title = tOn; else if (on === false) btn.title = tOff;
}
async function loadAiGlobal() {
if (!window.isAdminUser || !aiGlobalBtn) return;
try {
let pa = window.__smTake('ai');
if (!pa) { const pk = await window.__smPack({ ai: 1 }); pa = pk && pk.ai; }
const { data, error } = pa ? { data: pa, error: null } : await sb.from('site_settings').select('support_ai').eq('id', 1).maybeSingle();
if (error) throw error;
aiGlobalOn = !!(data && data.support_ai);
} catch (e) { aiGlobalOn = null; }
paintAiBtn(aiGlobalBtn, aiGlobalOn, '🤖 الرد الآلي شغال لكل العملاء — اضغط لقفله', '🤖 الرد الآلي مقفول لكل العملاء — اضغط لتشغيله');
}
// ⏸️ أول ما الأدمن يرد بنفسه → الرد الآلي بيقف مع العميل ده نص ساعة ويرجع لوحده (أو فوراً لو ضغط على الروبوت)
//    بتتحسب من الرسايل اللي قدامنا من غير أي طلب زيادة — ونفس الحساب في دالة support-chat
const AI_PAUSE_MS = 30 * 60 * 1000;
let aiResumeAt = null, aiPauseTimer = null;
function aiLastManual(exceptId) {
for (let i = adminThreadMsgs.length - 1; i >= 0; i--) {
const m = adminThreadMsgs[i];
if (m.sender === 'admin' && !m.by_ai && m.id !== exceptId && String(m.user_id) === String(adminThreadUser)) return m;
}
return null;
}
function aiPauseLeft(exceptId) {
const m = aiLastManual(exceptId); if (!m) return 0;
const t = new Date(m.created_at).getTime();
if (aiResumeAt && t <= new Date(aiResumeAt).getTime()) return 0;
return Math.max(0, t + AI_PAUSE_MS - Date.now());
}
function refreshAiChatBtn() {
clearTimeout(aiPauseTimer);
if (aiUserOff === null) { paintAiBtn(aiChatBtn, null); return; }
const left = aiUserOff ? 0 : aiPauseLeft();
paintAiBtn(aiChatBtn, !aiUserOff && !left, '🤖 الرد الآلي شغال مع العميل ده — اضغط لقفله', left ? '🤖 الرد الآلي واقف لأنك رديت بنفسك — هيرجع لوحده بعد ' + Math.ceil(left / 60000) + ' دقيقة، أو اضغط لتشغيله دلوقتي' : '🤖 الرد الآلي مقفول مع العميل ده — اضغط لتشغيله');
if (left) aiPauseTimer = setTimeout(refreshAiChatBtn, Math.min(left + 500, 60000));
}
async function loadAiForThread(uid) {
aiUserOff = null; aiResumeAt = null;
paintAiBtn(aiChatBtn, null);
if (!window.isAdminUser || !aiChatBtn || uid == null) return;
try {
const { data, error } = await sb.from('support_ai_state').select('ai_off,hour_start').eq('user_id', uid).maybeSingle();
if (error) throw error;
if (String(adminThreadUser) !== String(uid)) return;
aiUserOff = !!(data && data.ai_off);
aiResumeAt = (data && data.hour_start) || null;
} catch (e) { aiUserOff = null; }
refreshAiChatBtn();
}
if (aiGlobalBtn) aiGlobalBtn.addEventListener('click', async () => {
if (!window.isAdminUser || aiGlobalBtn.classList.contains('ai-busy')) return;
aiGlobalBtn.classList.add('ai-busy');
try {
if (aiGlobalOn === null) await loadAiGlobal();
if (aiGlobalOn === null) { aiToast('⚠️ شغّل ملف update_v59.sql في Supabase الأول', true); return; }
const next = !aiGlobalOn;
const { error } = await sb.from('site_settings').update({ support_ai: next }).eq('id', 1);
if (error) throw error;
aiGlobalOn = next;
paintAiBtn(aiGlobalBtn, aiGlobalOn, '🤖 الرد الآلي شغال لكل العملاء — اضغط لقفله', '🤖 الرد الآلي مقفول لكل العملاء — اضغط لتشغيله');
aiToast(next ? '🤖 الرد الآلي اشتغل لكل العملاء' : '🤖 الرد الآلي اتقفل لكل العملاء');
} catch (e) { aiToast('❌ ' + (e.message || 'فشل'), true); }
finally { aiGlobalBtn.classList.remove('ai-busy'); }
});
if (aiChatBtn) aiChatBtn.addEventListener('click', async () => {
const uid = adminThreadUser;
if (!window.isAdminUser || uid == null || aiChatBtn.classList.contains('ai-busy')) return;
aiChatBtn.classList.add('ai-busy');
try {
if (aiUserOff === null) await loadAiForThread(uid);
if (aiUserOff === null) { aiToast('⚠️ شغّل ملف update_v59.sql في Supabase الأول', true); return; }
// شغال → يتقفل | مقفول أو واقف مؤقتاً (عشان الأدمن رد) → يشتغل فوراً من غير انتظار نص ساعة
const nextOff = !aiUserOff && !aiPauseLeft();
const row = { user_id: uid, ai_off: nextOff, updated_at: new Date().toISOString() };
const lastManual = nextOff ? null : aiLastManual();
if (lastManual) row.hour_start = lastManual.created_at;
const { error } = await sb.from('support_ai_state').upsert(row, { onConflict: 'user_id' });
if (error) throw error;
if (String(adminThreadUser) !== String(uid)) return;
aiUserOff = nextOff;
if (row.hour_start) aiResumeAt = row.hour_start;
refreshAiChatBtn();
aiToast(nextOff ? '🤖 الرد الآلي اتقفل مع العميل ده — إنت اللي هترد عليه' : (aiGlobalOn === false ? '🤖 اشتغل مع العميل ده — بس الزرار العام مقفول' : '🤖 الرد الآلي اشتغل مع العميل ده'));
} catch (e) { aiToast('❌ ' + (e.message || 'فشل'), true); }
finally { aiChatBtn.classList.remove('ai-busy'); }
});
// 🔇 إيقاف رسايل العميل ده بس (حسابه وطلباته ورصيده شغالين عادي) — المنع الحقيقي في قاعدة البيانات
const muteBtn = document.getElementById('adminChatMuteBtn');
let chatMuted = null;
function paintMuteBtn() {
if (!muteBtn) return;
muteBtn.classList.toggle('muted', chatMuted === true);
muteBtn.title = chatMuted ? '🔇 العميل ده موقوف من إرسال الرسائل — اضغط عشان ترجّعهاله' : '🔇 إيقاف رسائل العميل ده';
}
async function loadMuteForThread(uid) {
chatMuted = null; paintMuteBtn();
if (!window.isAdminUser || !muteBtn || uid == null) return;
try {
const { data, error } = await sb.from('users').select('chat_blocked').eq('id', uid).maybeSingle();
if (error) throw error;
if (String(adminThreadUser) !== String(uid)) return;
chatMuted = !!(data && data.chat_blocked);
} catch (e) { if (String(adminThreadUser) === String(uid)) chatMuted = null; }
paintMuteBtn();
}
if (muteBtn) muteBtn.addEventListener('click', async () => {
const uid = adminThreadUser;
if (!window.isAdminUser || uid == null || muteBtn.classList.contains('ai-busy')) return;
muteBtn.classList.add('ai-busy');
try {
if (chatMuted === null) await loadMuteForThread(uid);
if (String(adminThreadUser) !== String(uid)) return;
if (chatMuted === null) { aiToast('⚠️ تعذر قراءة حالة العميل — جرّب تاني', true); return; }
const next = !chatMuted;
const { data, error } = await sb.from('users').update({ chat_blocked: next }).eq('id', uid).select('id,chat_blocked');
if (error) throw error;
if (!data || !data.length || data[0].chat_blocked !== next) throw new Error('الحالة متغيرتش');
aiToast(next ? '🔇 العميل ده اتوقف من إرسال الرسائل — حسابه وطلباته شغالين عادي' : '✅ العميل ده يقدر يبعت رسائل تاني');
if (String(adminThreadUser) !== String(uid)) return;
chatMuted = next; paintMuteBtn();
} catch (e) { aiToast('❌ ' + (e.message || 'فشل'), true); }
finally { muteBtn.classList.remove('ai-busy'); }
});
// 💬 فتح شات عميل معيّن من صفحة المستخدمين (حتى لو مفيش بينكم رسائل قبل كده)
window.__adminChatWith = async function (uid, user) {
if (!window.isAdminUser || uid == null) return;
if (user) adminUsersMap[String(uid)] = Object.assign({}, adminUsersMap[String(uid)] || {}, user);
adminGoTab('support');
if (!adminConvs.length) await loadAdminSupport();
if (!adminConvs.some(c => String(c.user_id) === String(uid))) {
adminConvs.unshift({ user_id: uid, last: { sender: 'admin', body: 'ابدأ محادثة جديدة', created_at: new Date().toISOString() }, unread: 0, count: 0 });
}
await openAdminThread(uid);
setTimeout(() => { const i = document.getElementById('adminChatInput'); if (i) try { i.focus({ preventScroll: true }); } catch (e) {} }, 250);
};
document.getElementById('adminSupportRefresh').addEventListener('click', loadAdminSupport);
document.getElementById('adminSupportBtn').addEventListener('click', () => adminGoTab('support'));
// 🔗 ربط بوت التليجرام بدالة الدعم (عشان زراير الرد تشتغل) — بضغطة من غير التوكن
async function checkBotLink(mode, saved) {
const t = document.getElementById('botLinkText'), b = document.getElementById('botLinkBtn'), bar = document.getElementById('botLinkBar');
if (!t || !window.isAdminUser) return null;
if (mode === 'set') { b.disabled = true; b.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الربط...'; }
try {
const { data, error } = saved ? { data: saved, error: null } : await sb.functions.invoke('support-chat', { body: { action: 'admin_webhook', mode: mode || 'status' } });
let res = data;
if (error) { try { res = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (e) {} }
if (!res || res.ok === undefined) throw new Error('حدّث دالة support-chat على Supabase الأول');
if (!res.ok) throw new Error(res.message || 'فشل');
// 📉 البوت مربوط → النتيجة بتتحفظ نص ساعة على جهاز الأدمن (بدل ما نسأل مع كل فتحة للصفحة)
if (!saved) { try { if (res.linked) localStorage.setItem('smcole_botlink', JSON.stringify({ t: Date.now(), r: { ok: true, linked: true } })); else localStorage.removeItem('smcole_botlink'); } catch (e) {} }
bar.classList.toggle('ok', !!res.linked);
bar.classList.toggle('bad', !res.linked);
b.style.display = res.linked ? 'none' : '';
t.innerHTML = res.linked
? '✅ مربوط — تقدر ترد على العملاء من التليجرام بالزراير أو بالـ Reply' + (res.pending ? ' · ' + res.pending + ' تحديث مستني' : '')
: '⚠️ مش مربوط بدالة الدعم — عشان كده زراير الرد مش شغالة. اضغط "ربط البوت الآن"' + (res.url ? '<br><span dir="ltr" style="font-size:.7rem;opacity:.7">الحالي: ' + escHtml(res.url) + '</span>' : '');
if (mode === 'set' && res.linked) userToast('✅ تم ربط البوت — جرّب ترد على عميل من التليجرام', 'ok');
return res;
} catch (e) {
bar.classList.add('bad'); bar.classList.remove('ok');
t.innerText = '❌ ' + e.message;
b.style.display = '';
return null;
} finally {
b.disabled = false; b.innerHTML = '<i class="fas fa-link"></i> ربط البوت الآن';
}
}
document.getElementById('botLinkBtn').addEventListener('click', () => checkBotLink('set'));
document.getElementById('botLinkRecheck').addEventListener('click', () => checkBotLink('status'));
function startAdminSupportRealtime() {
if (adminSupportChannel || !window.isAdminUser) return;
loadAdminSupport();
if (typeof loadAiGlobal === 'function') loadAiGlobal();
// لو البوت مش مربوط ننبه الأدمن مرة
setTimeout(async () => { let sv = null; try { const c = JSON.parse(localStorage.getItem('smcole_botlink') || 'null'); if (c && c.r && Date.now() - c.t >= 0 && Date.now() - c.t < 30 * 60e3) sv = c.r; } catch (e) {} const r = await checkBotLink('status', sv); if (r && !r.linked) userToast('⚠️ بوت التليجرام مش مربوط — افتح "الدعم الفني" في لوحة الأدمن واضغط "ربط البوت الآن"', 'warn'); }, 2500);
adminSupportChannel = sb.channel('admin-support-' + Date.now())
.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, (p) => {
const m = p.new; if (!m) return;
if (String(m.user_id) === String(adminThreadUser) && !adminThreadMsgs.some(x => x.id === m.id)) {
adminThreadMsgs.push(m);
renderAdminThread();
if (m.sender === 'user' && document.getElementById('adminSectionSupport').classList.contains('active')) {
sb.from('support_messages').update({ is_read: true }).eq('id', m.id).then(() => {});
m.is_read = true;
}
}
if (m.sender === 'user') { userToast('💬 رسالة دعم جديدة من عميل', 'ok'); }
if (!adminLastAt) { loadAdminSupport(); return; }
adminMergeMsg(m);
loadAdminUserNames().then(renderAdminConvs).catch(() => renderAdminConvs());
})
.subscribe();
}
function stopAdminSupportRealtime() {
if (adminSupportChannel) { try { sb.removeChannel(adminSupportChannel); } catch (e) {} }
adminSupportChannel = null;
adminLastAt = null;
}
window.__startAdminSupport = startAdminSupportRealtime;
window.__stopAdminSupport = stopAdminSupportRealtime;
// ---------- ℹ️ تفاصيل الخدمة ----------
let detailsCardNumber = null;
// تفاصيل الخدمة من اسمها (لما المزود مايبعتش وصف) — نفس أسلوب السيرفر
function autoDescFromName(service, minLimit, maxLimit) {
const name = String(service.name || '');
const parts = name.split(/\s*[|｜•]\s*|\s+-\s+/).map(x => x.trim()).filter(Boolean).slice(1);
const rows = [];
const full = name + ' ' + (service.category || '');
const pct = /100\s*%/.test(full) ? ' 100%' : '';
if (/مصري|مصريين|مصر|egypt/i.test(full)) rows.push('🇪🇬 الجمهور: مصريين' + pct);
else if (/خليج|سعودي|gulf|saudi/i.test(full)) rows.push('🌍 الجمهور: خليجي' + pct);
else if (/عرب|عربي|arab/i.test(full)) rows.push('🌍 الجمهور: عرب' + pct);
else if (/اجانب|أجانب|foreign|worldwide|global|عالمي/i.test(full)) rows.push('🌎 الجمهور: أجانب / عالمي');
let hasStart = false, hasSpeed = false;
parts.forEach(v => {
if (/(\d+\s*[-–]\s*\d+\s*(ساعة|ساعات|دقيقة|دقائق|يوم|أيام|h\b|hours?|min|days?))|فوري|instant|بدء|start/i.test(v)) { rows.push('⏱️ وقت البدء: ' + v); hasStart = true; }
else if (/(\/\s*(يوم|day))|يومي|per day|سرعة|speed|سريع|fast/i.test(v)) { rows.push('🚀 السرعة: ' + v); hasSpeed = true; }
else if (/حقيقي|real|جودة|quality|\bHQ\b|نشط|active/i.test(v)) rows.push('⭐ الجودة: ' + v);
});
rows.push('🛡️ الضمان: ' + guaranteeLabel(service));
if (!hasStart) rows.push('⏱️ وقت البدء: غالباً خلال دقائق لساعات حسب ضغط الطلبات');
rows.push('📦 الكمية: من ' + Number(minLimit || 1).toLocaleString('en-US') + ' إلى ' + (maxLimit > 0 ? Number(maxLimit).toLocaleString('en-US') : 'غير محدود'));
void hasSpeed;
return rows.join('\n') + '\n\n⚠️ ملاحظات:\n• ما تعملش أكتر من طلب لنفس الرابط في نفس الوقت\n• ما تغيّرش اسم الحساب أو تقفله لحد ما الطلب يكمل\n• لازم الحساب أو المنشور يكون عام (مش خاص)';
}
// 🛡️ الضمان من اسم الخدمة بالظبط (40 يوم، 60 يوم، شهرين، سنة، مدى الحياة، بدون إعادة تعبئة...)
function guaranteeLabel(service) {
const n = String(service.name || '') + ' ' + String(service.category || '');
const AR_NUM = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
const s = n.replace(/[٠-٩]/g, d => AR_NUM[d]);
if (/بدون\s*ضمان|لا\s*يوجد\s*ضمان|no\s*guarantee/i.test(s)) return 'بدون ضمان';
if (/بدون\s*(إعادة|اعادة)\s*(تعبئة|تعبئه)|no\s*refill|non[\s-]*refill|without\s*refill|\bNR\b/i.test(s)) return 'بدون إعادة تعبئة';
if (/مدى\s*الحياة|مدي\s*الحياة|lifetime|life\s*time|دائم|♾/i.test(s)) return 'ضمان مدى الحياة';
const refillWord = /(إعادة|اعادة)\s*(تعبئة|تعبئه)/.test(s) ? ' إعادة تعبئة' : '';
let m = s.match(/(?:ضمان|refill|guarantee|♻️?)\s*[:\-]?\s*(\d{1,4})\s*(?:يوم|أيام|ايام|يوما|يومًا|days?|d(?![a-z]))/i) || s.match(/(\d{1,4})\s*(?:يوم|أيام|ايام|days?)\s*(?:ضمان|refill|guarantee|إعادة|اعادة)/i);
if (m) return 'ضمان ' + (+m[1]) + ' يوم' + refillWord;
m = s.match(/\bR\s?(\d{1,4})\b/);
if (m) return 'ضمان ' + m[1] + ' يوم';
if (/ضمان\s*(سنة|سنه|عام)|1\s*year|one\s*year/i.test(s)) return 'ضمان سنة';
if (/ضمان\s*(شهرين)|2\s*months?/i.test(s)) return 'ضمان شهرين';
m = s.match(/ضمان\s*(\d{1,2})\s*(?:شهر|شهور|أشهر|اشهر)|(\d{1,2})\s*months?\s*(?:refill|guarantee)/i);
if (m) return 'ضمان ' + (m[1] || m[2]) + ' شهر';
if (/ضمان\s*(شهر)\b|1\s*month/i.test(s)) return 'ضمان شهر';
if (/(إعادة|اعادة)\s*تعبئة|refill|♻/i.test(s)) return 'ضمان (إعادة تعبئة)';
if (/ضمان|guarant/i.test(s)) return 'بضمان';
return 'بدون ضمان';
}
window.guaranteeLabel = guaranteeLabel;
window.openServiceDetails = function (service, number, minLimit, maxLimit) {
detailsCardNumber = number;
const bg = document.getElementById('svcDetailsModalBg');
const brand = (window.PLATFORM_BRAND && service.__platform && window.PLATFORM_BRAND[service.__platform]) || '#A855F7';
bg.style.setProperty('--pc', brand);
document.getElementById('svcDetailsIcon').innerHTML = '<i class="' + escHtml(service.icon || 'fas fa-star') + '"></i>';
document.getElementById('svcDetailsNum').innerText = 'خدمة رقم #' + number + (service.isApi ? ' · ⚡ تنفيذ تلقائي' : '');
document.getElementById('svcDetailsName').innerText = service.name || '';
const priceBase = parseInt(service.priceBase) || 1000;
let price = parseFloat(service.pricePerThousand) || 0;
const cur = currentCurrency === 'USD' ? '$' : 'جنيه';
if (currentCurrency === 'USD') price = price / exchangeRate;
const stats = [
['fa-tag', 'السعر', formatNumberNoCommas(price, currentCurrency === 'USD') + ' ' + cur + ' / ' + priceBase],
['fa-arrow-down-short-wide', 'الحد الأدنى', Number(minLimit || 1).toLocaleString('en-US')],
['fa-arrow-up-wide-short', 'الحد الأقصى', maxLimit > 0 ? Number(maxLimit).toLocaleString('en-US') : 'مفتوح'],
['fa-shield-halved', 'الضمان', service.guarantee || 'بدون ضمان']
];
// المربعات الصغيرة (السعر/الحد الأدنى/الأقصى/الضمان) اتشالت — اسم الخدمة + التفاصيل بس
const statsEl = document.getElementById('svcDetailsStats');
statsEl.innerHTML = ''; statsEl.style.display = 'none'; void stats;
const descEl = document.getElementById('svcDetailsDesc');
// الوصف مش بيتحمّل مع الخدمات (عشان السرعة) → بنجيبه دلوقتي من قاعدة البيانات
if (service.description === undefined && service.dbId != null) {
descEl.style.display = '';
descEl.innerHTML = '<div class="sd-loading"><i class="fas fa-spinner fa-spin"></i> جاري تحميل تفاصيل الخدمة...</div>';
bg.classList.add('show');
sb.from('services').select('description').eq('id', service.dbId).maybeSingle().then(({ data }) => {
service.description = (data && data.description) || '';
if (detailsCardNumber === number && bg.classList.contains('show')) window.openServiceDetails(service, number, minLimit, maxLimit);
}).catch(() => { service.description = ''; descEl.style.display = 'none'; });
return;
}
// لو مفيش وصف من المزود → تفاصيل بتتكتب من اسم الخدمة + الملاحظات العامة
const desc = String(service.description || '').trim() || autoDescFromName(service, minLimit, maxLimit);
descEl.style.display = desc ? '' : 'none';
// كل سطر في الوصف يبقى صف مرتب: "🛡️ الضمان: 365 يوم" ← العنوان عريض والقيمة جنبه
const lineHtml = (ln) => {
const l = ln.trim();
if (!l) return '';
if (/^━+$/.test(l)) return '<hr class="sd-sep">';
const m = l.match(/^(\S+\s+[^:：]{1,22})[:：]\s*(.+)$/);
if (m) return '<div class="sd-row"><b>' + escHtml(m[1]) + '</b><span>' + linkify(m[2]) + '</span></div>';
if (/^[•\-]/.test(l)) return '<div class="sd-bullet">' + linkify(l.replace(/^[•\-]\s*/, '')) + '</div>';
return '<div class="sd-text">' + linkify(l) + '</div>';
};
descEl.innerHTML = desc ? '<h4><i class="fas fa-file-lines"></i> تفاصيل الخدمة</h4><div class="sd-body">' + desc.split(/\r?\n/).map(lineHtml).join('') + '</div>' : '';
bg.classList.add('show');
};
function closeSvcDetails() { document.getElementById('svcDetailsModalBg').classList.remove('show'); }
document.getElementById('svcDetailsClose').addEventListener('click', closeSvcDetails);
document.getElementById('svcDetailsModalBg').addEventListener('click', (e) => { if (e.target.id === 'svcDetailsModalBg') closeSvcDetails(); });
document.getElementById('svcDetailsOrderBtn').addEventListener('click', () => {
closeSvcDetails();
const card = document.querySelector('#servicesPage .service-card[data-service-number="' + detailsCardNumber + '"]');
const q = card && (card.querySelector('.comments-input') || card.querySelector('.quantity-input'));
if (q) setTimeout(() => { try { q.focus({ preventScroll: true }); } catch (e) { q.focus(); } }, 150);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSvcDetails(); });

// رجوع لقائمة المحادثات على الموبايل
document.getElementById('adminSupportThreadHead').addEventListener('click', () => {
if (isMobile()) document.querySelector('.admin-support-wrap').classList.remove('thread-open');
});

// ===== 📦 طلباتي: بطايق 3D + شريط تقدم بيوضح الطلب وصل لحد فين =====
let myOrdersData = [];
let myOrdersFilter = 'all';
const ORDER_PLAT_ICON = { facebook: 'fab fa-facebook-f', instagram: 'fab fa-instagram', tiktok: 'fab fa-tiktok', youtube: 'fab fa-youtube', telegram: 'fab fa-telegram', twitter: 'fab fa-x-twitter', snapchat: 'fab fa-snapchat', whatsapp: 'fab fa-whatsapp', twitch: 'fab fa-twitch' };
const ORDER_PLAT_COLOR = { facebook: '#1877F2', instagram: '#E1306C', tiktok: '#FE2C55', youtube: '#FF0000', telegram: '#2AABEE', twitter: '#1DA1F2', snapchat: '#F7E600', whatsapp: '#25D366', twitch: '#9146FF' };
function orderState(o) {
const refunded = parseFloat(o.refunded || 0);
const qty = Number(o.quantity) || 0;
const remains = o.remains !== null && o.remains !== undefined ? Number(o.remains) : null;
const delivered = qty && remains !== null ? Math.max(0, Math.min(qty, qty - remains)) : null;
// 4 مراحل: قيد الانتظار → تم الاستلام → جاري التنفيذ → (مكتمل / مكتمل جزئياً / ملغي)
if (o.status === 'cancelled') return { key: 'cancelled', label: '❌ ملغي', pct: 100, step: 4, delivered };
if (o.status === 'completed' && refunded > 0) return { key: 'partial', label: '⚠️ مكتمل جزئياً', pct: 100, step: 4, delivered, partPct: qty ? Math.round((delivered ?? 0) / qty * 100) : null };
if (o.status === 'completed') return { key: 'completed', label: '✅ مكتمل', pct: 100, step: 4, delivered: delivered ?? qty };
if (o.status === 'processing') {
// المزود استلم الطلب بس لسه مبدأش (Pending عنده)
const ps = String(o.provider_status || '').toLowerCase();
if (ps === 'pending' && !(delivered > 0)) return { key: 'received', label: '📥 تم الاستلام', pct: 35, step: 2, delivered };
const live = delivered !== null && qty ? delivered / qty : null;
return { key: 'processing', label: '🔄 جاري التنفيذ', pct: live !== null ? Math.max(52, Math.min(96, Math.round(50 + live * 46))) : 62, step: 3, delivered };
}
return { key: 'pending', label: '⏳ قيد الانتظار', pct: 12, step: 1, delivered };
}
const ordPlat = new Map(); // رقم الخدمة → منصتها ('' = مخفية أو مش موجودة)
async function loadOrderPlatforms(ids) {
ids = [...new Set(ids)].slice(0, 150); if (!ids.length) return;
ids.forEach(id => ordPlat.set(id, '')); // مرة واحدة بس لكل خدمة
try {
const { data, error } = await sb.from('services').select('id,platform,category').in('id', ids).eq('is_hidden', false);
if (error) throw error;
(data || []).forEach(s => { if (!/موشن/.test(s.category || '')) ordPlat.set(String(s.id), s.platform || ''); });
if ((data || []).length) renderMyOrders();
} catch (e) { ids.forEach(id => ordPlat.delete(id)); }
}
function renderMyOrders() {
const container = document.getElementById('myOrdersContainer');
if (!container) return;
const counts = { all: myOrdersData.length, active: 0, completed: 0, cancelled: 0 };
myOrdersData.forEach(o => { const s = orderState(o).key; if (s === 'pending' || s === 'received' || s === 'processing') counts.active++; else if (s === 'cancelled') counts.cancelled++; else counts.completed++; });
const tabs = [['all', 'الكل'], ['active', 'جاري'], ['completed', 'مكتمل'], ['cancelled', 'ملغي']];
let html = '<div class="oc-filters">' + tabs.map(t => '<button type="button" class="oc-filter' + (myOrdersFilter === t[0] ? ' on' : '') + '" data-f="' + t[0] + '">' + t[1] + ' <b>' + counts[t[0]] + '</b></button>').join('') + '</div>';
const list = myOrdersData.filter(o => {
if (myOrdersFilter === 'all') return true;
const s = orderState(o).key;
if (myOrdersFilter === 'active') return s === 'pending' || s === 'received' || s === 'processing';
if (myOrdersFilter === 'cancelled') return s === 'cancelled';
return s === 'completed' || s === 'partial';
});
if (!list.length) html += '<div class="empty-orders"><i class="fas fa-receipt"></i><p>' + (myOrdersData.length ? 'مفيش طلبات في القسم ده' : 'لا توجد طلبات بعد') + '</p></div>';
const svcIndex = new Map((window.__svcAll || []).map(s => [String(s.dbId), s]));
// أيقونة المنصة بتاعة كل طلب: لو فيه طلب من منصة لسه متحملتش نجيب منصة الخدمات دي بس (📉 بدل تحميل الـ 1300 خدمة كلهم)
if (!window.__svcAllLoaded) { ordPlat.forEach((pl, id) => { if (pl && !svcIndex.has(id)) svcIndex.set(id, { platform: pl }); }); loadOrderPlatforms(myOrdersData.map(o => String(o.service_id || '')).filter(id => /^\d+$/.test(id) && !svcIndex.has(id) && !ordPlat.has(id))); }
html += '<div class="oc-list">' + list.map((o, i) => {
const st = orderState(o);
const cur = o.currency === 'USD' ? '$' : 'جنيه';
const svc = svcIndex.get(String(o.service_id));
const plat = svc ? svc.platform : '';
const icon = ORDER_PLAT_ICON[plat] || 'fas fa-rocket';
const color = ORDER_PLAT_COLOR[plat] || '#A855F7';
const dateStr = o.created_at ? new Date(o.created_at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '-';
const qty = Number(o.quantity) || 0;
const lastLbl = st.key === 'cancelled' ? 'ملغي' : st.key === 'partial' ? 'مكتمل جزئياً' : 'مكتمل';
const lastIco = st.key === 'cancelled' ? 'fa-ban' : st.key === 'partial' ? 'fa-circle-half-stroke' : 'fa-flag-checkered';
const steps = [['fa-hourglass-start', 'قيد الانتظار'], ['fa-inbox', 'تم الاستلام'], ['fa-gears', 'جاري التنفيذ'], [lastIco, lastLbl]];
const stepHtml = steps.map((s, k) => {
const n = k + 1;
const cls = n < st.step ? 'done' : n === st.step ? (st.key === 'cancelled' && n === 4 ? 'fail' : (st.key === 'completed' || st.key === 'partial') && n === 4 ? 'done' : 'active') : '';
return '<div class="oc-step ' + cls + '"><span><i class="fas ' + s[0] + '"></i></span><small>' + s[1] + '</small></div>';
}).join('');
// الشريط بيوصل قدام المرحلة الحالية بالظبط: 0% عند "قيد الانتظار" — 33% "تم الاستلام" — 67% "جاري التنفيذ" — 100% آخر مرحلة
const railFill = ((Math.min(4, Math.max(1, st.step)) - 1) / 3 * 100).toFixed(3);
const chips = [];
chips.push('<span><i class="fas fa-layer-group"></i> الكمية <b>' + qty.toLocaleString('en-US') + '</b></span>');
if (o.start_count !== null && o.start_count !== undefined && o.start_count !== '') chips.push('<span><i class="fas fa-flag"></i> بدأ من <b>' + Number(o.start_count).toLocaleString('en-US') + '</b></span>');
if (st.delivered !== null && st.delivered !== undefined && st.key !== 'pending') chips.push('<span><i class="fas fa-circle-check"></i> اتنفذ <b>' + Number(st.delivered).toLocaleString('en-US') + '</b></span>');
// ⏳ المتبقي: بيقل لحد ما يوصل صفر = الطلب كمل
const remN = st.key === 'completed' ? 0 : (o.remains !== null && o.remains !== undefined && o.remains !== '' ? Number(o.remains) : null);
if (remN !== null && st.key !== 'cancelled' && st.key !== 'pending') chips.push('<span><i class="fas fa-hourglass-half"></i> المتبقي <b>' + remN.toLocaleString('en-US') + '</b></span>');
const refunded = parseFloat(o.refunded || 0);
const safeLink = /^https?:\/\//i.test(o.link || '') ? o.link : '';
// ♻️ إعادة التعبئة: بتظهر بس لو خدمة المزود عليها إعادة تعبئة والطلب مكتمل
let refillHtml = '';
// ⏳ الزرار بيظهر بعد 24 ساعة من تنفيذ الطلب (قبلها المزود مبيعوّضش النقص)
const doneAt = new Date(o.completed_at || o.created_at || 0).getTime();
if (o.refill_allowed && o.provider_order_id && (st.key === 'completed' || st.key === 'partial') && doneAt && Date.now() - doneAt >= 24 * 3600000) {
const waitH = o.last_refill_at ? Math.ceil((new Date(o.last_refill_at).getTime() + 24 * 3600000 - Date.now()) / 3600000) : 0;
refillHtml = waitH > 0
? '<div class="oc-refill-row"><button type="button" class="oc-refill" disabled><i class="fas fa-recycle"></i> اتبعت طلب إعادة تعبئة — متاحة تاني بعد ' + waitH + ' ساعة</button></div>'
: '<div class="oc-refill-row"><button type="button" class="oc-refill" data-refill="' + o.id + '"><i class="fas fa-recycle"></i> إعادة تعبئة <small>لو حصل نقص في الطلب</small></button></div>';
}
return '<div class="oc3d st-' + st.key + '" data-oid="' + o.id + '" style="--pc:' + color + ';--p:' + st.pct + '%;animation-delay:' + Math.min(i, 8) * 60 + 'ms">' +
'<div class="oc-top"><button type="button" class="oc-id oc-copy" data-copy="' + o.id + '" title="اضغط لنسخ رقم الطلب"><i class="far fa-copy"></i> #' + o.id + '</button><span class="oc-top-r"><span class="oc-badge">' + st.label + '</span>' +
'<button type="button" class="oc-again" data-svc="' + (Number(o.total) === 0 ? 'free' : escHtml(String(o.service_id || ''))) + '" title="اطلب نفس الخدمة تاني" aria-label="اطلب نفس الخدمة تاني"><i class="fas fa-right-left"></i></button></span></div>' +
'<div class="oc-main"><div class="oc-ico"><i class="' + icon + '"></i></div><div class="oc-name">' + escHtml(o.service_name || '-') + '</div></div>' +
'<div class="oc-prog-head"><span><i class="fas fa-chart-line"></i> مراحل الطلب</span><b class="oc-pct">' + (st.key === 'partial' && st.partPct !== null ? st.partPct + '% اتنفذ' : st.key === 'cancelled' ? 'اتلغى' : st.pct + '%') + '</b></div>' +
'<div class="oc-track" style="--fill:' + railFill + '%"><div class="oc-rail"><span class="oc-rail-fill"></span></div><div class="oc-steps">' + stepHtml + '</div></div>' +
'<div class="oc-stats">' + chips.join('') + '</div>' +
(refunded > 0 ? '<div class="oc-refund"><i class="fas fa-rotate-left"></i> ' + window.__monH(refunded, o.currency) + ' was refunded to your balance</div>' : '') +
refillHtml +
'<div class="oc-foot">' + (safeLink ? '<a href="' + escHtml(safeLink) + '" target="_blank" rel="noopener" class="oc-link"><i class="fas fa-link"></i> الرابط</a>' : '<span></span>') +
'<span class="oc-date"><i class="far fa-clock"></i> ' + dateStr + '</span>' +
'<span class="oc-total">' + (Number(o.total) === 0 ? '🎁 مجاني' : window.__monH(o.total, o.currency)) + '</span></div>' +
'</div>';
}).join('') + '</div>';
smMorphOrders(container, html);
if (!container.__ocBound) {
container.__ocBound = true;
container.addEventListener('click', (e) => {
const f = e.target.closest('.oc-filter'); if (f) { myOrdersFilter = f.dataset.f; renderMyOrders(); return; }
const a = e.target.closest('.oc-again'); if (a) { e.stopPropagation(); if (a.dataset.svc === 'free' && window.__goFree) { window.__goFree(); return; } window.__reorderService(a.dataset.svc); return; }
const r = e.target.closest('.oc-refill[data-refill]'); if (r && !r.disabled) { e.stopPropagation(); window.__refillMyOrder(Number(r.dataset.refill), r); }
});
}
}
// 🔄 تحديث هادي: البطايق بتفضل ثابتة مكانها — اللي اتغير فيها الأرقام/الحالة بس هو اللي بيتحدّث (من غير ما الصفحة ترمش)
function smMorphOrders(container, html) {
const tmp = document.createElement('div'); tmp.innerHTML = html;
const oldList = container.querySelector('.oc-list'), newList = tmp.querySelector('.oc-list');
if (!oldList || !newList) { container.innerHTML = html; return; }
const oldF = container.querySelector('.oc-filters'), newF = tmp.querySelector('.oc-filters');
if (oldF && newF && oldF.innerHTML !== newF.innerHTML) oldF.innerHTML = newF.innerHTML;
const oldE = container.querySelector('.empty-orders'), newE = tmp.querySelector('.empty-orders');
if (oldE && !newE) oldE.remove(); else if (!oldE && newE) oldList.before(newE); else if (oldE && newE && oldE.innerHTML !== newE.innerHTML) oldE.innerHTML = newE.innerHTML;
const prev = new Map([...oldList.children].map(c => [c.dataset.oid, c]));
const st = (el) => (el.getAttribute('style') || '').replace(/animation-delay:[^;]*;?/, '');
const cls = (el) => el.className.replace(/\s*oc-noanim/, '');
const next = [...newList.children].map(c => {
const p = prev.get(c.dataset.oid);
if (!p) return c;
if (cls(p) !== cls(c) || st(p) !== st(c)) { p.className = c.className + ' oc-noanim'; p.setAttribute('style', c.getAttribute('style') || ''); }
if (p.innerHTML !== c.innerHTML) { p.innerHTML = c.innerHTML; p.classList.add('oc-noanim'); }
return p;
});
if (next.length !== oldList.children.length || next.some((n, i) => oldList.children[i] !== n)) oldList.replaceChildren(...next);
}
// ♻️ العميل بيطلب إعادة تعبئة بنفسه — السيرفر بيتأكد من كل حاجة ويبعتها للمزود
window.__refillMyOrder = async function (id, btn) {
if (!await smConfirm('♻️ إعادة تعبئة الطلب #' + id + '؟\nاستخدمها لو العدد نقص بعد ما الطلب كمل.')) return;
const old = btn.innerHTML;
btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإرسال...';
let r = null;
try {
const sb = getSupabase();
const { data, error } = await sb.functions.invoke('smm-api', { body: { action: 'refill_order', order_id: id } });
r = data;
if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { r = null; } }
} catch (e) { r = null; }
// المزود بيقول مفيش نقص (العدد الحالي أعلى من المطلوب) → رسالة واضحة بدل "رفض"
if (r && !r.ok && r.error === 'no_need') { userToast(r.message, 'ok'); btn.disabled = false; btn.innerHTML = old; return; }
userToast(r && r.message ? r.message : '❌ حصل خطأ — حاول تاني', r && r.ok ? 'ok' : 'err');
if (r && r.ok) { const o = myOrdersData.find(x => x.id === id); if (o) { o.last_refill_at = new Date().toISOString(); o.refill_count = (o.refill_count || 0) + 1; } renderMyOrders(); }
else { btn.disabled = false; btn.innerHTML = old; if (r && r.error === 'no_refill') { const o = myOrdersData.find(x => x.id === id); if (o) { o.refill_allowed = false; renderMyOrders(); } } }
};
// 🔁 اطلب تاني: يفتح صفحة الخدمات على نفس الخدمة بالظبط (من غير بحث) — والعميل يكتب الرابط والكمية الجديدة
window.__reorderService = function (svcId) {
const svc = (window.__svcAll || []).find(s => String(s.dbId) === String(svcId));
// الخدمة من منصة لسه متحملتش → نحمّل الخدمات كلها ونعيد المحاولة
if (!svc && !window.__svcAllLoaded && window.__ensureAllServices) { window.__ensureAllServices().then(() => { if (window.__svcAllLoaded) window.__reorderService(svcId); else userToast('⚠️ تعذر تحميل الخدمات — حاول تاني', 'warn'); }); return; }
if (!svc) { userToast('⚠️ الخدمة دي مش متاحة حالياً — اختار خدمة تانية من صفحة الخدمات', 'warn'); return; }
window.__navigateTo('services', document.getElementById('servicesPage'), true);
setTimeout(() => {
const box = document.getElementById('svcSearchResults');
const list = document.getElementById('catList');
const sum = document.getElementById('catSummary');
const input = document.getElementById('searchInput');
if (!box || !list) return;
if (input) input.value = '';
if (window.__svcSearch) window.__svcSearch('');
list.style.display = 'none'; if (sum) sum.style.display = 'none';
box.innerHTML = '';
box.style.display = '';
const sec = window.__buildCardsSection([svc], svc.platform, '<i class="fas fa-right-left"></i> اطلب تاني — نفس الخدمة <button type="button" class="svc-focus-close"><i class="fas fa-layer-group"></i> كل الخدمات</button>');
window.__svcFocusSec = sec;
box.appendChild(sec);
if (window.__cfMake) window.__cfMake(sec);
sec.querySelector('.svc-focus-close').addEventListener('click', () => { if (window.__cfDrop) window.__cfDrop(sec); window.__svcFocusSec = null; window.__svcSearch(''); });
const page = document.getElementById('servicesPage');
setTimeout(() => {
const top = box.getBoundingClientRect().top + page.scrollTop - 90;
page.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}, 120);
}, 120);
};
// 📉 فتح الصفحة كان بيطلب القايمة مرتين ورا بعض → الطلبين بقوا طلب واحد
let ordersOpenP = null;
function loadMyOrders(silent) {
if (silent) return loadMyOrdersNow(true);
if (!ordersOpenP) ordersOpenP = loadMyOrdersNow(false).finally(() => { ordersOpenP = null; });
return ordersOpenP;
}
async function loadMyOrdersNow(silent) {
if (!currentProfile) return;
const container = document.getElementById('myOrdersContainer');
// علامة التحميل بتظهر أول مرة بس — بعد كده البطايق بتفضل ظاهرة وبتتحدّث في مكانها
if (!silent && !container.querySelector('.oc-list')) container.innerHTML = '<div style="text-align:center;padding:3rem;"><i class="fas fa-spinner fa-spin" style="font-size:2rem;color:#A855F7;"></i></div>';
try {
// 📉 الأعمدة اللي بتتعرض بس (من غير تفاصيل داخلية طويلة) — ولو عمود مش موجود نرجع للكل زي الأول
// والتحديث التلقائي كل 30 ثانية بيجيب الطلبات اللي لسه شغالة بس ويحدّثها في مكانها
const ORD_COLS = 'id,service_id,service_name,quantity,unit,link,total,currency,status,created_at,completed_at,refunded,remains,start_count,provider_status,refill_allowed,provider_order_id,last_refill_at,refill_count';
const activeIds = myOrdersData.filter(o => o.status !== 'completed' && o.status !== 'cancelled').map(o => o.id);
if (silent && window.__ordersPollOnly && myOrdersData.length && activeIds.length) {
window.__ordersPollOnly = false;
let { data: upd, error: uErr } = await sb.from('orders').select(ORD_COLS).eq('user_id', currentProfile.id).in('id', activeIds);
if (uErr) ({ data: upd, error: uErr } = await sb.from('orders').select('*').eq('user_id', currentProfile.id).in('id', activeIds));
if (uErr) throw uErr;
const byId = new Map((upd || []).map(o => [o.id, o]));
myOrdersData = myOrdersData.map(o => byId.has(o.id) ? Object.assign({}, o, byId.get(o.id)) : o);
} else {
window.__ordersPollOnly = false;
let { data, error } = await sb.from('orders').select(ORD_COLS).eq('user_id', currentProfile.id).order('created_at', { ascending: false }).limit(300);
if (error) ({ data, error } = await sb.from('orders').select('*').eq('user_id', currentProfile.id).order('created_at', { ascending: false }).limit(300));
if (error) throw error;
myOrdersData = data || [];
}
renderMyOrders();
// تحديث تلقائي كل 30 ثانية طول ما العميل فاتح صفحة طلباتي
// 📉 توفير: بس لو فيه طلب لسه شغال — لو كل الطلبات خلصت (مكتمل/ملغي) مفيش حاجة هتتغير
//    (وأي تحديث من السيرفر بيوصل إشعار بيحدّث الصفحة على طول زي الأول)
clearTimeout(window.__ordersAutoT);
if (myOrdersData.some(o => o.status !== 'completed' && o.status !== 'cancelled')) window.__ordersAutoT = setTimeout(() => { if (window.__currentRoute === 'orders' && document.visibilityState === 'visible') { window.__ordersPollOnly = true; loadMyOrders(true); } }, 30000);
return;
} catch (e) {
container.innerHTML = '<div class="empty-orders"><i class="fas fa-exclamation-triangle"></i><p>خطأ: ' + escHtml(e.message) + '</p></div>';
return;
}
}
async function loadMyOrdersLegacy() {
const container = document.getElementById('myOrdersContainer');
try {
const { data, error } = await sb.from('orders').select('*').eq('user_id', currentProfile.id).order('created_at', { ascending: false });
if (error) throw error;
if (!data || data.length === 0) {
container.innerHTML = '<div class="empty-orders"><i class="fas fa-receipt"></i><p>لا توجد طلبات بعد</p></div>';
return;
}
container.innerHTML = '';
data.forEach(o => {
const stMap = {
pending: ['status-pending','⏳ قيد الانتظار','os-pending'],
processing: ['status-processing','🔄 جاري التنفيذ','os-processing'],
completed: ['status-completed','✅ تم التنفيذ','os-completed'],
cancelled: ['status-cancelled','❌ ملغي','os-cancelled']
};
let st = stMap[o.status] || ['status-pending','—','os-pending'];
const refundedAmt = parseFloat(o.refunded || 0);
if (o.status === 'completed' && refundedAmt > 0) st = ['status-completed','⚠️ تم جزئياً','os-partial'];
const cur = o.currency === 'USD' ? '$' : 'جنيه';
const dateStr = o.created_at ? new Date(o.created_at).toLocaleString('ar-EG', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '-';
let extraMeta = '';
if (o.provider_order_id) extraMeta += '<span><i class="fas fa-bolt"></i> تنفيذ تلقائي</span>';
if (o.start_count !== null && o.start_count !== undefined) extraMeta += '<span><i class="fas fa-flag"></i> البداية: ' + Number(o.start_count).toLocaleString('en-US') + '</span>';
if (o.remains !== null && o.remains !== undefined && o.status !== 'cancelled') extraMeta += '<span><i class="fas fa-hourglass-half"></i> المتبقي: ' + Number(o.remains).toLocaleString('en-US') + '</span>';
if (refundedAmt > 0) extraMeta += '<span style="color:#4ADE80;"><i class="fas fa-rotate-left"></i> Refunded ' + window.__monH(refundedAmt, o.currency) + '</span>';
const card = document.createElement('div');
card.className = 'order-card ' + st[0];
card.innerHTML =
'<div class="order-head">' +
'<span class="order-id">#' + o.id + '</span>' +
'<span class="order-status-badge ' + st[2] + '">' + st[1] + '</span>' +
'</div>' +
'<div class="order-title-row">' +
'<div class="order-icon-box"><i class="fas fa-rocket"></i></div>' +
'<div class="order-name">' + __esc(o.service_name || '-') + '</div>' +
'</div>' +
'<div class="order-meta">' +
'<span><i class="fas fa-sort-amount-up"></i> الكمية: ' + (o.quantity || '-') + ' ' + (o.unit || '') + '</span>' +
'<span><i class="fas fa-clock"></i> ' + dateStr + '</span>' + extraMeta +
'</div>' +
'<div class="order-footer">' +
'<a href="' + __safeUrl(o.link) + '" target="_blank" rel="noopener noreferrer" class="order-link-btn"><i class="fas fa-link"></i> فتح الرابط</a>' +
'<span class="order-total">' + window.__monH(o.total, o.currency) + '</span>' +
'</div>';
container.appendChild(card);
});
} catch(e) {
container.innerHTML = '<div class="empty-orders"><i class="fas fa-exclamation-triangle"></i><p>خطأ: ' + e.message + '</p></div>';
}
}
window.loadMyOrders = loadMyOrders;

async function openMyOrdersPage() {
if (!currentProfile) { showAuthModal(); return; }
window.__navigateTo('orders', document.getElementById('myOrdersPage'), true);
await loadMyOrders();
}
window.openMyOrdersPage = openMyOrdersPage;

// ⏳ تنبيه "فيه طلب شغال على نفس الرابط": رقم الطلب + الخدمة + الحالة + زرار يفتح الطلب نفسه
window.__showActiveOrderNotice = async function (res) {
const id = res && res.order_id;
if (!id) { await smAlert(res && res.message ? res.message : 'فيه طلب شغال على نفس الرابط ده — استنى لما يكتمل', { icon: 'fa-hourglass-half' }); return; }
let o = null;
try { const r = await getSupabase().from('orders').select('id,service_name,status,quantity,remains').eq('id', id).maybeSingle(); o = r.data; } catch (e) {}
const ST = { pending: '⏳ قيد الانتظار', processing: '🔄 جاري التنفيذ', in_progress: '🔄 جاري التنفيذ' };
const svc = String((o && o.service_name) || '').split('|')[0].trim();
const lines = ['عندك طلب شغال على نفس الرابط', '', 'مينفعش تعمل طلبين على نفس الرابط في نفس الوقت.', 'رقم الطلب: #' + id];
if (svc) lines.push('الخدمة: ' + (svc.length > 34 ? svc.slice(0, 34) + '…' : svc));
lines.push('الحالة: ' + ((o && ST[o.status]) || '⏳ لسه شغال'));
if (o && o.quantity && o.remains != null && Number(o.remains) >= 0 && Number(o.remains) < Number(o.quantity)) {
lines.push('اتنفذ: ' + (Number(o.quantity) - Number(o.remains)).toLocaleString('en-US') + ' من ' + Number(o.quantity).toLocaleString('en-US'));
}
lines.push('أول ما الطلب يكتمل تقدر تطلب تاني براحتك — وتقدر تطلب على أي رابط تاني عادي.');
const go = await smConfirm(lines.join('\n'), { okText: '📦 حالة الطلب', cancelText: 'تمام', icon: 'fa-hourglass-half', tone: 'alert' });
if (!go) return;
await openMyOrdersPage();
// نوصل لكارت الطلب ونبيّنه لحظة
setTimeout(() => {
const card = document.querySelector('#myOrdersPage .oc3d[data-oid="' + id + '"]');
if (!card) return;
try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
card.style.transition = 'box-shadow .3s'; card.style.boxShadow = '0 0 0 3px #22D3EE, 0 0 28px rgba(34,211,238,.45)';
setTimeout(() => { card.style.boxShadow = ''; }, 2600);
}, 350);
};
document.getElementById('myOrdersLink').addEventListener('click', (e) => {
e.preventDefault();
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
openMyOrdersPage();
});
document.getElementById('profileMenuLink').addEventListener('click', (e) => {
e.preventDefault();
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
if (currentProfile) openProfilePage(); else showAuthModal();
});
// 🔊 تشغيل/إيقاف صوت "صلي على النبي"
(function () {
const link = document.getElementById('salawatToggleLink'); if (!link || !window.smSound) return;
const paint = () => { const on = window.smSound.salOn(); link.classList.toggle('off', !on); link.querySelector('i').className = 'fas ' + (on ? 'fa-volume-high' : 'fa-volume-xmark'); link.title = on ? 'صوت "صلي على النبي" شغال — اضغط لإيقافه' : 'صوت "صلي على النبي" متوقف — اضغط لتشغيله'; };
paint();
link.addEventListener('click', (e) => {
e.preventDefault();
const on = !window.smSound.salOn(); window.smSound.setSalawat(on); paint();
if (on) window.smSound.salawat();
userToast(on ? '🔊 صوت "صلي على النبي" اشتغل' : '🔇 صوت "صلي على النبي" اتقفل', 'ok');
});
})();
// 🔌 الـ API: اختصار من القايمة → حسابي (قسم الـ API) — للزوار بيفتح صفحة الشرح
document.getElementById('apiMenuLink').addEventListener('click', async (e) => {
e.preventDefault();
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
if (!currentProfile) { window.open('/api.html', '_blank', 'noopener'); return; }
await openProfilePage();
setTimeout(() => {
const sec = document.getElementById('apiSection');
if (!sec) return;
sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
sec.classList.add('api-focus'); setTimeout(() => sec.classList.remove('api-focus'), 1800);
}, 350);
});


// 📋 صوت صغير مع زرار النسخ في كل صفحات الدفع
document.querySelectorAll('.deposit-copy-btn').forEach(b => b.addEventListener('click', () => { try { window.smSound.copy(); } catch (e) {} }));
document.querySelectorAll('[data-copy]').forEach(btn => {
btn.addEventListener('click', () => {
const val = btn.getAttribute('data-copy');
if (val) window.copyToClipboard(val);
});
});

function attachImageUpload(inputId, zoneId, previewId) {
const input = document.getElementById(inputId);
const zone = document.getElementById(zoneId);
const preview = document.getElementById(previewId);
if (!input || !zone || !preview) return;
input.addEventListener('change', () => {
const file = input.files && input.files[0];
if (!file) return;
if (file.size > 4 * 1024 * 1024) {
userToast('⚠️ حجم الصورة يجب أن يكون أقل من 4 ميجا', 'warn');
input.value = '';
return;
}
const reader = new FileReader();
reader.onload = (e) => {
preview.src = e.target.result;
zone.classList.add('has-file');
};
reader.readAsDataURL(file);
});
}
attachImageUpload('vodafoneScreenshot', 'vodafoneUploadZone', 'vodafonePreview');
attachImageUpload('binanceScreenshot', 'binanceUploadZone', 'binancePreview');
attachImageUpload('usdtScreenshot', 'usdtUploadZone', 'usdtPreview');
attachImageUpload('instapayScreenshot', 'instapayUploadZone', 'instapayPreview');
attachImageUpload('redotScreenshot', 'redotUploadZone', 'redotPreview');

function getScreenshotPreviewSrc(zoneId) {
const zone = document.getElementById(zoneId);
const preview = zone ? zone.querySelector('.deposit-upload-preview') : null;
return (preview && preview.src && preview.src.startsWith('data:')) ? preview.src : null;
}

async function dataURLtoBlob(dataURL) {
const res = await fetch(dataURL);
return await res.blob();
}

function compressImage(dataURL, maxSize, quality) {
maxSize = maxSize || 1200;
quality = quality || 0.75;
return new Promise((resolve) => {
try {
const img = new Image();
img.onload = function() {
try {
const canvas = document.createElement('canvas');
let w = img.width, h = img.height;
if (w > maxSize || h > maxSize) {
if (w > h) { h = Math.round((h * maxSize) / w); w = maxSize; }
else { w = Math.round((w * maxSize) / h); h = maxSize; }
}
canvas.width = w;
canvas.height = h;
const ctx = canvas.getContext('2d');
ctx.drawImage(img, 0, 0, w, h);
resolve(canvas.toDataURL('image/jpeg', quality));
} catch(e) { resolve(dataURL); }
};
img.onerror = function() { resolve(dataURL); };
img.src = dataURL;
} catch(e) { resolve(dataURL); }
});
}

function withTimeout(promise, ms) {
return new Promise((resolve, reject) => {
const timer = setTimeout(() => reject(new Error('timeout')), ms);
Promise.resolve(promise).then(
(v) => { clearTimeout(timer); resolve(v); },
(e) => { clearTimeout(timer); reject(e); }
);
});
}

// رفع صورة الشات/الإيداع: Storage مباشرة، ولو اتقفل → عن طريق السيرفر (مضمون)
async function uploadChatImage(dataURL, prefix) {
if (!dataURL) return null;
try {
const blob = await dataURLtoBlob(dataURL);
const name = (prefix || 'img') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.jpg';
// cacheControl سنة: اسم كل صورة مختلف → بتتحفظ عند اللي بيشوفها ومبتتحمّلش تاني (توفير في الاستهلاك)
const r = await withTimeout(sb.storage.from('screenshots').upload(name, blob, { contentType: blob.type || 'image/jpeg', upsert: true, cacheControl: '31536000' }), 12000);
if (r && !r.error) {
const pub = sb.storage.from('screenshots').getPublicUrl(name);
if (pub && pub.data && pub.data.publicUrl) return pub.data.publicUrl;
}
} catch (e) { console.warn('storage upload:', e.message); }
try {
const { data, error } = await sb.functions.invoke('support-chat', { body: { action: 'upload', data_url: dataURL, prefix: prefix || 'img' } });
if (!error && data && data.ok && data.url) return data.url;
} catch (e) { console.warn('server upload:', e.message); }
return null;
}
window.__uploadChatImage = uploadChatImage;

// رفع الصورة (نسخة احتياطية للوحة الأدمن)
async function uploadScreenshot(dataURL, method) {
if (!dataURL) return null;
let blob;
try { blob = await dataURLtoBlob(dataURL); }
catch(e) { console.warn('blob convert failed:', e); return null; }

const ext = (blob.type && blob.type.split('/')[1]) ? blob.type.split('/')[1].replace('jpeg','jpg').replace('+xml','') : 'jpg';
const fileName = method + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,8) + '.' + ext;

try {
const uploadPromise = sb.storage.from('screenshots').upload(fileName, blob, { contentType: blob.type || 'image/jpeg', upsert: true, cacheControl: '31536000' });
const result = await withTimeout(uploadPromise, 10000);
if (result && !result.error) {
const pubResult = sb.storage.from('screenshots').getPublicUrl(fileName);
if (pubResult && pubResult.data && pubResult.data.publicUrl) {
console.log('✅ Supabase:', pubResult.data.publicUrl);
return pubResult.data.publicUrl;
}
} else if (result && result.error) {
console.warn('Supabase err:', result.error.message);
}
} catch(e) { console.warn('Supabase fail:', e.message); }

try {
const fd = new FormData();
fd.append('reqtype', 'fileupload');
fd.append('fileToUpload', blob, fileName);
const r = await withTimeout(fetch('https://catbox.moe/user/api.php', { method: 'POST', body: fd }), 10000);
if (r && r.ok) {
const url = (await r.text()).trim();
if (url && url.indexOf('http') === 0) { console.log('✅ Catbox:', url); return url; }
}
} catch(e) { console.warn('catbox fail:', e.message); }

return null;
}

// ============================================================
// ✅ Helper: إرسال طلب إيداع (مع tx_log_id)
// ============================================================
// رسالة احترافية: عنده طلبين إيداع لسه بيتراجعوا
function showPendingLimit(msgEl) {
if (msgEl) {
msgEl.className = 'profile-msg';
msgEl.innerHTML = '<div class="dep-limit-box"><i class="fas fa-hourglass-half"></i><div><b>عندك طلبين إيداع لسه بيتراجعوا ⏳</b><span>عشان نراجع طلباتك بسرعة ومن غير تكرار، تقدر تعمل إيداع جديد أول ما الإدارة تأكد طلباتك الحالية. هيوصلك إشعار أول ما يتأكدوا.</span><small>💡 عايز تشحن فوراً من غير انتظار؟ ادفع بالفيزا / ماستركارد وهيتضاف لرصيدك تلقائياً.</small></div></div>';
}
userToast('⏳ عندك طلبين إيداع قيد المراجعة — استنى تأكيدهم الأول', 'warn');
}
async function submitDepositRequest({ method, amount, currency, transactionId, senderPhone, screenshotDataURL, tgTitle, tgExtra }) {
const msgEl = document.getElementById(method + 'Msg');
const setMsg = (text, isErr) => {
if (!msgEl) return;
msgEl.className = 'profile-msg' + (isErr ? ' err' : '');
msgEl.innerText = text;
};

// 🚫 حد أقصى طلبين إيداع "قيد المراجعة" (قاعدة البيانات كمان بترفض لو حد تحايل)
try {
const { count: pend } = await sb.from('deposit_requests').select('id', { count: 'exact', head: true })
.eq('user_id', currentProfile.id).eq('status', 'pending').neq('method', 'kashier');
if ((pend || 0) >= 2) { showPendingLimit(msgEl); return; }
} catch (e) {}
// ✅ الخطوة 1: نضيف سجل المعاملة أولاً وناخد الـ ID
setMsg('جاري حفظ الطلب...');
let txLogId = null;
try {
const { data: txInserted, error: txErr } = await sb.from('transactions').insert({
user_id: currentProfile.id,
type: 'deposit',
method: method,
amount: amount,
currency: currency,
status: 'pending',
description: METHOD_AR[method] || method
}).select().single();
if (!txErr && txInserted) txLogId = txInserted.id;
console.log('tx_log_id:', txLogId);
} catch(e) { console.warn('tx log insert failed:', e); }

// ✅ الخطوة 2: نرفع الصورة نسخة على Storage للأدمن
let publicUrl = null;
try { publicUrl = await uploadChatImage(screenshotDataURL, method); } catch(e) { console.warn('storage upload skip:', e.message); }

// ✅ الخطوة 3: نضيف deposit_requests مع tx_log_id
const insertPayload = {
user_id: currentProfile.id,
method: method,
amount: amount,
currency: currency,
transaction_id: transactionId || senderPhone || '-',
screenshot: publicUrl || screenshotDataURL,
status: 'pending',
tx_log_id: txLogId
};
if (senderPhone) insertPayload.sender_phone = senderPhone;

const { error } = await sb.from('deposit_requests').insert(insertPayload);
if (error) {
if (/SMC_PENDING_LIMIT/.test(error.message || '')) { showPendingLimit(msgEl); return; }
setMsg('خطأ: ' + String(error.message || '').replace(/^.*?:\s*/, ''), true); return;
}
try { window.smSound && window.smSound.payment(); } catch (e) {}

// جيب الـ ID بتاع deposit_requests
let depositId = 0;
try {
const { data: latest } = await sb.from('deposit_requests')
.select('id').eq('user_id', currentProfile.id)
.order('id', { ascending: false }).limit(1).single();
depositId = latest?.id || 0;
} catch(e) {}

// ✅ الخطوة 4: إرسال للـ Edge Function مع الصورة base64
setMsg('⏳ جاري الإرسال للإدارة...');
let tgMsg = tgTitle + '\n\n' +
'🆔 رقم الطلب: #' + depositId + '\n' +
'👤 المستخدم: ' + currentProfile.username + '\n' +
'📝 الاسم: ' + currentProfile.name + '\n' +
'💰 المبلغ: ' + amount + ' ' + (currency === 'USD' ? 'دولار' : 'جنيه');
if (tgExtra) tgMsg += '\n' + tgExtra;

// الإرسال عن طريق السيرفر (بيجيب رقم الطلب بنفسه = زراير التأكيد والرفض مضمونة)
let sent = false;
try {
const { data: dres, error: derr } = await sb.functions.invoke('support-chat', { body: {
action: 'deposit', deposit_id: depositId || undefined, photo_base64: publicUrl ? undefined : screenshotDataURL
} });
sent = !derr && dres && dres.ok;
} catch (e) {}
if (!sent) {
// احتياطي: الدالة القديمة
sent = await sendToTelegram(tgMsg, { deposit_id: depositId, type: 'deposit', photo_base64: screenshotDataURL });
}

if (sent) {
setMsg('✅ تم إرسال طلبك بنجاح للإدارة');
userToast('✅ تم إرسال طلبك للإدارة', 'ok');
} else {
setMsg('⚠️ تم حفظ الطلب لكن فشل الإرسال للإدارة', true);
}

if (window.__cleanupOldDepositRequests) { setTimeout(() => window.__cleanupOldDepositRequests(), 2000); }

setTimeout(() => {
const formEl = document.getElementById(method + 'Form');
const zoneEl = document.getElementById(method + 'UploadZone');
const previewEl = document.getElementById(method + 'Preview');
if (formEl) formEl.reset();
if (zoneEl) zoneEl.classList.remove('has-file');
if (previewEl) previewEl.src = '';
if (msgEl) msgEl.innerText = '';
loadUserTransactions();
}, 2500);
}

// ============================================================
// VODAFONE SUBMIT
// ============================================================
document.getElementById('vodafoneForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal(); return; }
const amount = parseFloat(document.getElementById('vodafoneAmount').value);
const senderPhone = document.getElementById('vodafoneSenderPhone').value.trim();
const screenshot = getScreenshotPreviewSrc('vodafoneUploadZone');
const msg = document.getElementById('vodafoneMsg');
msg.className = 'profile-msg'; msg.innerText = '';
if (!amount || amount < window.pmMin('vodafone', 0)) { msg.className = 'profile-msg err'; msg.innerText = 'الحد الأدنى ' + window.pmMin('vodafone', 0) + ' جنيه'; return; }
if (!senderPhone || senderPhone.length < 8) { msg.className = 'profile-msg err'; msg.innerText = 'رقم الهاتف غير صحيح'; return; }
if (!screenshot) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ من فضلك ارفق لقطة شاشة للتحويل'; return; }
msg.innerText = '⏳ جاري ضغط الصورة...';
const compressed = await compressImage(screenshot, 1200, 0.75);
await submitDepositRequest({
method: 'vodafone',
amount: amount,
currency: 'EGP',
transactionId: senderPhone,
senderPhone: senderPhone,
screenshotDataURL: compressed,
tgTitle: '💳 طلب إيداع محافظ كاش',
tgExtra: '📱 رقم المُحوِّل: ' + senderPhone
});
});

// ============================================================
// BINANCE SUBMIT
// ============================================================
// ⚡ Binance Pay تلقائي: العميل بيكتب رقم العملية بس → السيرفر بيتأكد من Binance ويضيف الرصيد
document.getElementById('binanceForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal(); return; }
const input = document.getElementById('binanceTransaction');
const amtInput = document.getElementById('binanceAmount');
const tx = input.value.replace(/\s+/g, '').trim();
const amt = parseFloat(String(amtInput.value).replace(',', '.'));
const msg = document.getElementById('binanceMsg');
const btn = e.target.querySelector('.deposit-submit-btn');
msg.className = 'profile-msg'; msg.innerText = '';
if (!(amt > 0)) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ اكتب المبلغ اللي حوّلته بالـ USDT'; return; }
if (!/^[A-Za-z0-9_-]{6,64}$/.test(tx)) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ رقم العملية غير صحيح — انسخه من تفاصيل التحويل في Binance'; return; }
if (btn.disabled) return;
const old = btn.innerHTML;
btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> بنتأكد من Binance...';
msg.innerText = '⏳ بنتأكد إن التحويل وصل...';
let r = null;
try {
const { data, error } = await sb.functions.invoke('smm-api', { body: { action: 'binance_verify', tx: tx, amount: amt } });
r = data;
if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { r = null; } }
} catch (er) { r = null; }
btn.disabled = false; btn.innerHTML = old;
if (r && r.ok) {
msg.className = 'profile-msg'; msg.innerHTML = '<div class="bn-ok"><i class="fas fa-circle-check"></i><div><b>' + String(r.message || '✅ تم').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) + '</b><span>رصيدك اتحدّث — تقدر تطلب على طول</span></div></div>';
input.value = ''; amtInput.value = '';
try { if (window.smSound) window.smSound.payment(); } catch (er) {}
userToast(r.message || '✅ تم', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
} else {
msg.className = 'profile-msg err';
msg.innerText = (r && r.message) || '❌ حصل خطأ — جرّب تاني';
}
});

// ============================================================
// USDT SUBMIT
// ============================================================
document.getElementById('usdtForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal(); return; }
const amount = parseFloat(document.getElementById('usdtAmount').value);
const tx = document.getElementById('usdtTransaction').value.trim();
const screenshot = getScreenshotPreviewSrc('usdtUploadZone');
const msg = document.getElementById('usdtMsg');
msg.className = 'profile-msg'; msg.innerText = '';
if (!amount || amount < window.pmMin('usdt', 0)) { msg.className = 'profile-msg err'; msg.innerText = 'الحد الأدنى ' + window.pmMin('usdt', 0) + ' دولار'; return; }
if (!tx || tx.length < 5) { msg.className = 'profile-msg err'; msg.innerText = 'معرف العملية (TXID) غير صحيح'; return; }
if (!screenshot) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ من فضلك ارفق لقطة شاشة للتحويل'; return; }
msg.innerText = '⏳ جاري ضغط الصورة...';
const compressed = await compressImage(screenshot, 1200, 0.75);
await submitDepositRequest({
method: 'usdt',
amount: amount,
currency: 'USD',
transactionId: tx,
screenshotDataURL: compressed,
tgTitle: '💎 طلب إيداع USDT (TRC20)',
tgExtra: '🔢 TXID: ' + tx
});
});

// ============================================================
// INSTAPAY SUBMIT
// ============================================================
document.getElementById('instapayForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal(); return; }
const amount = parseFloat(document.getElementById('instapayAmount').value);
const senderPhone = document.getElementById('instapaySenderPhone').value.trim();
const screenshot = getScreenshotPreviewSrc('instapayUploadZone');
const msg = document.getElementById('instapayMsg');
msg.className = 'profile-msg'; msg.innerText = '';
if (!amount || amount < window.pmMin('instapay', 0)) { msg.className = 'profile-msg err'; msg.innerText = 'الحد الأدنى ' + window.pmMin('instapay', 0) + ' جنيه'; return; }
if (!senderPhone || senderPhone.length < 8) { msg.className = 'profile-msg err'; msg.innerText = 'رقم الهاتف غير صحيح'; return; }
if (!screenshot) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ من فضلك ارفق لقطة شاشة للتحويل'; return; }
msg.innerText = '⏳ جاري ضغط الصورة...';
const compressed = await compressImage(screenshot, 1200, 0.75);
await submitDepositRequest({
method: 'instapay',
amount: amount,
currency: 'EGP',
transactionId: senderPhone,
senderPhone: senderPhone,
screenshotDataURL: compressed,
tgTitle: '🏦 طلب إيداع إنستا باي (InstaPay)',
tgExtra: '📱 رقم المُحوِّل: ' + senderPhone
});
});

// ============================================================
// ريدوت باي SUBMIT
// ============================================================
document.getElementById('redotForm').addEventListener('submit', async (e) => {
e.preventDefault();
if (!currentProfile) { showAuthModal(); return; }
const amount = parseFloat(document.getElementById('redotAmount').value);
const tx = document.getElementById('redotTransaction').value.trim();
const screenshot = getScreenshotPreviewSrc('redotUploadZone');
const msg = document.getElementById('redotMsg');
msg.className = 'profile-msg'; msg.innerText = '';
if (!amount || amount < window.pmMin('redot', 0)) { msg.className = 'profile-msg err'; msg.innerText = 'الحد الأدنى ' + window.pmMin('redot', 0) + ' دولار'; return; }
if (!tx || tx.length < 5) { msg.className = 'profile-msg err'; msg.innerText = 'معرف العملية غير صحيح'; return; }
if (!screenshot) { msg.className = 'profile-msg err'; msg.innerText = '⚠️ من فضلك ارفق لقطة شاشة للتحويل'; return; }
msg.innerText = '⏳ جاري ضغط الصورة...';
const compressed = await compressImage(screenshot, 1200, 0.75);
await submitDepositRequest({
method: 'redot',
amount: amount,
currency: 'USD',
transactionId: tx,
screenshotDataURL: compressed,
tgTitle: '💳 طلب إيداع ريدوت باي',
tgExtra: '🔢 معرف العملية: ' + tx
});
});

// ============================================================
// Transactions Log — بطاقة واحدة بدون "تليجرام"
// ============================================================
async function loadUserTransactions() {
if (!currentProfile) return;
const container = document.getElementById('txLogContainer');
if (!container) return;
container.innerHTML = '<div style="text-align:center;padding:2rem;color:#848E9C;"><i class="fas fa-spinner fa-spin"></i></div>';
try {
const pk = await window.__smPack({ uid: currentProfile.id, tx: 1 });
const { data, error } = pk && pk.tx ? { data: pk.tx, error: null } : await sb.from('transactions').select('*')
.eq('user_id', currentProfile.id)
.in('type', ['deposit', 'admin_credit', 'admin_debit'])
.order('created_at', { ascending: false })
.limit(50);
if (error) throw error;
if (!data || data.length === 0) {
container.innerHTML = '<div style="text-align:center;padding:2rem;color:#848E9C;"><i class="fas fa-inbox" style="font-size:2rem;display:block;margin-bottom:10px;opacity:0.5;"></i>لا توجد معاملات إيداع بعد</div>';
return;
}
container.innerHTML = '';
data.forEach(t => {
const typeMap = {
deposit: ['إيداع', 'dep', 'fa-arrow-down'],
admin_credit: ['إضافة رصيد', 'add', 'fa-plus'],
admin_debit: ['خصم رصيد', 'wd', 'fa-minus']
};
const tp = typeMap[t.type] || [t.type, 'add', 'fa-circle'];

let methodLabel = METHOD_AR[t.method] || t.method || '';
if (t.type === 'admin_credit' && t.method === 'order_refund') methodLabel = 'استرجاع طلب';
if (t.type === 'admin_credit' || t.type === 'admin_debit') methodLabel = 'الإدارة';

let title = tp[0];
if (methodLabel && methodLabel !== 'الإدارة') title += ' — ' + methodLabel;
if (t.type === 'admin_credit' && t.method === 'order_refund') title = 'استرجاع رصيد — إلغاء طلب';

let cleanDesc = (t.description || '').replace(/تليجرام|Telegram|بواسطة الأدمن|بواسطة الإدارة|\(تليجرام\)/g, '').trim();
if (cleanDesc.startsWith('—')) cleanDesc = cleanDesc.slice(1).trim();
if (cleanDesc === '—' || cleanDesc === '-') cleanDesc = '';
if (cleanDesc && cleanDesc.match(/^(إيداع|محافظ كاش|باينانس باي|USDT|إنستا باي|ريدوت باي)$/)) cleanDesc = '';

const cur = t.currency === 'USD' ? '$' : 'جنيه';
const sign = (t.type === 'deposit' || t.type === 'admin_credit') ? '+' : '-';
const amountClass = sign === '+' ? 'pos' : 'neg';
const dateStr = t.created_at ? new Date(t.created_at).toLocaleString('ar-EG', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '-';
const stMap = { pending: 'pending', approved: 'approved', completed: 'completed', rejected: 'rejected', cancelled: 'cancelled' };
const st = stMap[t.status] || 'completed';
const stLabelMap = { pending: 'قيد المراجعة', approved: 'مؤكد', completed: 'مكتمل', rejected: 'مرفوض', cancelled: 'ملغي' };

const item = document.createElement('div');
item.className = 'tx-item';
item.innerHTML =
'<div class="tx-icon-wrap ' + tp[1] + '"><i class="fas ' + tp[2] + '"></i></div>' +
'<div class="tx-info">' +
'<div class="tx-title">' + title + (cleanDesc ? ' — ' + cleanDesc : '') + '</div>' +
'<div class="tx-sub">' + dateStr + '</div>' +
'</div>' +
'<span class="tx-badge ' + st + '">' + (stLabelMap[st] || st) + '</span>' +
'<span class="tx-amount ' + amountClass + '">' + sign + (t.type === 'deposit' ? window.__mon(t.amount, t.currency, true) : window.__monH(t.amount, t.currency)) + '</span>';
container.appendChild(item);
});
} catch(e) {
container.innerHTML = '<div style="text-align:center;padding:2rem;color:#e83e5c;">خطأ: ' + e.message + '</div>';
}
}
window.loadUserTransactions = loadUserTransactions;

function showInsufficientModal(current, needed) {
const diff = Math.max(0, needed - current);
const curLabel = currentCurrency === 'USD' ? '$' : 'جنيه';
document.getElementById('insufficientCurrent').innerText = (curLabel === '$' ? '$' + current.toFixed(2) : current.toFixed(2) + ' ' + curLabel);
document.getElementById('insufficientNeeded').innerText = (curLabel === '$' ? '$' + needed.toFixed(2) : needed.toFixed(2) + ' ' + curLabel);
document.getElementById('insufficientDiff').innerText = (curLabel === '$' ? '$' + diff.toFixed(2) : diff.toFixed(2) + ' ' + curLabel);
document.getElementById('insufficientModalBg').classList.add('show');
}
document.getElementById('insufficientCancelBtn').addEventListener('click', () => {
document.getElementById('insufficientModalBg').classList.remove('show');
});
document.getElementById('insufficientModalBg').addEventListener('click', (e) => {
if (e.target === document.getElementById('insufficientModalBg')) document.getElementById('insufficientModalBg').classList.remove('show');
});
document.getElementById('insufficientDepositBtn').addEventListener('click', () => {
document.getElementById('insufficientModalBg').classList.remove('show');
window.__navigateTo('payment', document.getElementById('paymentPage'), true);
});

// ============================================================
// BUY BUTTON
// ============================================================
document.addEventListener('click', async function(e) {
const buyBtn = e.target.closest && e.target.closest('.buy-btn');
if (!buyBtn) return;
if (buyBtn.dataset.newflow === '1') return;
e.stopImmediatePropagation();
e.preventDefault();
if (buyBtn.dataset.processing === '1') return;
if (!currentProfile) {
const card = buyBtn.closest('.service-card');
if (card) { pendingBuyAfterAuth = function() { buyBtn.click(); }; }
showAuthModal();
return;
}
if (currentProfile.is_banned) { userToast('🚫 هذا الحساب محظور', 'err'); return; }
if (siteSettings.maintenance === true) { userToast('🛠️ ' + (siteSettings.maintenance_message || 'الموقع في وضع الصيانة — الطلبات متوقفة مؤقتاً'), 'warn'); return; }
const card = buyBtn.closest('.service-card');
if (!card) return;
if (card.hasAttribute('data-free')) { window.__placeFreeOrder(card, buyBtn); return; } // 🎁 نقاط مش فلوس
const serviceNumber = card.getAttribute('data-service-number') || '?';
const serviceName = card.querySelector('.service-name') ? card.querySelector('.service-name').innerText : 'غير معروف';
const quantityInput = card.querySelector('.quantity-input');
const urlInput = card.querySelector('.url-input');
const link = urlInput ? window.smCleanLink(urlInput.value) : '';
if (urlInput && link && urlInput.value !== link) urlInput.value = link;
const quantity = quantityInput ? parseInt(quantityInput.value.trim()) : NaN;
const minLimit = parseInt(card.getAttribute('data-min-limit')) || 1000;
const maxLimit = parseInt(card.getAttribute('data-max-limit')) || 0;
const pricePerBase = parseFloat(card.getAttribute('data-price-per-thousand'));
const priceBase = parseInt(card.getAttribute('data-price-base')) || 1000;
const unit = card.getAttribute('data-unit') || '';
if (!link) { userToast('⚠️ الرابط مطلوب!', 'warn'); return; }
if (isNaN(quantity) || quantity < minLimit) { userToast('⚠️ الحد الأدنى ' + minLimit, 'warn'); return; }
if (maxLimit > 0 && quantity > maxLimit) { userToast('⚠️ الحد الأقصى ' + maxLimit, 'warn'); return; }
if (isNaN(pricePerBase)) { userToast('خطأ في السعر', 'err'); return; }
const totalInEGP = (quantity / priceBase) * pricePerBase;
let totalToPay, currencyName, currencySymbol;
if (currentCurrency === 'EGP') {
totalToPay = totalInEGP; currencyName = 'جنيه مصري'; currencySymbol = 'EGP';
} else {
totalToPay = totalInEGP / exchangeRate; currencyName = 'دولار أمريكي'; currencySymbol = 'USD';
}
totalToPay = round2(totalToPay);

const balEGP = parseFloat(currentProfile.balance_egp || 0);
const balUSD = parseFloat(currentProfile.balance_usd || 0);
let totalAvailable = currentCurrency === 'EGP'
? (balEGP + balUSD * exchangeRate)
: (balUSD + balEGP / exchangeRate);
totalAvailable = round2(totalAvailable);
if (totalAvailable < totalToPay) {
showInsufficientModal(totalAvailable, totalToPay);
return;
}
if (!await smConfirm('هل تريد تأكيد الطلب؟\n\n' + serviceName + '\nالكمية: ' + quantity + ' ' + unit + '\nالإجمالي: ' + (currencySymbol === 'USD' ? '$' + formatNumberNoCommas(Math.max(totalInEGP / exchangeRate, 0.01), true) : formatNumberNoCommas(totalToPay, false) + ' ' + currencyName) + '\n\nسيتم خصم المبلغ من رصيدك.')) return;
buyBtn.dataset.processing = '1';
buyBtn.disabled = true;
const oldHTML = buyBtn.innerHTML;
buyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري المعالجة...';

// ===== الطلب على السيرفر (خصم الرصيد + الإرسال التلقائي للمزود) =====
const dbId = card.getAttribute('data-db-id');
const isApiSvc = card.getAttribute('data-api') === '1';
if (dbId) {
const commentsEl = card.querySelector('.comments-input');
const cUserEl = card.querySelector('.comment-user-input');
if (cUserEl && !/^@?[A-Za-z0-9._]{2,60}$/.test(cUserEl.value.trim())) {
buyBtn.innerHTML = oldHTML; buyBtn.disabled = false; buyBtn.dataset.processing = '0';
userToast('⚠️ اكتب اسم المستخدم (اليوزر) بتاع صاحب التعليق اللي عايز تزوّدله اللايكات', 'err');
cUserEl.focus(); return;
}
let serverRes = null, fnMissing = false;
try {
const { data, error } = await sb.functions.invoke('smm-api', { body: {
action: 'order', service_id: dbId, service_number: serviceNumber, link: link, quantity: quantity,
comments: commentsEl ? commentsEl.value : undefined,
comment_username: cUserEl ? cUserEl.value.trim().replace(/^@+/, '') : undefined
} });
if (error) {
// رسالة الخطأ الحقيقية من السيرفر
try { serverRes = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) {}
// الدالة مش منشورة (404 من Supabase) أو رد مش من دالتنا
if (!serverRes || serverRes.ok === undefined) fnMissing = true;
} else serverRes = data;
} catch (er) { fnMissing = true; }
if (!fnMissing || isApiSvc) {
buyBtn.innerHTML = oldHTML; buyBtn.disabled = false; buyBtn.dataset.processing = '0';
if (serverRes && serverRes.ok) {
try { window.smSound && window.smSound.purchase(); } catch (e) {}
userToast(isApiSvc ? '🚀 تم إرسال طلبك للتنفيذ تلقائياً — رقم الطلب #' + serverRes.order_id : '✅ تم إرسال طلبك بنجاح! رقم الطلب #' + serverRes.order_id, 'ok');
const q = card.querySelector('.quantity-input'); if (q) { q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }
if (commentsEl) commentsEl.value = '';
await refreshUserUI();
} else if (serverRes && serverRes.error === 'insufficient') {
const f = currentCurrency === 'USD' ? (1 / (serverRes.fx || exchangeRate)) : 1;
showInsufficientModal((serverRes.available || 0) * f, (serverRes.needed || 0) * f);
} else if (serverRes && serverRes.error === 'active_order') {
// ⏳ فيه طلب شغال على نفس الرابط — نافذة منظمة (رقم الطلب + الخدمة + حالته) وزرار يفتح الطلب نفسه (من غير أي خصم)
try { window.smSound && window.smSound.error && window.smSound.error(); } catch (e) {}
await window.__showActiveOrderNotice(serverRes);
} else {
userToast('❌ ' + ((serverRes && serverRes.message) || 'تعذر إرسال الطلب، حاول مرة أخرى'), 'err');
}
return;
}
}
// 🔐 الطلبات بتتعمل من السيرفر بس (هو اللي بيخصم الرصيد) — مفيش أي خصم من المتصفح
buyBtn.innerHTML = oldHTML; buyBtn.disabled = false; buyBtn.dataset.processing = '0';
userToast('❌ الخدمة دي غير متاحة للطلب حالياً — تواصل مع الدعم الفني', 'err');
}, true);

setTimeout(() => {
const dLink = document.getElementById('depositMenuLink');
const dBtn = document.getElementById('depositMethodBtn');
if (dLink) dLink.addEventListener('click', (e) => {
e.preventDefault();
document.getElementById('dropdownMenu').classList.remove('show-dropdown');
window.__navigateTo('payment', document.getElementById('paymentPage'), true);
});
if (dBtn) dBtn.addEventListener('click', () => {
window.__navigateTo('payment', document.getElementById('paymentPage'), true);
});
// 💳 زرار "اشحن رصيدك" في صفحة الخدمات → صفحة طرق الدفع
const sBtn = document.getElementById('svcAddFundsBtn');
if (sBtn) sBtn.addEventListener('click', (e) => {
e.preventDefault();
window.__navigateTo('payment', document.getElementById('paymentPage'), true);
});
}, 500);

async function initUserSystem() {
// الصفحة اللي كان فيها العميل بتظهر فوراً (من غير ما الشاشة تسمرّ لحد ما الحساب يحمّل)
try { window.__restoreRoute('early'); } catch (e) {}
if (window.__smShowCachedUser) window.__smShowCachedUser();
await refreshUserUI();
const origOpenPanel = window.openAdminPanel;
if (typeof origOpenPanel === 'function') {
window.openAdminPanel = function(user, tab) {
origOpenPanel(user, tab);
// فتح على تبويب معيّن → التبويب بيحمّل بياناته لوحده (من غير تحميل المستخدمين تاني)
if (!tab) setTimeout(() => { if (window.loadAdminUsers) window.loadAdminUsers(); }, 300);
};
}
window.__userSystemReady = true;
window.__restoreRoute();
}
// 🔄 بعد التحديث: نرجّع العميل لنفس الصفحة اللي كان فيها بالظبط
window.__routeRestored = false;
// mode: 'early' = أول ما الصفحة تفتح (قبل ما الحساب يحمّل) | true = احتياطي بعد 4 ثواني | فاضي = بعد ما الحساب حمّل
window.__restoreRoute = function (mode) {
if (window.__routeRestored) return;
const fallback = mode === true;
const h = window.__initialHash || '';
const nav = (r, id) => window.__navigateTo(r, document.getElementById(id), false);
const isDeposit = /^deposit-(vodafone|binance|usdt|instapay|redot|vfauto|ipauto|kashier|cryptomus|okx|crypto|bnchain|visa|arab)$/.test(h);
const USER_PAGES = { 'admin-panel': null, affiliate: 'affiliatePage', support: 'supportPage', profile: 'profilePage', orders: 'myOrdersPage' };
const needsUser = isDeposit || Object.prototype.hasOwnProperty.call(USER_PAGES, h);
const hasToken = !window.__authGaveUp && !!(window.__smHasToken && window.__smHasToken());
// كان واقف على الرئيسية في نفس التاب وعمل ريفريش → يفضل عليها
let stayHome = false; try { stayHome = !h && sessionStorage.getItem('smcole_route') === 'home'; } catch (e) {}
// جاي من صفحة تانية في الموقع (المدونة / من نحن / صفحة خدمة) وضغط اللوجو أو «الرئيسية» → الصفحة الأولى
try { if (!h && !window.__LP && document.referrer) { const rf = new URL(document.referrer); if (rf.origin === location.origin && rf.pathname !== '/') stayHome = true; } } catch (e) {}
// ⚡ الصفحات العامة بتفتح فوراً — من غير ما الشاشة تفضل فاضية لحد ما الحساب يحمّل
if (mode === 'early') {
// لوحة الأدمن: بتظهر على طول (لو آخر دخول على الجهاز ده كان أدمن) — والتبويب والبيانات بيكملوا أول ما الحساب يجهز
if (h === 'admin-panel' && hasToken) {
let wasAdmin = false; try { wasAdmin = localStorage.getItem('smcole_last_admin') === '1'; } catch (e) {}
if (wasAdmin) {
const mc = document.getElementById('mainContent'); if (mc) mc.style.display = 'none';
document.querySelectorAll('.overlay-page').forEach(p => { p.style.display = 'none'; });
const ap = document.getElementById('adminPanelPage'); if (ap) ap.classList.add('active');
let tab = 'users'; try { tab = sessionStorage.getItem('smcole_admin_tab') || 'users'; } catch (e) {}
document.querySelectorAll('.admin-main-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-admin-tab') === tab));
const secId = 'adminSection' + tab.charAt(0).toUpperCase() + tab.slice(1);
document.querySelectorAll('.admin-section').forEach(s => s.classList.toggle('active', s.id === secId));
document.body.classList.remove('route-restoring');
}
return;
}
if (needsUser) {
// صفحة محتاجة الحساب: نعرض مكانها على طول، وبياناتها بتتحمّل أول ما الحساب يجهز
const pid = isDeposit ? 'depositPage' : USER_PAGES[h];
if (hasToken && pid) {
window.__setPageVisibility(document.getElementById(pid));
document.body.setAttribute('data-route', h);
if (isDeposit && window.__showDepositView) window.__showDepositView(h.replace('deposit-', ''));
document.body.classList.remove('route-restoring');
}
return;
}
window.__routeRestored = true;
try {
if (!h) { if (hasToken && !stayHome) nav('services', 'servicesPage'); } // فتح الموقع وهو مسجل → الخدمات (إلا لو كان واقف على الرئيسية وعمل ريفريش)
else if (h === 'services') nav('services', 'servicesPage');
else if (h === 'terms') nav('terms', 'termsPage');
else if (h === 'payment') nav('payment', 'paymentPage');
else if (h === 'favorites') nav('favorites', 'favoritesPage');
else if (h === 'motion') nav('motion', 'motionPage');
else if (h === 'reviews') nav('reviews', 'reviewsPage');
} catch (e) { console.warn('restore route:', e); }
document.body.classList.remove('route-restoring');
return;
}
// الاحتياطي: لو الجلسة لسه محفوظة والحساب بيحمّل، منرجعش العميل للرئيسية
if (fallback && needsUser && hasToken && !currentProfile) return;
// الحساب لسه بيحمّل (التجديد اتأخر) → نستنى، وأول ما يحمّل الصفحة بتكمل لوحدها
if (!fallback && needsUser && hasToken && !currentProfile && !window.isAdminUser) return;
window.__routeRestored = true;
try {
// لوحة الأدمن: بترجع لنفس التبويب اللي كان مفتوح (الطلبات / المستخدمين / الإيداعات...)
let adminTab = 'users'; try { adminTab = sessionStorage.getItem('smcole_admin_tab') || 'users'; } catch (e) {}
const ok = window.__loggedIn();
if (h === 'admin-panel' && window.isAdminUser) { const ap = document.getElementById('adminPanelPage'); if (ap) ap.classList.remove('active'); adminGoTab(adminTab); }
else if (!h) { if (currentUser && !fallback && !stayHome) nav('services', 'servicesPage'); } // فتح الموقع من جديد وهو مسجل → الخدمات
else if (h === 'home') { /* يفضل على الرئيسية */ }
else if (h === 'services') nav('services', 'servicesPage');
else if (h === 'terms') nav('terms', 'termsPage');
else if (h === 'affiliate' && ok) nav('affiliate', 'affiliatePage');
else if (h === 'payment') nav('payment', 'paymentPage');
else if (h === 'favorites') nav('favorites', 'favoritesPage');
else if (h === 'support' && ok) nav('support', 'supportPage');
else if (h === 'motion') nav('motion', 'motionPage');
else if (h === 'reviews') nav('reviews', 'reviewsPage');
else if (h === 'profile' && ok) openProfilePage();
else if (h === 'orders' && ok) openMyOrdersPage();
else if (isDeposit && ok) nav(h, 'depositPage');
else if (window.routeToPage) window.routeToPage('home');
} catch (e) { console.warn('restore route:', e); }
document.body.classList.remove('route-restoring');
};

// ===================== 🤝 التسويق بالعمولة =====================
// ربط الحساب الجديد بصاحب رابط الإحالة (مرة واحدة)
// الحسابات اللي دخلت من المتصفح ده (أرقام بس) — عشان الدعوة من نفس الجهاز متتحسبش نقاط
function seenAccounts() { try { const a = JSON.parse(localStorage.getItem('smcole_accts') || '[]'); return Array.isArray(a) ? a.map(Number).filter(n => Number.isSafeInteger(n) && n > 0) : []; } catch (e) { return []; } }
function rememberAccount(id) { try { const n = Number(id), a = seenAccounts(); if (n > 0 && !a.includes(n)) localStorage.setItem('smcole_accts', JSON.stringify(a.concat(n).slice(-30))); } catch (e) {} }
async function applyPendingReferral() {
if (!currentProfile) return;
let r = null; try { r = JSON.parse(localStorage.getItem('smcole_ref') || 'null'); } catch (e) {}
if (!r || !r.code) return;
if (Date.now() - (r.at || 0) > 30 * 24 * 3600 * 1000 || String(r.code).toLowerCase() === String(currentProfile.username || '').toLowerCase()) { try { localStorage.removeItem('smcole_ref'); } catch (e) {} return; }
try {
const { data, error } = await sb.rpc('smcole_set_referrer', { p_code: r.code, p_seen: seenAccounts() });
if (error && /function|schema cache/i.test(error.message)) return; // ملف update_v12 لسه متشغلش → نحاول المرة الجاية
try { localStorage.removeItem('smcole_ref'); } catch (e) {}
if (data && data.ok) userToast('🤝 حسابك اتربط برابط الإحالة بتاع ' + data.referrer, 'ok');
} catch (e) {}
}
window.__applyPendingReferral = applyPendingReferral;
const affLink = () => location.origin.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/, 'https://smcole.com') + '/?ref=' + encodeURIComponent((currentProfile && currentProfile.username) || '');
const affMoney = (n) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let affStats = null;
window.__onAffiliateOpen = async function () {
// الصفحة للمسجلين بس — لو بيانات الحساب لسه بتتحمّل، بتتحدث لوحدها أول ما تجهز
if (!currentProfile) { document.getElementById('affLinkInput').value = 'جاري تجهيز رابطك...'; return; }
document.getElementById('affLinkInput').value = affLink();
try {
const { data, error } = await sb.rpc('smcole_affiliate_stats');
if (error) throw error;
affStats = data || {};
document.getElementById('affRefs').textContent = affStats.referrals || 0;
document.getElementById('affActive').textContent = affStats.active || 0;
document.getElementById('affTotal').textContent = affMoney(affStats.total);
document.getElementById('affBalance').textContent = affMoney(affStats.balance);
const min = Number(affStats.min_egp) || 250, bal = Number(affStats.balance) || 0;
const pct = Math.min(100, Math.round(bal / min * 100));
const ready = bal >= min;
document.getElementById('affRing').style.setProperty('--p', pct);
document.getElementById('affPct').textContent = pct + '%';
document.getElementById('affMinText').innerHTML = ready
? '✅ تقدر تسحب أرباحك دلوقتي'
: 'الحد الأدنى للسحب <b>5$</b> = <b>' + affMoney(min) + ' ج</b> · فاضلك <b>' + affMoney(min - bal) + ' ج</b>';
document.getElementById('affLock').style.display = ready ? 'none' : '';
document.getElementById('affLockText').textContent = 'السحب بيتفتح أول ما أرباحك توصل ' + affMoney(min) + ' جنيه (5 دولار)';
document.querySelector('.aff-wallet').classList.toggle('ready', ready);
['affToBalanceBtn', 'affCashBtn'].forEach(id => { document.getElementById(id).disabled = !ready; });
} catch (e) {
document.getElementById('affMinText').textContent = '⚠️ نظام العمولة لسه بيتجهز — جرّب بعد شوية';
['affToBalanceBtn', 'affCashBtn'].forEach(id => { document.getElementById(id).disabled = true; });
}
try {
const { data } = await sb.from('affiliate_earnings').select('referred_label,deposit_amount,currency,commission_egp,created_at').order('created_at', { ascending: false }).limit(30);
const h = document.getElementById('affHistory');
if (data && data.length) h.innerHTML = data.map(r => '<div class="aff-row"><span class="ar-ico"><i class="fas fa-coins"></i></span><span class="ar-txt"><b>+' + affMoney(r.commission_egp) + ' جنيه</b><small>' + escHtml(r.referred_label || 'عميل') + ' شحن ' + affMoney(r.deposit_amount) + ' ' + (r.currency === 'USD' ? 'دولار' : 'جنيه') + '</small></span><em>' + timeAgo(r.created_at) + '</em></div>').join('');
} catch (e) {}
};
document.getElementById('affCopyBtn').addEventListener('click', async () => {
const v = document.getElementById('affLinkInput').value;
if (!/^https?:\/\//.test(v)) return;
try { await navigator.clipboard.writeText(v); } catch (e) { const i = document.getElementById('affLinkInput'); i.select(); try { document.execCommand('copy'); } catch (x) {} }
const b = document.getElementById('affCopyBtn');
b.classList.add('done'); b.innerHTML = '<i class="fas fa-check"></i><span>اتنسخ</span>';
setTimeout(() => { b.classList.remove('done'); b.innerHTML = '<i class="far fa-copy"></i><span>نسخ الرابط</span>'; }, 1600);
userToast('📋 تم نسخ رابط الإحالة', 'ok');
});
document.querySelector('.alc-share').addEventListener('click', async (e) => {
const b = e.target.closest('[data-share]'); if (!b) return;
const link = affLink();
const text = '🚀 أرخص موقع تزويد متابعين ولايكات ومشاهدات لكل المنصات — سجّل من هنا:';
const map = { whatsapp: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + link), telegram: 'https://t.me/share/url?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(text), facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link) };
if (b.dataset.share === 'native') {
if (navigator.share) { try { await navigator.share({ title: 'SMCOLE', text, url: link }); } catch (er) {} }
else { try { await navigator.clipboard.writeText(link); } catch (er) {} userToast('📋 تم نسخ رابط الإحالة', 'ok'); }
return;
}
window.open(map[b.dataset.share], '_blank', 'noopener');
});
// ===================== 🎁 الخدمات المجانية + نقاط الدعوات =====================
(function freeServices() {
const $ = (id) => document.getElementById(id);
const bg = $('freeModalBg');
let st = null, stUser = null, folder = null;
const uidNow = () => (currentProfile ? String(currentProfile.id) : '');
const HOST = { facebook: /(^|\.)(facebook\.com|fb\.watch|fb\.com|fb\.me)$/, instagram: /(^|\.)(instagram\.com|instagr\.am)$/, tiktok: /(^|\.)tiktok\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, telegram: /(^|\.)(t\.me|telegram\.me|telegram\.dog)$/, twitter: /(^|\.)(twitter\.com|x\.com|t\.co)$/ };
const NAME = { facebook: 'فيسبوك', instagram: 'إنستجرام', tiktok: 'تيك توك', youtube: 'يوتيوب', telegram: 'تليجرام', twitter: 'تويتر' };
async function load() {
const u = uidNow();
const { data, error } = await sb.rpc('smcole_free_state');
if (error || !data || !data.ok) throw error || new Error('free');
st = data; stUser = u;
return data;
}
const points = () => (st && stUser === uidNow() && st.points != null ? Number(st.points) : null);
function paintBar() {
const bar = folder && folder.querySelector('.free-bar'); if (!bar) return;
const p = points();
bar.innerHTML = p === null
? '<p><b>أول طلب علينا 🎁</b> وكل صاحب تدعيه = 5 طلبات.</p><button type="button" data-a="login"><i class="fas fa-user-plus"></i> سجّل دلوقتي</button>'
: '<span class="free-pts"><b>' + p + '</b><small>نقاطك</small></span><p>' + (p > 0 ? 'الطلب بنقطة، وكل صاحب جديد = <b>5 نقاط</b>' : '<b>نقاطك خلصت</b>، كل صاحب جديد = <b>5 نقاط</b>') + '</p><button type="button" data-a="invite"><i class="fas fa-user-plus"></i> ادعي أصحابك</button>';
bar.querySelector('button').addEventListener('click', (e) => { if (e.currentTarget.dataset.a === 'login') showAuthModal(); else showModal(); });
}
window.__openFreeFolder = async function (f, alive) {
folder = f;
const body = f.querySelector('.cat-body');
body.innerHTML = '<div class="free-load"><i class="fas fa-spinner fa-spin"></i> جاري تحميل الخدمات المجانية...</div>';
try { await load(); } catch (e) {
if (!alive()) return;
body.innerHTML = '<div class="free-load">تعذر تحميل الخدمات المجانية<br><button type="button">حاول تاني</button></div>';
body.querySelector('button').addEventListener('click', () => window.__openFreeFolder(f, alive));
return;
}
if (!alive()) return;
const qty = Number(st.qty) || 1000;
const spd = window.__svcSpeedMap || {};
const items = (st.services || []).map(s => { const q = Number(s.qty) > 0 ? Number(s.qty) : qty, sm = spd[String(s.service_id)];
const eta = s.eta ? String(s.eta) : (sm !== undefined && sm !== null && window.__fmtSvcSpeed ? 'في ' + window.__fmtSvcSpeed(sm) : '');
return {
freeId: s.id, dbId: s.service_id, number: 'free-' + s.id, platform: s.platform, __platform: s.platform, name: s.name, eta: s.eta ? String(s.eta) : '',
unit: s.unit || 'مشاهدة', pricePerThousand: 0, priceBase: 1000, minLimit: q, maxLimit: q, stepValue: 1,
icon: ORDER_PLAT_ICON[s.platform] || s.icon || 'fas fa-gift', category: '', guarantee: 'بدون ضمان',
description: '🎁 السعر: مجاناً\n🎟️ التكلفة: نقطة واحدة لكل طلب\n📦 الكمية: ' + q + ' ' + (s.unit || 'مشاهدة') + ' ثابتة' + (eta ? '\n⏱️ وقت التنفيذ: ' + eta : '') + '\n🛡️ الضمان: بدون ضمان\n━━━\n• اتأكد إن الرابط صح وعام (مش خاص)\n• النقطة بتتحسب أول ما تأكد الطلب، حتى لو الطلب متنفذش\n• ما تعملش أكتر من طلب لنفس الرابط في نفس الوقت'
}; });
body.innerHTML = '<div class="free-bar"></div>';
paintBar();
if (!items.length) { body.insertAdjacentHTML('beforeend', '<div class="free-load">مفيش خدمات مجانية متاحة دلوقتي</div>'); return; }
const sec = window.__buildCardsSection(items, 'other', '');
body.appendChild(sec);
if (window.__cfMake) window.__cfMake(sec);
};
function showModal() {
if (!currentProfile) { showAuthModal(); return; }
const p = points() || 0;
$('freeCount').textContent = p;
$('freeTitle').textContent = p > 0 ? 'زوّد نقاطك المجانية' : 'نقاطك خلصت';
$('freeSub').textContent = p > 0 ? 'ابعت رابطك لأصحابك، وكل صاحب يسجّل ويطلب يزوّدك 5 نقاط.' : 'ادعي أصحابك للتسجيل من رابطك وكمّل طلباتك مجاناً.';
$('freeLink').value = affLink();
bg.classList.add('show');
}
const hide = () => bg.classList.remove('show');
$('freeClose').addEventListener('click', hide);
bg.addEventListener('click', (e) => { if (e.target === bg) hide(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
async function copyLink() {
try { await navigator.clipboard.writeText(affLink()); } catch (e) { const i = $('freeLink'); i.select(); try { document.execCommand('copy'); } catch (x) {} }
}
$('freeCopy').addEventListener('click', async () => {
await copyLink();
const b = $('freeCopy');
b.classList.add('done'); b.innerHTML = '<i class="fas fa-check"></i><span>اتنسخ</span>';
setTimeout(() => { b.classList.remove('done'); b.innerHTML = '<i class="far fa-copy"></i><span>نسخ الرابط</span>'; }, 1600);
userToast('📋 تم نسخ رابط الدعوة', 'ok');
});
$('freeShare').addEventListener('click', (e) => {
const b = e.target.closest('[data-fs]'); if (!b) return;
const link = affLink(), text = '🎁 سجّل في SMCOLE من هنا وخد أول طلب مجاني لأي منصة:';
const k = b.dataset.fs, L = encodeURIComponent(link), T = encodeURIComponent(text);
if (k === 'messenger') {
// ماسنجر: على الموبايل بيفتح التطبيق بالرابط — وعلى الكمبيوتر بيفتح الرسائل والرابط منسوخ جاهز
copyLink();
userToast('📋 الرابط اتنسخ — الصقه لصاحبك في ماسنجر', 'ok');
if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) location.href = 'fb-messenger://share/?link=' + L;
else window.open('https://www.facebook.com/messages/', '_blank', 'noopener');
return;
}
window.open(k === 'whatsapp' ? 'https://wa.me/?text=' + T + '%20' + L : k === 'telegram' ? 'https://t.me/share/url?url=' + L + '&text=' + T : 'https://www.facebook.com/sharer/sharer.php?u=' + L, '_blank', 'noopener');
});
$('freeAffBtn').addEventListener('click', () => { hide(); window.__navigateTo('affiliate', document.getElementById('affiliatePage'), true); });
window.__placeFreeOrder = async function (card, btn) {
if (btn.dataset.processing === '1') return;
const plat = card.getAttribute('data-platform');
const inp = card.querySelector('.url-input');
const link = inp ? window.smCleanLink(inp.value) : '';
if (inp && link && inp.value !== link) inp.value = link;
if (points() === 0) { showModal(); return; }
if (!link) { userToast('⚠️ الرابط مطلوب!', 'warn'); return; }
let host = ''; try { host = new URL(/^https?:\/\//i.test(link) ? link : 'https://' + link).hostname.toLowerCase(); } catch (e) {}
if (HOST[plat] && !HOST[plat].test(host)) { userToast('⚠️ حط رابط ' + NAME[plat] + ' صح عشان النقطة متضيعش', 'warn'); return; }
const name = card.querySelector('.service-name').innerText;
btn.dataset.processing = '1';
const old = btn.innerHTML;
const end = () => { btn.innerHTML = old; btn.disabled = false; btn.dataset.processing = '0'; };
try {
// العميل لسه مسجّل دخول والقسم مفتوح من قبلها → نجيب نقاطه الأول
if (points() === null) { try { await load(); paintBar(); } catch (e) {} if (points() === 0) { end(); showModal(); return; } }
const qty = card.getAttribute('data-min-limit') + ' ' + (card.getAttribute('data-unit') || '');
if (!await smConfirm('تأكيد الطلب المجاني؟\n\n' + name + '\nالكمية: ' + qty + '\nالتكلفة: نقطة واحدة' + (points() !== null ? '\nنقاطك: ' + points() : '') + '\n\nراجع الرابط كويس — النقطة بتتحسب أول ما تأكد، حتى لو الطلب متنفذش.', { icon: 'fa-gift', okText: '🎁 اطلب مجاناً' })) { end(); return; }
btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري المعالجة...';
let r = null;
try {
const { data, error } = await sb.functions.invoke('smm-api', { body: { action: 'free_order', free_id: Number(card.getAttribute('data-free')), link: link } });
r = data;
if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { r = null; } }
} catch (e) { r = null; }
end();
if (r && r.points !== undefined && st && stUser === uidNow()) { st.points = r.points; paintBar(); }
if (r && r.ok) {
try { window.smSound && window.smSound.purchase(); } catch (e) {}
if (inp) inp.value = '';
const go = await smConfirm('تم استلام طلبك المجاني\n\nرقم الطلب: #' + r.order_id + '\nالحالة: ' + (r.mode === 'queued' ? '⏳ قيد الانتظار' : '🔄 جاري تنفيذ الطلب') + '\nنقاطك الباقية: ' + r.points + '\n\nهيوصلك إشعار أول ما الطلب يتنفذ.', { icon: 'fa-gift', okText: '📦 متابعة الطلب', cancelText: 'تمام' });
if (go) openMyOrdersPage();
else if (Number(r.points) === 0) showModal();
} else if (r && r.error === 'no_points') showModal();
else if (r && r.error === 'active_order') await window.__showActiveOrderNotice(r);
else {
userToast('❌ ' + ((r && r.message) || 'تعذر إرسال الطلب، حاول مرة أخرى').replace(/^[❌⚠️\s]+/, ''), 'err');
if (!r) { try { await load(); paintBar(); } catch (e) {} }
}
} catch (e) { end(); userToast('❌ تعذر إرسال الطلب، حاول مرة أخرى', 'err'); }
};
// وصلت نقاط جديدة والقسم مفتوح → العداد يتحدث
window.__freePointsArrived = async function () {
if (!folder || !folder.isConnected || !folder.classList.contains('open')) { st = null; return; }
try { await load(); paintBar(); if (bg.classList.contains('show')) showModal(); } catch (e) {}
};
// فتح القسم من إشعار أو من "اطلب تاني"
window.__goFree = function () {
if (window.__freeOff()) { userToast('الخدمات المجانية متوقفة حالياً، ونقاطك محفوظة', 'warn'); return; }
window.openServicesPage();
let n = 0;
(function tryOpen() {
const f = document.querySelector('.cat-folder[data-key="free"]');
if (f && f.offsetParent !== null) { if (!f.classList.contains('open')) window.openCategory('free'); else f.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
if (n === 0 && window.__svcSearch) { const i = document.getElementById('searchInput'); if (i && i.value) { i.value = ''; window.__svcSearch(''); } else if (window.__svcFocusSec) { if (window.__cfDrop) window.__cfDrop(window.__svcFocusSec); window.__svcFocusSec = null; window.__svcSearch(''); } }
if (n++ < 25) setTimeout(tryOpen, 200);
})();
};
})();
// 💳 تحويل الأرباح لرصيد الحساب (فوري)
async function affToBalance() {
const bal = affStats ? Number(affStats.balance) || 0 : 0;
if (!await smConfirm('تحويل ' + affMoney(bal) + ' جنيه من أرباحك لرصيد حسابك؟\nتقدر تستخدمها في الطلبات على طول.')) return;
const btn = document.getElementById('affToBalanceBtn'); btn.disabled = true;
try {
let { data, error } = await sb.rpc('smcole_affiliate_withdraw_to', { p_method: 'balance', p_pay_method: null, p_account: null });
if (error && /function|schema cache/i.test(error.message)) ({ data, error } = await sb.rpc('smcole_affiliate_withdraw', { p_method: 'balance' }));
if (error) throw error;
if (!data || !data.ok) { userToast(data && data.error === 'min' ? '⚠️ الحد الأدنى للسحب ' + affMoney(data.min_egp) + ' جنيه' : '⚠️ مينفعش السحب دلوقتي', 'warn'); return; }
userToast('✅ اتضاف ' + affMoney(data.amount) + ' جنيه لرصيدك', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
} catch (e) { userToast('❌ ' + (e.message || 'حصل خطأ'), 'warn'); }
finally { window.__onAffiliateOpen(); }
}
// 💸 السحب الكاش: نافذة تختار فيها الطريقة وتكتب رقمك
const cashModal = document.getElementById('affCashModal');
let cashMethod = 'فودافون كاش';
const ACC_HINT = { 'فودافون كاش': ['رقم المحفظة اللي هتستلم عليه', '01xxxxxxxxx'], 'اتصالات / أورنج / وي كاش': ['رقم المحفظة (واكتب الشبكة)', '01xxxxxxxxx — اتصالات'], 'إنستا باي': ['عنوان إنستا باي أو رقم الموبايل', 'name@instapay'], 'باينانس Pay': ['Binance Pay ID أو الإيميل', '123456789'], 'USDT (TRC20)': ['عنوان محفظة USDT (شبكة TRC20)', 'T...'], 'ريدوت باي': ['RedotPay ID', '123456789'] };
cashModal.querySelectorAll('[data-mk]').forEach(el => { if (window.PAY_MARK && window.PAY_MARK[el.dataset.mk]) el.innerHTML = window.PAY_MARK[el.dataset.mk]; });
document.getElementById('affCashMethods').addEventListener('click', (e) => {
const b = e.target.closest('[data-pm]'); if (!b) return;
cashMethod = b.dataset.pm;
document.querySelectorAll('#affCashMethods [data-pm]').forEach(x => x.classList.toggle('on', x === b));
const h = ACC_HINT[cashMethod] || ['الرقم / الحساب', ''];
document.getElementById('affCashAccLbl').textContent = h[0];
document.getElementById('affCashAccount').placeholder = h[1];
});
function openCashModal() {
const bal = affStats ? Number(affStats.balance) || 0 : 0;
document.getElementById('affCashAmount').textContent = affMoney(bal);
cashModal.classList.add('show');
setTimeout(() => { try { document.getElementById('affCashAccount').focus(); } catch (e) {} }, 200);
}
document.getElementById('affCashClose').addEventListener('click', () => cashModal.classList.remove('show'));
cashModal.addEventListener('click', (e) => { if (e.target === cashModal) cashModal.classList.remove('show'); });
document.getElementById('affCashSend').addEventListener('click', async () => {
const acc = document.getElementById('affCashAccount').value.trim();
if (acc.length < 4) { userToast('✍️ اكتب الرقم أو الحساب اللي هتستلم عليه', 'warn'); return; }
const btn = document.getElementById('affCashSend'); if (btn.disabled) return; btn.disabled = true;
try {
const { data, error } = await sb.rpc('smcole_affiliate_withdraw_to', { p_method: 'cash', p_pay_method: cashMethod, p_account: acc });
if (error) throw new Error(/function|schema cache/i.test(error.message) ? 'السحب الكاش لسه بيتجهز — جرّب بعد شوية' : error.message);
if (!data || !data.ok) { userToast(data && data.error === 'min' ? '⚠️ الحد الأدنى للسحب ' + affMoney(data.min_egp) + ' جنيه' : '⚠️ مينفعش السحب دلوقتي', 'warn'); return; }
cashModal.classList.remove('show');
userToast('✅ طلب السحب اتسجل — هيتحوّلك ' + affMoney(data.amount) + ' جنيه على ' + cashMethod, 'ok');
// رسالة تلقائية للدعم (بتوصلك على التليجرام بالتفاصيل كاملة)
try {
const body = '💸 طلب سحب أرباح التسويق بالعمولة\nالمبلغ: ' + affMoney(data.amount) + ' جنيه\nالطريقة: ' + cashMethod + '\nالرقم / الحساب: ' + acc;
const { data: row } = await sb.from('support_messages').insert({ user_id: currentProfile.id, sender: 'user', body }).select().single();
if (row) await sb.functions.invoke('support-chat', { body: { message_id: row.id } });
} catch (e) {}
} catch (e) { userToast('❌ ' + (e.message || 'حصل خطأ'), 'warn'); }
finally { btn.disabled = false; window.__onAffiliateOpen(); }
});
document.getElementById('affToBalanceBtn').addEventListener('click', affToBalance);
document.getElementById('affCashBtn').addEventListener('click', openCashModal);
// 🧮 حاسبة الأرباح
function updateAffCalc() {
const f = Number(document.getElementById('acFriends').value) || 0, d = Number(document.getElementById('acDep').value) || 0;
const m = f * d * 0.10;
document.getElementById('acFriendsVal').textContent = f;
document.getElementById('acDepVal').textContent = d.toLocaleString('en-US') + ' ج';
document.getElementById('acResult').textContent = Math.round(m).toLocaleString('en-US') + ' ج';
document.getElementById('acResultSub').textContent = 'يعني في السنة حوالي ' + Math.round(m * 12).toLocaleString('en-US') + ' جنيه — ومدى الحياة 🚀';
}
['acFriends', 'acDep'].forEach(id => document.getElementById(id).addEventListener('input', updateAffCalc));
updateAffCalc();

// ===================== ⚡ إنستاباي تلقائي (بوابة جديدة) =====================
// العميل يكتب اسم المستخدم بتاعه في إنستاباي (أو رقم العملية) + المبلغ → السيرفر بيدوّر على تحويل اتأكد من البنك + تطبيق إنستاباي → يضيف مرة واحدة بس
(function () {
const card = document.getElementById('ipaCard'), form = document.getElementById('ipaPageForm');
if (!card || !form) return;
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
window.__navigateTo('deposit-ipauto', document.getElementById('depositPage'), true);
});
const toLatin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
form.addEventListener('submit', async (e) => {
e.preventDefault();
if (!window.currentProfile && !(await window.__needProfile())) return;
const msg = document.getElementById('ipaPageMsg'), btn = form.querySelector('.deposit-submit-btn');
const key = toLatin(document.getElementById('ipaPageKey').value).trim().toLowerCase().replace(/\s+/g, '');
const amount = toLatin(document.getElementById('ipaPageAmount').value).replace(/[٫,]/g, '.').replace(/\s/g, '');
msg.className = 'profile-msg'; msg.textContent = '';
if (!/^[a-z0-9._\-]{3,60}(@instapay)?$/.test(key)) { msg.className = 'profile-msg err'; msg.textContent = '⚠️ اكتب الرقم المرجعي (12 رقم) أو اسم المستخدم بتاعك في إنستاباي (زي name@instapay)'; return; }
// مفيش حد أدنى — أي مبلغ بالجنيه، بس لازم يكون بالظبط زي التحويل
if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount) || !(Number(amount) > 0)) { msg.className = 'profile-msg err'; msg.textContent = '⚠️ اكتب المبلغ بالظبط (زي 150 أو 150.50)'; return; }
if (btn.disabled) return;
const old = btn.innerHTML;
btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> بنتأكد من التحويل...';
let r = null;
try {
const { data, error } = await getSupabase().functions.invoke('sms-gateway', { body: { action: 'ipn_claim', key: key, amount: amount } });
r = data;
if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { r = null; } }
} catch (er) { r = null; }
btn.disabled = false; btn.innerHTML = old;
const safe = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
if (r && r.ok) {
document.getElementById('ipaPageKey').value = ''; document.getElementById('ipaPageAmount').value = '';
msg.className = 'profile-msg'; msg.innerHTML = '<div class="bn-ok"><i class="fas fa-circle-check"></i><div><b>' + safe(r.message || '✅ تم') + '</b><span>رصيدك اتحدّث — تقدر تطلب على طول</span></div></div>';
try { window.smSound && window.smSound.payment(); } catch (er) {}
userToast(r.message || '✅ تم', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
} else if (r && r.error === 'review') {
msg.className = 'profile-msg'; msg.textContent = r.message || '⏳ التحويل وصل وبيتراجع من الإدارة';
} else {
msg.className = 'profile-msg err'; msg.textContent = (r && r.message) || '❌ حصل خطأ — جرّب تاني';
}
});
})();

// ===================== ⚡ فودافون كاش تلقائي (بوابة جديدة) =====================
// الكارت بيفتح صفحة بنفس شكل محافظ الكاش → العميل يكتب رقمه والمبلغ → السيرفر (sms-gateway) بيدوّر على رسالة VF-Cash مؤكدة مطابقة → يضيف مرة واحدة بس
(function () {
const card = document.getElementById('vfaCard'), form = document.getElementById('vfaPageForm');
if (!card || !form) return;
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
window.__navigateTo('deposit-vfauto', document.getElementById('depositPage'), true);
});
const toLatin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
form.addEventListener('submit', async (e) => {
e.preventDefault();
if (!window.currentProfile && !(await window.__needProfile())) return;
const msg = document.getElementById('vfaPageMsg'), btn = form.querySelector('.deposit-submit-btn');
const phone = toLatin(document.getElementById('vfaPagePhone').value).replace(/\D/g, '');
const amount = toLatin(document.getElementById('vfaPageAmount').value).replace(/[٫,]/g, '.').replace(/\s/g, '');
msg.className = 'profile-msg'; msg.textContent = '';
if (!/^01[0125]\d{8}$/.test(phone)) { msg.className = 'profile-msg err'; msg.textContent = '⚠️ اكتب رقم الموبايل اللي حوّلت منه (11 رقم يبدأ بـ 01)'; return; }
// مفيش حد أدنى — أي مبلغ بالجنيه، بس لازم يكون بالظبط زي التحويل (لحد قرشين بعد العلامة)
if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount) || !(Number(amount) > 0)) { msg.className = 'profile-msg err'; msg.textContent = '⚠️ اكتب المبلغ بالظبط (زي 150 أو 150.50)'; return; }
if (btn.disabled) return;
const old = btn.innerHTML;
btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> بنتأكد من التحويل...';
let r = null;
try {
const { data, error } = await getSupabase().functions.invoke('sms-gateway', { body: { action: 'claim', phone: phone, amount: amount } });
r = data;
if (error) { try { r = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; } catch (er) { r = null; } }
} catch (er) { r = null; }
btn.disabled = false; btn.innerHTML = old;
const safe = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
if (r && r.ok) {
document.getElementById('vfaPagePhone').value = ''; document.getElementById('vfaPageAmount').value = '';
msg.className = 'profile-msg'; msg.innerHTML = '<div class="bn-ok"><i class="fas fa-circle-check"></i><div><b>' + safe(r.message || '✅ تم') + '</b><span>رصيدك اتحدّث — تقدر تطلب على طول</span></div></div>';
try { window.smSound && window.smSound.payment(); } catch (er) {}
userToast(r.message || '✅ تم', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
} else if (r && r.error === 'review') {
msg.className = 'profile-msg'; msg.textContent = r.message || '⏳ التحويل وصل وبيتراجع — اضغط تأكيد تاني بعد شوية';
} else {
msg.className = 'profile-msg err'; msg.textContent = (r && r.message) || '❌ حصل خطأ — جرّب تاني';
}
});
})();

// ===================== 💳 الدفع بالفيزا — كاشير =====================
// الرصيد مبيتضافش من هنا أبداً: السيرفر هو اللي بيسأل كاشير ويتأكد إن الفلوس اتدفعت فعلاً
(function kashierUI() {
// لو كاشير رجّع العميل لموقعنا جوه نموذج الدفع نفسه → نفتح الرجوع في الصفحة الأساسية (نفس الموقع) والتحقق يكمل عادي
if (window.self !== window.top && /[?&]kpay=/.test(location.search)) {
try { if (window.top.location.origin === location.origin) { window.top.location.replace(location.href); return; } } catch (e) {}
}
const card = document.getElementById('kashierCard'), modal = document.getElementById('kpayModal');
if (!card || !modal) return;
document.body.appendChild(modal); // فوق كل الصفحات
const $ = (id) => document.getElementById(id);
let kcfg = { enabled: false, min: 500, max: 1000 };
const invoke = async (body) => {
const r = await sb.functions.invoke('smm-api', { body });
let d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
return d || {};
};
// الكارت بيظهر بس لما الأدمن يفعّل كاشير (المفاتيح موجودة في Supabase)
// ⚡ آخر حالة بتتحفظ على الجهاز → بعد الريفريش الكارت بيظهر على طول من غير ما يختفي ثانية ويرجع
try {
const kc = JSON.parse(localStorage.getItem('smcole_kashier') || 'null');
if (kc && kc.enabled) { kcfg = Object.assign(kcfg, kc); window.__kashierEnabled = true; if (window.applyPaymentMethods) window.applyPaymentMethods(); else card.style.display = ''; }
} catch (e) {}
window.__payStatusAdd(() => setTimeout(() => invoke({ action: 'kashier_status' }).then(d => {
if (d && d.ok !== undefined && !d.enabled) {
// الأدمن قفل كاشير → الكارت يختفي وننسى الحالة القديمة
try { localStorage.removeItem('smcole_kashier'); } catch (e) {}
window.__kashierEnabled = false; if (window.applyPaymentMethods) window.applyPaymentMethods(); else card.style.display = 'none';
}
if (d && d.enabled) {
try { localStorage.setItem('smcole_kashier', JSON.stringify({ enabled: true, min: d.min, max: d.max })); } catch (e) {}
kcfg = d; window.__kashierEnabled = true; if (window.applyPaymentMethods) window.applyPaymentMethods(); else card.style.display = '';
$('kpayAmount').min = d.min; $('kpayAmount').placeholder = 'أقل مبلغ ' + d.min;
$('kpayMinNote').innerHTML = 'أقل مبلغ للشحن بالكارت <b>' + Number(d.min).toLocaleString('en-US') + ' جنيه</b>' + (d.max > 0 ? ' — وأقصى مبلغ في المرة <b>' + Number(d.max).toLocaleString('en-US') + ' جنيه</b>' : '');
$('kpayAmount').max = d.max || '';
$('kpayMinNote').style.display = d.min > 0 ? '' : 'none'; // الحد الأدنى صفر → السطر ميظهرش
// زراير المبالغ السريعة: اللي أقل من الحد الأدنى بتختفي
document.querySelectorAll('#depositKashierView .kpay-chips [data-amt]').forEach(b => { b.style.display = (Number(b.dataset.amt) < d.min || (d.max > 0 && Number(b.dataset.amt) > d.max)) ? 'none' : ''; });
if (!(d.min > 0)) { $('kpayAmount').placeholder = 'اكتب المبلغ'; }
}
}).catch(() => {}), 400));
if (/^(payment|deposit-)/.test(document.body.getAttribute('data-route') || '') && window.__payStatusRun) window.__payStatusRun();
const show = (mode) => { modal.classList.add('show'); $('kpayForm').style.display = mode === 'form' ? '' : 'none'; $('kpayState').style.display = mode === 'form' ? 'none' : ''; };
const hide = () => {
modal.classList.remove('show');
// العميل قفل نموذج الدفع → نشيله، ولو كان دفع فعلاً نتأكد من السيرفر (والمتابعة التلقائية كل 5 دقايق بتغطي أي حالة)
if (embedRef) { const r = embedRef; closeEmbed(); invoke({ action: 'kashier_check', ref: r }).then(d => { if (d && d.state === 'paid') runVerify(r); }).catch(() => {}); }
};
const state = (icon, title, text) => { $('kpayState').innerHTML = '<div class="big">' + icon + '</div><h4>' + title + '</h4><p>' + text + '</p>'; show('state'); };
$('kpayClose').addEventListener('click', hide);
modal.addEventListener('click', (e) => { if (e.target === modal && !embedRef) hide(); }); // أثناء الدفع الضغط برا النموذج ميقفلوش بالغلط

// 💳 نموذج كاشير جوه الموقع (iframe من payments.kashier.io) — بيانات الكارت بتتكتب عند كاشير مباشرة ومش بتعدي على موقعنا
// الرسايل اللي جاية من النموذج مجرد إشارة إننا نسأل السيرفر — الرصيد بيتضاف بس بعد ما السيرفر يتأكد من كاشير بنفسه
let embedRef = '', embedUrl = '';
const kOrigin = (o) => /^https:\/\/([a-z0-9-]+\.)*kashier\.io$/i.test(o);
const closeEmbed = () => { embedRef = ''; $('kpayFrameWrap').innerHTML = ''; modal.querySelector('.kpay-box').classList.remove('wide'); };
const finishEmbed = () => { const r = embedRef; if (!r) return; closeEmbed(); try { sessionStorage.setItem('smcole_kpay_pending', r); } catch (e) {} runVerify(r); };
const openEmbed = (url, ref) => {
embedRef = ref; embedUrl = url;
const wrap = $('kpayFrameWrap');
wrap.innerHTML = '<div class="ld"><i class="fas fa-spinner fa-spin"></i> جاري تحميل نموذج الدفع الآمن...</div>';
const f = document.createElement('iframe');
f.title = 'نموذج الدفع الآمن — كاشير'; f.allow = 'payment'; f.referrerPolicy = 'origin';
f.addEventListener('load', () => { const l = wrap.querySelector('.ld'); if (l) l.remove(); });
f.src = url;
wrap.appendChild(f);
modal.querySelector('.kpay-box').classList.add('wide');
show('form');
};
window.addEventListener('message', (e) => {
if (!embedRef) return;
const f = $('kpayFrameWrap').querySelector('iframe');
if (!f || e.source !== f.contentWindow || !kOrigin(e.origin)) return; // أي رسالة من أي مكان تاني بتتجاهل
const d = (e.data && typeof e.data === 'object') ? e.data : { message: e.data };
const m = String(d.message || '');
if (m === 'contentLoaded' || m === 'iframeLoaded') { const l = $('kpayFrameWrap').querySelector('.ld'); if (l) l.remove(); }
else if (m === 'paymentSuccess' || m === 'success') finishEmbed();
else if (m === 'urlRedirection') {
const p = (d.params && typeof d.params === 'object') ? d.params : d;
const u = String(p.redirectUrl || '');
if (!u || u.indexOf(location.origin + '/') === 0) finishEmbed(); // الرجوع لموقعنا = خلص الدفع → نتحقق من السيرفر
else if (/^https:\/\/([a-z0-9-]+\.)*kashier\.io\//i.test(u)) { try { sessionStorage.setItem('smcole_kpay', embedRef); } catch (err) {} location.href = u; }
else finishEmbed();
}
else if (m === 'closeIframe' || m === 'iframeHide') hide();
});
$('kpayAltLink').addEventListener('click', (e) => {
e.preventDefault();
if (!embedUrl || !/^https:\/\/([a-z0-9-]+\.)*kashier\.io\//i.test(embedUrl)) return;
try { sessionStorage.setItem('smcole_kpay', embedRef || ''); } catch (err) {}
location.href = embedUrl; // نفس جلسة الدفع بالظبط في صفحة كاشير الكاملة (الطريقة القديمة)
});
// الكارت بيفتح صفحة بنفس شكل محافظ الكاش (مش شباك صغير)
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
$('kpayMsg').textContent = '';
window.__navigateTo('deposit-kashier', document.getElementById('depositPage'), true);
});
// 💸 رسوم كاشير على العميل (نفس حساب السيرفر بالظبط — السيرفر هو اللي بيحدد المبلغ النهائي)
const kR2 = (n) => Math.round(n * 100) / 100;
const kFee = () => (kcfg.fee && kcfg.fee.pct >= 0) ? Object.assign({ payout: 0 }, kcfg.fee) : { pct: 2.5, fixed: 2, vat: 14, payout: 5 };
const kNetOf = (g, f) => { const fee = kR2(kR2(g * f.pct / 100) + f.fixed); return kR2(g - fee - kR2(fee * f.vat / 100) - f.payout); };
const kGross = (net) => { const f = kFee(), k = 1 - (f.pct / 100) * (1 + f.vat / 100); let g = Math.ceil(((net + f.fixed * (1 + f.vat / 100) + f.payout) / k) * 100 - 1e-6) / 100; for (let i = 0; i < 100 && kNetOf(g, f) < net; i++) g = kR2(g + 0.01); return kR2(g); };
const kMoney = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kFeeShow = () => {
const box = $('kpayFeeBox'); if (!box) return;
const a = Math.round(parseFloat($('kpayAmount').value) * 100) / 100;
if (!(a > 0)) { box.style.display = 'none'; return; }
const g = kGross(a);
box.innerHTML = '<div><span>هيتضاف لرصيدك</span><b>' + kMoney(a) + ' جنيه</b></div><div><span>رسوم الدفع بالكارت</span><b>' + kMoney(kR2(g - a)) + ' جنيه</b></div><div class="tot"><span>الإجمالي اللي هتدفعه</span><b>' + kMoney(g) + ' جنيه</b></div>';
box.style.display = '';
};
$('kpayAmount').addEventListener('input', kFeeShow);
document.querySelectorAll('#depositKashierView .kpay-chips [data-amt]').forEach(b => b.addEventListener('click', () => { $('kpayAmount').value = b.dataset.amt; kFeeShow(); }));
$('kpayGo').addEventListener('click', async () => {
const btn = $('kpayGo'), msg = $('kpayMsg');
const amount = Math.round(parseFloat($('kpayAmount').value) * 100) / 100;
if (!(amount > 0)) { msg.textContent = 'اكتب المبلغ اللي عايز تشحنه'; return; }
if (!(amount >= kcfg.min)) { msg.textContent = 'أقل مبلغ للشحن ' + kcfg.min + ' جنيه'; return; }
if (amount > kcfg.max) { msg.textContent = 'أقصى مبلغ في المرة ' + kcfg.max + ' جنيه'; return; }
if (btn.disabled) return;
btn.disabled = true; btn.querySelector('span').textContent = 'جاري تجهيز الدفع...'; msg.textContent = '';
try {
const d = await invoke({ action: 'kashier_init', amount, origin: location.origin });
if (d && d.ok && d.url && /^https:\/\/([a-z0-9-]+\.)*kashier\.io\//i.test(d.url) && /^SMC\d+-[A-Z0-9a-f]+$/.test(String(d.ref || ''))) {
try { sessionStorage.setItem('smcole_kpay', d.ref); } catch (e) {}
btn.querySelector('span').textContent = 'جاري تحويلك لصفحة الدفع...';
location.href = d.url; // صفحة الدفع الخارجية الخاصة بكاشير (زي الأول)
return;
}
msg.textContent = (d && d.message) || 'تعذر فتح صفحة الدفع — حاول تاني';
} catch (e) { msg.textContent = 'تعذر الاتصال — حاول تاني'; }
btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن';
});

// العميل رجع من صفحة الدفع → نتحقق من السيرفر (اللي بيتحقق من كاشير)
let ref = '';
try {
const q = new URLSearchParams(location.search);
ref = q.get('kpay') || '';
if (ref) { sessionStorage.setItem('smcole_kpay', ref); history.replaceState({ __sm: true, route: 'home', d: 0 }, '', location.pathname); }
else ref = sessionStorage.getItem('smcole_kpay_pending') || '';
} catch (e) {}
if (!/^SMC\d+-[A-Z0-9a-f]+$/.test(ref)) return;
try { sessionStorage.setItem('smcole_kpay_pending', ref); } catch (e) {}
runVerify(ref);
async function runVerify(ref) {
// نستنى بيانات الحساب تتحمل
for (let i = 0; i < 40 && !window.currentProfile; i++) await new Promise(r => setTimeout(r, 250));
if (!window.currentProfile) return;
state('⏳', 'بنتحقق من الدفع...', 'ثواني وهنتأكد من كاشير إن الفلوس وصلت.');
let d = null;
for (let i = 0; i < 8; i++) {
try { d = await invoke({ action: 'kashier_check', ref }); } catch (e) { d = null; }
if (d && (d.state === 'paid' || d.state === 'failed' || d.state === 'not_found' || d.state === 'mismatch')) break;
await new Promise(r => setTimeout(r, 3000));
}
const done = () => { try { sessionStorage.removeItem('smcole_kpay_pending'); sessionStorage.removeItem('smcole_kpay'); } catch (e) {} };
if (d && d.state === 'paid') {
done();
try { window.smSound && window.smSound.payment(); } catch (e) {}
state('✅', 'تم شحن رصيدك بنجاح', 'اتضاف <b>' + Number(d.amount || 0).toLocaleString('en-US') + ' جنيه</b> لرصيدك — تقدر تطلب خدماتك دلوقتي 🚀');
userToast('✅ تم إضافة ' + d.amount + ' جنيه لرصيدك', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
} else if (d && d.state === 'failed') {
done();
state('❌', 'الدفع ما تمش', 'مفيش أي فلوس اتخصمت من الرصيد عندنا. لو اتخصم مبلغ من الكارت هيرجعلك تلقائياً من البنك — أو تواصل مع الدعم الفني.');
} else if (d && (d.state === 'not_found' || d.state === 'mismatch')) {
done();
state('⚠️', 'محتاجين نراجع العملية', 'تواصل مع الدعم الفني وابعتلنا رقم العملية: <b dir="ltr">' + ref + '</b>');
} else {
state('⏳', 'الدفع لسه بيتأكد', 'أول ما كاشير يأكد الدفع الرصيد هيتضاف لحسابك تلقائياً ويوصلك إشعار — مش محتاج تعمل حاجة.');
}
}
})();

// ===================== ⚡ OKX بالمعرّف (مفتوح زي باينانس باي) + العملات الرقمية (حجز مبلغ لمدة ساعة) =====================
// 🔒 الموقع مجرد واجهة: المبلغ والمعرّف/العنوان بييجوا من السيرفر، والرصيد بيتضاف من السيرفر بس بعد ما OKX يأكد
(function okpUI() {
const $ = (id) => document.getElementById(id);
if (!$('okxCard') || !$('cryptoCard') || !$('bnchainCard')) return;
// crypto = شبكات حساب OKX ، bnchain = شبكات حساب باينانس (نفس النظام)
const st = { okx: null, crypto: null, bnchain: null }, net = { crypto: '', bnchain: '' };
let tick = null;
const invoke = async (body) => {
try {
const r = await sb.functions.invoke('smm-api', { body });
let d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
return d || {};
} catch (e) { return {}; }
};
const me = () => String((window.currentProfile || {}).id || '');
const key = (k) => 'smcole_okp_' + k;
const say = (k, t, bad) => { const m = $(k + 'pMsg'); m.className = 'profile-msg dep-msg-slot' + (bad ? ' err' : ''); m.textContent = t || ''; };
const load = (k) => {
try {
const o = JSON.parse(localStorage.getItem(key(k)) || 'null');
if (o && o.u === me() && me() && Date.now() < o.end + 47 * 3600000) return o;
} catch (e) {}
return null;
};
const save = (k, o) => { st[k] = o; try { if (o) localStorage.setItem(key(k), JSON.stringify(o)); else localStorage.removeItem(key(k)); } catch (e) {} };
const clock = (k) => {
const o = st[k]; if (!o) return;
const s = Math.max(0, Math.ceil((o.end - Date.now()) / 1000));
$(k + 'pLeft').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
$(k + 'pRing').style.strokeDashoffset = 100 - Math.min(100, s / 36);
$(k + 'pTimer').className = 'okp-timer' + (s <= 300 ? ' low' : s <= 900 ? ' mid' : '');
$(k + 'pTimer').style.display = $(k + 'pPay').style.display = s > 0 ? '' : 'none';
$(k + 'pExpired').hidden = s > 0;
return s > 0;
};
const draw = (k) => {
const o = st[k];
$(k + 'pNew').style.display = o ? 'none' : '';
$(k + 'pOrder').hidden = !o;
clearInterval(tick); tick = null;
// حجز وقته خلص ولسه متأكدش → رابط صغير للي حوّل فعلاً قبل ما الوقت يخلص
if (!o) { const p = load(k); $(k + 'pLate').hidden = !(p && p.end <= Date.now()); return; }
$(k + 'pSum').textContent = $(k + 'pPaid').placeholder = o.amount;
$(k + 'pTo').textContent = o.to;
const nb = document.querySelector('#' + k + 'Nets [data-net="' + o.net + '"]'); $(k + 'pNetName').textContent = nb ? nb.dataset.name : '';
if (clock(k)) tick = setInterval(() => {
if (window.__currentDepositMethod !== k || !$(k + 'pNew').offsetParent && !$(k + 'pOrder').offsetParent) { clearInterval(tick); tick = null; return; }
if (clock(k)) return;
clearInterval(tick); tick = null;
// الوقت خلص → الصفحة ترجع لحجز جديد (إلا لو العميل بيكتب بيانات تحويله دلوقتي)
if ($(k + 'pTx').value || $(k + 'pPaid').value || $(k + 'pCheck').disabled) return;
st[k] = null; draw(k); say(k, '⌛ وقت الحجز انتهى واتلغى — احجز المبلغ من جديد', true);
}, 1000);
};
window.__okpShow = (k) => { if (!(k in net)) return; const o = load(k); st[k] = o && o.end > Date.now() ? o : null; draw(k); };
// قايمة الشبكات المنسدلة: ضغطة تفتحها، والاختيار بيظهر مكان الزرار وتقفل
Object.keys(net).forEach(k => {
const dd = $(k + 'Dd'), btn = $(k + 'DdBtn'), list = $(k + 'Nets'), cur = $(k + 'DdCur'), all = list.querySelectorAll('button');
const ddOpen = (on) => { list.hidden = !on; dd.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); };
btn.addEventListener('click', () => ddOpen(list.hidden));
document.addEventListener('click', (e) => { if (!list.hidden && !dd.contains(e.target)) ddOpen(false); });
dd.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { ddOpen(false); btn.focus(); } });
all.forEach(b => b.addEventListener('click', () => {
net[k] = b.dataset.net;
all.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
cur.innerHTML = b.innerHTML; cur.style.setProperty('--nc', b.style.getPropertyValue('--nc'));
dd.classList.add('has'); say(k, '');
ddOpen(false); btn.focus();
}));
});
document.querySelectorAll('[data-okp-copy]').forEach(b => b.addEventListener('click', async () => {
const t = $(b.dataset.okpCopy).textContent.trim();
let ok = false;
try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
try { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); ok = document.execCommand('copy'); a.remove(); } catch (er) {}
}
userToast(ok ? '✅ تم النسخ' : '⚠️ انسخه يدوي', ok ? 'ok' : 'err');
}));
const paid = (k, d) => {
const m = $(k + 'pMsg'); say(k, '');
const box = document.createElement('div'); box.className = 'bn-ok';
box.innerHTML = '<i class="fas fa-circle-check"></i><div><b></b><span>رصيدك اتحدّث — تقدر تطلب على طول</span></div>';
box.querySelector('b').textContent = d.message || '✅ تم';
m.appendChild(box);
try { if (window.smSound) window.smSound.payment(); } catch (e) {}
userToast(d.message || '✅ تم', 'ok');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
};
['okx', 'crypto', 'bnchain'].forEach(k => {
$(k + 'Card').addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
say(k, '');
window.__navigateTo('deposit-' + k, document.getElementById('depositPage'), true);
});
if (k === 'okx') {
// OKX بالمعرّف: من غير حجز — العميل بيحوّل وبيكتب المبلغ والرقم المرجعي، والسيرفر بيتأكد من OKX نفسها
$('okxpCheck').addEventListener('click', async () => {
const btn = $('okxpCheck'), sp = btn.querySelector('span');
if (btn.disabled) return;
if (!currentProfile) { showAuthModal(); return; }
const amount = Math.round(parseFloat(String($('okxpAmount').value).replace(',', '.')) * 100) / 100, min = Number(window.pmMin('okx', 1)) || 1;
const tx = $('okxpTx').value.replace(/\s+/g, '');
if (!(amount > 0)) { say(k, 'اكتب المبلغ اللي حوّلته', true); return; }
if (amount < min) { say(k, 'أقل مبلغ للشحن ' + min + ' دولار', true); return; }
if (!/^\d{5,24}$/.test(tx)) { say(k, '⚠️ الرقم المرجعي غير صحيح — انسخه من تفاصيل التحويل في OKX (أرقام بس)', true); return; }
btn.disabled = true; sp.textContent = 'بنتأكد إن التحويل وصل...'; say(k, '');
const d = await invoke({ action: 'okx_verify', kind: 'okx', amount, tx });
btn.disabled = false; sp.textContent = 'تأكيد وإضافة الرصيد';
if (d.ok) { $('okxpTx').value = ''; $('okxpAmount').value = ''; paid(k, d); } else say(k, d.message || 'تعذر الاتصال — حاول تاني', true);
});
return;
}
document.querySelectorAll('#' + k + 'pChips [data-amt]').forEach(b => b.addEventListener('click', () => { $(k + 'pAmount').value = b.dataset.amt; }));
$(k + 'pGo').addEventListener('click', async () => {
const btn = $(k + 'pGo'), sp = btn.querySelector('span');
if (btn.disabled) return;
if (!currentProfile) { showAuthModal(); return; }
const amount = Math.round(parseFloat(String($(k + 'pAmount').value).replace(',', '.')) * 100) / 100;
const min = Math.max(1, Number(window.pmMin(k, 1)) || 1);
if (!net[k]) { say(k, '⚠️ اختار الشبكة الأول', true); $(k + 'DdBtn').focus(); return; }
if (!(amount > 0)) { say(k, 'اكتب المبلغ اللي عايز تشحنه', true); return; }
if (amount < min) { say(k, 'أقل مبلغ للشحن ' + min + ' دولار', true); return; }
btn.disabled = true; sp.textContent = 'بنحجز المبلغ...'; say(k, '');
const d = await invoke({ action: 'okx_init', kind: k, network: net[k], amount });
btn.disabled = false; sp.textContent = 'احجز المبلغ';
if (d.ok && d.kind === k && /^\d+\.\d{2,3}$/.test(String(d.amount)) && /^[0-9A-Za-z]{6,70}$/.test(String(d.to)) && Number(d.left) > 0) {
$(k + 'pTx').value = $(k + 'pPaid').value = '';
save(k, { u: me(), net: String(d.network), to: String(d.to), amount: String(d.amount), end: Date.now() + Number(d.left) * 1000 });
draw(k);
try { $(k + 'pOrder').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
} else say(k, d.message || 'تعذر الاتصال — حاول تاني', true);
});
$(k + 'pAgain').addEventListener('click', () => { say(k, ''); st[k] = null; draw(k); });
$(k + 'pLate').addEventListener('click', () => { say(k, ''); st[k] = load(k); draw(k); });
$(k + 'pCheck').addEventListener('click', async () => {
const btn = $(k + 'pCheck'), sp = btn.querySelector('span'), o = st[k];
if (btn.disabled || !o) return;
if (!currentProfile) { showAuthModal(); return; }
const tx = $(k + 'pTx').value.replace(/\s+/g, ''), sent = parseFloat(String($(k + 'pPaid').value).replace(',', '.'));
if (!(sent > 0)) { say(k, 'اكتب المبلغ اللي حوّلته', true); $(k + 'pPaid').focus(); return; }
if (Math.abs(sent - Number(o.amount)) > 0.0005) { say(k, '⚠️ المبلغ المحجوز ليك ' + o.amount + ' USDT بالظبط — لو حوّلت مبلغ مختلف ابعت رقم العملية للدعم', true); return; }
// باينانس: لو العميل حوّل من حساب باينانس، رقم العملية بيبقى Internal/Off-chain transfer + أرقام
if (!(k === 'bnchain' && /^(?:(?:internal|off-?chain)transfer)?\d{6,24}$/i.test(tx)) && !(o.net === 'solana' ? /^[1-9A-HJ-NP-Za-km-z]{64,90}$/ : /^(0x)?[0-9a-fA-F]{64}$/).test(tx)) {
say(k, '⚠️ رقم العملية (TXID) غير صحيح — انسخه كامل من تفاصيل التحويل', true); return;
}
btn.disabled = true; sp.textContent = 'بنتأكد إن التحويل وصل...'; say(k, '');
const d = await invoke({ action: 'okx_verify', kind: k, network: o.net, tx });
btn.disabled = false; sp.textContent = 'تأكيد وإضافة الرصيد';
if (d.ok) {
$(k + 'pTx').value = $(k + 'pPaid').value = $(k + 'pAmount').value = '';
save(k, null); draw(k); paid(k, d);
} else say(k, d.message || 'تعذر الاتصال — حاول تاني', true);
});
});
// الصفحة اتفتحت على طريقة الدفع على طول (ريفريش) → نرجّع الحجز الحالي بعد ما بيانات العميل توصل
(async function () {
const r = /^deposit-(crypto|bnchain)$/.exec(document.body.getAttribute('data-route') || '');
if (!r) return;
for (let i = 0; i < 40 && !window.currentProfile; i++) await new Promise(f => setTimeout(f, 250));
if (window.currentProfile && window.__currentDepositMethod === r[1]) window.__okpShow(r[1]);
})();
})();

// ===================== 🪙 العملات الرقمية (Cryptomus) — تلقائي =====================
// الرصيد بيتضاف بس لما السيرفر يسأل Cryptomus بنفسه ويتأكد إن الفاتورة اتدفعت بنفس المبلغ — الموقع مجرد واجهة
(function cryptomusUI() {
const $ = (id) => document.getElementById(id);
const card = $('cmCard'), modal = $('kpayModal');
if (!card || !$('cmpGo')) return;
let cfg = { enabled: false, min: 1, max: 1000 };
const invoke = async (body) => {
const r = await sb.functions.invoke('smm-api', { body });
let d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
return d || {};
};
const apply = () => { if (window.applyPaymentMethods) window.applyPaymentMethods(); };
const setCfg = (d) => {
cfg = { enabled: true, min: Number(d.min) || 1, max: Number(d.max) || 1000 };
window.__cryptomusEnabled = true; apply();
$('cmpAmount').min = cfg.min; $('cmpAmount').max = cfg.max; $('cmpAmount').placeholder = 'أقل مبلغ ' + cfg.min;
$('cmpMinNote').innerHTML = 'أقل مبلغ للشحن <b>' + cfg.min.toLocaleString('en-US') + ' دولار</b> — وأقصى مبلغ في المرة <b>' + cfg.max.toLocaleString('en-US') + ' دولار</b>';
document.querySelectorAll('#cmpChips [data-amt]').forEach(b => { b.style.display = (Number(b.dataset.amt) < cfg.min || Number(b.dataset.amt) > cfg.max) ? 'none' : ''; });
};
try { const c = JSON.parse(localStorage.getItem('smcole_cryptomus') || 'null'); if (c && c.enabled) setCfg(c); } catch (e) {}
window.__payStatusAdd(() => setTimeout(() => invoke({ action: 'cryptomus_status' }).then(d => {
if (d && d.ok && d.enabled) { try { localStorage.setItem('smcole_cryptomus', JSON.stringify({ enabled: true, min: d.min, max: d.max })); } catch (e) {} setCfg(d); }
else if (d && d.ok !== undefined) { try { localStorage.removeItem('smcole_cryptomus'); } catch (e) {} window.__cryptomusEnabled = false; apply(); }
}).catch(() => {}), 450));
// الصفحة اتفتحت على صفحة الدفع على طول (قبل ما الجزء ده يتحمّل) → نسأل دلوقتي
if (/^(payment|deposit-)/.test(document.body.getAttribute('data-route') || '') && window.__payStatusRun) window.__payStatusRun();
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
$('cmpMsg').textContent = '';
window.__navigateTo('deposit-cryptomus', document.getElementById('depositPage'), true);
});
document.querySelectorAll('#cmpChips [data-amt]').forEach(b => b.addEventListener('click', () => { $('cmpAmount').value = b.dataset.amt; }));
$('cmpGo').addEventListener('click', async () => {
const btn = $('cmpGo'), msg = $('cmpMsg');
const amount = Math.round(parseFloat($('cmpAmount').value) * 100) / 100;
if (!(amount > 0)) { msg.textContent = 'اكتب المبلغ اللي عايز تشحنه'; return; }
if (!(amount >= cfg.min)) { msg.textContent = 'أقل مبلغ للشحن ' + cfg.min + ' دولار'; return; }
if (amount > cfg.max) { msg.textContent = 'أقصى مبلغ في المرة ' + cfg.max + ' دولار'; return; }
if (btn.disabled) return;
btn.disabled = true; btn.querySelector('span').textContent = 'جاري تجهيز الدفع...'; msg.textContent = '';
try {
const d = await invoke({ action: 'cryptomus_init', amount, origin: location.origin });
if (d && d.ok && /^https:\/\/([a-z0-9-]+\.)*cryptomus\.com\//i.test(String(d.url || '')) && /^CMS\d+-[A-Z0-9a-f]+$/.test(String(d.ref || ''))) {
try { sessionStorage.setItem('smcole_cpay', d.ref); } catch (e) {}
btn.querySelector('span').textContent = 'جاري تحويلك لصفحة الدفع...';
location.href = d.url; // صفحة الدفع الخارجية الخاصة بـ Cryptomus
return;
}
msg.textContent = (d && d.message) || 'تعذر فتح صفحة الدفع — حاول تاني';
} catch (e) { msg.textContent = 'تعذر الاتصال — حاول تاني'; }
btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن';
});

// العميل رجع من صفحة الدفع → نتحقق من السيرفر (اللي بيتحقق من Cryptomus)
let ref = '', fromReturn = false;
try {
const q = new URLSearchParams(location.search);
ref = q.get('cpay') || '';
if (ref) { fromReturn = true; history.replaceState({ __sm: true, route: 'home', d: 0 }, '', location.pathname); }
else ref = sessionStorage.getItem('smcole_cpay') || '';
} catch (e) {}
if (!/^CMS\d+-[A-Z0-9a-f]+$/.test(ref) || !modal) return;
const state = (icon, title, text) => {
document.body.appendChild(modal);
$('kpayState').innerHTML = '<div class="big">' + icon + '</div><h4>' + title + '</h4><p>' + text + '</p>';
$('kpayForm').style.display = 'none'; $('kpayState').style.display = ''; modal.classList.add('show');
};
(async function () {
for (let i = 0; i < 40 && !window.currentProfile; i++) await new Promise(r => setTimeout(r, 250));
if (!window.currentProfile) return;
let d = null;
const tries = fromReturn ? 6 : 1; // من غير رجوع من صفحة الدفع → فحص واحد بس في الخلفية من غير ما نزعج العميل
for (let i = 0; i < tries; i++) {
try { d = await invoke({ action: 'cryptomus_check', ref }); } catch (e) { d = null; }
if (d && (d.state === 'paid' || d.state === 'failed' || d.state === 'not_found' || d.state === 'mismatch')) break;
if (i === 0 && tries > 1) state('⏳', 'بنتحقق من الدفع...', 'ثواني وهنتأكد من Cryptomus إن التحويل وصل.');
if (i < tries - 1) await new Promise(r => setTimeout(r, 4000));
}
const done = () => { try { sessionStorage.removeItem('smcole_cpay'); } catch (e) {} };
if (d && d.state === 'paid') {
done();
try { window.smSound && window.smSound.payment(); } catch (e) {}
state('✅', 'تم شحن رصيدك بنجاح', 'اتضاف <b>' + Number(d.amount || 0).toLocaleString('en-US') + ' دولار</b> لرصيدك — تقدر تطلب خدماتك دلوقتي 🚀');
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
if (window.loadUserTransactions) window.loadUserTransactions();
} else if (!fromReturn) {
if (d && (d.state === 'failed' || d.state === 'not_found' || d.state === 'mismatch')) done();
} else if (d && d.state === 'failed') {
done();
state('❌', 'الدفع ما تمش', 'الفاتورة اتلغت أو انتهى وقتها ومفيش رصيد اتضاف. لو حوّلت فلوس فعلاً تواصل مع الدعم الفني ومعاك رقم العملية: <b dir="ltr">' + ref + '</b>');
} else if (d && (d.state === 'not_found' || d.state === 'mismatch')) {
done();
state('⚠️', 'محتاجين نراجع العملية', 'تواصل مع الدعم الفني وابعتلنا رقم العملية: <b dir="ltr">' + ref + '</b>');
} else {
state('⏳', 'الدفع لسه بيتأكد', 'التحويلات الرقمية بتاخد شوية دقايق لحد ما الشبكة تأكدها — أول ما تتأكد الرصيد هيتضاف لحسابك تلقائياً. مش محتاج تعمل حاجة.');
}
})();
})();

// ===================== ⚡ وقت تنفيذ آخر طلب لكل خدمة =====================
// من السيرفر: {رقم الخدمة: دقايق} لآخر طلب اتنفذ بالكامل — طلب واحد صغير ومحفوظ في المتصفح 10 دقايق (استهلاك قليل جداً)
(function svcSpeedUI() {
let map = null;
function fmt(m) {
const raw = Math.max(0, Number(m) || 0);
if (raw < 1) return 'أقل من دقيقة';
const n = (v, one, two, many, many11) => v === 1 ? one : v === 2 ? two : v + ' ' + (v <= 10 ? many : many11);
// أقل من 10 دقايق: لأقرب نص دقيقة بالأرقام (2.5 دقيقة)
if (raw < 10) { const h = Math.round(raw * 2) / 2; return h % 1 ? h + ' دقيقة' : n(h, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'); }
m = Math.round(raw);
if (m < 60) return n(m, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
const h = Math.floor(m / 60), rm = m % 60;
if (h < 24) return n(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') + (rm ? ' و' + n(rm, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة') : '');
const d = Math.floor(h / 24), rh = h % 24;
return n(d, 'يوم', 'يومين', 'أيام', 'يوم') + (rh ? ' و' + n(rh, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : '');
}
function fill(el) {
if (!map || !el) return;
const m = map[el.dataset.sn];
if (m === undefined || m === null) {
// لسه مفيش ولا طلب اكتمل عليها → "خدمة جديدة" بنفس الشكل، وأول ما طلب يكتمل بيظهر وقت التنفيذ مكانها لوحده
el.className = 'svc-speed';
el.innerHTML = '<i class="fas fa-star"></i> خدمة جديدة · كن أول من يجربها';
el.title = 'لسه مفيش وقت تنفيذ مسجل للخدمة دي';
el.hidden = false; return;
}
el.className = 'svc-speed';
el.innerHTML = '<i class="fas fa-bolt"></i> وقت التنفيذ في ' + fmt(m);
el.title = 'وقت تنفيذ آخر طلب للخدمة دي على الموقع';
el.hidden = false;
}
window.__fillSvcSpeed = fill;
window.__fmtSvcSpeed = fmt;
// ⚡ قسم "خدمات سريعة" بيتبني من نفس الأوقات دي (من غير أي طلب زيادة للسيرفر)
const fillAll = () => {
document.querySelectorAll('.svc-speed[data-sn]').forEach(fill);
const had = !!window.__svcSpeedMap; window.__svcSpeedMap = map;
if (!had && window.renderCategoryList && document.getElementById('catList') && !document.querySelector('.cat-folder.open')) window.renderCategoryList();
};
try { const c = JSON.parse(localStorage.getItem('smcole_svc_speed5') || 'null'); if (c && c.m) { map = c.m; fillAll(); if (Date.now() - c.t < 10 * 60 * 1000) return; } } catch (e) {}
setTimeout(async () => {
try {
const { data, error } = await getSupabase().rpc('smcole_service_speed');
if (error || !data || typeof data !== 'object') return;
map = data; fillAll();
try { localStorage.setItem('smcole_svc_speed5', JSON.stringify({ t: Date.now(), m: data })); } catch (e) {}
} catch (e) {}
}, 600);
})();

// ===================== ⭐ آراء العملاء (تقييمات حقيقية) =====================
// القراءة: التقييمات اللي الأدمن وافق عليها بس — الكتابة: من السيرفر (support-chat) اللي بيبعتها للأدمن على التليجرام للموافقة
// الاستهلاك: طلب صغير لأحدث 3 تقييمات + الإحصائيات (كام كيلوبايت) — ومحفوظين في المتصفح عشان الرئيسية تظهر على طول
(function reviewsUI() {
const $ = (id) => document.getElementById(id);
const page = $('reviewsPage'), fab = $('rvFab');
if (!page) return;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const db = () => getSupabase();
const COLS = 'id,display_name,rating,comment,created_at,orders_count';
const PAGE = 24;
let list = [], loadedAll = false, stats = null, myRating = 0, busy = false;
const AV = [['#7C3AED', '#EC4899'], ['#2563EB', '#7C3AED'], ['#059669', '#10B981'], ['#F59E0B', '#EC4899'], ['#DB2777', '#9333EA'], ['#0891B2', '#2563EB']];
const LBL = ['', 'سيئة 😞', 'مقبولة 😐', 'كويسة 🙂', 'ممتازة 😃', 'رائعة جداً 🤩'];
function stars(v, lg) {
let h = '';
for (let i = 1; i <= 5; i++) h += v >= i ? '<i class="fas fa-star"></i>' : v >= i - .5 ? '<i class="fas fa-star-half-stroke"></i>' : '<i class="fas fa-star off"></i>';
return h;
}
function ago(ts) {
const sec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
const m = Math.floor(sec / 60);
if (sec < 10) return 'منذ ثواني';
if (sec < 60) return 'منذ ' + sec + ' ثانية';
if (m < 60) return 'منذ ' + (m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقايق' : ' دقيقة'));
const h = Math.floor(m / 60); if (h < 24) return 'منذ ' + (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + (h <= 10 ? ' ساعات' : ' ساعة'));
const d = Math.floor(h / 24); if (d < 30) return 'منذ ' + (d === 1 ? 'يوم' : d === 2 ? 'يومين' : d + (d <= 10 ? ' أيام' : ' يوم'));
const mo = Math.floor(d / 30.44); if (mo < 12) return 'منذ ' + (mo === 1 ? 'شهر' : mo === 2 ? 'شهرين' : mo + (mo <= 10 ? ' شهور' : ' شهر'));
const y = Math.floor(mo / 12); return 'منذ ' + (y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y + ' سنين');
}
function card(r) {
const nm = String(r.display_name || 'عميل');
const ch = (nm.trim()[0] || '★').toUpperCase();
const col = AV[(Number(r.id) || 0) % AV.length];
return '<article class="rv-card" data-id="' + esc(r.id) + '">' +
'<div class="rv-card-top"><span class="rv-av" style="--a1:' + col[0] + ';--a2:' + col[1] + '">' + esc(ch) + '</span>' +
'<div class="rv-who"><b>' + esc(nm) + '</b><small><i class="fas fa-circle-check"></i> عميل موثّق' + (Number(r.orders_count) > 0 ? ' • ' + Number(r.orders_count).toLocaleString('en-US') + ' طلب' : '') + '</small></div>' +
'<span class="rv-when">' + esc(ago(r.created_at)) + '</span></div>' +
'<span class="rv-stars">' + stars(Number(r.rating) || 0) + '</span>' +
'<p>' + esc(r.comment) + '</p>' +
(window.isAdminUser ? '<button type="button" class="rv-del" data-del="' + esc(r.id) + '" title="مسح التقييم (للأدمن)"><i class="fas fa-trash"></i></button>' : '') +
'</article>';
}
function fmtCount(n) { return Number(n || 0).toLocaleString('en-US'); }
function renderStats() {
const s = stats || { count: 0, avg: 0, dist: [0, 0, 0, 0, 0] };
const avg = Number(s.avg) || 0, cnt = Number(s.count) || 0;
$('rvAvg').textContent = cnt ? avg.toFixed(1) : '—';
$('rvAvgStars').innerHTML = stars(avg, true);
$('rvCount').textContent = cnt ? 'من ' + fmtCount(cnt) + ' تقييم حقيقي' : 'لسه مفيش تقييمات منشورة';
const dist = Array.isArray(s.dist) ? s.dist : [0, 0, 0, 0, 0];
let bars = '';
for (let v = 5; v >= 1; v--) { const c = Number(dist[v - 1]) || 0; const pc = cnt ? Math.round(c / cnt * 100) : 0; bars += '<div class="rv-bar"><span>' + v + '<i class="fas fa-star"></i></span><div class="tr"><span style="width:' + pc + '%"></span></div><em>' + fmtCount(c) + '</em></div>'; }
$('rvBars').innerHTML = bars;
const fa = $('rvFabAvg');
if (fa) { if (cnt) { fa.textContent = '★ ' + avg.toFixed(1); fa.hidden = false; } else fa.hidden = true; }
}
// 🏠 الرئيسية: 3 تقييمات في النص — وبتتقلب لوحدها كل كام ثانية على أحدث 12 تقييم
const RV_HOME_N = 3, RV_HOME_MAX = 12;
let homeRows = [], homePage = 0, homeT = null, homeHover = false;
function homePages() { return Math.max(1, Math.ceil(homeRows.length / RV_HOME_N)); }
// كل المجموعات متحطوطة فوق بعض في نفس المكان → المساحة ثابتة على أطول مجموعة (مفيش طلوع ونزول)
// والتبديل اختفاء تدريجي للمجموعة الحالية وبعده ظهور تدريجي للي بعدها
function homeShow() {
const el = $('rvHomeList'); if (!el) return;
let html = '';
for (let p = 0; p < homePages(); p++) html += '<div class="rv-page' + (p === homePage ? ' on' : '') + '"' + (p === homePage ? '' : ' aria-hidden="true"') + '>' + homeRows.slice(p * RV_HOME_N, p * RV_HOME_N + RV_HOME_N).map(card).join('') + '</div>';
el.innerHTML = html;
homeDots();
}
function homeDots() {
const d = $('rvHomeDots'), n = homePages();
if (d) d.innerHTML = n > 1 ? Array.from({ length: n }, (_, i) => '<span' + (i === homePage ? ' class="on"' : '') + '></span>').join('') : '';
}
function homeTick() {
const el = $('rvHomeList');
if (!el || homePages() < 2 || homeHover || document.visibilityState !== 'visible') return;
const r = el.getBoundingClientRect();
if (r.bottom < 0 || r.top > window.innerHeight) return; // مش ظاهرة على الشاشة → منقلبش
const ps = el.querySelectorAll('.rv-page');
if (ps.length !== homePages()) { homeShow(); return; }
ps[homePage].classList.remove('on'); ps[homePage].setAttribute('aria-hidden', 'true');
homePage = (homePage + 1) % homePages();
ps[homePage].classList.add('on'); ps[homePage].removeAttribute('aria-hidden');
homeDots();
}
function renderHome(rows) {
const sec = $('rvHome');
if (!sec) return;
rows = (rows || []).slice(0, RV_HOME_MAX);
if (!rows.length) { sec.hidden = true; return; }
homeRows = rows; if (homePage >= homePages()) homePage = 0;
homeShow();
const hl = $('rvHomeList');
if (hl && !hl.__rvHov) { hl.__rvHov = true; hl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') homeHover = true; }); hl.addEventListener('pointerleave', () => { homeHover = false; }); }
clearInterval(homeT); homeT = setInterval(homeTick, 6000);
const s = stats;
$('rvHomeSum').innerHTML = s && Number(s.count) ? '<span class="rv-stars">' + stars(Number(s.avg) || 0) + '</span> <b>' + (Number(s.avg) || 0).toFixed(1) + '</b> من 5 — بناءً على ' + fmtCount(s.count) + ' تقييم حقيقي' : '';
sec.hidden = false;
}
async function loadStats() {
try { const { data, error } = await db().rpc('smcole_reviews_stats'); if (!error && data) stats = data; } catch (e) {}
renderStats();
}
async function loadHome() {
let rvFresh = false;
try { const c = JSON.parse(localStorage.getItem('smcole_rv_home') || 'null'); if (c && c.rows) { stats = c.stats || stats; renderHome(c.rows); renderStats(); const age = Date.now() - (Number(c.at) || 0); rvFresh = age >= 0 && age < 15 * 60e3; } } catch (e) {}
// 📉 توفير: النسخة المحفوظة على الجهاز عمرها أقل من 15 دقيقة → هي هي اللي على السيرفر تقريباً، منحمّلهاش تاني
if (rvFresh) return;
try {
const pk = await window.__smPack({ rv: 1 });
if (pk && pk.rv && pk.rs) { stats = pk.rs; renderStats(); }
const [{ data, error }] = pk && pk.rv && pk.rs ? [{ data: pk.rv, error: null }] : await Promise.all([db().from('site_reviews').select(COLS).eq('status', 'approved').order('created_at', { ascending: false }).limit(12), loadStats()]);
if (error) return;
renderHome(data || []);
try { localStorage.setItem('smcole_rv_home', JSON.stringify({ rows: data || [], stats, at: Date.now() })); } catch (e) {}
} catch (e) {}
}
async function loadList(more) {
if (busy) return; busy = true;
const btn = $('rvLoadMore');
try {
const from = more ? list.length : 0;
const { data, error } = await db().from('site_reviews').select(COLS).eq('status', 'approved').order('created_at', { ascending: false }).range(from, from + PAGE - 1);
if (error) throw error;
list = more ? list.concat(data || []) : (data || []);
loadedAll = (data || []).length < PAGE;
$('rvList').innerHTML = list.map(card).join('');
$('rvEmpty').hidden = list.length > 0;
btn.hidden = loadedAll;
} catch (e) { if (!list.length) $('rvEmpty').hidden = false; }
busy = false;
}
// ✍️ الفورم
function setPick(v) {
myRating = v;
page.querySelectorAll('#rvPick button').forEach(b => b.classList.toggle('on', Number(b.dataset.v) <= v));
$('rvPickLbl').textContent = v ? LBL[v] : 'اختار عدد النجوم';
}
page.querySelectorAll('#rvPick button').forEach(b => {
b.addEventListener('click', () => setPick(Number(b.dataset.v)));
b.addEventListener('mouseenter', () => page.querySelectorAll('#rvPick button').forEach(x => x.classList.toggle('on', Number(x.dataset.v) <= Number(b.dataset.v))));
});
$('rvPick').addEventListener('mouseleave', () => setPick(myRating));
$('rvText').addEventListener('input', () => { $('rvLen').textContent = $('rvText').value.length + ' / 500'; });
// ✍️ زرار "اكتب رأيك": لو مسجل → الفورم بيفتح تحته على طول — لو مش مسجل → شاشة الدخول
$('rvWriteBtn').addEventListener('click', () => {
if (!window.currentProfile) {
const a = document.querySelector('[data-auth-open="login"]');
if (typeof window.showAuthModal === 'function') window.showAuthModal('login'); else if (a) a.click();
return;
}
const f = $('rvFormCard');
f.hidden = !f.hidden;
if (!f.hidden) { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => $('rvText').focus({ preventScroll: true }), 350); }
});
// العميل يقدر يكتب أكتر من تقييم — الفورم بيبدأ فاضي كل مرة (كل تقييم جديد بيتراجع لوحده)
async function prepareForm() {}
$('rvSend').addEventListener('click', async () => {
const m = $('rvMsg'), btn = $('rvSend');
m.className = 'rv-msg';
if (!window.currentProfile) { m.textContent = 'سجّل دخولك الأول'; return; }
if (!myRating) { m.textContent = 'اختار عدد النجوم الأول ⭐'; return; }
const comment = $('rvText').value.trim();
if (comment.length < 5) { m.textContent = 'اكتب رأيك في كلمتين على الأقل'; return; }
if (btn.disabled) return;
btn.disabled = true; m.textContent = '';
let d = null;
try {
const r = await db().functions.invoke('support-chat', { body: { action: 'review_submit', rating: myRating, comment } });
d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
} catch (e) { d = null; }
btn.disabled = false;
if (d && d.ok) {
m.className = 'rv-msg ok';
m.textContent = '✅ شكراً ليك! تقييمك وصل وهيظهر للناس بعد المراجعة';
setPick(0); $('rvText').value = ''; $('rvLen').textContent = '0 / 500';
} else m.textContent = (d && d.message) || 'تعذر إرسال التقييم — حاول تاني';
});
$('rvLoadMore').addEventListener('click', () => loadList(true));
// 🗑️ مسح تقييم (للأدمن بس — والسيرفر بيتأكد إنه أدمن)
$('rvList').addEventListener('click', async (e) => {
const b = e.target.closest('[data-del]');
if (!b || !window.isAdminUser) return;
const ok = window.smConfirm ? await window.smConfirm('مسح التقييم ده نهائياً؟') : confirm('مسح التقييم ده نهائياً؟');
if (!ok) return;
const { error } = await db().from('site_reviews').delete().eq('id', b.dataset.del);
if (error) { alert('خطأ: ' + error.message); return; }
list = list.filter(r => String(r.id) !== String(b.dataset.del));
$('rvList').innerHTML = list.map(card).join('');
try { localStorage.removeItem('smcole_rv_home'); } catch (x) {}
loadStats(); loadHome();
});
// فتح الصفحة
const open = () => window.__navigateTo('reviews', page, true);
if (fab) fab.addEventListener('click', open);
const ml = $('reviewsMenuLink'); if (ml) ml.addEventListener('click', (e) => { e.preventDefault(); open(); });
const hm = $('rvHomeMore'); if (hm) hm.addEventListener('click', open);
// 🛡️ للأدمن بس: التقييمات المستنية (نشر = بيظهر للناس / حذف = بيتمسح نهائياً) — مرة واحدة لكل تقييم
async function loadPending() {
const box = $('rvAdmin');
if (!box) return;
if (!window.isAdminUser) { box.hidden = true; return; }
box.hidden = false;
try {
const { data, error } = await db().from('site_reviews').select(COLS + ',status').eq('status', 'pending').order('created_at', { ascending: false }).limit(50);
if (error) throw error;
const rows = data || [];
$('rvAdminCount').textContent = rows.length;
$('rvAdminList').innerHTML = rows.length ? rows.map(r =>
'<div class="rv-adm" data-id="' + esc(r.id) + '"><div class="rv-adm-body"><b>' + esc(r.display_name) + '</b><span class="rv-stars">' + stars(Number(r.rating) || 0) + '</span> <small>' + esc(ago(r.created_at)) + '</small><p>' + esc(r.comment) + '</p></div>' +
'<div class="rv-adm-btns"><button type="button" class="ok" data-act="ok"><i class="fas fa-check"></i> نشر</button><button type="button" class="del" data-act="del"><i class="fas fa-trash"></i> حذف</button></div></div>').join('')
: '<div class="rv-adm-empty">✅ مفيش تقييمات مستنية — كله اتراجع</div>';
} catch (e) { $('rvAdminList').innerHTML = '<div class="rv-adm-empty">تعذر تحميل التقييمات المستنية</div>'; }
}
$('rvAdminList').addEventListener('click', async (e) => {
const b = e.target.closest('[data-act]');
if (!b || !window.isAdminUser) return;
const row = b.closest('.rv-adm'), id = row && row.dataset.id;
if (!id) return;
const del = b.dataset.act === 'del';
if (del) { const ok = window.smConfirm ? await window.smConfirm('حذف التقييم ده نهائياً؟') : confirm('حذف التقييم ده نهائياً؟'); if (!ok) return; }
row.querySelectorAll('button').forEach(x => { x.disabled = true; });
let err = null;
try {
if (del) { const { error } = await db().from('site_reviews').delete().eq('id', id); err = error; }
else { const { data, error } = await db().rpc('smcole_review_set', { p_id: Number(id), p_approve: true }); err = error || (data && data.ok === false ? { message: 'التقييم ده اتراجع قبل كده' } : null); }
} catch (x) { err = x; }
if (err) { alert('خطأ: ' + (err.message || err)); }
try { localStorage.removeItem('smcole_rv_home'); } catch (x) {}
loadPending(); loadStats(); loadList(false); loadHome();
});
window.__onReviewsOpen = function () { loadStats(); loadList(false); prepareForm(); loadPending(); };
// الرئيسية: بعد ما الصفحة تحمل (من غير ما تأخر أي حاجة)
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
idle(() => loadHome());
})();

// ===================== 🎬 فيديوهات موشن جرافيك (خدمة يدوية) =====================
// العروض = خدمات في جدول الخدمات (قسم "موشن جرافيك") → السعر والوصف بيتعدلوا من لوحة الأدمن
// الطلب بيعدّي على نفس نظام الطلبات بالظبط (خصم من الرصيد + رسالة تليجرام بزرار بدء التنفيذ/الإلغاء + استرجاع لو اتلغى)
(function motionUI() {
const $ = (id) => document.getElementById(id);
const page = $('motionPage'), fab = $('mgFab');
if (!page || !fab) return;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let offers = null, videos = null, chosen = null, skipScript = false;
fab.addEventListener('click', () => window.__navigateTo('motion', page, true));
const egp = (n) => window.__mon(n, 'EGP').replace(/\.00(?= |$)/, '');
window.addEventListener('sm-fx', () => { if (offers) renderOffers(); if (chosen) $('mgTotal').textContent = egp(offerPrice(chosen)); });
const offerPrice = (o) => (Number(o.price_per_thousand) || 0) / (Number(o.price_base) || 1);
function descLines(d) { return String(d || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 8); }
function renderOffers() {
const box = $('mgOfferCards');
if (!offers) return;
if (!offers.length) { box.innerHTML = '<div class="mg-vid-empty"><i class="fas fa-clock"></i> العروض هتكون متاحة قريب</div>'; return; }
const fromEl = $('mgFromPrice'); if (fromEl) fromEl.textContent = egp(Math.min.apply(null, offers.map(offerPrice)));
const bestIdx = offers.length >= 3 ? 1 : offers.length - 1; // الباقة اللي في النص = الأكثر طلباً
box.innerHTML = offers.map((o, i) => '<div class="mg-offer' + (i === bestIdx && offers.length > 1 ? ' best' : '') + '">' +
'<div class="ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.2h18v8.3a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5z" fill="#fff"/><path d="M2.75 9.3 2.2 7.1a1.5 1.5 0 0 1 1.1-1.82L16.2 2.06a1.5 1.5 0 0 1 1.82 1.1l.55 2.2z" fill="#fff"/><path d="M5.6 4.6 8.3 7.9M9.4 3.65l2.7 3.3M13.2 2.7l2.7 3.3" stroke="#7C3AED" stroke-width="1.6" stroke-linecap="round"/><path d="M10.2 13.2v4.6l3.9-2.3z" fill="#EC4899"/></svg></div><h3>' + esc(o.name) + '</h3>' +
'<div class="pr">' + egp(offerPrice(o)) + '</div><div class="pr-sub">للفيديو الواحد</div>' +
'<ul>' + descLines(o.description).map(l => '<li><i class="fas fa-circle-check"></i> ' + esc(l.replace(/^[^\p{L}\p{N}]+/u, '')) + '</li>').join('') + '</ul>' +
'<button type="button" class="mg-submit go" data-i="' + i + '"><i class="fas fa-cart-shopping"></i> اطلب العرض ده</button></div>').join('');
box.querySelectorAll('.go').forEach(b => b.addEventListener('click', () => chooseOffer(offers[Number(b.dataset.i)])));
}
function chooseOffer(o) {
chosen = o;
$('mgFormSec').style.display = '';
$('mgFormOffer').textContent = o.name;
$('mgTotal').textContent = egp(offerPrice(o));
$('mgMsg').textContent = '';
setTimeout(() => $('mgFormSec').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
setTimeout(() => { try { $('mgTitle').focus({ preventScroll: true }); } catch (e) {} }, 500);
}
function renderVideos() {
const box = $('mgVideos');
if (!videos) return;
if (!videos.length) { $('mgWorks').style.display = 'none'; return; }
$('mgWorks').style.display = '';
box.innerHTML = videos.map(v => '<div class="mg-vid" data-id="' + esc(v.id) + '" role="button" tabindex="0"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg"><span class="pl"><i class="fas fa-play"></i></span><span class="tt">' + esc(v.title) + '</span></div>').join('');
box.querySelectorAll('.mg-vid').forEach(el => el.addEventListener('click', () => openPlayer(el.dataset.id)));
}
function openPlayer(id) {
if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
$('mgPlayerFrame').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="فيديو"></iframe><div class="mg-shield-br"></div>';
$('mgPlayerBg').classList.add('show');
}
function closePlayer() { $('mgPlayerBg').classList.remove('show'); $('mgPlayerFrame').innerHTML = ''; }
$('mgPlayerX').addEventListener('click', closePlayer);
$('mgPlayerBg').addEventListener('click', (e) => { if (e.target === $('mgPlayerBg')) closePlayer(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('mgPlayerBg').classList.contains('show')) closePlayer(); });
$('mgHeroCta').addEventListener('click', (e) => { e.preventDefault(); $('mgOffers').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
const setSkip = (on) => { skipScript = on; $('mgScript').style.display = on ? 'none' : ''; $('mgSkipNote').style.display = on ? '' : 'none'; $('mgSkipScript').style.display = on ? 'none' : ''; if (on) $('mgScript').value = ''; };
$('mgSkipScript').addEventListener('click', () => setSkip(true));
$('mgUndoSkip').addEventListener('click', () => setSkip(false));
window.__onMotionOpen = async function () {
window.scrollTo(0, 0);
if (!offers) {
try {
const { data } = await getSupabase().from('services').select('id,name,price_per_thousand,price_base,description,icon,sort_order').eq('category', 'موشن جرافيك').eq('is_hidden', false).order('price_per_thousand', { ascending: true });
offers = data || [];
} catch (e) { offers = []; }
renderOffers();
}
if (!videos) {
try {
const r = await getSupabase().functions.invoke('smm-api', { body: { action: 'motion_videos' } });
videos = (r.data && Array.isArray(r.data.videos)) ? r.data.videos : [];
} catch (e) { videos = []; }
renderVideos();
}
};
$('mgSubmit').addEventListener('click', async () => {
const btn = $('mgSubmit'), msg = $('mgMsg');
msg.className = 'profile-msg dep-msg-slot err'; msg.textContent = '';
if (!chosen) { msg.textContent = 'اختار العرض الأول'; return; }
const title = $('mgTitle').value.trim(), idea = $('mgIdea').value.trim(), script = skipScript ? '' : $('mgScript').value.trim();
if (title.length < 2) { msg.textContent = '⚠️ اكتب عنوان الفيديو'; $('mgTitle').focus(); return; }
if (idea.length < 5) { msg.textContent = '⚠️ اكتب فكرة الفيديو والتفاصيل'; $('mgIdea').focus(); return; }
if (!window.currentProfile && !(await window.__needProfile())) return;
const price = offerPrice(chosen);
if (!(await smConfirm('تأكيد طلب الفيديو؟\n\n' + chosen.name + '\nالإجمالي: ' + egp(price) + '\n\nالمبلغ هيتخصم من رصيدك — ولو الطلب اتلغى بيرجعلك كامل.'))) return;
if (btn.disabled) return;
btn.disabled = true; btn.querySelector('span').textContent = 'جاري إرسال الطلب...';
let d = null;
try {
const r = await getSupabase().functions.invoke('smm-api', { body: { action: 'order', service_id: chosen.id, service_number: chosen.id, quantity: 1, link: 'motion', motion_title: title, motion_idea: idea, motion_script: script } });
d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
} catch (e) { d = null; }
btn.disabled = false; btn.querySelector('span').textContent = 'تأكيد الطلب';
if (d && d.ok) {
try { window.smSound && window.smSound.purchase(); } catch (e) {}
msg.className = 'profile-msg dep-msg-slot';
msg.innerHTML = '<div class="bn-ok"><i class="fas fa-circle-check"></i><div><b>✅ تم استلام طلبك — رقم الطلب #' + esc(d.order_id) + '</b><span>هنبدأ في فيديوك ونبعتلك رابط التحميل في رسائل الدعم أول ما يخلص. تقدر تتابع الطلب من «طلباتي».</span></div></div>';
userToast('✅ تم استلام طلب الفيديو — رقم الطلب #' + d.order_id, 'ok');
$('mgTitle').value = ''; $('mgIdea').value = ''; $('mgScript').value = ''; setSkip(false);
if (window.refreshUserUI) window.refreshUserUI();
} else if (d && d.error === 'insufficient') {
msg.innerHTML = '⚠️ رصيدك مش كفاية للطلب ده — <a href="#" id="mgGoPay">اشحن رصيدك من هنا</a>';
const a = $('mgGoPay'); if (a) a.addEventListener('click', (e) => { e.preventDefault(); window.__navigateTo('payment', document.getElementById('paymentPage'), true); });
} else {
msg.textContent = '❌ ' + ((d && d.message) || 'تعذر إرسال الطلب — حاول تاني');
}
});
})();

// ===================== 💳 فيزا / ماستركارد (تحويل مباشر لصفحة الدفع — تأكيد يدوي) =====================
// العميل بيختار المبلغ → السيرفر بيسجل طلب إيداع "قيد المراجعة" + التليجرام → العميل بيتحوّل لصفحة الدفع على طول
// الرصيد مبيتضافش غير لما الأدمن يأكد الدفع من التليجرام أو لوحة الأدمن
(function visaUI() {
const $ = (id) => document.getElementById(id);
const card = $('visaCard');
if (!card || !$('visaGo')) return;
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
$('visaMsg').textContent = '';
window.__navigateTo('deposit-visa', document.getElementById('depositPage'), true);
});
// 💳 مبالغ ثابتة بس (كل مبلغ ليه رابط دفع خاص بيه من كاشير)
const chips = document.querySelectorAll('#visaChips [data-amt]');
// 🔗 صفحة الدفع الخاصة بكل مبلغ (العميل بيتحوّل عليها على طول بعد ما الطلب يتسجل)
const VISA_PAY = { 500: 'https://walid-salama.github.io/pay.html?s=4wesk', 800: 'https://walid-salama.github.io/pay.html?s=a4hcd', 1000: 'https://walid-salama.github.io/pay.html?s=9gycg' };
// 💸 رسوم الدفع بالكارت على العميل (نفس حسبة بوابة كاشير القديمة بالظبط: 2.5% + 2 جنيه + 14% ضريبة على الرسوم + 5 جنيه سحب)
const vF = { pct: 2.5, fixed: 2, vat: 14, payout: 5 };
const vR2 = (n) => Math.round(n * 100) / 100;
const vNetOf = (g) => { const fee = vR2(vR2(g * vF.pct / 100) + vF.fixed); return vR2(g - fee - vR2(fee * vF.vat / 100) - vF.payout); };
const vGross = (net) => { const k = 1 - (vF.pct / 100) * (1 + vF.vat / 100); let g = Math.ceil(((net + vF.fixed * (1 + vF.vat / 100) + vF.payout) / k) * 100 - 1e-6) / 100; for (let i = 0; i < 100 && vNetOf(g) < net; i++) g = vR2(g + 0.01); return vR2(g); };
const vMoney = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
const feeShow = () => {
const box = $('visaFeeBox'); if (!box) return;
const a = Number($('visaAmount').value);
if (![500, 800, 1000].includes(a)) { box.style.display = 'none'; return; }
const g = Math.ceil(vGross(a) - 1e-9); // رقم صحيح (تقريب لفوق) عشان العميل ما يتلخبطش: 523 / 831 / 1037
box.innerHTML = '<div><span>هيتضاف لرصيدك</span><b>' + vMoney(a) + ' جنيه</b></div><div><span>رسوم الدفع بالكارت</span><b>' + vMoney(g - a) + ' جنيه</b></div><div class="tot"><span>الإجمالي اللي هتدفعه</span><b>' + vMoney(g) + ' جنيه</b></div>';
box.style.display = '';
};
chips.forEach(b => b.addEventListener('click', () => { $('visaAmount').value = b.dataset.amt; chips.forEach(x => x.classList.toggle('on', x === b)); $('visaMsg').textContent = ''; feeShow(); }));
// لو رجع بزرار الرجوع من صفحة الدفع → الزرار يرجع جاهز
window.addEventListener('pageshow', (ev) => { if (ev.persisted) { const b = $('visaGo'); if (b) { b.disabled = false; b.querySelector('span').textContent = 'ادفع الآن'; } } });
$('visaGo').addEventListener('click', async () => {
const btn = $('visaGo'), msg = $('visaMsg');
const amount = Number($('visaAmount').value);
msg.className = 'profile-msg dep-msg-slot err';
if (![500, 800, 1000].includes(amount)) { msg.textContent = 'اختار المبلغ الأول: 500 أو 800 أو 1000 جنيه'; return; }
if (btn.disabled) return;
btn.disabled = true; btn.querySelector('span').textContent = 'جاري تجهيز الدفع...'; msg.textContent = '';
let d = null;
try {
const r = await getSupabase().functions.invoke('support-chat', { body: { action: 'visa_request', amount } });
d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
} catch (e) { d = null; }
if (d && d.ok && VISA_PAY[amount]) {
// الطلب اتسجل (والأدمن جاله على التليجرام) → صفحة الدفع الخاصة بالمبلغ على طول
btn.querySelector('span').textContent = 'جاري تحويلك لصفحة الدفع...';
$('visaAmount').value = ''; chips.forEach(x => x.classList.remove('on')); feeShow();
location.href = VISA_PAY[amount];
setTimeout(() => { btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن'; }, 8000);
return;
}
btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن';
if (d && d.error === 'pending') {
// عنده طلب فيزا مفتوح بنفس المبلغ → صفحة الدفع بتاعته على طول (من غير الدعم)
const pa = Number(d.amount);
if (pa === amount && VISA_PAY[pa]) {
btn.disabled = true; btn.querySelector('span').textContent = 'جاري تحويلك لصفحة الدفع...';
location.href = VISA_PAY[pa];
setTimeout(() => { btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن'; }, 8000);
return;
}
msg.textContent = VISA_PAY[pa] ? ('⏳ عندك طلب دفع بالفيزا بمبلغ ' + pa + ' جنيه لسه مفتوح — اختار ' + pa + ' عشان تكمّل دفعه، أو استنى لما يتراجع') : '⏳ عندك طلب دفع بالفيزا لسه مفتوح — استنى لما يتراجع وبعدها تقدر تطلب تاني';
userToast(msg.textContent, 'info');
} else {
msg.textContent = (d && d.message) || 'تعذر إرسال الطلب — حاول تاني';
}
});
})();

// ===================== 🌍 تحويل من الدول العربية (فودافون كاش — يدوي من الدعم) =====================
// العميل بيختار بلده ويكتب المبلغ → السيرفر بيسجل طلب إيداع "قيد المراجعة" ويبعت رسالة في شات الدعم + التليجرام
// الرصيد مبيتضافش غير لما الأدمن يأكد إن التحويل وصل (من التليجرام أو لوحة الأدمن)
(function arabUI() {
const $ = (id) => document.getElementById(id);
const card = $('arabCard');
if (!card || !$('arabGo')) return;
let country = '';
const minAmt = () => (window.pmMin ? window.pmMin('arab', 100) : 100) || 100;
card.addEventListener('click', async () => {
if (!window.currentProfile && !(await window.__needProfile())) return;
$('arabMsg').textContent = '';
const mn = minAmt(); $('arabMinLbl').textContent = mn + ' جنيه'; $('arabAmount').placeholder = 'أقل مبلغ ' + mn; $('arabAmount').min = mn;
window.__navigateTo('deposit-arab', document.getElementById('depositPage'), true);
});
document.querySelectorAll('#arabCountries [data-c]').forEach(b => b.addEventListener('click', () => {
country = b.dataset.c;
document.querySelectorAll('#arabCountries [data-c]').forEach(x => x.classList.toggle('on', x === b));
}));
$('arabCopyBtn').addEventListener('click', async () => {
const v = $('arabCopyBtn').dataset.copy;
try { await navigator.clipboard.writeText(v); }
catch (e) { const ta = document.createElement('textarea'); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove(); }
userToast('📋 تم نسخ الرقم: ' + v, 'ok');
});
$('arabGo').addEventListener('click', async () => {
const btn = $('arabGo'), msg = $('arabMsg');
const amount = Math.round(parseFloat($('arabAmount').value) * 100) / 100;
const mn = minAmt();
msg.className = 'profile-msg dep-msg-slot err';
if (!country) { msg.textContent = 'اختار بلدك الأول'; return; }
if (!(amount > 0)) { msg.textContent = 'اكتب المبلغ اللي عايز تشحنه'; return; }
if (amount < mn) { msg.textContent = 'أقل مبلغ للشحن ' + mn + ' جنيه'; return; }
if (btn.disabled) return;
btn.disabled = true; btn.querySelector('span').textContent = 'جاري الإرسال...'; msg.textContent = '';
let d = null;
try {
const r = await getSupabase().functions.invoke('support-chat', { body: { action: 'arab_request', amount, country } });
d = r.data;
if (r.error) { try { d = await r.error.context.json(); } catch (e) { d = null; } }
} catch (e) { d = null; }
btn.disabled = false; btn.querySelector('span').textContent = 'ادفع الآن';
if (d && d.ok) {
$('arabAmount').value = '';
msg.className = 'profile-msg dep-msg-slot';
msg.innerHTML = '<div class="bn-ok"><i class="fas fa-circle-check"></i><div><b>✅ تم إرسال طلبك للدعم الفني</b><span>بيانات التحويل هتوصلك في رسائل الدعم خلال دقايق — وأول ما التحويل يوصل الرصيد هيتضاف لحسابك</span><span><a href="#" id="arabOpenSupport">افتح رسائل الدعم</a></span></div></div>';
const a = $('arabOpenSupport');
if (a) a.addEventListener('click', (e) => { e.preventDefault(); window.__navigateTo('support', document.getElementById('supportPage'), true); });
userToast('✅ تم إرسال طلبك — بيانات التحويل هتوصلك في رسائل الدعم', 'ok');
if (window.loadUserTransactions) window.loadUserTransactions();
} else {
msg.textContent = (d && d.message) || 'تعذر إرسال الطلب — حاول تاني';
}
});
})();

// ===================== 🔌 مفتاح الـ API (صفحة حسابي) =====================
(function apiKeyUI() {
const $ = (id) => document.getElementById(id);
if (!$('apiSection')) return;
$('apiUrlVal').textContent = SUPABASE_URL + '/functions/v1/api';
document.querySelectorAll('#apiSection .api-copy').forEach(b => b.addEventListener('click', async () => {
const v = ($(b.dataset.copyFrom) || {}).textContent || '';
try { await navigator.clipboard.writeText(v); } catch (e) { const t = document.createElement('textarea'); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove(); }
b.classList.add('copied'); setTimeout(() => b.classList.remove('copied'), 1200);
userToast('📋 تم النسخ', 'ok');
}));
let hasKey = false;
const setBtn = () => { $('apiKeyNewBtn').querySelector('span').textContent = hasKey ? 'تغيير المفتاح' : 'إنشاء مفتاح API'; };
window.__loadApiKeyInfo = async function () {
try {
const { data, error } = await sb.rpc('smcole_api_key_info');
if (error) { $('apiKeyVal').textContent = 'الـ API هيتفعل قريب'; $('apiKeyNewBtn').disabled = true; return; }
$('apiKeyNewBtn').disabled = false;
hasKey = !!(data && data.has_key);
$('apiKeyCopy').style.display = 'none';
$('apiKeyVal').textContent = hasKey ? data.hint : 'لسه معملتش مفتاح';
$('apiKeyNote').textContent = hasKey ? ('المفتاح شغال' + (data.last_used_at ? ' — آخر استخدام: ' + new Date(data.last_used_at).toLocaleString('ar-EG') : '') + '. المفتاح الكامل بيظهر مرة واحدة بس وقت إنشائه — لو ضاع منك اعمل مفتاح جديد.') : '';
setBtn();
} catch (e) {}
};
$('apiKeyNewBtn').addEventListener('click', async () => {
const btn = $('apiKeyNewBtn');
if (btn.disabled) return;
if (hasKey && !await smConfirm('هيتعمل مفتاح جديد والمفتاح القديم هيتوقف فوراً — أي موقع مربوط بيه لازم تحدّثه. تكمل؟')) return;
btn.disabled = true;
try {
const { data, error } = await sb.rpc('smcole_api_key_new');
if (error || !data || !data.key) throw new Error(error ? error.message : 'تعذر إنشاء المفتاح');
hasKey = true; setBtn();
$('apiKeyVal').textContent = data.key;
$('apiKeyCopy').style.display = '';
$('apiKeyNote').textContent = '⚠️ انسخ المفتاح دلوقتي واحفظه في مكان آمن — مش هيظهر كامل تاني. ومتديهوش لحد: أي حد معاه المفتاح يقدر يطلب برصيدك.';
} catch (e) { userToast('❌ ' + e.message, 'err'); }
finally { btn.disabled = false; }
});
})();

initUserSystem();

// ⚠️ مهم: منستناش أي طلب لـ Supabase جوه الإشعار نفسه (ده كان بيعلّق الدخول والخروج والموقع كله)
// → بنأجل التحديث لحظة لحد ما Supabase يخلص، ولو جه كذا إشعار ورا بعض بنعمل تحديث واحد بس
let __authRefreshTimer = null;
sb.auth.onAuthStateChange((event, session) => {
// Supabase بيبعت "SIGNED_IN" مع كل تحديث للصفحة وكل رجوع للموقع حتى لو مفيش حاجة اتغيرت
// → منعيدش تحميل كل حاجة إلا لو الحساب نفسه اتغير (دخول جديد / خروج / تعديل)
// التجديد خلص بعد ما الصفحة فتحت والحساب لسه مش ظاهر → نحمّله فوراً
if (event === 'TOKEN_REFRESHED' && session && session.user && !currentUser) { refreshUserUI(); return; }
if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return; // أول تحميل بيتعمل من initUserSystem
if (event === 'SIGNED_IN' && session && session.user && currentUser && currentUser.id === session.user.id && (currentProfile || window.isAdminUser)) return;
clearTimeout(__authRefreshTimer);
__authRefreshTimer = setTimeout(async () => {
// لو فيه تحديث شغال (زي اللي بيعمله زرار الدخول نفسه) نستناه — ولو جاب نفس الحساب منعيدش تاني
if (window.__ruiBusy) { try { await window.__ruiBusy; } catch (e) {} }
if (event === 'SIGNED_IN' && session && session.user && currentUser && currentUser.id === session.user.id && (currentProfile || window.isAdminUser)) return;
refreshUserUI();
}, 50);
});
})();
