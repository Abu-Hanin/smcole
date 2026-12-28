
let currentCurrency = 'USD';
let exchangeRate = 48.5;
try {
const savedCurrency = localStorage.getItem('smcole_currency_en');
if (savedCurrency === 'USD' || savedCurrency === 'EGP') currentCurrency = savedCurrency;
else currentCurrency = 'USD';
} catch(e) { currentCurrency = 'USD'; }
let favorites = [];
try {
const stored = localStorage.getItem('smcole_favorites');
if (stored) favorites = JSON.parse(stored);
if (!Array.isArray(favorites)) favorites = [];
} catch(e) { favorites = []; }
let globalServicesList = [];

window.siteSettings = {
site_name: 'SMCOLE',
site_description: 'افضل وارخص موقع تزويد متابعين ومشاهدات مصريين وعرب',
support_phone: '201154846407',
purchase_phone: '201154846407',
site_url: 'https://smcole.com',
promo_text: 'عايز تكبر على السوشيال ميديا وتوصل للشهرة؟\nخدماتنا تساعدك على تحقيق نمو حقيقي وزيادة التفاعل بطريقة احترافية وآمنة!',
vodafone_number: '01001606298',
binance_id: '746211155',
usdt_address: 'TKBAMK8gPsZnVnW8PU8XSteExbidVFPU4D',
instapay_number: '01001606298',
redot_number: '1770425974',
logo_vodafone: null,
logo_binance: null,
logo_usdt: null,
logo_instapay: null,
logo_redot: null,
active_users_override: null,
completed_orders_override: null,
exchange_rate: null
};
let siteSettings = window.siteSettings;

function saveFavorites() { localStorage.setItem('smcole_favorites', JSON.stringify(favorites)); }
function isFavorite(id) { return favorites.includes(id); }
function addFavorite(id) { if (!favorites.includes(id)) { favorites.push(id); saveFavorites(); } }
function removeFavorite(id) { favorites = favorites.filter(x => x !== id); saveFavorites(); }
function toggleFavorite(serviceId, btnElement) {
if (isFavorite(serviceId)) {
removeFavorite(serviceId);
if (btnElement) { btnElement.classList.remove('active'); btnElement.innerHTML = '<i class="far fa-heart"></i>'; }
} else {
addFavorite(serviceId);
if (btnElement) { btnElement.classList.add('active'); btnElement.innerHTML = '<i class="fas fa-heart"></i>'; }
}
if (window.__currentRoute === 'favorites' && window.__renderFavs) window.__renderFavs(); // القايمة بتتحدّث على طول وهو جوه المفضلة بس (من غير تحميل خدمات زيادة)
updateFavoriteButtonsInAllCards();
}
function updateFavoriteButtonsInAllCards() {
document.querySelectorAll('.service-card').forEach(card => {
const serviceId = card.getAttribute('data-service-id');
const favBtn = card.querySelector('.favorite-btn');
if (serviceId && favBtn) {
if (isFavorite(serviceId)) { favBtn.classList.add('active'); favBtn.innerHTML = '<i class="fas fa-heart"></i>'; }
else { favBtn.classList.remove('active'); favBtn.innerHTML = '<i class="far fa-heart"></i>'; }
}
});
}
async function fetchExchangeRate() {
if (siteSettings.exchange_rate !== null && siteSettings.exchange_rate !== undefined && parseFloat(siteSettings.exchange_rate) > 0) {
exchangeRate = parseFloat(siteSettings.exchange_rate);
updateAllPrices();
if (window.refreshBalanceUI) window.refreshBalanceUI();
if (window.refreshCurrencyButtons) window.refreshCurrencyButtons();
return;
}
// نفس سعر الصرف اللي السيرفر حسب بيه الأسعار → السعر بالدولار يطلع مظبوط 100%
if (siteSettings.last_fx && parseFloat(siteSettings.last_fx) > 0) {
exchangeRate = parseFloat(siteSettings.last_fx);
updateAllPrices();
if (window.refreshBalanceUI) window.refreshBalanceUI();
if (window.refreshCurrencyButtons) window.refreshCurrencyButtons();
return;
}
try {
const response = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
if (!response.ok) throw new Error();
const data = await response.json();
const egpRate = data.usd?.egp;
if (egpRate && typeof egpRate === 'number' && egpRate > 0) exchangeRate = egpRate;
else throw new Error();
} catch(e) { exchangeRate = 50; }
updateAllPrices();
if (window.refreshBalanceUI) window.refreshBalanceUI();
if (window.refreshCurrencyButtons) window.refreshCurrencyButtons();
}
function formatNumberNoCommas(value, isUSD) {
// الأسعار الصغيرة (خدمات API) تظهر بدقة أكبر بدل ما تبان صفر
if (value > 0 && value < 1) return value.toFixed(value < 0.01 ? 6 : value < 0.1 ? 4 : 3).replace(/0+$/, '').replace(/\.$/, '');
if (isUSD) return value.toFixed(2);
if (Number.isInteger(value)) return value.toString();
return value.toFixed(2);
}
window.formatNumberNoCommas = formatNumberNoCommas;
function updateAllPrices() {
document.querySelectorAll('.service-card').forEach(card => {
const priceSpan = card.querySelector('.price-value');
const currencySpan = card.querySelector('.price-currency');
const originalPrice = parseFloat(priceSpan?.getAttribute('data-original-price'));
if (!isNaN(originalPrice) && priceSpan) {
let displayPrice = originalPrice;
if (currentCurrency === 'USD') { displayPrice = originalPrice / exchangeRate; currencySpan.innerText = ''; }
else { displayPrice = originalPrice; currencySpan.innerText = 'جنيه'; }
if (currentCurrency === 'USD') priceSpan.innerText = '$' + formatNumberNoCommas(displayPrice, true);
else priceSpan.innerText = formatNumberNoCommas(displayPrice, false);
}
});
document.querySelectorAll('.service-card .quantity-input').forEach(input => {
const event = new Event('input', { bubbles: true });
input.dispatchEvent(event);
});
}
function setCurrency(currency) {
currentCurrency = currency;
localStorage.setItem('smcole_currency_en', currency);
updateAllPrices();
if (window.__onCurrencyChange) window.__onCurrencyChange();
if (window.refreshBalanceUI) window.refreshBalanceUI();
if (window.refreshCurrencyButtons) window.refreshCurrencyButtons();
}
window.setCurrency = setCurrency;
// بيعرض أي مبلغ بالعملة المختارة (keep = يفضل بعملته الأصلية زي الإيداعات)
window.__mon = function (a, c, keep) {
var v = Number(a) || 0, usd = c === 'USD', to = keep ? usd : currentCurrency === 'USD';
if (usd !== to) v = to ? v / exchangeRate : v * exchangeRate;
var t = v > 0 && v < 0.01 ? formatNumberNoCommas(v, true) : v.toFixed(2);
return to ? '$' + t : t + ' EGP';
};
window.__monH = function (a, c) { return '<span data-mon="' + (Number(a) || 0) + '|' + (c === 'USD' ? 'USD' : 'EGP') + '">' + window.__mon(a, c) + '</span>'; };
window.addEventListener('sm-fx', function () { document.querySelectorAll('[data-mon]').forEach(function (el) { var p = el.getAttribute('data-mon').split('|'); el.textContent = window.__mon(p[0], p[1]); }); });


function applySiteNameToAll() {
const name = siteSettings.site_name || 'SMCOLE';
document.querySelectorAll('[data-site-name]').forEach(el => {
el.textContent = name;
el.setAttribute('data-text', name); // للمعة اللي بتعدي على الاسم الـ 3D
});
}
window.applySiteNameToAll = applySiteNameToAll;

// 💳 لوجوهات طرق الدفع بألوان كل منصة (SVG حاد على أي شاشة) — نفس اللوجو في الرئيسية وصفحة الدفع وصفحة الإيداع
const PAY_MARK = {
vodafone: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="21" fill="#fff"/><path d="M35.6 15.6c-8.9 1.1-14.6 8-14.6 16.4 0 7.3 5.5 12.6 12 12.6 5.8 0 10.2-4.4 10.2-9.9 0-6.4-5.1-9.3-9.5-9.2-.2-4.8 3.1-8.5 6.9-9.9-1.5-.2-3.3-.2-5 0z" fill="#E60000"/></svg>',
binance: '<svg viewBox="0 0 600 600" aria-hidden="true"><g fill="#F3C52A"><path d="M300 70L440 213 390 262 300 175 210 262 160 213z"/><path d="M300 530L440 387 390 338 300 425 210 338 160 387z"/><path d="M70 300L122 248 174 300 122 352z"/><path d="M248 300L300 248 352 300 300 352z"/><path d="M426 300L478 248 530 300 478 352z"/></g></svg>',
usdt: '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#fff" d="M17 16h30v8.2H36.3v4.9c7.9.4 13.7 2.1 13.7 4.2s-5.8 3.8-13.7 4.2V50h-8.6V37.5C19.8 37.1 14 35.4 14 33.3s5.8-3.8 13.7-4.2v-4.9H17z"/><ellipse cx="32" cy="33.3" rx="13.6" ry="2.4" fill="none" stroke="#1B8A66" stroke-width="1.6"/></svg>',
instapay: '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#fff" d="M37.5 9 17 36.5h12.8L25.5 55 47 27.2H34.2z"/><circle cx="48.5" cy="15.5" r="5.5" fill="#FF8A00"/></svg>',
redot: '<svg viewBox="0 0 512 512" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="M75 437V257A188 188 0 1 1 263 445H83Q75 445 75 437ZM157 445V257A106 106 0 1 1 263 363H218V445ZM218 302V257A45 45 0 1 1 263 302Z"/></svg>'
};
window.PAY_MARK = PAY_MARK;
function applyPaymentLogos() {
// لوجو الطريقة في كل مكان (الرئيسية — صفحة طرق الدفع — صفحة الإيداع)
Object.keys(PAY_MARK).forEach(method => {
document.querySelectorAll('img[data-pay-logo="' + method + '"]').forEach(img => {
const box = img.parentElement;
if (!box || box.dataset.mark === '1') return;
box.dataset.mark = '1';
box.classList.add('pay-mark', 'pm-' + method);
box.innerHTML = PAY_MARK[method];
});
const wrap = document.getElementById('pscLogo' + method.charAt(0).toUpperCase() + method.slice(1));
if (wrap && wrap.dataset.mark !== '1') { wrap.dataset.mark = '1'; wrap.classList.add('pay-mark', 'pm-' + method); wrap.innerHTML = PAY_MARK[method]; }
document.querySelectorAll('.deposit-brand-logo.' + method).forEach(el => {
if (el.dataset.mark === '1') return;
el.dataset.mark = '1'; el.classList.add('pay-mark', 'pm-' + method); el.innerHTML = PAY_MARK[method];
});
});
}
function applyPaymentLogosLegacy() {
const map = [
{ key: 'logo_vodafone', wrapId: 'pscLogoVodafone', imgId: 'pscLogoVodafoneImg' },
{ key: 'logo_binance', wrapId: 'pscLogoBinance', imgId: 'pscLogoBinanceImg' },
{ key: 'logo_usdt', wrapId: 'pscLogoUsdt', imgId: 'pscLogoUsdtImg' },
{ key: 'logo_instapay', wrapId: 'pscLogoInstapay', imgId: 'pscLogoInstapayImg' },
{ key: 'logo_redot', wrapId: 'pscLogoRedot', imgId: 'pscLogoRedotImg' }
];
// نفس اللوجوهات في كروت الدفع اللي في الصفحة الرئيسية
map.forEach(m => {
const method = m.key.replace('logo_', '');
const url = siteSettings[m.key];
document.querySelectorAll('img[data-pay-logo="' + method + '"]').forEach(img => {
if (url) { img.src = url; img.hidden = false; img.parentElement.classList.add('has-img'); }
else { img.hidden = true; img.removeAttribute('src'); img.parentElement.classList.remove('has-img'); }
});
});
map.forEach(m => {
const url = siteSettings[m.key];
const wrap = document.getElementById(m.wrapId);
const img = document.getElementById(m.imgId);
if (!wrap || !img) return;
const textSpan = wrap.querySelector('.psc-logo-text');
if (url) {
img.src = url;
img.style.display = 'block';
if (textSpan) textSpan.style.display = 'none';
} else {
img.style.display = 'none';
img.removeAttribute('src');
if (textSpan) textSpan.style.display = '';
}
});
}
window.applyPaymentLogos = applyPaymentLogos;

window.applySiteSettings = function() {
const nameEl = document.getElementById('siteNameDisplay');
const descEl = document.getElementById('siteDescriptionDisplay');
const promoEl = document.getElementById('promoTextDisplay');
const footerName = document.getElementById('footerSiteName');
if (nameEl && siteSettings.site_name) nameEl.innerText = siteSettings.site_name;
// الجملة القديمة الافتراضية بتتعرض بالنسخة الجديدة (+ مصريين وعرب) — أي جملة تانية من الإعدادات بتتعرض زي ما هي
if (descEl && siteSettings.site_description) descEl.innerText = siteSettings.site_description.replace(/\s+/g, ' ').trim() === 'افضل وارخص موقع تزويد متابعين ومشاهدات' ? 'افضل وارخص موقع تزويد متابعين ومشاهدات مصريين وعرب' : siteSettings.site_description;
if (footerName && siteSettings.site_name) footerName.innerText = siteSettings.site_name;
if (promoEl && siteSettings.promo_text) {
const lines = String(siteSettings.promo_text).split('\n');
if (lines.length >= 2) {
promoEl.innerHTML = lines[0] + '<br><span>' + lines.slice(1).join('<br>') + '</span>';
} else {
promoEl.innerHTML = '<span>' + lines[0] + '</span>';
}
}
if (siteSettings.site_name) {
// عنوان الصفحة ثابت من الـ <title> (عشان جوجل يشوف كلمات السيو) — مبيتغيرش من إعدادات الأدمن
}
applySiteNameToAll();
applyPaymentLogos();
if (window.applyMaintenance) window.applyMaintenance();
const usersSpan = document.getElementById('usersCount');
const ordersSpan = document.getElementById('ordersCount');
if (siteSettings.active_users_override !== null && siteSettings.active_users_override !== undefined && usersSpan) {
usersSpan.innerText = siteSettings.active_users_override.toLocaleString('en-US');
}
if (siteSettings.completed_orders_override !== null && siteSettings.completed_orders_override !== undefined && ordersSpan) {
ordersSpan.innerText = siteSettings.completed_orders_override.toLocaleString('en-US');
}
const vNumEl = document.getElementById('vodafoneNumber');
const vCopyBtn = document.getElementById('vodafoneCopyBtn');
const vStep2 = document.getElementById('vodafoneNumberStep2');
if (siteSettings.vodafone_number) {
if (vNumEl) vNumEl.innerText = siteSettings.vodafone_number;
if (vCopyBtn) vCopyBtn.setAttribute('data-copy', siteSettings.vodafone_number);
if (vStep2) vStep2.innerText = siteSettings.vodafone_number;
// نفس الرقم في صفحة فودافون كاش التلقائي
const aNum = document.getElementById('vfaNumber'), aCopy = document.getElementById('vfaCopyBtn'), aStep2 = document.getElementById('vfaNumberStep2');
if (aNum) aNum.innerText = siteSettings.vodafone_number;
if (aCopy) aCopy.setAttribute('data-copy', siteSettings.vodafone_number);
if (aStep2) aStep2.innerText = siteSettings.vodafone_number;
}
const bNumEl = document.getElementById('binanceNumber');
const bCopyBtn = document.getElementById('binanceCopyBtn');
const bStep2 = document.getElementById('binanceIdStep2');
// QR كود Binance Pay (الأدمن بيرفعه من الإعدادات)
const bQrBox = document.getElementById('binanceQrBox'), bQrImg = document.getElementById('binanceQrImg');
if (bQrBox && bQrImg) {
const okQr = false; // QR باينانس اتشال (كان صورة بتتحمّل من السيرفر)
if (okQr) { if (bQrImg.getAttribute('src') !== siteSettings.binance_qr) bQrImg.src = siteSettings.binance_qr; bQrBox.hidden = false; }
else bQrBox.hidden = true;
}
if (siteSettings.binance_id) {
if (bNumEl) bNumEl.innerText = siteSettings.binance_id;
if (bCopyBtn) bCopyBtn.setAttribute('data-copy', siteSettings.binance_id);
if (bStep2) bStep2.innerText = siteSettings.binance_id;
}
const uAddrEl = document.getElementById('usdtAddress');
const uCopyBtn = document.getElementById('usdtCopyBtn');
if (uAddrEl && siteSettings.usdt_address) {
uAddrEl.innerText = siteSettings.usdt_address;
if (uCopyBtn) uCopyBtn.setAttribute('data-copy', siteSettings.usdt_address);
}
const ipNumEl = document.getElementById('instapayNumber');
const ipCopyBtn = document.getElementById('instapayCopyBtn');
const ipStep2 = document.getElementById('instapayNumberStep2');
if (siteSettings.instapay_number) {
if (ipNumEl) ipNumEl.innerText = siteSettings.instapay_number;
if (ipCopyBtn) ipCopyBtn.setAttribute('data-copy', siteSettings.instapay_number);
if (ipStep2) ipStep2.innerText = siteSettings.instapay_number;
}
const rpNumEl = document.getElementById('redotNumber');
const rpCopyBtn = document.getElementById('redotCopyBtn');
const rpStep2 = document.getElementById('redotNumberStep2');
if (siteSettings.redot_number) {
if (rpNumEl) rpNumEl.innerText = siteSettings.redot_number;
if (rpCopyBtn) rpCopyBtn.setAttribute('data-copy', siteSettings.redot_number);
if (rpStep2) rpStep2.innerText = siteSettings.redot_number;
}
};

