// Отдельные контакты витрины и индивидуальных тортов.
const SHOP_PHONE = '+994 00 593 26 14';
const CUSTOM_PHONE = '+994 00 482 71 36';
const DEMO_PHONES = true;

const products = [
  { category: 'cakes', image: 'berry-cake.jpg' },
  { category: 'cakes', image: 'cake.jpg' },
  { category: 'buns', image: 'croissant.jpg' },
  { category: 'buns', image: 'cinnamon-roll.jpg' },
  { category: 'desserts', image: 'cookies.jpg' },
  { category: 'desserts', image: 'strawberry-dessert.jpg' }
];
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
let lang = ['ru', 'az', 'en'].includes(read('inci-language')) ? read('inci-language') : 'ru';
const t = key => translations[lang][key];
let filter = 'all';
let slide = 0;
const slides = [
  { image: 'berry-cake.jpg', caption: 'heroCaption' },
  { image: 'cake.jpg', caption: 'chocolateCaption' },
  { image: 'croissant.jpg', caption: 'croissantCaption' }
];
let cart = products.map(() => 0);
try {
  const stored = JSON.parse(read('inci-cart'));
  if (Array.isArray(stored) && stored.length === products.length)
    cart = stored.map(n => Number.isInteger(n) && n > 0 ? Math.min(n, 99) : 0);
} catch {}
let details = {};
let view = 'order';
let summary = '';
let summaryKind = 'order';
let toastTimer;
const dialog = $('#order-dialog');
const content = $('#order-content');

function updateCount() {
  $('#order-count').textContent = cart.reduce((a, b) => a + b, 0);
  save('inci-cart', JSON.stringify(cart));
}
function renderSlide() {
  $('#hero-photo').src = 'assets/' + slides[slide].image;
  $('#slide-index').textContent = '0' + (slide + 1) + ' / 0' + slides.length;
  $('#slide-caption').textContent = t(slides[slide].caption);
  $('[data-slide="-1"]').setAttribute('aria-label', t('previous'));
  $('[data-slide="1"]').setAttribute('aria-label', t('next'));
}
function renderProducts() {
  $('#product-grid').innerHTML = products.map((product, index) => {
    if (filter !== 'all' && product.category !== filter) return '';
    const name = t('productNames')[index];
    return `<article class="product-card"><div class="product-image"><img src="assets/${product.image}" alt="${escape(name)}" loading="lazy"></div>
      <div class="product-body"><span class="product-category">${t(product.category)}</span><h3>${name}</h3>
      <p>${t('productDescriptions')[index]}</p><button type="button" class="add-button" data-add="${index}">+ ${t('add')}</button></div></article>`;
  }).join('');
}
function setLanguage(next) {
  if (!translations[next]) return;
  lang = next;
  save('inci-language', lang);
  document.documentElement.lang = lang;
  document.title = 'Inci — ' + t('footerType');
  $('meta[name="description"]').content = t('heroDescription');
  $$('[data-i18n]').forEach(el => { if (translations[lang][el.dataset.i18n]) el.textContent = t(el.dataset.i18n); });
  $$('[data-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.lang === lang)));
  $('.nav-toggle').setAttribute('aria-label', t('menu'));
  $('#close-dialog').setAttribute('aria-label', t('close'));
  renderSlide();
  renderProducts();
}
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 2200);
}
function openView(next) {
  view = next;
  $('#dialog-title').textContent = t(next === 'summary' ? 'summary' : next === 'custom' ? 'customCake' : 'orderTitle');
  if (next === 'summary') {
    const phone = summaryKind === 'custom' ? CUSTOM_PHONE : SHOP_PHONE;
    const phoneLabel = summaryKind === 'custom' ? 'customNumber' : 'shopNumber';
    content.innerHTML = `<textarea class="summary-text" readonly rows="9" aria-label="${t('summary')}"></textarea>
      <button class="primary-button" type="button" data-copy>${t('copy')}</button>
      <div class="master-contact" hidden><small>${t(phoneLabel)}${DEMO_PHONES ? ' · ' + t('demoNumber') : ''}</small><strong>${escape(phone)}</strong></div>
      <p id="copy-status" class="dialog-note" role="status"></p>
      <button class="dialog-link" type="button" data-view="${summaryKind}">${t('back')}</button>`;
    $('.summary-text').value = summary;
  } else if (next === 'order' && !cart.some(Boolean)) {
    content.innerHTML = `<p class="dialog-note">${t('shopEmpty')}</p><button class="primary-button" type="button" data-browse>${t('viewCollection')}</button>`;
  } else {
    const rows = next === 'order' ? cart.map((qty, index) => qty ? `<div class="order-row"><span>${t('productNames')[index]}</span>
      <div class="quantity"><button type="button" data-change="-1" data-index="${index}">−</button><span>${qty}</span>
      <button type="button" data-change="1" data-index="${index}">+</button></div></div>` : '').join('') : '';
    const field = (key, type, required = false) => `<label>${t(key)}<input name="${key}" type="${type}" ${required ? 'required' : ''}
      maxlength="100" value="${escape(details[key] || '')}"></label>`;
    content.innerHTML = rows + `<form class="dialog-form" id="order-form">
      ${field('name', 'text', true)}${field('phone', 'tel', true)}${field('date', 'date', next === 'custom')}
      ${next === 'custom' ? field('cakeType', 'text', true) + field('weight', 'text') + field('filling', 'text') + field('design', 'text') : ''}
      <label>${t('notes')}<textarea name="notes" maxlength="1500" placeholder="${t('notesPlaceholder')}">${escape(details.notes || '')}</textarea></label>
      <button class="primary-button" type="submit">${t('prepare')} ↗</button></form>
      ${next === 'custom' ? `<button class="dialog-link" type="button" data-close>${t('close')}</button>` : ''}`;
  }
  if (!dialog.open) dialog.showModal();
}
function rememberForm() {
  const form = $('#order-form');
  if (form) details = { ...details, ...Object.fromEntries(new FormData(form)) };
}
function prepareSummary() {
  const lines = ['Inci — ' + t(summaryKind === 'custom' ? 'customCake' : 'summary')];
  if (summaryKind === 'order') cart.forEach((qty, index) => { if (qty) lines.push(t('productNames')[index] + ' × ' + qty); });
  const fields = summaryKind === 'custom'
    ? ['name', 'phone', 'date', 'cakeType', 'weight', 'filling', 'design', 'notes']
    : ['name', 'phone', 'date', 'notes'];
  for (const key of fields) {
    if (details[key]) lines.push(t(key) + ': ' + details[key]);
  }
  return lines.join('\n');
}
async function copyOrder() {
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(summary);
      copied = true;
    }
  } catch {}
  if (!copied) {
    const text = $('.summary-text');
    text.focus();
    text.select();
    try { copied = document.execCommand('copy'); } catch {}
  }
  $('.master-contact').hidden = false;
  $('#copy-status').textContent = t(copied ? 'copied' : 'copyFailed');
}
content.addEventListener('submit', event => {
  if (event.target.id !== 'order-form') return;
  event.preventDefault();
  rememberForm();
  summaryKind = view === 'custom' ? 'custom' : 'order';
  summary = prepareSummary();
  openView('summary');
});
content.addEventListener('click', event => {
  if (event.target.closest('[data-close]')) {
    dialog.close();
    return;
  }
  if (event.target.closest('[data-browse]')) {
    dialog.close();
    $('#collection').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const change = event.target.closest('[data-change]');
  const next = event.target.closest('[data-view]');
  if (change) {
    rememberForm();
    const index = Number(change.dataset.index);
    cart[index] = Math.max(0, Math.min(99, cart[index] + Number(change.dataset.change)));
    updateCount();
    openView('order');
  } else if (next) {
    rememberForm();
    openView(next.dataset.view);
  } else if (event.target.closest('[data-copy]')) copyOrder();
});
$$('[data-lang]').forEach(el => el.addEventListener('click', () => setLanguage(el.dataset.lang)));
$$('[data-slide]').forEach(el => el.addEventListener('click', () => {
  slide = (slide + Number(el.dataset.slide) + slides.length) % slides.length;
  renderSlide();
}));
$$('[data-filter]').forEach(el => el.addEventListener('click', () => {
  filter = el.dataset.filter;
  $$('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button === el)));
  renderProducts();
}));
$('#product-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const index = Number(button.dataset.add);
  cart[index] = Math.min(99, cart[index] + 1);
  updateCount();
  toast(t('added'));
});
$$('[data-open-order]').forEach(el => el.addEventListener('click', () => {
  details = {};
  openView('order');
}));
$$('[data-custom-cake]').forEach(el => el.addEventListener('click', () => {
  details = {};
  openView('custom');
}));
$('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
const toggle = $('.nav-toggle');
function closeNavigation() {
  toggle.setAttribute('aria-expanded', 'false');
  $('#navigation').classList.remove('open');
}
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  $('#navigation').classList.toggle('open', open);
});
$$('#navigation a').forEach(el => el.addEventListener('click', closeNavigation));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeNavigation(); });
setLanguage(lang);
updateCount();