// 🛠️ وضع الصيانة: شريط تنبيه + قفل أزرار الشراء
window.applyMaintenance = function() {
const on = siteSettings.maintenance === true;
document.body.classList.toggle('maintenance', on);
const msg = document.getElementById('maintStripMsg');
if (msg) msg.innerText = siteSettings.maintenance_message || 'بنحدّث الأسعار والخدمات — الطلبات متوقفة مؤقتاً وهترجع خلال وقت قصير';
const btn = document.getElementById('adminMaintBtn');
if (btn) {
btn.classList.toggle('on', on);
btn.innerHTML = on ? '<i class="fas fa-screwdriver-wrench"></i> الصيانة شغالة — اقفلها' : '<i class="fas fa-screwdriver-wrench"></i> وضع الصيانة';
}
};
// الموبايل بيوقف الاتصال المباشر لما الصفحة تبقى في الخلفية → أول ما العميل يرجع (أو النت يرجع) نتأكد من حالة الصيانة من السيرفر
// ولو الصيانة شغالة بنتأكد كل 15 ثانية، عشان أول ما تتشال تختفي عنده على طول
window.__recheckMaintenance = async function () {
try {
const pk = await window.__smPack({ mt: 1 });
const { data } = pk && pk.mt ? { data: pk.mt } : await getSupabase().from('site_settings').select('maintenance, maintenance_message').eq('id', 1).maybeSingle();
if (!data) return;
const on = data.maintenance === true;
if (on === (siteSettings.maintenance === true) && (data.maintenance_message || '') === (siteSettings.maintenance_message || '')) return;
siteSettings.maintenance = on;
siteSettings.maintenance_message = data.maintenance_message || '';
window.applyMaintenance();
} catch (e) {}
};
// 💳 طرق الدفع: بنجيب حالتها الحالية من السيرفر (سطر صغير) كل ما صفحة الدفع تتفتح
// عشان تظهر للكل زي ما الأدمن مفعّلها — حتى لو الجهاز عنده نسخة قديمة من الإعدادات أو التحميل الأول فشل
window.__refreshPaymentMethods = async function () {
try {
const pk = await window.__smPack({ pm: 1 });
const { data } = pk && pk.pm ? { data: pk.pm } : await getSupabase().from('site_settings').select('payment_methods, payment_min').eq('id', 1).maybeSingle();
if (!data) return;
siteSettings.payment_methods = (data.payment_methods && typeof data.payment_methods === 'object') ? data.payment_methods : {};
siteSettings.payment_min = (data.payment_min && typeof data.payment_min === 'object') ? data.payment_min : {};
if (window.applyPaymentMethods) window.applyPaymentMethods();
try { const c = JSON.parse(localStorage.getItem('smcole_settings_cache') || 'null'); if (c) { c.payment_methods = siteSettings.payment_methods; c.payment_min = siteSettings.payment_min; localStorage.setItem('smcole_settings_cache', JSON.stringify(c)); } } catch (e) {}
} catch (e) {}
};
// 📉 رجوع سريع (أقل من 30 ثانية في الخلفية) → الاتصال المباشر لسه شغال ومفيش داعي نسأل السيرفر — أكتر من كده بنتأكد زي الأول
let maintHiddenAt = 0;
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden') { maintHiddenAt = Date.now(); return; }
if (document.visibilityState === 'visible' && (!maintHiddenAt || Date.now() - maintHiddenAt >= 30000)) window.__recheckMaintenance();
});
window.addEventListener('online', () => window.__recheckMaintenance());
setInterval(() => { if (siteSettings.maintenance === true && document.visibilityState === 'visible') window.__recheckMaintenance(); }, 15000);
// ⚡ الإعدادات من غير الصور (اللوجوهات والـ QR كانوا مخليين الصف ~360KB وبياخد ثواني) — الصور بتيجي لوحدها في الخلفية
window.SETTINGS_COLS = 'id,site_name,site_description,support_phone,purchase_phone,promo_text,updated_at,active_users_override,completed_orders_override,site_url,vodafone_number,binance_id,usdt_wallet,usdt_network,usdt_address,exchange_rate,instapay_number,redot_number,theme,profit_percent,last_price_sync,last_fx,maintenance,maintenance_message,payment_methods,payment_min';
window.ASSET_KEYS = []; // 🖼️ مفيش صور بتتحمّل من السيرفر (اللوجوهات مرسومة بالكود — وQR باينانس اتشال)
try { localStorage.removeItem('smcole_assets_cache'); } catch (e) {}
// 📉 أول ما الصفحة تفتح: الإعدادات + العدّادات + بصمة الخدمات (+ عدّاد الزيارة) في طلب واحد بدل 5–6 طلبات — نفس البيانات بالظبط
//    لو الطلب ده فشل لأي سبب → كل جزء بيتجاب لوحده زي الأول
window.__bootP = null;
window.__bootGet = function () {
if (window.__bootP) return window.__bootP;
let visit = false; try { visit = !sessionStorage.getItem('smcole_visited_real'); } catch (e) {}
window.__bootP = (async () => {
try {
const { data, error } = await getSupabase().rpc('smcole_boot', { p_visit: visit });
if (error || !data || !data.s) return null;
if (visit) { try { sessionStorage.setItem('smcole_visited_real', 'true'); } catch (e) {} }
return data;
} catch (e) { return null; }
})();
return window.__bootP;
};
const bootUsed = {};
// كل جزء بيتاخد من الطلب ده مرة واحدة بس (أي تحميل بعد كده بيجيب الجديد من السيرفر زي الأول)
window.__bootTake = async function (k) { if (bootUsed[k]) return undefined; bootUsed[k] = true; const b = await window.__bootGet(); return b && b[k] != null ? b[k] : undefined; };
// 📉 الطلبات الصغيرة اللي بتحصل في نفس اللحظة بتتجمع في طلب واحد (نفس البيانات بالظبط وبنفس صلاحيات العميل)
//    لو الطلب المجمّع فشل لأي سبب → بيرجّع null وكل جزء بيتجاب لوحده زي الأول
let pkCur = null, pkOff = false;
window.__smPack = function (want) {
if (pkOff) return Promise.resolve(null);
if (!pkCur) {
const c = pkCur = { w: {} };
c.p = new Promise((res) => setTimeout(async () => {
pkCur = null;
try {
const { data, error } = await getSupabase().rpc('smcole_pack', { p: c.w });
if (error && (error.code === 'PGRST202' || error.code === '42883')) pkOff = true;
res(error || !data ? null : data);
} catch (e) { res(null); }
}, 25));
}
Object.assign(pkCur.w, want);
return pkCur.p;
};
// اللي جه مع بيانات الحساب وقت الفتح: كل جزء بيتاخد مرة واحدة وخلال ثواني بس
let pkStash = null;
window.__smStash = function (o) { pkStash = o ? { t: Date.now(), d: o } : null; };
window.__smTake = function (k, uid) {
if (!pkStash || Date.now() - pkStash.t > 8000 || !pkStash.d || pkStash.d[k] == null) return null;
if (uid != null && String((pkStash.d.me || {}).id) !== String(uid)) return null;
const v = pkStash.d[k]; pkStash.d[k] = null; return v;
};
let setLoadP = null, setLoadAt = 0;
window.loadSiteSettings = async function() {
// الصفحة بتطلب الإعدادات مرتين وهي بتفتح → نفس النتيجة للاتنين (طلب واحد)
if (setLoadP) return setLoadP;
if (Date.now() - setLoadAt < 10000) return true;
setLoadP = window.__loadSiteSettingsNow().then((r) => { if (r) setLoadAt = Date.now(); setLoadP = null; return r; });
return setLoadP;
};
window.__loadSiteSettingsNow = async function() {
try {
const sb = getSupabase();
const bs = await window.__bootTake('s');
const { data, error } = bs ? { data: bs, error: null } : await sb.from('site_settings').select(window.SETTINGS_COLS).eq('id', 1).single();
if (error) { console.warn('Settings load error:', error.message); setTimeout(() => { if (window.__refreshPaymentMethods) window.__refreshPaymentMethods(); }, 3000); return false; }
if (!data) return false;
window.__fillSiteSettings(data);
try { localStorage.setItem('smcole_settings_cache', JSON.stringify(data)); } catch (e) {}
// 📉 الصور (~350KB) مبقتش بتتحمّل مع كل زيارة — QR باينانس بس لما صفحة باينانس تتفتح (توفير في استهلاك Supabase)

return true;
} catch(e) { console.warn('Settings load failed:', e); return false; }
};
// 🖼️ صور الإعدادات (جدول site_assets): محفوظة على الجهاز، وبنحمّل من السيرفر اللي اتغير بس
window.__applyCachedAssets = function () {
try {
const c = JSON.parse(localStorage.getItem('smcole_assets_cache') || 'null');
if (c) window.ASSET_KEYS.forEach(k => { if (c[k] && c[k].d) siteSettings[k] = c[k].d; });
} catch (e) {}
};
// أنهي صور محتاجينها: اللوجوهات بقت مرسومة جوه الموقع (PAY_MARK) فمش محتاجين نحمّلها للعملاء خالص
// الصورة الوحيدة اللي بتظهر للعميل هي QR باينانس — وبتتحمّل بس لما يفتح صفحة باينانس
window.__assetKeysFor = function (route) { return route === 'deposit-binance' ? ['binance_qr'] : []; };
window.__assetsAsked = {};
window.__loadSiteAssets = async function (want) {
// كل صورة بتتطلب مرة واحدة بس في الزيارة (حتى لو الدالة اتنادت أكتر من مرة)
want = (Array.isArray(want) ? want : window.ASSET_KEYS).filter(k => !window.__assetsAsked[k]);
if (!want.length) return;
want.forEach(k => { window.__assetsAsked[k] = true; });
try {
const sb = getSupabase();
const { data: list, error } = await sb.from('site_assets').select('key,updated_at').in('key', want);
if (error) {
// الجدول لسه مش موجود → الصور من الإعدادات زي الأول
window.__assetsTable = false;
const { data: old } = await sb.from('site_settings').select(window.ASSET_KEYS.join(',')).eq('id', 1).maybeSingle();
if (old) { window.ASSET_KEYS.forEach(k => { siteSettings[k] = old[k] || null; }); if (window.applySiteSettings) window.applySiteSettings(); }
return;
}
window.__assetsTable = true;
let c = {}; try { c = JSON.parse(localStorage.getItem('smcole_assets_cache') || '{}') || {}; } catch (e) {}
const live = {}; (list || []).forEach(r => { live[r.key] = r.updated_at; });
const need = Object.keys(live).filter(k => !c[k] || c[k].u !== live[k]);
if (need.length) {
const { data: rows, error: e2 } = await sb.from('site_assets').select('key,data,updated_at').in('key', need);
if (e2) { want.forEach(k => { delete window.__assetsAsked[k]; }); return; }
(rows || []).forEach(r => { c[r.key] = { d: r.data || null, u: r.updated_at }; });
}
want.forEach(k => { if (!live[k]) delete c[k]; });
let changed = need.length > 0;
want.forEach(k => { const v = (c[k] && c[k].d) || null; if ((siteSettings[k] || null) !== v) { siteSettings[k] = v; changed = true; } });
try { localStorage.setItem('smcole_assets_cache', JSON.stringify(c)); } catch (e) {}
if (changed && window.applySiteSettings) window.applySiteSettings();
} catch (e) {}
};
// حفظ صورة واحدة (للأدمن) — null = شيلها
window.__saveSiteAsset = async function (key, val) {
const sb = getSupabase();
if (window.__assetsTable === false) {
const o = {}; o[key] = val;
return await sb.from('site_settings').update(o).eq('id', 1);
}
return await sb.from('site_assets').upsert({ key: key, data: val, updated_at: new Date().toISOString() }, { onConflict: 'key' });
};
// ⚡ الإعدادات بتتحفظ على الجهاز → الموقع يفتح على طول من غير ما يستنى السيرفر
window.__fillSiteSettings = function(data) {
siteSettings.site_name = data.site_name || siteSettings.site_name;
siteSettings.site_description = data.site_description || siteSettings.site_description;
siteSettings.support_phone = data.support_phone || siteSettings.support_phone;
siteSettings.purchase_phone = data.purchase_phone || siteSettings.purchase_phone;
siteSettings.site_url = data.site_url || siteSettings.site_url;
siteSettings.promo_text = data.promo_text || siteSettings.promo_text;
siteSettings.vodafone_number = data.vodafone_number || siteSettings.vodafone_number;
siteSettings.binance_id = data.binance_id || siteSettings.binance_id;
siteSettings.usdt_address = data.usdt_address || siteSettings.usdt_address;
siteSettings.instapay_number = data.instapay_number || siteSettings.instapay_number;
siteSettings.redot_number = data.redot_number || siteSettings.redot_number;
// الصور بتيجي لوحدها (__loadSiteAssets) — منمسحهاش لو مش موجودة في البيانات دي
window.ASSET_KEYS.forEach(k => { if (k in data) siteSettings[k] = data[k] || null; });
siteSettings.active_users_override = (data.active_users_override !== null && data.active_users_override !== undefined) ? parseInt(data.active_users_override) : null;
siteSettings.completed_orders_override = (data.completed_orders_override !== null && data.completed_orders_override !== undefined) ? parseInt(data.completed_orders_override) : null;
siteSettings.exchange_rate = (data.exchange_rate !== null && data.exchange_rate !== undefined) ? parseFloat(data.exchange_rate) : null;
siteSettings.last_fx = (data.last_fx !== null && data.last_fx !== undefined) ? parseFloat(data.last_fx) : null;
siteSettings.profit_percent = (data.profit_percent !== null && data.profit_percent !== undefined) ? parseFloat(data.profit_percent) : null;
siteSettings.maintenance = data.maintenance === true;
siteSettings.maintenance_message = data.maintenance_message || '';
siteSettings.payment_methods = (data.payment_methods && typeof data.payment_methods === 'object') ? data.payment_methods : {};
siteSettings.payment_min = (data.payment_min && typeof data.payment_min === 'object') ? data.payment_min : {};
if (window.applyPaymentMethods) window.applyPaymentMethods();
};
// الحد الأدنى لكل وسيلة دفع (من إعدادات الأدمن — ولو مش متحدد بيرجع للقيمة الافتراضية)
// الحد الأدنى لكل وسيلة دفع (صفر = مفيش حد أدنى — أي مبلغ أكبر من صفر)
window.pmMin = function (m, def) { const raw = ((window.siteSettings || {}).payment_min || {})[m]; if (raw === undefined || raw === null || raw === '') return def; const v = Number(raw); return isFinite(v) && v >= 0 ? v : def; };
// 💳 إظهار/إخفاء وسائل الدفع حسب اختيار الأدمن
// 🎬 صفحة الفيديو الإعلاني: الأدمن يقدر يقفلها ويخفي زرارها من الإعدادات
window.__motionOff = function () { try { return ((window.siteSettings || siteSettings || {}).payment_methods || {}).motion === false; } catch (e) { return false; } };
// 🎁 قسم "خدمات مجانية": الأدمن يقدر يخفيه من عند كل الناس بزرار واحد
window.__freeOff = function () { try { return ((window.siteSettings || siteSettings || {}).payment_methods || {}).free === false; } catch (e) { return false; } };
// 🚫 صفحة طريقة دفع يدوية مقفولة من الأدمن → البديل التلقائي (أو صفحة الدفع) — null = مسموحة
window.__pmBlocked = function (route) {
const m = (/^deposit-(vodafone|instapay|binance|usdt|redot|okx|crypto|bnchain)$/.exec(String(route || '')) || [])[1];
if (!m) return null;
const pm = (window.siteSettings || siteSettings || {}).payment_methods || {};
if (pm[m] !== false) return null;
if (m === 'instapay' && pm.instapay_auto === true) return 'deposit-ipauto';
if (m === 'vodafone' && pm.vfcash_auto === true) return 'deposit-vfauto';
return 'payment';
};
window.applyPaymentMethods = function () {
const pm = siteSettings.payment_methods || {};
// لو العميل فاتح صفحة طريقة اتقفلت (قبل ما الإعدادات توصل) → تتقفل وتروح للبديل
if (window.__pmBlocked(window.__currentRoute) && window.routeToPage) window.routeToPage(window.__currentRoute);
if (window.__freeSync) window.__freeSync();
const mgf = document.getElementById('mgFab');
if (mgf) mgf.style.display = pm.motion === false ? 'none' : '';
if (pm.motion === false && location.hash === '#motion' && window.routeToPage) window.routeToPage('motion');
document.querySelectorAll('.payment-selector-card[data-method]').forEach(c => { c.style.display = pm[c.dataset.method] === false ? 'none' : ''; });
const k = document.getElementById('kashierCard');
if (k) k.style.display = (pm.kashier !== false && window.__kashierEnabled) ? '' : 'none';
// 🪙 Cryptomus: مقفولة افتراضياً — بتظهر بس لما الأدمن يفتحها والسيرفر يأكد إن المفاتيح موجودة
const arc = document.getElementById('arabCard');
if (arc) arc.style.display = pm.arab === false ? 'none' : '';
const vsc = document.getElementById('visaCard');
if (vsc) vsc.style.display = pm.visa === false ? 'none' : '';
const cmc = document.getElementById('cmCard');
if (cmc) cmc.style.display = (pm.cryptomus === true && window.__cryptomusEnabled) ? '' : 'none';
// ⚡ OKX بالمعرّف + العملات الرقمية: مقفولين افتراضياً — بيظهروا بس لما الأدمن يفتحهم (والسيرفر بيتأكد كمان)
[['okxCard', 'okx'], ['cryptoCard', 'crypto'], ['bnchainCard', 'bnchain']].forEach(x => { const c = document.getElementById(x[0]); if (c) c.style.display = pm[x[1]] === true ? '' : 'none'; });
// ⚡ فودافون كاش تلقائي: مقفول افتراضياً — بيظهر بس لما الأدمن يفتحه
const vfa = document.getElementById('vfaCard');
if (vfa) vfa.style.display = pm.vfcash_auto === true ? '' : 'none';
// ⚡ إنستاباي تلقائي: مقفول افتراضياً — بيظهر بس لما الأدمن يفتحه
const ipa = document.getElementById('ipaCard');
if (ipa) ipa.style.display = pm.instapay_auto === true ? '' : 'none';
document.querySelectorAll('.pm-min-label[data-pm]').forEach(s => {
const d = Number(s.dataset.def || s.textContent) || 0; if (!s.dataset.def) s.dataset.def = d;
const v = Number(window.pmMin(s.dataset.pm, d)) || 0;
s.textContent = v.toLocaleString('en-US');
// الحد الأدنى صفر → سطر "الحد الأدنى للإيداع" ميظهرش خالص | أكبر من صفر → بيظهر عادي
const line = s.closest('p'); if (line) line.style.display = v > 0 ? '' : 'none';
});
};

document.addEventListener('DOMContentLoaded', function() {
window.loadSiteSettings().then(() => window.applySiteSettings());
});

setTimeout(() => {
const overlay = document.getElementById('welcomeOverlay');
if (overlay) {
overlay.style.transition = 'opacity 0.5s ease';
overlay.style.opacity = '0';
setTimeout(() => overlay.style.display = 'none', 500);
}
}, 350); // ⚡ كانت ثانية كاملة بعد ما الصفحة تجهز — دلوقتي بتختفي أسرع

(function() {
try {
const supabase = getSupabase();
const usersSpan = document.getElementById('usersCount');
const ordersSpan = document.getElementById('ordersCount');
function updateUI(users, orders) {
if (users !== undefined && usersSpan) usersSpan.innerText = users.toLocaleString('en-US');
if (orders !== undefined && ordersSpan) ordersSpan.innerText = orders.toLocaleString('en-US');
}
async function incrementOrderCounter() {
try { const { error } = await supabase.rpc('increment_orders'); if (error) throw error; }
catch (err) {
try {
const { data: current } = await supabase.from('orders_counter').select('count').eq('id', 1).single();
await supabase.from('orders_counter').update({ count: (current?.count || 0) + 1 }).eq('id', 1);
} catch (e) {}
}
}
async function incrementUserCounter() {
try { const { error } = await supabase.rpc('increment_active_users'); if (error) throw error; }
catch (err) {
try {
const { data: current } = await supabase.from('active_users_counter').select('count').eq('id', 1).single();
await supabase.from('active_users_counter').update({ count: (current?.count || 0) + 1 }).eq('id', 1);
} catch (e) {}
}
}
window.registerNewOrder = incrementOrderCounter;
document.addEventListener('DOMContentLoaded', async () => {
try {
const boot = await window.__bootGet();
if (boot && boot.u != null && boot.o != null) updateUI(Number(boot.u), Number(boot.o));
else {
const { data: usersData } = await supabase.from('active_users_counter').select('count').eq('id', 1).single();
const { data: ordersData } = await supabase.from('orders_counter').select('count').eq('id', 1).single();
updateUI(usersData?.count, ordersData?.count);
}
setTimeout(() => window.applySiteSettings(), 100);
if (!sessionStorage.getItem('smcole_visited_real')) {
await incrementUserCounter();
sessionStorage.setItem('smcole_visited_real', 'true');
}
// الأدمن غيّر الإعدادات → بتتطبق عند الكل فوراً (نفس الدالة بتتنادي لما العميل يرجع بعد ما الاتصال اتوقف)
const applySettingsRow = (row) => {
// الأدمن شغّل/قفل الصيانة → يتطبق عند الكل فوراً
if (!row) return;
siteSettings.maintenance = row.maintenance === true;
siteSettings.maintenance_message = row.maintenance_message || '';
if (row.last_fx) siteSettings.last_fx = parseFloat(row.last_fx);
// 💵 الأدمن غيّر سعر الدولار → أسعار خدمات المزود والرصيد بيتحدثوا فوراً عند الكل (نفس اللي حصل في السيرفر)
const nFx = parseFloat(row.exchange_rate);
if (nFx > 0 && nFx !== parseFloat(siteSettings.exchange_rate)) {
const oFx = parseFloat(siteSettings.exchange_rate) || exchangeRate;
siteSettings.exchange_rate = nFx;
if (oFx > 0) document.querySelectorAll('.service-card[data-api="1"]').forEach(c => {
const p = parseFloat(c.getAttribute('data-price-per-thousand'));
if (p > 0) c.setAttribute('data-price-per-thousand', String(Math.round(p * nFx / oFx * 1e6) / 1e6));
});
exchangeRate = nFx;
try { updateAllPrices(); } catch (e) {}
if (window.refreshBalanceUI) window.refreshBalanceUI();
}
if (row.payment_methods && typeof row.payment_methods === 'object') siteSettings.payment_methods = row.payment_methods;
if (row.payment_min && typeof row.payment_min === 'object') siteSettings.payment_min = row.payment_min;
if (window.applyPaymentMethods) window.applyPaymentMethods();
if (window.applyMaintenance) window.applyMaintenance();
};
window.__applySettingsLive = applySettingsRow;
supabase.channel('realtime-settings')
.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'site_settings' }, (payload) => { if (payload.new) applySettingsRow(payload.new); })
.subscribe();
// 📉 العدّادات اللحظية: شغالة بس وهي ظاهرة قدام الزائر (الرئيسية فوق والتاب مفتوحة)
//    من غيرها: كل زائر جديد كان بيبعت تحديث لكل الزوار المفتوحين في نفس الوقت (الاستهلاك بيتضاعف مع عدد الزوار)
//    لما ترجع تظهر بعد فترة → الأرقام بتتجاب مرة واحدة وبعدين تكمل لحظي زي الأول بالظبط
const usersOver = () => siteSettings.active_users_override !== null && siteSettings.active_users_override !== undefined;
const ordersOver = () => siteSettings.completed_orders_override !== null && siteSettings.completed_orders_override !== undefined;
let cntCh = null, cntT = null, cntOffAt = 0, cntSeen = true;
const cntRefetch = async () => {
try {
const [u, o] = await Promise.all([
supabase.from('active_users_counter').select('count').eq('id', 1).single(),
supabase.from('orders_counter').select('count').eq('id', 1).single()
]);
updateUI(usersOver() ? undefined : u.data?.count, ordersOver() ? undefined : o.data?.count);
} catch (e) {}
};
const cntOn = () => {
clearTimeout(cntT); cntT = null;
if (cntCh) return;
if (cntOffAt && Date.now() - cntOffAt > 600000) cntRefetch();
cntCh = supabase.channel('realtime-counters')
.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'active_users_counter' }, (payload) => {
if (!usersOver() && payload.new) updateUI(payload.new.count, undefined);
})
.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders_counter' }, (payload) => {
if (!ordersOver() && payload.new) updateUI(undefined, payload.new.count);
})
.subscribe();
};
const cntOff = () => {
cntT = null;
if (!cntCh) return;
const ch = cntCh; cntCh = null; cntOffAt = Date.now();
try { supabase.removeChannel(ch); } catch (e) {}
};
const cntEval = () => {
if (cntSeen && document.visibilityState === 'visible') cntOn();
else if (cntCh && !cntT) cntT = setTimeout(cntOff, 20000);
};
const hsEl = usersSpan ? (usersSpan.closest('.hs') || usersSpan) : null;
if (hsEl && 'IntersectionObserver' in window) {
new IntersectionObserver((es) => { cntSeen = es[es.length - 1].isIntersecting; cntEval(); }).observe(hsEl);
} else cntEval();
document.addEventListener('visibilitychange', cntEval);
} catch(err) {}
});
const menuBtn = document.getElementById('menuButton');
const dropdown = document.getElementById('dropdownMenu');
const termsPage = document.getElementById('termsPage');
const paymentPage = document.getElementById('paymentPage');
const favoritesPage = document.getElementById('favoritesPage');
const profilePage = document.getElementById('profilePage');
const depositPage = document.getElementById('depositPage');
const myOrdersPage = document.getElementById('myOrdersPage');
const servicesPage = document.getElementById('servicesPage');
const supportPage = document.getElementById('supportPage');
const affiliatePage = document.getElementById('affiliatePage');
const motionPage = document.getElementById('motionPage');
const reviewsPage = document.getElementById('reviewsPage');
const mainContent = document.getElementById('mainContent');
const ALL_PAGES = () => [termsPage, paymentPage, favoritesPage, profilePage, depositPage, myOrdersPage, servicesPage, supportPage, affiliatePage, motionPage, reviewsPage];
const termsLink = document.getElementById('termsLink');
const supportDropdownLink = document.getElementById('supportDropdownLink');
const paymentMethodBtn = document.getElementById('paymentMethodBtn');

window.__currentRoute = 'home';
window.__routeHistory = ['home'];

// 🔙 ترتيب الصفحات: الرئيسية ← الخدمات ← (أي صفحة داخلية) ← وصفحات الإيداع جوه طرق الدفع
// زرار الرجوع بيمشي خطوة لورا في الترتيب ده (مش بيرمي العميل على الرئيسية)
window.__routeChain = function (r) {
if (r === 'home') return ['home'];
if (r === 'services') return ['home', 'services'];
if (r === 'admin-panel') return ['home', 'admin-panel'];
if (r === 'motion') return ['home', 'services', 'motion'];
if (r === 'reviews') return ['home', 'services', 'reviews'];
if (/^deposit-(vodafone|binance|usdt|instapay|redot|vfauto|ipauto|kashier|cryptomus|okx|crypto|bnchain|visa|arab)$/.test(r)) return ['home', 'services', 'payment', r];
if (/^(terms|affiliate|payment|favorites|support|profile|orders)$/.test(r)) return ['home', 'services', r];
return null;
};
window.__histPending = null;
window.__histGo = function (route) {
try {
const target = window.__routeChain(route);
if (!target) return;
// لسه راجعين لورا ومستنيين المتصفح → نكمّل على آخر طلب لما يوصل
if (window.__histPending) { window.__histPending = route; return; }
const st = history.state;
const url = r => r === 'home' ? location.pathname : '#' + r;
const cur = (st && st.__sm && st.d !== undefined) ? window.__routeChain(st.route) : null;
if (!cur || cur.length - 1 !== st.d) {
// الخانة الحالية مش من النظام الجديد → نبدأ منها الترتيب من أوله
history.replaceState({ __sm: true, route: 'home', d: 0 }, '', url('home'));
for (let i = 1; i < target.length; i++) history.pushState({ __sm: true, route: target[i], d: i }, '', url(target[i]));
return;
}
let c = 0;
while (c + 1 < cur.length && c + 1 < target.length && cur[c + 1] === target[c + 1]) c++;
if (st.d > c) {
// نرجع لآخر صفحة مشتركة الأول (بيمسح اللي قدام)، وبعدين نكمّل للصفحة الجديدة
window.__histPending = route;
setTimeout(() => { if (window.__histPending) { const r = window.__histPending; window.__histPending = null; window.__histGo(r); } }, 1500);
history.go(c - st.d);
return;
}
for (let i = c + 1; i < target.length; i++) history.pushState({ __sm: true, route: target[i], d: i }, '', url(target[i]));
} catch (e) {}
};

// عند التحديث (Refresh): نحفظ الصفحة اللي العميل كان فيها ونرجعه لها بالظبط
// (قبل كده الرابط كان بيتمسح ويترجع للرئيسية → الصفحة كانت بتتلخبط)
(function initHistoryGuard() {
try {
let h = (location.hash || '').replace('#', '');
// 🔵 راجع من الدخول بجوجل: بيانات الدخول في الرابط مش اسم صفحة → نفتح الرئيسية ونسيب Supabase يقراها
if (/(^|&)(access_token|refresh_token|error|error_description)=/.test(h)) h = '';
window.__initialHash = h;
if (!history.state || !history.state.__sm || history.state.d === undefined) {
if (h && h !== 'home' && window.__routeChain(h)) {
// فاتح صفحة داخلية على طول → نبني الترتيب وراها (الرئيسية ← الخدمات ← ...) عشان الرجوع يمشي صح
history.replaceState({ __sm: true, route: 'home', d: 0 }, '', location.pathname + location.search);
const ch = window.__routeChain(h);
for (let i = 1; i < ch.length; i++) history.pushState({ __sm: true, route: ch[i], d: i }, '', '#' + ch[i]);
} else {
history.replaceState({ __sm: true, route: h || 'home', d: (h && h !== 'home') ? undefined : 0 }, '', location.pathname + location.search + (h && h !== 'home' ? '#' + h : '')); // الرئيسية من غير #home
}
}
// لحد ما الصفحة ترجع، الرئيسية متظهرش (عشان متبانش إنها بتنط)
if (h && h !== 'home') document.body.classList.add('route-restoring');
} catch(e) {}
})();

function setPageVisibility(pageEl) {
mainContent.style.display = 'none';
ALL_PAGES().forEach(p => { if (p) p.style.display = 'none'; });
if (pageEl) pageEl.style.display = 'block';
else mainContent.style.display = 'block';
}
window.__setPageVisibility = setPageVisibility;

window.__showDepositView = function(method) {
const vView = document.getElementById('depositVodafoneView');
const bView = document.getElementById('depositBinanceView');
const uView = document.getElementById('depositUsdtView');
const iView = document.getElementById('depositInstapayView');
const rView = document.getElementById('depositRedotView');
const aView = document.getElementById('depositVfautoView');
if (aView) aView.style.display = method === 'vfauto' ? 'block' : 'none';
const ipView = document.getElementById('depositIpautoView');
if (ipView) ipView.style.display = method === 'ipauto' ? 'block' : 'none';
const kView = document.getElementById('depositKashierView');
if (kView) kView.style.display = method === 'kashier' ? 'block' : 'none';
const vsView = document.getElementById('depositVisaView');
if (vsView) vsView.style.display = method === 'visa' ? 'block' : 'none';
const arView = document.getElementById('depositArabView');
if (arView) arView.style.display = method === 'arab' ? 'block' : 'none';
const cmView = document.getElementById('depositCryptomusView');
if (cmView) cmView.style.display = method === 'cryptomus' ? 'block' : 'none';
[['okx', 'depositOkxView'], ['crypto', 'depositCryptoView'], ['bnchain', 'depositBnchainView']].forEach(([k, id]) => { const v = document.getElementById(id); if (v) v.style.display = method === k ? 'block' : 'none'; });
if (vView) vView.style.display = 'none';
if (bView) bView.style.display = 'none';
if (uView) uView.style.display = 'none';
if (iView) iView.style.display = 'none';
if (rView) rView.style.display = 'none';
if (method === 'vodafone' && vView) vView.style.display = 'block';
else if (method === 'binance' && bView) bView.style.display = 'block';
else if (method === 'usdt' && uView) uView.style.display = 'block';
else if (method === 'instapay' && iView) iView.style.display = 'block';
else if (method === 'redot' && rView) rView.style.display = 'block';
window.__currentDepositMethod = method;
};

// 🔊 زرار "اسمع خطوات التحويل" (شكل رسالة صوتية): صوت واحد لكل طريقة دفع — بيتحمّل بس لما العميل يضغط (ملف ثابت مع الموقع، من غير أي طلب لقاعدة البيانات)
(function payVoice() {
let au = null, btn = null;
document.querySelectorAll('.pv-wave').forEach(w => { w.innerHTML = [...w.dataset.w].map((d, i) => '<i style="--h:' + d + ';--n:' + (i * 7 % 11) + '"></i>').join(''); }); // الموجات من الصوت الحقيقي
const paint = on => { if (!btn) return; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); };
const prog = (b, t, d) => { const el = b.querySelector('.pv-time'), s = Math.floor(t || 0);
const bars = b.querySelectorAll('.pv-wave i'), n = d > 0 ? Math.ceil(t / d * bars.length) : 0;
bars.forEach((x, i) => x.classList.toggle('f', i < n));
el.textContent = s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : el.dataset.t; };
const stop = () => { if (!au) return; const a = au; au = null; paint(false); prog(btn, 0, 0); btn = null; a.pause(); };
document.addEventListener('click', e => {
const b = e.target && e.target.closest ? e.target.closest('.pay-voice') : null;
if (!b) return;
if (au && btn === b) {
if (au.paused) au.play().catch(stop); else au.pause();
return;
}
stop();
const a = new Audio('/pay-' + b.dataset.voice + '.mp3');
au = a; btn = b;
a.addEventListener('play', () => { if (au === a) paint(true); });
a.addEventListener('pause', () => { if (au === a) paint(false); });
a.addEventListener('ended', () => { if (au === a) stop(); });
a.addEventListener('error', () => { if (au === a) stop(); });
a.addEventListener('timeupdate', () => { if (au !== a) return; if (!b.getClientRects().length) stop(); else prog(b, a.currentTime, a.duration); }); // خرج من الصفحة → الصوت يقف
a.play().catch(() => { if (au === a) stop(); });
});
})();

window.__payStatusQ = window.__payStatusQ || [];
window.__payStatusRun = function () {
if (window.__payStatusDone) return;
window.__payStatusDone = true;
window.__payStatusQ.splice(0).forEach(f => { try { f(); } catch (e) {} });
};
window.__payStatusAdd = function (f) {
if (window.__payStatusDone) { try { f(); } catch (e) {} } else window.__payStatusQ.push(f);
};
function routeToPage(routeName) {
// 🚫 طريقة دفع مقفولة من الأدمن (زي إنستاباي اليدوي) → صفحتها مبتفتحش أبداً حتى من رابط قديم أو صفحة محفوظة — بتروح للبوابة التلقائية
const pmAlt = window.__pmBlocked ? window.__pmBlocked(routeName) : null;
if (pmAlt) { routeName = pmAlt; window.__currentRoute = pmAlt; try { sessionStorage.setItem('smcole_route', pmAlt); history.replaceState({ __sm: true, route: pmAlt, d: 1 }, '', '#' + pmAlt); } catch (e) {} }
document.body.setAttribute('data-route', routeName);
// 📉 حالة بوابات الدفع (كاشير/العملات الرقمية) بتتسأل من السيرفر أول ما العميل يفتح صفحة الدفع بس — مش مع كل زيارة
if (/^(payment|deposit-)/.test(String(routeName || '')) && window.__payStatusRun) window.__payStatusRun();
// 🖼️ QR باينانس بيتحمّل أول ما العميل يفتح صفحة باينانس بس

// آخر صفحة في التاب ده (الرئيسية مالهاش # في الرابط — فبنفتكرها هنا عشان الريفريش يفضّلك عليها)
try { sessionStorage.setItem('smcole_route', routeName); } catch (e) {}
if (window.__btUpdate) setTimeout(window.__btUpdate, 60);
if (routeName !== 'admin-login' && routeName !== 'admin-panel') {
const al = document.getElementById('adminLoginPage');
const ap = document.getElementById('adminPanelPage');
if (al) al.classList.remove('active');
if (ap) ap.classList.remove('active');
}
if (routeName === 'home') setPageVisibility(null);
else if (routeName === 'services') { setPageVisibility(servicesPage); if (window.__cfRefreshAll) setTimeout(() => window.__cfRefreshAll(), 30); if (window.__fastRvCheck) window.__fastRvCheck(); }
else if (routeName === 'support' && window.__loggedIn()) { setPageVisibility(supportPage); if (window.__onSupportOpen) window.__onSupportOpen(); }
else if (routeName === 'terms') setPageVisibility(termsPage);
else if (routeName === 'affiliate') { setPageVisibility(affiliatePage); if (window.__onAffiliateOpen) window.__onAffiliateOpen(); }
else if (routeName === 'motion' && window.__motionOff()) { setPageVisibility(servicesPage); try { sessionStorage.setItem('smcole_route', 'services'); history.replaceState({ __sm: true, route: 'services', d: 1 }, '', '#services'); } catch (e) {} } // الصفحة مقفولة من الأدمن → الخدمات
else if (routeName === 'motion') { setPageVisibility(motionPage); if (window.__onMotionOpen) window.__onMotionOpen(); }
else if (routeName === 'reviews') { setPageVisibility(reviewsPage); if (window.__onReviewsOpen) window.__onReviewsOpen(); }
else if (routeName === 'payment') {
setPageVisibility(paymentPage);
if (window.__refreshPaymentMethods) window.__refreshPaymentMethods();
const txBox = document.getElementById('payTxLog');
if (txBox) txBox.style.display = window.currentProfile ? '' : 'none';
if (window.currentProfile && window.loadUserTransactions) window.loadUserTransactions();
}
else if (routeName === 'favorites') { setPageVisibility(favoritesPage); renderFavoritesPage(); }
else if (routeName === 'profile' && window.__loggedIn()) {
setPageVisibility(profilePage);
if (window.__refreshProfileFromDB) window.__refreshProfileFromDB();
}
else if (routeName === 'deposit-vodafone' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('vodafone'); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-binance' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('binance'); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-usdt' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('usdt'); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-instapay' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('instapay'); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-kashier' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('kashier'); }
else if (routeName === 'deposit-cryptomus' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('cryptomus'); }
else if (/^deposit-(okx|crypto|bnchain)$/.test(routeName) && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView(routeName.slice(8)); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__okpShow) window.__okpShow(routeName.slice(8)); }
else if (routeName === 'deposit-visa' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('visa'); }
else if (routeName === 'deposit-arab' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('arab'); }
else if (routeName === 'deposit-vfauto' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('vfauto'); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-ipauto' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('ipauto'); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'deposit-redot' && window.__loggedIn()) { setPageVisibility(depositPage); window.__showDepositView('redot'); if (window.loadUserTransactions) window.loadUserTransactions(); if (window.__refreshProfileFromDB) window.__refreshProfileFromDB(); }
else if (routeName === 'orders' && window.__loggedIn()) { setPageVisibility(myOrdersPage); if (window.loadMyOrders) window.loadMyOrders(); }
else if (routeName === 'admin-login') {
// تم إلغاء صفحة دخول الأدمن المنفصلة — الأدمن يسجل من نفس شاشة الدخول
setPageVisibility(null);
window.__currentRoute = 'home';
return;
}
else if (routeName === 'admin-panel') {
if (!window.isAdminUser) { setPageVisibility(null); window.__currentRoute = 'home'; return; }
mainContent.style.display = 'none';
ALL_PAGES().forEach(p => { if (p) p.style.display = 'none'; });
document.getElementById('adminLoginPage').classList.remove('active');
document.getElementById('adminPanelPage').classList.add('active');
if (window.loadAdminUsers) window.loadAdminUsers();
window.scrollTo(0, 0);
window.__currentRoute = routeName;
return;
}
else setPageVisibility(null);
window.__currentRoute = routeName;
window.scrollTo(0, 0);
}
window.routeToPage = routeToPage;

window.__navigateTo = function(routeName, pageEl, pushState) {
if (pushState === undefined) pushState = true;
dropdown.classList.remove('show-dropdown');
if (routeName === window.__currentRoute) {
setPageVisibility(pageEl || null);
if (routeName === 'favorites') renderFavoritesPage();
if (routeName === 'orders' && window.loadMyOrders) window.loadMyOrders();
if (routeName === 'profile' && window.__refreshProfileFromDB) window.__refreshProfileFromDB();
window.scrollTo(0, 0);
return;
}
// السجل بيتظبط على ترتيب الصفحات (الرئيسية = smcole.com بس)
window.__histGo(routeName);
window.__routeHistory.push(routeName);
routeToPage(routeName);
};

window.showPage = function(pageToShow, hashName) {
window.__navigateTo(hashName || 'home', pageToShow, true);
};
window.showHomePage = function() {
if (window.__currentRoute === 'home') return;
window.__navigateTo('home', null, true);
};

window.addEventListener('popstate', function(event) {
const state = event.state;
const route = (state && state.route) ? state.route : 'home';
// رجعنا لورا عشان نروح لصفحة تانية → نكمّل الطريق ليها (الصفحة نفسها اتفتحت خلاص)
if (window.__histPending) { const r = window.__histPending; window.__histPending = null; window.__histGo(r); return; }
if (!state || !state.__sm) {
try { history.pushState({ __sm: true, route: 'home', d: 0 }, '', location.pathname); } catch(e) {}
routeToPage('home');
return;
}
routeToPage(route);
});

window.restorePageFromHash = function() {
// الاسترجاع الحقيقي بيحصل في نظام المستخدم (بعد ما نعرف هو مسجل ولا لأ)
// ده مجرد احتياطي لو حاجة اتأخرت
setTimeout(() => { if (!window.__routeRestored && window.__restoreRoute) window.__restoreRoute(true); }, 4000);
};
window.__legacyRestorePageFromHash = function() {
const hash = (window.location.hash || '').replace('#','');
if (!hash) {
window.__currentRoute = 'home';
return;
}
setTimeout(() => {
if (hash === 'services') window.__navigateTo('services', servicesPage, true);
else if (hash === 'support' && window.currentProfile) window.__navigateTo('support', supportPage, true);
else if (hash === 'admin-panel' && window.isAdminUser && window.openAdminPanel) window.openAdminPanel({ email: window.__meEmail || '' });
else if (hash === 'terms') window.__navigateTo('terms', termsPage, true);
else if (hash === 'payment') window.__navigateTo('payment', paymentPage, true);
else if (hash === 'favorites') window.__navigateTo('favorites', favoritesPage, true);
else if (hash === 'profile' && window.currentProfile) window.__navigateTo('profile', profilePage, true);
else if (hash === 'deposit-vodafone' && window.currentProfile) window.__navigateTo('deposit-vodafone', depositPage, true);
else if (hash === 'deposit-binance' && window.currentProfile) window.__navigateTo('deposit-binance', depositPage, true);
else if (hash === 'deposit-usdt' && window.currentProfile) window.__navigateTo('deposit-usdt', depositPage, true);
else if (hash === 'deposit-instapay' && window.currentProfile) window.__navigateTo('deposit-instapay', depositPage, true);
else if (hash === 'deposit-redot' && window.currentProfile) window.__navigateTo('deposit-redot', depositPage, true);
else if (hash === 'orders' && window.currentProfile) window.__navigateTo('orders', myOrdersPage, true);
else routeToPage('home');
}, 800);
};

menuBtn.addEventListener('click', (e) => { e.stopPropagation(); dropdown.classList.toggle('show-dropdown'); });
document.addEventListener('click', function(event) { if (!menuBtn.contains(event.target) && !dropdown.contains(event.target)) dropdown.classList.remove('show-dropdown'); });
termsLink.addEventListener('click', (e) => { e.preventDefault(); window.__navigateTo('terms', termsPage, true); });
const favoritesLink = document.getElementById('favoritesLink');
favoritesLink.addEventListener('click', (e) => { e.preventDefault(); window.__navigateTo('favorites', favoritesPage, true); });
document.getElementById('affiliateLink').addEventListener('click', (e) => { e.preventDefault(); window.__navigateTo('affiliate', affiliatePage, true); });
if (paymentMethodBtn) paymentMethodBtn.addEventListener('click', () => { window.__navigateTo('payment', paymentPage, true); });
supportDropdownLink.addEventListener('click', (e) => {
e.preventDefault();
dropdown.classList.remove('show-dropdown');
if (window.openSupportChat) window.openSupportChat();
});
const iconCircles = document.querySelectorAll('.icon-circle');
iconCircles.forEach(icon => {
icon.addEventListener('click', function(e) {
const targetId = this.getAttribute('data-target');
if (targetId) window.goToPlatform(targetId);
});
});
// فتح صفحة الخدمات مع التمرير لمنصة معينة
// أيقونات المنصات: بتفلتر الأقسام على منصة واحدة (ضغطة تانية على نفس الأيقونة = الكل)
window.goToPlatform = function(platformId) {
const wasOnServices = window.__currentRoute === 'services';
if (!wasOnServices) window.__navigateTo('services', servicesPage, true);
window.__setPlatformFilter(platformId); // منصة واحدة في المرة (اللوجو المختار بيفضل متعلّم)
setTimeout(() => {
const list = document.getElementById('catList') || document.getElementById('sectionsContainer');
if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
}, 120);
};
window.__svcPlatformFilter = (window.__LP && window.__LP.platform) || 'facebook'; // __LP = صفحات الخدمات (زي متابعين تيك توك): بتفتح على منصتها — الرئيسية زي ما هي
if (window.__LP) document.querySelectorAll('#servicesPage .icon-circle').forEach(ic => ic.classList.toggle('active', ic.getAttribute('data-target') === window.__svcPlatformFilter));
// 🔁 لما العميل يرجع للتطبيق/الصفحة: الموبايل ساعات بيمسح رسمة لوجوهات المنصات المتحركة ومبيرسمهاش تاني → نعيد رسمها (من غير أي تغيير في الشكل)
(function () {
const repaint = () => { const w = document.querySelector('#servicesPage .platform-icons'); if (!w) return; w.style.display = 'none'; void w.offsetHeight; w.style.display = ''; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(repaint, 60); });
window.addEventListener('pageshow', (e) => { if (e.persisted) setTimeout(repaint, 60); });
window.addEventListener('focus', () => setTimeout(repaint, 60));
// وكمان لما العميل ينزل في الخدمات ويرجع لفوق: أول ما اللوجوهات ترجع تظهر على الشاشة → تترسم تاني
const w0 = document.querySelector('#servicesPage .platform-icons');
if (w0 && 'IntersectionObserver' in window) {
let wasOut = false;
new IntersectionObserver((es) => {
const e = es[es.length - 1];
if (!e.isIntersecting) { wasOut = true; return; }
if (wasOut) { wasOut = false; requestAnimationFrame(repaint); }
}).observe(w0);
}
})();
window.__setPlatformFilter = function(p) {
window.__svcPlatformFilter = p || 'facebook'; p = window.__svcPlatformFilter;
document.querySelectorAll('#servicesPage .icon-circle').forEach(ic => ic.classList.toggle('active', ic.getAttribute('data-target') === p));
const pIcons = document.querySelector('#servicesPage .platform-icons'); if (pIcons) pIcons.classList.toggle('has-active', !!p);
if (window.__applyPlatformFilter) window.__applyPlatformFilter(p || '');
};
window.openServicesPage = function() { window.__navigateTo('services', servicesPage, true); };
['heroServicesBtn', 'ctaServicesBtn', 'topServicesBtn'].forEach(id => {
const b = document.getElementById(id);
if (b) b.addEventListener('click', () => window.openServicesPage());
});
document.getElementById('servicesMenuLink').addEventListener('click', (e) => { e.preventDefault(); window.openServicesPage(); });
// 🏠 اللوجو و«الرئيسية»: دايماً بيفتحوا الصفحة الأولى للموقع (smcole.com) — حتى من صفحات الخدمات والدول
window.__goHome = function () {
if (window.__LP) { try { sessionStorage.setItem('smcole_route', 'home'); } catch (e) {} location.href = '/'; return; }
window.showHomePage(); window.scrollTo({ top: 0, behavior: 'smooth' });
};
document.getElementById('homeMenuLink').addEventListener('click', (e) => { e.preventDefault(); dropdown.classList.remove('show-dropdown'); window.__goHome(); });
document.getElementById('smBrandLink').addEventListener('click', (e) => {
e.preventDefault();
window.__goHome();
});
document.getElementById('drawerCloseBtn').addEventListener('click', () => dropdown.classList.remove('show-dropdown'));
document.querySelectorAll('.pay-chip[data-goto="payment"], .pay-card3d[data-goto="payment"]').forEach(el => el.addEventListener('click', () => window.__navigateTo('payment', paymentPage, true)));
document.getElementById('directSupportBtn').addEventListener('click', () => {
if (window.openSupportChat) window.openSupportChat();
});
// 🔗 مشاركة الموقع (من الموبايل بيفتح قائمة المشاركة — من الكمبيوتر بينسخ الرابط)
document.getElementById('shareSiteBtn').addEventListener('click', async () => {
const url = 'https://smcole.com';
const name = siteSettings.site_name || 'SMCOLE';
const text = name + ' — ' + (siteSettings.site_description || 'افضل وارخص موقع تزويد متابعين ومشاهدات') + ' 🚀';
if (navigator.share) {
try { await navigator.share({ title: name, text: text, url: url }); return; }
catch (e) { if (e && e.name === 'AbortError') return; }
}
try { await navigator.clipboard.writeText(text + '\n' + url); }
catch (e) { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove(); }
if (window.userToast) window.userToast('🔗 تم نسخ رابط الموقع: ' + url, 'ok');
});
const backToTopBtn = document.getElementById('backToTop');
// السهم بيشتغل في الرئيسية وفي صفحة الخدمات (صفحة الخدمات ليها scroll خاص بيها)
const servicesScroller = document.getElementById('servicesPage');
function btScroller() { return (window.__currentRoute === 'services' || document.body.getAttribute('data-route') === 'services') && servicesScroller && servicesScroller.style.display !== 'none' ? servicesScroller : null; }
function btUpdate() {
const sc = btScroller();
const route = document.body.getAttribute('data-route') || 'home';
const allowed = route === 'home' || route === 'services';
const y = sc ? sc.scrollTop : window.scrollY;
backToTopBtn.classList.toggle('show', allowed && y > 300);
}
window.addEventListener('scroll', btUpdate, { passive: true });
if (servicesScroller) servicesScroller.addEventListener('scroll', btUpdate, { passive: true });
backToTopBtn.addEventListener('click', () => {
const sc = btScroller();
if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); else window.scrollTo({ top: 0, behavior: 'smooth' });
});
window.__btUpdate = btUpdate;
let searchTimeout;
document.getElementById('searchInput').addEventListener('input', function(e) {
clearTimeout(searchTimeout);
searchTimeout = setTimeout(() => {
const searchTerm = e.target.value.trim();
if (window.__svcSearch) window.__svcSearch(searchTerm);
}, 250);
});
// ✕ مسح خانة بحث الخدمات مرة واحدة
document.getElementById('searchClear').addEventListener('click', () => {
const inp = document.getElementById('searchInput');
inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus();
});
function sortFollowers(services) {
const followers = services.filter(s => (s.name.includes("متابع") || s.name.includes("مشترك")) && !s.name.includes("مشاهدات") && !s.name.includes("لايك") && !s.name.includes("تعليق") && !s.name.includes("اعضاء"));
const others = services.filter(s => !followers.includes(s));
followers.sort((a,b) => a.pricePerThousand - b.pricePerThousand);
return [...followers, ...others];
}
const platformData = {
facebook: { id: 'facebook', title: '<i class="fab fa-facebook-f"></i> فيسبوك - خدمات الزيادة', services: sortFollowers([
{ name: "تزويد متابعين فيسبوك بدون ضمان", unit: "متابع", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-facebook-f" },
{ name: "تزويد متابعين فيسبوك ضمان 30 يوم", unit: "متابع", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-facebook-f" },
{ name: "تزويد متابعين فيسبوك ضمان 365 يوم", unit: "متابع", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-facebook-f" },
{ name: "تزويد لايكات فيسبوك صوره فيديو (بدون ضمان)", unit: "لايك", pricePerThousand: 60, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-thumbs-up" },
{ name: "تزويد لايكات فيسبوك صوره فيديو (ضمان 30 يوم)", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-thumbs-up" },
{ name: "تزويد لايكات فيسبوك صوره فيديو (ضمان 365 يوم)", unit: "لايك", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-thumbs-up" },
{ name: "تزويد لايكات لتعليق فيسبوك", unit: "تعليق", pricePerThousand: 120, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-thumbs-up" },
{ name: "تزويد مشاهدات فيسبوك فيديو (بدون ضمان)", unit: "مشاهدة", pricePerThousand: 60, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-play-circle" },
{ name: "تزويد مشاهدات فيسبوك فيديو (ضمان 30 يوم)", unit: "مشاهدة", pricePerThousand: 80, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-play-circle" },
{ name: "تزويد مشاهدات فيسبوك فيديو (ضمان 365 يوم)", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-play-circle" },
{ name: "تزويد مشاهدات بث مباشر فيسبوك", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-video" },
{ name: "تزويد تعليقات فيسبوك صوره فيديو (بدون ضمان)", unit: "تعليق", pricePerThousand: 600, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-comments", isComment: true },
{ name: "تزويد تعليقات فيسبوك صوره فيديو (ضمان 30 يوم)", unit: "تعليق", pricePerThousand: 1100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-comments", isComment: true }
])},
instagram: { id: 'instagram', title: '<i class="fab fa-instagram"></i> انستقرام - تفاعل ومتابعين', services: sortFollowers([
{ name: "تزويد متابعين انستقرام بدون ضمان", unit: "متابع", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-instagram" },
{ name: "تزويد متابعين انستقرام ضمان 30 يوم", unit: "متابع", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-instagram" },
{ name: "تزويد متابعين انستقرام ضمان 365 يوم", unit: "متابع", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-instagram" },
{ name: "تزويد لايكات انستقرام صوره فيديو (بدون ضمان)", unit: "لايك", pricePerThousand: 50, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-heart" },
{ name: "تزويد لايكات انستقرام صوره فيديو (ضمان 30 يوم)", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-heart" },
{ name: "تزويد لايكات انستقرام صوره فيديو (ضمان 365 يوم)", unit: "لايك", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-heart" },
{ name: "تزويد مشاهدات انستقرام فيديو (بدون ضمان)", unit: "مشاهدة", pricePerThousand: 50, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-eye" },
{ name: "تزويد مشاهدات انستقرام فيديو (ضمان 30 يوم)", unit: "مشاهدة", pricePerThousand: 90, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-eye" },
{ name: "تزويد مشاهدات انستقرام فيديو (ضمان 365 يوم)", unit: "مشاهدة", pricePerThousand: 130, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-eye" },
{ name: "تزويد تعليقات انستقرام فيديو صوره (بدون ضمان)", unit: "تعليق", pricePerThousand: 500, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-comment", isComment: true },
{ name: "تزويد تعليقات انستقرام فيديو صوره (ضمان 30 يوم)", unit: "تعليق", pricePerThousand: 1000, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-comment", isComment: true }
])},
tiktok: { id: 'tiktok', title: '<i class="fab fa-tiktok"></i> تيك توك - نمو سريع', services: sortFollowers([
{ name: "تزويد متابعين تيك توك بدون ضمان", unit: "متابع", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-tiktok" },
{ name: "تزويد متابعين تيك توك ضمان 30 يوم", unit: "متابع", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-tiktok" },
{ name: "تزويد متابعين تيك توك ضمان 365 يوم", unit: "متابع", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-tiktok" },
{ name: "تزويد لايكات تيك توك (بدون ضمان)", unit: "لايك", pricePerThousand: 60, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-heart" },
{ name: "تزويد لايكات تيك توك (ضمان 30 يوم)", unit: "لايك", pricePerThousand: 90, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-heart" },
{ name: "تزويد لايكات تيك توك (ضمان 365 يوم)", unit: "لايك", pricePerThousand: 120, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-heart" },
{ name: "تزويد مشاهدات تيك توك (بدون ضمان)", unit: "مشاهدة", pricePerThousand: 40, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-fire" },
{ name: "تزويد مشاهدات تيك توك (ضمان 30 يوم)", unit: "مشاهدة", pricePerThousand: 60, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-fire" },
{ name: "تزويد مشاهدات تيك توك (ضمان 365 يوم)", unit: "مشاهدة", pricePerThousand: 90, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-fire" },
{ name: "تزويد مشاهدات بث مباشر تيك توك", unit: "مشاهدة", pricePerThousand: 60, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-video" },
{ name: "تزويد تعليقات تيك توك (بدون ضمان)", unit: "تعليق", pricePerThousand: 250, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-comment", isComment: true },
{ name: "تزويد تعليقات تيك توك (ضمان 30 يوم)", unit: "تعليق", pricePerThousand: 500, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-comment", isComment: true }
])},
youtube: { id: 'youtube', title: '<i class="fab fa-youtube"></i> يوتيوب - مشاهدات ومشتركين', services: sortFollowers([
{ name: "تزويد مشتركين يوتيوب بدون ضمان", unit: "مشترك", pricePerThousand: 600, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-youtube" },
{ name: "تزويد مشتركين يوتيوب ضمان 30 يوم", unit: "مشترك", pricePerThousand: 1200, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-youtube" },
{ name: "تزويد مشتركين يوتيوب ضمان 365 يوم", unit: "مشترك", pricePerThousand: 2500, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-youtube" },
{ name: "تزويد لايكات يوتيوب فيديو (بدون ضمان)", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-thumbs-up" },
{ name: "تزويد لايكات يوتيوب فيديو (ضمان 30 يوم)", unit: "لايك", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-thumbs-up" },
{ name: "تزويد لايكات يوتيوب فيديو (ضمان 365 يوم)", unit: "لايك", pricePerThousand: 190, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-thumbs-up" },
{ name: "تزويد مشاهدات يوتيوب فيديو (بدون ضمان)", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-video" },
{ name: "تزويد مشاهدات يوتيوب فيديو (ضمان 30 يوم)", unit: "مشاهدة", pricePerThousand: 160, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-video" },
{ name: "تزويد مشاهدات يوتيوب فيديو (ضمان 365 يوم)", unit: "مشاهدة", pricePerThousand: 180, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-video" },
{ name: "تزويد مشاهدات بث مباشر يوتيوب فيديو", unit: "مشاهدة", pricePerThousand: 160, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-tv" },
{ name: "تزويد تعليقات يوتيوب فيديو (بدون ضمان)", unit: "تعليق", pricePerThousand: 500, priceBase: 1000, guarantee: "بدون ضمان", icon: "fas fa-comment", isComment: true },
{ name: "تزويد تعليقات يوتيوب فيديو (ضمان 30 يوم)", unit: "تعليق", pricePerThousand: 900, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-comment", isComment: true },
{ name: "تزويد تعليقات يوتيوب فيديو (ضمان 365 يوم)", unit: "تعليق", pricePerThousand: 6000, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-comment", isComment: true }
])},
telegram: { id: 'telegram', title: '<i class="fab fa-telegram"></i> تليجرام - قنوات ومتابعين', services: sortFollowers([
{ name: "تزويد متابعين قناه تليجرام بدون ضمان", unit: "متابع", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-telegram" },
{ name: "تزويد متابعين قناه التليجرام ضمان 30 يوم", unit: "متابع", pricePerThousand: 160, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-telegram" },
{ name: "تزويد متابعين قناه تليجرام ضمان 365 يوم", unit: "متابع", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-telegram" },
{ name: "تزويد لايكات بوست تليجرام", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-thumbs-up" }
])},
twitter: { id: 'twitter', title: '<i class="fab fa-twitter"></i> تويتر (X) - خدمات تفاعل', services: sortFollowers([
{ name: "تزويد متابعين تويتر بدون ضمان", unit: "متابع", pricePerThousand: 150, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-twitter" },
{ name: "تزويد متابعين تويتر ضمان 30 يوم", unit: "متابع", pricePerThousand: 190, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-twitter" },
{ name: "تزويد متابعين تويتر ضمان 365 يوم", unit: "متابع", pricePerThousand: 340, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-twitter" },
{ name: "تزويد لايكات منشور تويتر", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-heart" },
{ name: "تزويد مشاهدات تغريد التويتر (ضمان 30 يوم)", unit: "مشاهدة", pricePerThousand: 50, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-eye" },
{ name: "تزويد مشاهدات تغريد التويتر (ضمان 365 يوم)", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fas fa-chart-line" }
])},
snapchat: { id: 'snapchat', title: '<i class="fab fa-snapchat"></i> سناب شات - متابعين ولايكات', services: sortFollowers([
{ name: "تزويد متابعين سناب شات بدون ضمان", unit: "متابع", pricePerThousand: 900, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-snapchat" },
{ name: "تزويد متابعين سناب شات ضمان 30 يوم", unit: "متابع", pricePerThousand: 1200, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-snapchat" },
{ name: "تزويد متابعين سناب شات ضمان 365 يوم", unit: "متابع", pricePerThousand: 2100, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-snapchat" },
{ name: "تزويد لايكات سناب شات", unit: "لايك", pricePerThousand: 1000, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-heart" }
])},
whatsapp: { id: 'whatsapp', title: '<i class="fab fa-whatsapp"></i> واتساب - قنوات ومتابعين', services: sortFollowers([
{ name: "تزويد اعضاء قناه وتساب بدون ضمان", unit: "عضو", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-whatsapp" },
{ name: "تزويد اعضاء قناه وتساب (ضمان 30 يوم)", unit: "عضو", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-whatsapp" },
{ name: "تزويد اعضاء قناه وتساب (ضمان 365 يوم)", unit: "عضو", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-whatsapp" },
{ name: "تزويد لايكات منشور وتساب", unit: "لايك", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-thumbs-up" }
])},
twitch: { id: 'twitch', title: '<i class="fab fa-twitch"></i> تويتش - متابعين ومشاهدات', services: sortFollowers([
{ name: "تزويد متابعين تويتش بدون ضمان", unit: "متابع", pricePerThousand: 100, priceBase: 1000, guarantee: "بدون ضمان", icon: "fab fa-twitch" },
{ name: "تزويد متابعين تويتش ضمان 30 يوم", unit: "متابع", pricePerThousand: 150, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fab fa-twitch" },
{ name: "تزويد متابعين تويتش ضمان 365 يوم", unit: "متابع", pricePerThousand: 220, priceBase: 1000, guarantee: "ضمان 365 يوم", icon: "fab fa-twitch" },
{ name: "تزويد مشاهدات فيديو تويتش", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-video" },
{ name: "تزويد مشاهدات بث مباشر فيديو تويتش", unit: "مشاهدة", pricePerThousand: 100, priceBase: 1000, guarantee: "ضمان 30 يوم", icon: "fas fa-tv" }
])},
other: { id: 'other', title: '<i class="fas fa-star"></i> خدمات أخرى - إضافات متنوعة', services: [] }
};

// الخدمات بتيجي من قاعدة البيانات بس (من المزودين أو اللي الأدمن يضيفها)
// — مفيش خدمات ثابتة جوه الكود، فلو قاعدة البيانات فاضية الموقع يبقى فاضي فعلاً
for (const k of Object.keys(platformData)) platformData[k].services = [];
let serviceCounter = 1;
const PLATFORM_BRAND = { facebook: '#1877F2', instagram: '#E1306C', tiktok: '#FE2C55', youtube: '#FF0000', telegram: '#2AABEE', twitter: '#1DA1F2', snapchat: '#F7E600', whatsapp: '#25D366', twitch: '#9146FF', other: '#A855F7' };
window.PLATFORM_BRAND = PLATFORM_BRAND;
function createServiceCard(service, serviceNumber) {
const card = document.createElement('div'); card.className = 'service-card';
if (service.__platform) {
card.setAttribute('data-platform', service.__platform);
card.style.setProperty('--pc', PLATFORM_BRAND[service.__platform] || '#A855F7');
}
const priceBase = parseInt(service.priceBase) || 1000;
let minLimit = 1000, stepValue = 500, maxLimit = 0;
if (service.minLimit !== undefined && service.minLimit !== null && parseInt(service.minLimit) > 0) {
minLimit = parseInt(service.minLimit);
stepValue = parseInt(service.stepValue) || 1;
} else if (service.isComment === true) { minLimit = 50; stepValue = 10; }
else if (service.name.includes("لايك") || service.unit === "لايك") { minLimit = 250; stepValue = 50; }
if (service.maxLimit !== undefined && service.maxLimit !== null && parseInt(service.maxLimit) > 0) {
maxLimit = parseInt(service.maxLimit);
}
if (priceBase <= 10) { minLimit = 1; stepValue = 1; }
card.setAttribute('data-unit', service.unit);
card.setAttribute('data-price-per-thousand', service.pricePerThousand);
card.setAttribute('data-price-base', priceBase);
card.setAttribute('data-min-limit', minLimit);
card.setAttribute('data-max-limit', maxLimit);
card.setAttribute('data-service-number', serviceNumber);
const serviceId = 'service_' + serviceNumber;
card.setAttribute('data-service-id', serviceId);
if (service.dbId !== undefined && service.dbId !== null) card.setAttribute('data-db-id', service.dbId);
if (service.isApi) { card.setAttribute('data-api', '1'); card.setAttribute('data-api-type', service.apiType || 'Default'); }
globalServicesList.push({ id: serviceId, name: service.name, number: serviceNumber, card: card, serviceData: service });
const headerRow = document.createElement('div'); headerRow.className = 'card-header-row';
const numberSpan = document.createElement('span'); numberSpan.className = 'service-number'; numberSpan.innerText = '#' + serviceNumber;
const favBtn = document.createElement('button'); favBtn.className = 'favorite-btn';
favBtn.innerHTML = isFavorite(serviceId) ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
if (isFavorite(serviceId)) favBtn.classList.add('active');
favBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(serviceId, favBtn); });
headerRow.appendChild(numberSpan); headerRow.appendChild(favBtn);
if (service.freeId) { card.setAttribute('data-free', service.freeId); numberSpan.innerText = '🎁 مجاني'; favBtn.style.display = 'none'; }
card.appendChild(headerRow);
const iconDiv = document.createElement('div'); iconDiv.className = 'card-icon'; iconDiv.innerHTML = '<i class="' + service.icon + '"></i>';
const nameEl = document.createElement('h3'); nameEl.className = 'service-name'; nameEl.innerText = service.name;
card.append(iconDiv, nameEl);
{
// الضمان بيتكتب من اسم الخدمة بالظبط (40 يوم / 60 يوم / سنة / مدى الحياة / بدون إعادة تعبئة / بدون ضمان...)
const gText = window.guaranteeLabel ? window.guaranteeLabel(service) : (service.guarantee || 'بدون ضمان');
const guarSpan = document.createElement('div');
guarSpan.className = 'badge-guarantee' + (/^بدون/.test(gText) ? ' no-guar' : '');
guarSpan.innerHTML = '<i class="fas ' + (/^بدون/.test(gText) ? 'fa-circle-minus' : 'fa-shield-alt') + '"></i> ';
guarSpan.appendChild(document.createTextNode(gText));
card.appendChild(guarSpan);
}
if (maxLimit > 0) {
const maxSpan = document.createElement('div'); maxSpan.className = 'badge-max'; maxSpan.innerHTML = '<i class="fas fa-arrow-up"></i> الحد الأقصى: ' + maxLimit.toLocaleString('en-US');
card.appendChild(maxSpan);
}
const detailEl = document.createElement('div'); detailEl.className = 'service-detail';
const baseLabel = priceBase === 1 ? 'لكل ' + service.unit + ' واحد' : 'لكل ' + priceBase + ' ' + service.unit;
detailEl.innerHTML = '<i class="fas fa-chart-line"></i> السعر ' + baseLabel;
card.appendChild(detailEl);
// زرار تفاصيل الخدمة (الوصف جاي من المزود لو موجود)
const infoBtn = document.createElement('button');
infoBtn.type = 'button';
infoBtn.className = 'svc-info-btn';
infoBtn.innerHTML = '<i class="fas fa-circle-info"></i> تفاصيل الخدمة';
infoBtn.addEventListener('click', (e) => { e.stopPropagation(); if (window.openServiceDetails) window.openServiceDetails(service, serviceNumber, minLimit, maxLimit); });
// ⚡ آخر طلب للخدمة دي اتنفذ في قد إيه (بيظهر بس لو حد طلبها واتنفذت)
const infoRow = document.createElement('div'); infoRow.className = 'svc-info-row';
const speedEl = document.createElement('span'); speedEl.className = 'svc-speed'; speedEl.hidden = true; speedEl.dataset.sn = String(serviceNumber);
// 🎁 الخدمة المجانية: وقت التنفيذ اللي الأدمن كتبه — ولو فاضي: وقت تنفيذ الخدمة الأصلية (نفس الأرقام اللي متحملة أصلاً)
const freeEta = service.freeId && service.eta;
if (service.freeId) { if (freeEta) delete speedEl.dataset.sn; else speedEl.dataset.sn = String(service.dbId); }
infoRow.appendChild(infoBtn); infoRow.appendChild(speedEl);
if (freeEta) { speedEl.innerHTML = '<i class="fas fa-bolt"></i> وقت التنفيذ: ' + window.__esc(service.eta); speedEl.hidden = false; }
else if (window.__fillSvcSpeed) window.__fillSvcSpeed(speedEl);
card.appendChild(infoRow);
const priceContainer = document.createElement('div'); priceContainer.className = 'price-container';
const priceValueSpan = document.createElement('span'); priceValueSpan.className = 'price-value';
priceValueSpan.setAttribute('data-original-price', service.pricePerThousand);
let initPrice = service.pricePerThousand;
if (currentCurrency === 'USD') initPrice = initPrice / exchangeRate;
priceValueSpan.innerText = (currentCurrency === 'USD' ? '$' : '') + formatNumberNoCommas(initPrice, currentCurrency === 'USD');
const priceCurrencySpan = document.createElement('span'); priceCurrencySpan.className = 'price-currency';
priceCurrencySpan.innerText = (currentCurrency === 'USD') ? '' : 'جنيه';
const smallUnitSpan = document.createElement('span'); smallUnitSpan.className = 'small-unit';
smallUnitSpan.innerText = baseLabel;
priceContainer.appendChild(priceValueSpan);
priceContainer.appendChild(priceCurrencySpan);
priceContainer.appendChild(smallUnitSpan);
card.appendChild(priceContainer);
// 🎁 كارت مجاني: السعر "مجاناً" (من غير data-original-price عشان تغيير العملة ميكتبش فوقه)
if (service.freeId) { priceValueSpan.removeAttribute('data-original-price'); priceValueSpan.innerText = 'مجاناً'; priceCurrencySpan.innerText = ''; smallUnitSpan.innerText = minLimit + ' ' + service.unit; detailEl.innerHTML = '<i class="fas fa-gift"></i> الطلب بنقطة واحدة'; }
const calcDiv = document.createElement('div'); calcDiv.className = 'quantity-calc';
const label = document.createElement('span'); label.className = 'quantity-label';
label.innerText = '📦 الكمية المطلوبة (الحد الأدنى ' + minLimit + ' ' + service.unit + ')';
const input = document.createElement('input'); input.type = 'number'; input.placeholder = 'مثال: ' + minLimit;
input.className = 'quantity-input'; input.value = ''; input.min = minLimit; input.step = stepValue;
if (maxLimit > 0) input.max = maxLimit;
const urlLabel = document.createElement('span'); urlLabel.className = 'quantity-label'; urlLabel.style.marginTop = '8px';
urlLabel.innerHTML = '<i class="fas fa-link"></i> الرابط المطلوب';
const urlInput = document.createElement('input'); urlInput.type = 'url'; urlInput.placeholder = 'https://example.com/page'; urlInput.className = 'url-input';
urlInput.value = '';
const totalRow = document.createElement('div'); totalRow.className = 'total-price-row';
const totalLabelSpan = document.createElement('span'); totalLabelSpan.className = 'total-label'; totalLabelSpan.innerText = 'السعر الإجمالي:';
const totalAmountSpan = document.createElement('span'); totalAmountSpan.className = 'total-amount'; totalAmountSpan.innerText = '---';
totalRow.appendChild(totalLabelSpan); totalRow.appendChild(totalAmountSpan);
const errorSpan = document.createElement('div'); errorSpan.className = 'error-msg'; errorSpan.style.display = 'none';
calcDiv.append(label, input, urlLabel, urlInput, totalRow, errorSpan);
// الباقات/الاشتراكات: الكمية ثابتة = 1 والسعر للاشتراك الواحد
if (service.isApi && String(service.apiType || '').toLowerCase() === 'package') {
input.value = '1'; input.readOnly = true;
label.innerText = '📦 الكمية: ' + (service.unit || 'باقة') + ' واحد';
setTimeout(() => input.dispatchEvent(new Event('input', { bubbles: true })), 0);
}
// 🎁 الخدمات المجانية: الكمية ثابتة والتكلفة نقطة
if (service.freeId) { input.value = String(minLimit); input.readOnly = true; label.innerText = '📦 الكمية ثابتة: ' + minLimit + ' ' + service.unit; totalLabelSpan.innerText = 'التكلفة:'; totalAmountSpan.innerText = 'نقطة واحدة'; }
// خدمات التعليقات المخصصة: العميل يكتب التعليقات (كل تعليق في سطر) والكمية = عدد الأسطر
if (service.isApi && String(service.apiType || '').toLowerCase() === 'custom comments') {
const cLabel = document.createElement('span'); cLabel.className = 'quantity-label'; cLabel.style.marginTop = '8px';
cLabel.innerHTML = '<i class="fas fa-comments"></i> التعليقات (كل تعليق في سطر)';
const cArea = document.createElement('textarea'); cArea.className = 'comments-input'; cArea.rows = 4; cArea.placeholder = 'تعليق 1\nتعليق 2\nتعليق 3';
input.readOnly = true; input.placeholder = 'تتحسب من عدد التعليقات';
cArea.addEventListener('input', () => {
const n = cArea.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean).length;
input.value = n ? String(n) : '';
input.dispatchEvent(new Event('input', { bubbles: true }));
});
calcDiv.insertBefore(cLabel, urlLabel);
calcDiv.insertBefore(cArea, urlLabel);
}
// 💬 إعجابات تعليقات تيك توك: خانة اسم صاحب التعليق (المزود محتاجها مع رابط الفيديو) — نفس شرط السيرفر
if (String(service.apiType || '').toLowerCase() !== 'custom comments' && /(إعجاب|اعجاب|لايك|like)/i.test(service.name || '') && /(تعليق|comment)/i.test(service.name || '') && /(تيك|tik\s*tok)/i.test(service.name || '')) {
const uLabel = document.createElement('span'); uLabel.className = 'quantity-label'; uLabel.style.marginTop = '8px';
uLabel.innerHTML = '<i class="fas fa-user"></i> اسم صاحب التعليق (اليوزر)';
const uInput = document.createElement('input'); uInput.type = 'text'; uInput.className = 'url-input comment-user-input'; uInput.dir = 'ltr';
uInput.placeholder = 'مثال: username'; uInput.autocomplete = 'off'; uInput.spellcheck = false;
calcDiv.insertBefore(uLabel, totalRow);
calcDiv.insertBefore(uInput, totalRow);
}
function updateTotal() {
if (service.freeId) return null;
let raw = input.value.trim();
if (raw === "") { totalAmountSpan.innerText = '---'; errorSpan.style.display = 'none'; return null; }
let qty = parseInt(raw, 10);
if (isNaN(qty) || qty < minLimit) {
totalAmountSpan.innerText = '---';
errorSpan.innerText = '⚠️ الحد الأدنى هو ' + minLimit + ' ' + service.unit;
errorSpan.style.display = 'block';
return null;
}
if (maxLimit > 0 && qty > maxLimit) {
totalAmountSpan.innerText = '---';
errorSpan.innerText = '⚠️ الحد الأقصى هو ' + maxLimit + ' ' + service.unit;
errorSpan.style.display = 'block';
return null;
}
errorSpan.style.display = 'none';
let totalInEGP = (qty / priceBase) * service.pricePerThousand;
let totalToShow = totalInEGP;
let currencySymbol = 'جنيه';
let formatted;
if (currentCurrency === 'USD') { totalToShow = totalInEGP / exchangeRate; currencySymbol = '$'; formatted = formatNumberNoCommas(Math.max(totalToShow, 0.01), true); }
else { totalToShow = Math.max(totalToShow, 0.01); formatted = Number.isInteger(totalToShow) ? totalToShow.toString() : totalToShow.toFixed(2); }
totalAmountSpan.innerText = currencySymbol === '$' ? '$' + formatted : formatted + ' ' + currencySymbol;
return { quantity: qty, totalInEGP: totalInEGP };
}
input.addEventListener('input', updateTotal);
input.addEventListener('blur', () => {
let v = parseInt(input.value, 10);
if (!isNaN(v) && v < minLimit && v !== "") { input.value = ''; updateTotal(); }
});
const buyBtn = document.createElement('button');
buyBtn.className = 'buy-btn';
buyBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> شراء الآن';
if (service.freeId) buyBtn.innerHTML = '<i class="fas fa-gift"></i> اطلب مجاناً';
buyBtn.addEventListener('click', function() { sendOrder(this); });
card.appendChild(calcDiv);
card.appendChild(buyBtn);
return card;
}
function renderFavoritesPage() {
const container = document.getElementById('favoritesContainer');
const noMsg = document.getElementById('noFavoritesMsg');
if (!container) return;
// المفضلة ممكن تكون من أي منصة → لو الخدمات لسه متحملتش كلها نحمّلها الأول
if (!window.__svcAllLoaded && window.__ensureAllServices && favorites.length) {
container.innerHTML = '<div class="no-services small"><i class="fas fa-spinner fa-spin"></i><p>جاري التحميل...</p></div>';
if (noMsg) noMsg.style.display = 'none';
window.__ensureAllServices().then(ok => { if (ok || window.__svcAllLoaded) renderFavoritesPage(); else container.innerHTML = ''; });
return;
}
container.innerHTML = '';
// المفضلة بتتبني من بيانات الخدمات نفسها (مش من البطايق الظاهرة) — عشان الأقسام بتتفتح عند الطلب
const uniqueFavServices = [];
const addedIds = new Set();
for (const s of (window.__svcAll || [])) {
const id = 'service_' + s.number;
if (favorites.includes(id) && !addedIds.has(id)) { addedIds.add(id); uniqueFavServices.push({ id, number: s.number, serviceData: s }); }
}
if (uniqueFavServices.length === 0) { if (noMsg) noMsg.style.display = 'block'; return; }
if (noMsg) noMsg.style.display = 'none';
uniqueFavServices.forEach(svc => {
const favCard = createServiceCard(svc.serviceData, svc.number);
const oldFavBtn = favCard.querySelector('.favorite-btn');
if (oldFavBtn) {
const newFavBtn = oldFavBtn.cloneNode(true);
oldFavBtn.parentNode.replaceChild(newFavBtn, oldFavBtn);
newFavBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(svc.id, newFavBtn); });
}
container.appendChild(favCard);
});
}
window.__renderFavs = renderFavoritesPage;
const sectionsContainer = document.getElementById('sectionsContainer');
// =====================================================================
// 📁 الخدمات كأقسام (فولدرات) زي المزود بالظبط — البطايق بتتبني بس لما القسم يتفتح
//    (3000 خدمة كانت بتتبني مرة واحدة → الموقع كان بيعلق)
// =====================================================================
const PLATFORM_LABEL = { facebook: 'فيسبوك', instagram: 'إنستجرام', tiktok: 'تيك توك', youtube: 'يوتيوب', telegram: 'تليجرام', twitter: 'إكس (تويتر)', snapchat: 'سناب شات', whatsapp: 'واتساب', twitch: 'تويتش', other: 'خدمات أخرى' };
const PLATFORM_FA = { facebook: 'fab fa-facebook-f', instagram: 'fab fa-instagram', tiktok: 'fab fa-tiktok', youtube: 'fab fa-youtube', telegram: 'fab fa-telegram', twitter: 'fab fa-x-twitter', snapchat: 'fab fa-snapchat', whatsapp: 'fab fa-whatsapp', twitch: 'fab fa-twitch', other: 'fas fa-star' };
let svcPlatformFilter = (window.__LP && window.__LP.platform) || 'facebook'; // صفحة الخدمات بتعرض منصة واحدة في المرة (فيسبوك أول ما تفتح)
let openCatKey = null;
const escT = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function priceLabel(egp) {
let v = Number(egp) || 0;
if (currentCurrency === 'USD') return '$' + formatNumberNoCommas(v / exchangeRate, true);
return formatNumberNoCommas(v, false) + ' ج';
}
// يبني قسم فيه بطايق (للقسم المفتوح أو لنتايج البحث) ويحوّله لعرض 3D
function buildCardsSection(items, platform, title) {
const section = document.createElement('div');
section.className = 'platform-section';
section.style.setProperty('--pc', PLATFORM_BRAND[platform] || '#A855F7');
const headerDiv = document.createElement('div'); headerDiv.className = 'platform-header';
const titleSpan = document.createElement('div'); titleSpan.className = 'platform-title';
titleSpan.innerHTML = title || '';
const navDiv = document.createElement('div'); navDiv.className = 'slider-nav';
navDiv.innerHTML = '<button class="slider-btn" type="button"><i class="fas fa-chevron-right"></i></button><button class="slider-btn" type="button"><i class="fas fa-chevron-left"></i></button>';
headerDiv.append(titleSpan, navDiv);
section.appendChild(headerDiv);
// العرض الـ 3D (بيتحوّل بعد كده بـ __cfMake)
const sliderDiv = document.createElement('div'); sliderDiv.className = 'cards-slider';
const frag = document.createDocumentFragment();
items.forEach(s => { s.__platform = s.platform; frag.appendChild(createServiceCard(s, s.number)); });
sliderDiv.appendChild(frag);
section.appendChild(sliderDiv);
return section;
}
window.__buildCardsSection = buildCardsSection;
function closeOpenCategory() {
if (!openCatKey) return;
const f = document.querySelector('.cat-folder[data-key="' + CSS.escape(openCatKey) + '"]');
if (f) {
const body = f.querySelector('.cat-body');
const sec = body.querySelector('.platform-section');
if (sec && window.__cfDrop) window.__cfDrop(sec);
body.innerHTML = '';
f.classList.remove('open');
}
openCatKey = null;
}
// 🎁 قسم "خدمات مجانية": ظاهر في كل المنصات — ومبيطلبش أي حاجة من السيرفر غير لما العميل يفتحه
const freeFolderHtml = () => window.__freeOff() ? '' : '<div class="cat-folder cat-free' + (openCatKey === 'free' ? ' open' : '') + '" data-key="free" style="--pc:#F59E0B">' +
'<button type="button" class="cat-head"><span class="cat-ico"><i class="fas fa-gift"></i></span>' +
'<span class="cat-info"><b>🎁 خدمات مجانية</b><small>لكل المنصات · أول طلب هدية وكل صاحب تدعيه = 5 طلبات</small></span>' +
'<span class="cat-fast-tag cat-free-tag"><i class="fas fa-gift"></i> مجاني</span>' +
'<i class="fas fa-chevron-down cat-arrow"></i></button><div class="cat-body"></div></div>';
const CAT_PAGE = 60; // الأقسام الكبيرة بتتعرض 60 خدمة في المرة (عشان السرعة)
function openCategory(key, page) {
if (openCatKey === key && page === undefined) { closeOpenCategory(); return; }
closeOpenCategory();
if (key === 'free') {
if (window.__freeOff()) return;
const ff = document.querySelector('.cat-folder[data-key="free"]');
if (!ff || !window.__openFreeFolder) return;
openCatKey = key; ff.classList.add('open');
window.__openFreeFolder(ff, () => openCatKey === 'free' && ff.isConnected);
setTimeout(() => ff.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
return;
}
const cat = (window.__svcCats || []).find(c => c.key === key) || (window.__fastCat && window.__fastCat.key === key ? window.__fastCat : null);
const f = document.querySelector('.cat-folder[data-key="' + CSS.escape(key) + '"]');
if (!cat || !f) return;
openCatKey = key;
f.classList.add('open');
const pages = Math.ceil(cat.items.length / CAT_PAGE);
const pg = Math.max(0, Math.min(pages - 1, page || 0));
const slice = cat.items.slice(pg * CAT_PAGE, pg * CAT_PAGE + CAT_PAGE);
const body = f.querySelector('.cat-body');
const sec = buildCardsSection(slice, cat.platform, '');
body.appendChild(sec);
if (pages > 1) {
const pager = document.createElement('div');
pager.className = 'cat-pager';
pager.innerHTML = '<button type="button" data-p="' + (pg - 1) + '"' + (pg === 0 ? ' disabled' : '') + '><i class="fas fa-chevron-right"></i> السابق</button>' +
'<span>' + (pg * CAT_PAGE + 1) + ' - ' + (pg * CAT_PAGE + slice.length) + ' من ' + cat.items.length + '</span>' +
'<button type="button" data-p="' + (pg + 1) + '"' + (pg >= pages - 1 ? ' disabled' : '') + '>التالي <i class="fas fa-chevron-left"></i></button>';
pager.querySelectorAll('button[data-p]').forEach(b => b.addEventListener('click', () => openCategory(key, Number(b.dataset.p))));
body.appendChild(pager);
}
if (window.__cfMake) window.__cfMake(sec);
if (window.updateFavoriteButtonsInAllCards) updateFavoriteButtonsInAllCards();
setTimeout(() => f.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
window.openCategory = openCategory;
const svcFetchP = {}; // المنصة → التحميل الشغال دلوقتي (نفس المنصة متتحملش مرتين مع بعض)
const svcLoadingHtml = () => '<div class="no-services small"><i class="fas fa-spinner fa-spin"></i><p>جاري تحميل خدمات ' + (PLATFORM_LABEL[svcPlatformFilter] || '') + '...</p></div>';
let svcBooting = true; // أول تحميل للخدمات لسه شغال
function renderCategoryList() {
const list = document.getElementById('catList');
if (!list) return;
const cats = (window.__svcCats || []).filter(c => !svcPlatformFilter || c.platform === svcPlatformFilter);
// المنصة دي لسه بتتحمّل → علامة التحميل تفضل ظاهرة (مش "مفيش أقسام")
if (!cats.length && svcFetchP[svcPlatformFilter]) { list.innerHTML = svcLoadingHtml(); return; }
// العدد فوق الأقسام = عدد خدمات المنصة المختارة
const sumEl = document.getElementById('catSummary');
if (sumEl && svcPlatformFilter) sumEl.innerHTML = '<i class="' + (PLATFORM_FA[svcPlatformFilter] || 'fas fa-layer-group') + '"></i> ' + (PLATFORM_LABEL[svcPlatformFilter] || '') + ': ' + cats.length + ' قسم · ' + cats.reduce((n, c) => n + c.items.length, 0) + ' خدمة — افتح أي قسم عشان تشوف خدماته';
if (!cats.length) { list.innerHTML = '<div class="no-services small"><i class="fas fa-folder-open"></i><p>مفيش أقسام للمنصة دي حالياً</p></div>' + freeFolderHtml(); const fh = list.querySelector('.cat-free .cat-head'); if (fh) fh.addEventListener('click', () => openCategory('free')); return; }
let html = '', lastPlat = null;
// ⚡ قسم "خدمات سريعة" (أخضر) أول قسم في المنصة: الخدمات اللي اتنفذت فعلاً في يوم أو أقل — من الأسرع للأبطأ
window.__fastCat = null;
const spd = window.__svcSpeedMap;
if (svcPlatformFilter && spd) {
const seen = new Set(), fast = [];
cats.forEach(c => c.items.forEach(s => {
const m = spd[String(s.number)];
if (m === undefined || m === null || !(Number(m) <= 1440) || seen.has(String(s.number))) return;
seen.add(String(s.number)); fast.push({ s, m: Number(m) });
}));
fast.sort((a, b) => a.m - b.m);
if (fast.length) {
const items = fast.map(x => x.s);
window.__fastCat = { key: 'fast:' + svcPlatformFilter, name: 'خدمات سريعة', platform: svcPlatformFilter, items, minPrice: Math.min.apply(null, items.map(s => Number(s.pricePerThousand) || 0)) };
html += '<div class="cat-folder cat-fast' + (openCatKey === window.__fastCat.key ? ' open' : '') + '" data-key="' + escT(window.__fastCat.key) + '" style="--pc:' + (PLATFORM_BRAND[svcPlatformFilter] || '#A855F7') + '">' +
'<button type="button" class="cat-head"><span class="cat-ico"><i class="' + (PLATFORM_FA[svcPlatformFilter] || 'fas fa-bolt') + '"></i></span>' +
'<span class="cat-info"><b>⚡ خدمات سريعة ' + escT(PLATFORM_LABEL[svcPlatformFilter] || '') + '</b><small>' + items.length + ' خدمة اتنفذت في يوم أو أقل · من الأسرع للأبطأ</small></span>' +
'<span class="cat-fast-tag"><i class="fas fa-bolt"></i> سريعة</span>' +
'<i class="fas fa-chevron-down cat-arrow"></i></button><div class="cat-body"></div></div>';
}
}
html += freeFolderHtml();
cats.forEach(c => {
if (!svcPlatformFilter && c.platform !== lastPlat) {
html += '<div class="cat-plat-head" style="--pc:' + (PLATFORM_BRAND[c.platform] || '#A855F7') + '"><i class="' + PLATFORM_FA[c.platform] + '"></i> ' + PLATFORM_LABEL[c.platform] + '</div>';
lastPlat = c.platform;
}
html += '<div class="cat-folder' + (openCatKey === c.key ? ' open' : '') + '" data-key="' + escT(c.key) + '" style="--pc:' + (PLATFORM_BRAND[c.platform] || '#A855F7') + '">' +
'<button type="button" class="cat-head"><span class="cat-ico"><i class="' + PLATFORM_FA[c.platform] + '"></i></span>' +
'<span class="cat-info"><b>' + escT(c.name) + '</b><small>' + c.items.length + ' خدمة · يبدأ من <em>' + priceLabel(c.minPrice) + '</em> / 1000</small></span>' +
'<i class="fas fa-chevron-down cat-arrow"></i></button><div class="cat-body"></div></div>';
});
list.innerHTML = html;
list.querySelectorAll('.cat-folder').forEach(f => f.querySelector('.cat-head').addEventListener('click', () => openCategory(f.getAttribute('data-key'))));
// لو كان فيه قسم مفتوح نرجع نفتحه
if (openCatKey) { const k = openCatKey; openCatKey = null; if (k === 'free' || cats.some(c => c.key === k) || (window.__fastCat && window.__fastCat.key === k)) openCategory(k); }
}
window.renderCategoryList = renderCategoryList;
// الأدمن قفل/فتح القسم والصفحة مفتوحة → القسم المجاني بس بيختفي أو يظهر (أي قسم تاني مفتوح واللي العميل كاتبه فيه مبيتلمسش)
window.__freeSync = function () {
const list = document.getElementById('catList'); if (!list) return;
const f = list.querySelector('.cat-free');
if (window.__freeOff()) {
if (f) { if (openCatKey === 'free') closeOpenCategory(); f.remove(); }
const m = document.getElementById('freeModalBg'); if (m) m.classList.remove('show');
return;
}
if (f || !list.querySelector('.cat-folder, .no-services')) return;
const fast = list.querySelector('.cat-fast'), none = list.querySelector('.no-services');
if (fast || none) (fast || none).insertAdjacentHTML('afterend', freeFolderHtml()); else list.insertAdjacentHTML('afterbegin', freeFolderHtml());
list.querySelector('.cat-free .cat-head').addEventListener('click', () => openCategory('free'));
};
window.__applyPlatformFilter = function (p) {
svcPlatformFilter = p || 'facebook';
closeOpenCategory();
if (svcBooting && !document.getElementById('catList') && !(window.__svcCats || []).length) { sectionsContainer.innerHTML = svcLoadingHtml(); }
const q = (document.getElementById('searchInput') || {}).value || '';
const go = () => { if (q.trim()) window.__svcSearch(q.trim().toLowerCase()); else renderCategoryList(); };
// المنصة لسه متحملتش (زائر جديد) → نحمّلها هي بس
if (!window.__svcAllLoaded && window.__svcRows && !window.__svcRows[svcPlatformFilter] && window.__ensureSvcPlatform) {
const list = document.getElementById('catList');
if (list) list.innerHTML = svcLoadingHtml();
const sum = document.getElementById('catSummary'); if (sum) sum.style.visibility = 'hidden';
const want = svcPlatformFilter;
window.__ensureSvcPlatform(want).then(() => { if (sum) sum.style.visibility = ''; if (svcPlatformFilter === want) go(); });
return;
}
go();
};
// تغيير العملة → أسعار "يبدأ من" في الأقسام تتحدث
window.__onCurrencyChange = function () { const k = openCatKey; renderCategoryList(); };
function buildAllSections() {
if (window.__cfReset) window.__cfReset();
openCatKey = null;
sectionsContainer.innerHTML = '';
globalServicesList = [];
const cats = window.__svcCats || [];
if (!cats.length && svcBooting) { sectionsContainer.innerHTML = svcLoadingHtml(); return; }
if (!cats.length) {
sectionsContainer.innerHTML = '<div class="no-services"><i class="fas fa-rocket"></i><h3>الخدمات بتتجهز حالياً</h3><p>بنضيف الخدمات والأسعار الجديدة — ارجع بعد شوية 🚀</p></div>';
return;
}
const total = cats.reduce((n, c) => n + c.items.length, 0);
sectionsContainer.innerHTML =
'<div class="svc-results" id="svcSearchResults" style="display:none;"></div>' +
'<div class="cat-summary" id="catSummary"><i class="fas fa-layer-group"></i> ' + cats.length + ' قسم · ' + total + ' خدمة — افتح أي قسم عشان تشوف خدماته</div>' +
'<div class="cat-list" id="catList"></div>';
renderCategoryList();
}
window.buildAllSections = buildAllSections;
// 🔍 البحث الذكي: برقم الخدمة أو بأي كلمة من اسمها (عربي/إنجليزي — من غير ما يفرق أ/ا أو ة/ه أو ى/ي)
const SEARCH_PAGE = 60;
function normAr(s) {
return String(s == null ? '' : s).toLowerCase()
.replace(/[ً-ٰٟـ]/g, '')
.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
.replace(/[^\p{L}\p{N}%+]+/gu, ' ').replace(/\s+/g, ' ').trim();
}
// الهيكل من غير حروف المد (عشان "جيمناي" = "جيميناي")
const skel = (w) => w.replace(/[اويء]/g, '');
// كلمات بالعربي ومقابلها بالإنجليزي (اسم الخدمة ممكن يكون بأي لغة)
const SEARCH_SYN = {
'فيسبوك': ['facebook', 'fb', 'فيس'], 'فيس': ['facebook', 'fb', 'فيسبوك'], 'انستجرام': ['instagram', 'insta', 'انستا', 'انستقرام'], 'انستقرام': ['instagram', 'انستجرام', 'انستا'], 'انستا': ['instagram', 'انستجرام'],
'تيك': ['tiktok', 'تيكتوك'], 'تيكتوك': ['tiktok', 'تيك'], 'يوتيوب': ['youtube', 'yt'], 'تليجرام': ['telegram', 'تلجرام', 'تيليجرام'], 'تلجرام': ['telegram', 'تليجرام'],
'تويتر': ['twitter', 'x'], 'سناب': ['snapchat', 'snap'], 'واتساب': ['whatsapp', 'واتس'], 'واتس': ['whatsapp', 'واتساب'], 'تويتش': ['twitch'],
'جيمناي': ['gemini'], 'جيميناي': ['gemini'], 'جمناي': ['gemini'], 'شات': ['chat', 'chatgpt', 'gpt'], 'نتفليكس': ['netflix'], 'كانفا': ['canva'], 'سبوتيفاي': ['spotify'], 'كاب': ['capcut'], 'كابكات': ['capcut'],
'متابعين': ['followers', 'follower', 'متابع'], 'متابع': ['followers', 'متابعين'], 'لايك': ['likes', 'like', 'لايكات'], 'لايكات': ['likes', 'like', 'لايك'], 'مشاهدات': ['views', 'view', 'مشاهده'], 'مشاهده': ['views', 'مشاهدات'],
'تعليقات': ['comments', 'comment', 'تعليق'], 'تعليق': ['comments', 'تعليقات'], 'اشتراك': ['subscription', 'premium', 'اشتراكات'], 'اشتراكات': ['subscription', 'اشتراك'], 'مشتركين': ['subscribers', 'members', 'اعضاء'],
'ضمان': ['refill', 'guarantee', 'guaranteed'], 'بدون': ['no', 'without', 'non'], 'مصريين': ['egypt', 'egyptian', 'مصري', 'مصر'], 'مصري': ['egypt', 'مصريين'], 'عرب': ['arab', 'arabic', 'عربي'], 'عربي': ['arab', 'عرب'], 'اجانب': ['foreign', 'worldwide', 'global'],
'برو': ['pro'], 'شهر': ['month', 'months'], 'شهور': ['month', 'months'], 'سنه': ['year', 'yearly'], 'لايف': ['live', 'stream'], 'ريلز': ['reels', 'reel'],
'جميناي': ['gemini', 'جيمناي'], 'انستغرام': ['instagram', 'انستجرام', 'انستقرام'], 'اعجاب': ['likes', 'لايك'], 'اعجابات': ['likes', 'لايكات'],
// إنجليزي ← عربي (لو العميل كتب بالإنجليزي واسم الخدمة عربي)
'gemini': ['جيمناي', 'جميناي', 'جيميناي'], 'chatgpt': ['شات جي بي تي', 'شات'], 'gpt': ['شات'], 'netflix': ['نتفليكس'], 'canva': ['كانفا'], 'spotify': ['سبوتيفاي'], 'capcut': ['كاب كات', 'كابكات'],
'facebook': ['فيسبوك', 'فيس'], 'fb': ['فيسبوك', 'فيس'], 'instagram': ['انستجرام', 'انستقرام', 'انستغرام', 'انستا'], 'insta': ['انستجرام', 'انستا'], 'tiktok': ['تيك', 'تيكتوك'],
'youtube': ['يوتيوب'], 'telegram': ['تليجرام', 'تلجرام', 'تيليجرام'], 'twitter': ['تويتر', 'اكس'], 'snapchat': ['سناب'], 'snap': ['سناب'], 'whatsapp': ['واتساب', 'واتس'], 'twitch': ['تويتش'],
'followers': ['متابعين', 'متابع'], 'likes': ['لايك', 'لايكات', 'اعجاب'], 'views': ['مشاهدات', 'مشاهده'], 'comments': ['تعليقات', 'تعليق'], 'subscribers': ['مشتركين'], 'members': ['اعضاء', 'عضو'],
'pro': ['برو'], 'month': ['شهر'], 'months': ['شهر', 'شهور'], 'year': ['سنه'], 'live': ['لايف', 'بث'], 'reels': ['ريلز'], 'story': ['ستوري', 'قصص'], 'no': ['بدون'],
'refill': ['ضمان'], 'egypt': ['مصريين', 'مصري'], 'arab': ['عرب', 'عربي'], 'subscription': ['اشتراك'], 'premium': ['اشتراك', 'بريميوم']
};
function searchHay(s) {
if (s.__hay === undefined) {
s.__hay = normAr(s.name + ' ' + (s.category || '') + ' ' + (PLATFORM_LABEL[s.platform] || '') + ' ' + s.platform);
s.__skel = s.__hay.split(' ').map(skel).join(' ');
}
return s.__hay;
}
function wordHit(s, w) {
const hay = searchHay(s);
if (hay.includes(w)) return 2;
const syn = SEARCH_SYN[w];
if (syn && syn.some(x => hay.includes(x))) return 2;
const k = skel(w);
if (k.length >= 3 && /[؀-ۿ]/.test(w) && s.__skel.includes(k)) return 1;
return 0;
}
function runSvcSearch(term) {
const q = normAr(term);
if (!q) return [];
const idMatch = term.trim().replace(/^#/, '');
const words = q.split(' ').filter(w => w.length > 0);
const pool = window.__svcAll || [];
const scored = [];
for (const s of pool) {
let score = 0;
if (String(s.number) === idMatch) score = 1000;
else {
let ok = true, sum = 0;
for (const w of words) { const h = wordHit(s, w); if (!h) { ok = false; break; } sum += h; }
if (!ok) continue;
score = sum + (searchHay(s).startsWith(q) ? 5 : 0) + (searchHay(s).includes(q) ? 3 : 0);
}
scored.push([score, s]);
}
scored.sort((a, b) => b[0] - a[0]);
return scored.map(x => x[1]);
}
let searchSection = null;
window.__svcSearch = function (term, pageIdx) {
const box = document.getElementById('svcSearchResults');
const list = document.getElementById('catList');
const sum = document.getElementById('catSummary');
const noMsg = document.getElementById('noResultsMsg');
if (!box || !list) return;
if (searchSection && window.__cfDrop) { window.__cfDrop(searchSection); searchSection = null; }
if (window.__svcFocusSec && window.__cfDrop) { window.__cfDrop(window.__svcFocusSec); window.__svcFocusSec = null; }
box.innerHTML = '';
if (!term) { box.style.display = 'none'; list.style.display = ''; if (sum) sum.style.display = ''; if (noMsg) noMsg.style.display = 'none'; return; }
closeOpenCategory();
list.style.display = 'none'; if (sum) sum.style.display = 'none';
// البحث بيدوّر في كل المنصات → لو لسه متحملتش كلها نحمّلها الأول (مرة واحدة)
if (!window.__svcAllLoaded && window.__ensureAllServices && !window.__svcSearchWait) {
box.style.display = ''; if (noMsg) noMsg.style.display = 'none';
box.innerHTML = '<div class="no-services small"><i class="fas fa-spinner fa-spin"></i><p>جاري البحث في كل الخدمات...</p></div>';
window.__svcSearchWait = true;
window.__ensureAllServices().then(() => {
window.__svcSearchWait = false;
const cur = ((document.getElementById('searchInput') || {}).value || '').trim().toLowerCase();
if (cur) window.__svcSearch(cur, pageIdx); else window.__svcSearch('');
});
return;
}
if (window.__svcSearchWait) return;
let hits = runSvcSearch(term);
// لو فيه منصة مختارة نعرض نتايجها الأول — ولو مفيش فيها نتايج نعرض من كل المنصات
if (svcPlatformFilter) { const inPlat = hits.filter(s => s.platform === svcPlatformFilter); if (inPlat.length) hits = inPlat; }
if (!hits.length) { box.style.display = 'none'; if (noMsg) noMsg.style.display = 'block'; return; }
if (noMsg) noMsg.style.display = 'none';
box.style.display = '';
const pages = Math.ceil(hits.length / SEARCH_PAGE);
const pg = Math.max(0, Math.min(pages - 1, pageIdx || 0));
const slice = hits.slice(pg * SEARCH_PAGE, pg * SEARCH_PAGE + SEARCH_PAGE);
searchSection = buildCardsSection(slice, slice[0].platform, '<i class="fas fa-magnifying-glass"></i> نتائج البحث: ' + hits.length + ' خدمة');
box.appendChild(searchSection);
if (pages > 1) {
const pager = document.createElement('div');
pager.className = 'cat-pager';
pager.innerHTML = '<button type="button" data-p="' + (pg - 1) + '"' + (pg === 0 ? ' disabled' : '') + '><i class="fas fa-chevron-right"></i> السابق</button>' +
'<span>' + (pg * SEARCH_PAGE + 1) + ' - ' + (pg * SEARCH_PAGE + slice.length) + ' من ' + hits.length + '</span>' +
'<button type="button" data-p="' + (pg + 1) + '"' + (pg >= pages - 1 ? ' disabled' : '') + '>التالي <i class="fas fa-chevron-left"></i></button>';
pager.querySelectorAll('button[data-p]').forEach(b => b.addEventListener('click', () => window.__svcSearch(term, Number(b.dataset.p))));
box.appendChild(pager);
}
if (window.__cfMake) window.__cfMake(searchSection);
};
// =====================================================================
// 📉 تحميل الخدمات بالمنصة (توفير في الاستهلاك):
//    الزائر الجديد (مفيش قايمة محفوظة على جهازه) بيحمّل خدمات المنصة اللي فاتحها بس
//    وأي منصة تانية بتتحمّل لما يضغط على اللوجو بتاعها — والبحث/المفضلة/"اطلب تاني" بيحمّلوا الباقي لو محتاجينه
//    العميل اللي عنده القايمة كاملة محفوظة: زي الأول بالظبط
// =====================================================================
const SVC_COLS = 'id,platform,type,name,unit,price_per_thousand,price_base,guarantee,icon,min_limit,max_limit,step_value,is_comment,is_hidden,is_api,api_type,sort_order,category,category_sort';
const SVC_KNOWN = ['facebook', 'instagram', 'tiktok', 'youtube', 'telegram', 'twitter', 'snapchat', 'whatsapp', 'twitch'];
window.__svcAllLoaded = false;
window.__svcRows = {}; // المنصة → الخدمات اللي اتحملت
let svcSsig = null;
async function fetchSvcRows(platform) {
const q = (from, withCount) => {
let b = supabase.from('services').select(SVC_COLS, withCount ? { count: 'exact' } : undefined).eq('is_hidden', false);
if (platform === 'other') b = b.or('platform.is.null,platform.not.in.(' + SVC_KNOWN.join(',') + ')');
else if (platform) b = b.eq('platform', platform);
return b.order('sort_order', { ascending: true }).order('id', { ascending: true }).range(from, from + 999);
};
const first = await q(0, true);
if (first.error) throw first.error;
let data = first.data || [];
const total = Math.min(Number(first.count) || data.length, 30000);
if (data.length === 1000 && total > 1000) {
const froms = []; for (let f = 1000; f < total; f += 1000) froms.push(f);
const rest = await Promise.all(froms.map(f => q(f, false)));
for (const r of rest) { if (r.error) throw r.error; data = data.concat(r.data || []); }
}
return data;
}
const svcPlatOf = (s) => SVC_KNOWN.includes(s.platform) ? s.platform : 'other';
function svcMergedRows() { return Object.keys(window.__svcRows).reduce((a, p) => a.concat(window.__svcRows[p]), []); }
let svcSt = null; // بصمة الخدمات من غير الأسعار (الأسماء/الحدود/الترتيب...) — من السيرفر
function saveSvcPart() { try { localStorage.setItem('smcole_svc_part_v1', JSON.stringify({ ssig: svcSsig, st: svcSt, rows: window.__svcRows })); } catch (e) {} }
// 📉 بصمة الخدمات من غير الأسعار (قبل التحميل — عشان لو حاجة اتغيرت أثناء التحميل يتعمل تحميل كامل المرة الجاية)
async function svcStructSig() { try { const { data, error } = await supabase.rpc('smcole_services_struct_sig'); return (!error && data) ? String(data) : null; } catch (e) { return null; } }
// 📉 الأسعار بس (سطر صغير لكل خدمة) — بتتجاب لما بصمة الخدمات تتغير والتغيير كان في الأسعار بس (مزامنة المزود كل نص ساعة)
//    لو أي حاجة تانية اتغيرت (خدمة جديدة/اسم/حد أدنى/ترتيب) أو حصل أي خطأ → null والقايمة بتتحمّل كاملة زي الأول
async function svcPricesFor(st) {
if (!st) return null;
try {
const { data: pr, error } = await supabase.rpc('smcole_services_prices');
if (error || !pr || pr.st !== st || !pr.sig || !Array.isArray(pr.p)) return null;
const map = new Map(pr.p.map(x => [String(x[0]), x[1]]));
return { sig: String(pr.sig), map: map, n: pr.p.length };
} catch (e) { return null; }
}
function svcApplyPrices(rows, map) {
if (!Array.isArray(rows) || !rows.every(s => map.has(String(s.id)))) return null;
return rows.map(s => { const v = map.get(String(s.id)); return v === s.price_per_thousand ? s : Object.assign({}, s, { price_per_thousand: v }); });
}
function svcFetchOnce(p) {
if (!svcFetchP[p]) svcFetchP[p] = fetchSvcRows(p).finally(() => { delete svcFetchP[p]; });
return svcFetchP[p];
}
// أول تحميل بيقرر الأول أنهي منصات محفوظة لسه صالحة → أي منصة تانية بتستنى القرار ده (عشان متتمسحش بعد ما تظهر)
let svcRowsReady; const svcRowsReadyP = new Promise(r => { svcRowsReady = r; });
// تحميل منصة واحدة (لو مش متحملة)
window.__ensureSvcPlatform = async function (p) {
p = p || 'facebook';
if (window.__svcAllLoaded || window.__svcRows[p]) return false;
try {
await svcRowsReadyP;
if (window.__svcAllLoaded || window.__svcRows[p]) return false;
const rows = await svcFetchOnce(p);
if (window.__svcAllLoaded) return false;
window.__svcRows[p] = rows;
window.__processServices(svcMergedRows());
saveSvcPart();
return true;
} catch (e) { console.warn('services platform load:', e); return false; }
};
// تحميل كل الخدمات (للبحث والمفضلة و"اطلب تاني")
let svcAllP = null;
window.__ensureAllServices = function () {
if (window.__svcAllLoaded) return Promise.resolve(false);
if (svcAllP) return svcAllP;
svcAllP = (async () => {
try {
await svcRowsReadyP;
const st0 = await svcStructSig();
const data = await fetchSvcRows(null);
const sig = data.length + ':' + svcHash(JSON.stringify(data));
window.__processServices(data);
window.__svcSig = sig;
window.__svcAllLoaded = true;
try { localStorage.setItem('smcole_svc_cache_v1', JSON.stringify({ sig: sig, ssig: svcSsig, st: st0, at: Date.now(), data: data })); localStorage.removeItem('smcole_svc_part_v1'); } catch (e) {}
return true;
} catch (e) { console.warn('services all load:', e); svcAllP = null; return false; }
})();
return svcAllP;
};
window.loadServicesFromDB = async function() {
try {
// 📉 زائر جديد (مفيش قايمة كاملة محفوظة) → خدمات المنصة المفتوحة بس
let hasFull = false;
try { hasFull = !!localStorage.getItem('smcole_svc_cache_v1'); } catch (e) {}
if (!hasFull) {
try { const bsg = await window.__bootTake('sig'); const { data: sg, error: sgErr } = bsg ? { data: bsg, error: null } : await supabase.rpc('smcole_services_sig'); if (!sgErr && sg) svcSsig = String(sg); } catch (e) {}
let part = null;
try { part = JSON.parse(localStorage.getItem('smcole_svc_part_v1') || 'null'); } catch (e) {}
const partOk = !!(part && part.rows && typeof part.rows === 'object');
const shown = window.__svcPartShown; // اتعرضت من المحفوظ أول ما الصفحة فتحت
let sameRows = false;
window.__svcRows = (partOk && part.ssig && part.ssig === svcSsig) ? (sameRows = true, part.rows) : {};
svcSt = (partOk && part.ssig === svcSsig && part.st) ? String(part.st) : null;
// 📉 البصمة اتغيرت بس الخدمات نفسها زي ما هي (الأسعار بس اللي اتغيرت) → نحدّث الأسعار بس بدل ما نحمّل المنصات من الأول
if (partOk && svcSsig && part.ssig !== svcSsig && part.st) {
const pr = await svcPricesFor(String(part.st));
if (pr && pr.sig === svcSsig) {
const rows = {}; let ok = true;
for (const p of Object.keys(part.rows)) { const r = svcApplyPrices(part.rows[p], pr.map); if (!r) { ok = false; break; } rows[p] = r; }
if (ok) { window.__svcRows = rows; svcSt = String(part.st); saveSvcPart(); }
}
}
const want = window.__svcPlatformFilter || 'facebook';
const have = !!window.__svcRows[want];
if (!have && !Object.keys(window.__svcRows).length) svcSt = await svcStructSig();
svcRowsReady();
if (!have) {
try { const r = await svcFetchOnce(want); window.__svcRows[want] = r; } catch (e) { console.warn('services load:', e); return false; }
if (window.__svcAllLoaded) return true;
saveSvcPart();
}
if (window.__svcAllLoaded) return true;
// اللي ظاهر هو هو بالظبط → مفيش داعي نعيد رسم القايمة
if (shown && sameRows && have) return 'same';
window.__processServices(svcMergedRows());
return true;
}
// ⚡ بصمة الخدمات من السيرفر (سطر صغير): لو زي المحفوظة على الجهاز → منحمّلش القايمة كلها تاني (توفير في الاستهلاك)
// أي تعديل من الأدمن (سعر / خدمة جديدة / إخفاء) بيغيّر البصمة على طول → القايمة الجديدة بتتحمّل
let ssig = null;
try { const bsg = await window.__bootTake('sig'); const { data: sg, error: sgErr } = bsg ? { data: bsg, error: null } : await supabase.rpc('smcole_services_sig'); if (!sgErr && sg) ssig = String(sg); } catch (e) {}
if (ssig) {
try {
const c = JSON.parse(localStorage.getItem('smcole_svc_cache_v1') || 'null');
if (c && c.ssig === ssig && Array.isArray(c.data) && c.data.length) {
window.__svcAllLoaded = true; svcSsig = ssig;
if (c.sig === window.__svcSig && window.__svcAll && window.__svcAll.length) return 'same';
window.__processServices(c.data); window.__svcSig = c.sig;
return true;
}
} catch (e) {}
}
// 📉 البصمة اتغيرت: لو الخدمات نفسها زي ما هي والأسعار بس اللي اتغيرت (مزامنة المزود) → نجيب الأسعار بس (~2% من حجم القايمة)
//    النتيجة هي هي بالظبط زي التحميل الكامل — ولو أي حاجة تانية اتغيرت أو حصل خطأ → التحميل الكامل زي الأول
if (ssig) {
try {
const c = JSON.parse(localStorage.getItem('smcole_svc_cache_v1') || 'null');
if (c && c.st && Array.isArray(c.data) && c.data.length) {
const pr = await svcPricesFor(String(c.st));
const data = (pr && pr.sig === ssig && pr.n === c.data.length) ? svcApplyPrices(c.data, pr.map) : null;
if (data) {
const sig = data.length + ':' + svcHash(JSON.stringify(data));
window.__svcAllLoaded = true; svcSsig = ssig;
try { localStorage.setItem('smcole_svc_cache_v1', JSON.stringify({ sig: sig, ssig: ssig, st: c.st, at: Date.now(), data: data })); } catch (e) {}
if (sig === window.__svcSig && window.__svcAll && window.__svcAll.length) return 'same';
window.__processServices(data);
window.__svcSig = sig;
return true;
}
}
} catch (e) {}
}
// 📉 الخدمات نفسها اتغيرت (حد أدنى/اسم/خدمة جديدة) → نحمّل المنصة المفتوحة بس زي الزائر الجديد، والباقي لما العميل يحتاجه
if (ssig) {
const st1 = await svcStructSig(), rows = {};
let want = window.__svcPlatformFilter || 'facebook';
rows[want] = await fetchSvcRows(want);
const now = window.__svcPlatformFilter || 'facebook';
if (!rows[now]) rows[now] = await fetchSvcRows(now);
window.__svcAllLoaded = false; svcAllP = null; window.__svcSig = null;
svcSsig = ssig; svcSt = st1; window.__svcRows = rows;
try { localStorage.removeItem('smcole_svc_cache_v1'); } catch (e) {}
saveSvcPart();
window.__processServices(svcMergedRows());
return true;
}
const st0 = await svcStructSig();
// تحميل كل الخدمات على دفعات (Supabase بيرجّع 1000 بالكتير في المرة)
// من غير الوصف الطويل (بيتحمّل لما العميل يضغط "تفاصيل الخدمة") → التحميل أسرع بكتير
const COLS = 'id,platform,type,name,unit,price_per_thousand,price_base,guarantee,icon,min_limit,max_limit,step_value,is_comment,is_hidden,is_api,api_type,sort_order,category,category_sort';
let cols = COLS;
const page = (from, withCount) => supabase.from('services').select(cols, withCount ? { count: 'exact' } : undefined)
.eq('is_hidden', false)
.order('sort_order', { ascending: true })
.order('id', { ascending: true })
.range(from, from + 999);
// أول دفعة + العدد الكلي، وبعدين باقي الدفعات كلها مع بعض في نفس الوقت (أسرع بكتير)
let first = await page(0, true);
if (first.error && cols === COLS) {
// أعمدة القسم لسه مش موجودة (update_v5.sql) → نكمل من غيرها
cols = COLS.replace(',category,category_sort', '');
first = await page(0, true);
}
if (first.error) return false;
let data = first.data || [];
const total = Math.min(Number(first.count) || data.length, 30000);
if (data.length === 1000 && total > 1000) {
const froms = [];
for (let f = 1000; f < total; f += 1000) froms.push(f);
const rest = await Promise.all(froms.map(f => page(f, false)));
for (const r of rest) { if (r.error) return false; data = data.concat(r.data || []); }
}
// نفس البيانات اللي متحفظة؟ → مفيش داعي نعيد بناء الصفحة
const sig = data.length + ':' + svcHash(JSON.stringify(data));
const save = () => { try { localStorage.setItem('smcole_svc_cache_v1', JSON.stringify({ sig: sig, ssig: ssig, st: st0, at: Date.now(), data: data })); } catch (e) {} };
window.__svcAllLoaded = true; svcSsig = ssig;
if (sig === window.__svcSig && window.__svcAll && window.__svcAll.length) { save(); return 'same'; }
window.__processServices(data);
window.__svcSig = sig;
save();
return true;
} catch(e) { console.warn('services load:', e); return false; }
};
function svcHash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
// ⚡ الخدمات المحفوظة على الجهاز من آخر زيارة → بتظهر فوراً، والجديد بيتحمّل في الخلفية
window.__loadCachedServices = function () {
try {
const raw = localStorage.getItem('smcole_svc_cache_v1');
if (!raw) {
// ⚡ مفيش قايمة كاملة بس فيه منصات محفوظة → تظهر فوراً (زي القايمة الكاملة) والتأكد من الجديد في الخلفية
const p = JSON.parse(localStorage.getItem('smcole_svc_part_v1') || 'null');
const want = window.__svcPlatformFilter || 'facebook';
if (!p || !p.rows || !Array.isArray(p.rows[want]) || !p.rows[want].length) return false;
window.__svcRows = p.rows;
window.__processServices(svcMergedRows());
window.__svcPartShown = true;
return true;
}
const c = JSON.parse(raw);
if (!c || !Array.isArray(c.data) || !c.data.length) return false;
window.__processServices(c.data);
window.__svcSig = c.sig;
window.__svcAllLoaded = true;
return true;
} catch (e) { return false; }
};
window.__processServices = function (data) {
// ---- تجميع الخدمات في أقسام زي المزود ----
const catsMap = new Map();
const allSvc = [];
for (const s of data) {
if (s.is_hidden === true) continue;
if (/موشن/.test(s.category || '')) continue; // 🎬 خدمات الموشن جرافيك ليها صفحتها الخاصة
const platform = PLATFORM_LABEL[s.platform] ? s.platform : 'other';
const priceBase = parseInt(s.price_base) || 1000;
let minLimit = parseInt(s.min_limit) || 0, stepValue = parseInt(s.step_value) || 0, maxLimit = parseInt(s.max_limit) || 0;
if (s.is_api === true) { minLimit = minLimit || 1; stepValue = 1; }
else {
if (priceBase > 10 && (!minLimit || minLimit <= 1)) {
if (s.is_comment === true || s.unit === 'تعليق') { minLimit = 50; stepValue = 10; }
else if (s.unit === 'لايك' || (s.name && s.name.indexOf('لايك') !== -1)) { minLimit = 250; stepValue = 50; }
else { minLimit = 1000; stepValue = 500; }
}
if (!stepValue || stepValue <= 1) stepValue = (s.is_comment === true) ? 10 : 1;
if (priceBase <= 10) { minLimit = 1; stepValue = 1; }
}
const svc = {
dbId: s.id, number: s.id, platform: platform, __platform: platform,
name: s.name, unit: s.unit, pricePerThousand: parseFloat(s.price_per_thousand), priceBase: priceBase,
guarantee: s.guarantee, icon: s.icon || PLATFORM_FA[platform], isComment: s.is_comment === true,
minLimit: minLimit, stepValue: stepValue, maxLimit: maxLimit,
description: undefined, // بيتحمّل عند الطلب
isApi: s.is_api === true, apiType: s.api_type || 'Default',
category: s.category || ''
};
// القسم: اسمه زي المزود بالظبط — والخدمات اليدوية في قسم باسم المنصة
const catName = s.category || ((platformData[platform] ? platformData[platform].title.replace(/<[^>]+>/g, '').trim() : PLATFORM_LABEL[platform]));
const key = (s.category ? 'c_' : 'm_') + platform + '_' + catName;
if (!catsMap.has(key)) catsMap.set(key, { key, name: catName, platform, sort: s.category_sort != null ? Number(s.category_sort) : (s.category ? 5e8 : 9e8) + (catsMap.size), first: allSvc.length, items: [], minPrice: Infinity });
const cat = catsMap.get(key);
cat.items.push(svc);
if (svc.pricePerThousand < cat.minPrice) cat.minPrice = svc.pricePerThousand;
allSvc.push(svc);
}
const PLAT_ORDER = ['facebook', 'instagram', 'tiktok', 'youtube', 'telegram', 'twitter', 'snapchat', 'whatsapp', 'twitch', 'other'];
const cats = Array.from(catsMap.values());
// ترتيب: المنصات بترتيب ثابت، وجوه كل منصة الأقسام بنفس ترتيب المزود
cats.sort((a, b) => (PLAT_ORDER.indexOf(a.platform) - PLAT_ORDER.indexOf(b.platform)) || (a.sort - b.sort) || (a.first - b.first));
// 💰 جوه كل قسم: الخدمات من الأرخص للأغلى (الأسعار نفسها زي ما هي — الترتيب بس)
cats.forEach(c => c.items.sort((a, b) => (Number(a.pricePerThousand) || 0) - (Number(b.pricePerThousand) || 0)));
window.__svcAll = allSvc;
window.__svcCats = cats;
try { if (!performance.getEntriesByName('smcole-svc-ready').length) performance.mark('smcole-svc-ready'); } catch (e) {}
for (const key of Object.keys(platformData)) platformData[key].services = [];
};
// بعد ما الجديد يوصل من السيرفر: نحدّث من غير ما نقفل القسم المفتوح أو نحرّك الصفحة
function refreshServicesView() {
const list = document.getElementById('catList');
if (!list) { buildAllSections(); return; }
const cats = window.__svcCats || [];
const sum = document.getElementById('catSummary');
if (sum) sum.innerHTML = '<i class="fas fa-layer-group"></i> ' + cats.length + ' قسم · ' + cats.reduce((n, c) => n + c.items.length, 0) + ' خدمة — افتح أي قسم عشان تشوف خدماته';
const q = ((document.getElementById('searchInput') || {}).value || '').trim();
// العميل فاتح قسم أو بيبحث أو فاتح "اطلب تاني" → منقطعش عليه (البيانات الجديدة هتظهر في المرة الجاية)
if (openCatKey || q || window.__svcFocusSec) return;
renderCategoryList();
}
(async () => {
try {
// 1) فوراً: آخر إعدادات وخدمات محفوظة على الجهاز (من غير ما نستنى النت)
let cachedSettings = false, cachedSvc = false;
try { const s = JSON.parse(localStorage.getItem('smcole_settings_cache') || 'null'); if (s) { s.maintenance = false; /* الصيانة بتتاخد من السيرفر بس — عشان متفضلش ظاهرة بعد ما الأدمن يشيلها */ window.__fillSiteSettings(s); window.__applyCachedAssets(); cachedSettings = true; } } catch (e) {}
cachedSvc = window.__loadCachedServices();
if (cachedSettings) { window.applySiteSettings(); fetchExchangeRate(); }
buildAllSections(); // مفيش محفوظ (أول زيارة) → علامة التحميل تظهر على طول بدل صفحة فاضية
// 2) في الخلفية: الجديد من السيرفر
await window.loadSiteSettings();
window.applySiteSettings();
if (!cachedSvc) buildAllSections();
fetchExchangeRate();
const loaded = await window.loadServicesFromDB();
svcBooting = false; svcRowsReady();
if (loaded !== true && !cachedSvc) buildAllSections();
if (loaded === true) {
if (cachedSvc) refreshServicesView(); else buildAllSections();
}
window.applySiteSettings();
window.restorePageFromHash();
} catch(e) {
svcBooting = false; svcRowsReady();
try { buildAllSections(); fetchExchangeRate(); window.applySiteSettings(); window.restorePageFromHash(); } catch(err) {}
}
})();
} catch(err) {
const overlay = document.getElementById('welcomeOverlay');
if (overlay) overlay.style.display = 'none';
try { buildAllSections(); fetchExchangeRate(); window.applySiteSettings(); } catch(e) {}
}
})();
const currencyCircle = document.getElementById('currencyCircle');
const currencyDropdown = document.getElementById('currencyDropdown');
currencyCircle.addEventListener('click', (e) => {
e.stopPropagation();
currencyDropdown.classList.toggle('show-currency-dropdown');
});
document.querySelectorAll('.currency-dropdown a').forEach(option => {
option.addEventListener('click', (e) => {
e.preventDefault();
const newCurrency = option.getAttribute('data-currency');
setCurrency(newCurrency);
currencyDropdown.classList.remove('show-currency-dropdown');
});
});
document.addEventListener('click', (event) => {
if (!currencyCircle.contains(event.target) && !currencyDropdown.contains(event.target)) currencyDropdown.classList.remove('show-currency-dropdown');
});
let deferredPrompt = null;
// ===== 📲 تثبيت التطبيق =====
// التطبيق متثبت؟ (مفتوح كتطبيق، أو اتثبت قبل كده) → إشعار التحميل ميظهرش تاني خالص
window.isAppInstalled = function () {
try {
if (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches || window.navigator.standalone === true) {
localStorage.setItem('smcole_app_installed', '1'); return true;
}
return localStorage.getItem('smcole_app_installed') === '1';
} catch (e) { return false; }
};
function markAppInstalled() {
try { localStorage.setItem('smcole_app_installed', '1'); } catch (e) {}
const c = document.getElementById('appPrompt'); if (c) c.classList.remove('show');
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; try { localStorage.removeItem('smcole_app_installed'); } catch (er) {} });
window.addEventListener('appinstalled', () => { deferredPrompt = null; markAppInstalled(); if (window.userToast) window.userToast('🎉 تم تثبيت التطبيق بنجاح', 'ok'); });
window.__installApp = async function () {
if (deferredPrompt) {
deferredPrompt.prompt();
try { const { outcome } = await deferredPrompt.userChoice; if (outcome === 'accepted') { deferredPrompt = null; markAppInstalled(); } } catch(e) {}
return;
}
{
const ua = navigator.userAgent.toLowerCase();
const isIOS = /iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /android/.test(ua);
let msg = '';
if (isIOS) msg = '📱 لتثبيت التطبيق على الآيفون:\n\n1. افتح الموقع في Safari\n2. اضغط زر المشاركة 📤\n3. اختار "إضافة إلى الشاشة الرئيسية" ➕\n4. اضغط "إضافة"';
else if (isAndroid) msg = '📱 لتثبيت التطبيق على الأندرويد:\n\n1. افتح الموقع في Chrome\n2. اضغط النقاط الثلاث ⋮\n3. اختار "تثبيت التطبيق"\n4. اضغط "تثبيت"';
else msg = '💻 لتثبيت التطبيق على الكمبيوتر:\n\n1. افتح الموقع في Chrome أو Edge\n2. اضغط أيقونة التثبيت ⊕ في شريط العنوان\n3. أو من قائمة ⋮ اختار "تثبيت smcole"';
await smAlert(msg);
}
};
document.getElementById('installPwaBtn')?.addEventListener('click', () => window.__installApp());

// إشعار "حمّل التطبيق" (3D) — بيظهر لأي حد مش مثبّت التطبيق (زائر أو عميل)
// في الرئيسية وصفحة الخدمات بس، وبيرجع يظهر كل شوية لحد ما يثبّته
const APP_PROMPT_ROUTES = ['home', 'services'];
const APP_PROMPT_SNOOZE = 15 * 60 * 1000; // لو قفله يرجع بعد ربع ساعة
function appPromptAllowed() {
if (window.isAppInstalled()) return false;
if (document.body.classList.contains('is-admin')) return false;
if (!APP_PROMPT_ROUTES.includes(document.body.getAttribute('data-route') || 'home')) return false;
const auth = document.getElementById('authModalBg');
if (auth && auth.classList.contains('show')) return false;
const push = document.getElementById('pushPrompt');
if (push && push.classList.contains('show')) return false;
let snooze = 0; try { snooze = parseInt(localStorage.getItem('smcole_app_prompt_snooze') || '0', 10); } catch (e) {}
return Date.now() >= snooze;
}
window.__maybeShowAppPrompt = function (delay) {
const card = document.getElementById('appPrompt');
if (!card || window.isAppInstalled()) return;
clearTimeout(window.__appPromptT);
window.__appPromptT = setTimeout(() => { if (appPromptAllowed()) card.classList.add('show'); }, delay == null ? 12000 : delay);
};
(function () {
const card = document.getElementById('appPrompt');
if (!card) return;
const hide = (snoozeMs) => { card.classList.remove('show'); try { localStorage.setItem('smcole_app_prompt_snooze', String(Date.now() + snoozeMs)); } catch (e) {} };
document.getElementById('appPromptInstall').addEventListener('click', async () => { hide(APP_PROMPT_SNOOZE); await window.__installApp(); });
document.getElementById('appPromptLater').addEventListener('click', () => hide(APP_PROMPT_SNOOZE));
document.getElementById('appPromptClose').addEventListener('click', () => hide(APP_PROMPT_SNOOZE));
window.isAppInstalled();
// كل ما يدخل الرئيسية أو الخدمات → يظهر بعد شوية — ولو خرج منهم يستخبى
new MutationObserver(() => {
const r = document.body.getAttribute('data-route') || 'home';
if (!APP_PROMPT_ROUTES.includes(r)) { card.classList.remove('show'); clearTimeout(window.__appPromptT); }
else if (!card.classList.contains('show')) window.__maybeShowAppPrompt();
}).observe(document.body, { attributes: true, attributeFilter: ['data-route'] });
// وكمان بيتشيّك كل دقيقة (لو فضل في نفس الصفحة وخلص وقت التأجيل)
setInterval(() => { if (!card.classList.contains('show') && appPromptAllowed()) card.classList.add('show'); }, 60000);
window.__maybeShowAppPrompt();
})();
if ('serviceWorker' in navigator) {
// ⚠️ مفيش Refresh تلقائي لما يتنزل تحديث جديد (كان بيعمل ريفرش وسط الاستخدام ويظهر "صلوا على النبي")
// التحديث بيتطبق بهدوء أول ما العميل يفتح الموقع المرة الجاية (الملفات بتتحمل من النت الأول)
navigator.serviceWorker.register('/sw.js?v=' + SITE_BUILD, { updateViaCache: 'none' }) // رابط جديد مع كل تحديث → مايتاخدش من نسخة Cloudflare القديمة
.then(reg => {
try { reg.update().catch(() => {}); } catch(e) {}
setInterval(() => { try { reg.update().catch(() => {}); } catch(e) {} }, 30 * 60 * 1000);
})
.catch(err => {});
}
// 🔄 التحديثات توصل لكل الناس على طول:
//   الموقع بيسأل ملف صغير (version.json) "فيه نسخة أحدث؟" — لو فيه، بيجيب الصفحة الجديدة من السيرفر نفسه
//   (مش النسخة القديمة المحفوظة في Cloudflare أو المتصفح) ويحفظها مكان القديمة، وبعدين بيحدّث الصفحة
//   في وقت آمن بس: لو العميل لسه مالمسش حاجة (أول ثواني من الفتح أو الصفحة في الخلفية) — عشان مايضيعش طلب بيكتبه
//   ولو كان بيستخدم الموقع → النسخة الجديدة بتظهر أول ما يفتحه تاني
(function siteUpdateCheck() {
const loadedAt = Date.now();
let touched = false, pending = null;
['pointerdown', 'keydown', 'input', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { touched = true; }, { passive: true, capture: true }));
async function getFresh(v) {
const r = await fetch('/?v=' + encodeURIComponent(v) + '&t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' });
if (!r.ok) return false;
const html = await r.text();
if (html.indexOf("SITE_BUILD = '" + v + "'") === -1) return false; // لسه مش متاحة كاملة → نستنى الفحص الجاي
// ملفات الشكل والأكواد بتاعة النسخة الجديدة لازم تتحمل كلها الأول — لو واحد فشل مفيش تحديث دلوقتي (بدل صفحة بيضا/من غير ألوان)
const files = [];
try {
for (const a of Array.from(new Set(html.match(/\/(?:app\d*|pages[AB])-[0-9a-f]{10}\.(?:css|js)/g) || []))) {
const ar = await fetch(a, { credentials: 'same-origin' });
if (!ar.ok) return false;
files.push([a, ar]);
}
} catch (e) { return false; }
try {
if (window.caches) for (const k of await caches.keys()) {
if (!/^smcole-/.test(k)) continue;
const c = await caches.open(k);
for (const [a, ar] of files) await c.put(a, ar.clone());
const resp = () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
await c.put('/', resp()); await c.put('/index.html', resp());
}
} catch (e) {}
return true;
}
function apply() {
const v = pending; if (!v) return;
if (navigator.onLine === false) return; // من غير نت مفيش ريفرش (نستنى لما يرجع)
try { if (sessionStorage.getItem('smcole_upd') === v) return; sessionStorage.setItem('smcole_upd', v); } catch (e) {}
if (navigator.serviceWorker && navigator.serviceWorker.controller) location.reload();
else location.replace((window.__LP ? location.pathname : '/') + '?v=' + encodeURIComponent(v) + location.hash);
}
const safe = () => !touched && (document.hidden || Date.now() - loadedAt < 15000);
async function check() {
if (pending) { if (safe()) apply(); return; }
try {
const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' });
if (!r.ok) return;
const j = await r.json();
const v = String((j && j.v) || '');
if (!v || v === SITE_BUILD) return;
if (!(await getFresh(v))) return;
pending = v;
if (safe()) apply();
} catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pending && !touched) apply(); } else check(); });
setTimeout(check, 2500);
setInterval(check, 10 * 60 * 1000);
})();

(function() {
function setupPaymentSelectorCards() {
const cards = document.querySelectorAll('.payment-selector-card');
if (!cards || cards.length === 0) return;
cards.forEach(card => {
if (card.dataset.bound === '1') return;
card.dataset.bound = '1';
card.addEventListener('click', async function() {
const method = this.getAttribute('data-method');
if (!method) return;
if (!window.currentProfile && !(await window.__needProfile())) return;
const route = 'deposit-' + method;
window.__navigateTo(route, document.getElementById('depositPage'), true);
});
});
}
document.addEventListener('DOMContentLoaded', function() {
setTimeout(setupPaymentSelectorCards, 300);
});
setTimeout(setupPaymentSelectorCards, 1200);
setTimeout(setupPaymentSelectorCards, 2500);
window.__setupPaymentSelectorCards = setupPaymentSelectorCards;
})();

