(function () {
  var KEY = 'primagen_cart_v1';

  // In-stock and sold-out catalog. Sold-out items cannot be added to cart.
  var CATALOG = {
    'RETA':  { name: 'Retatrutide',      price: 150, spec: '15mg vial',  accent: 'blue', soldOut: false },
    'TESA':  { name: 'Tesamorelin',      price: 185, spec: '20mg vial',  accent: 'blue', soldOut: false },
    'MOTS':  { name: 'MOTS-c',           price: 80,  spec: '10mg vial',  accent: 'blue', soldOut: false },
    'BPC':   { name: 'BPC-157',          price: 50,  spec: '10mg vial',  accent: 'blue', soldOut: false },
    'TB500': { name: 'TB-500',           price: 90,  spec: '10mg vial',  accent: 'blue', soldOut: false },
    'GHK':   { name: 'GHK-Cu',           price: 120, spec: '100mg vial', accent: 'cyan', soldOut: false },

    'SS31':  { name: 'SS-31',            price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true },
    'NAD':   { name: 'NAD+',             price: 0, spec: '500mg vial', accent: 'blue', soldOut: true },
    'IPA':   { name: 'Ipamorelin',       price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true },
    'AOD':   { name: 'AOD-9604',         price: 0, spec: '5mg vial',   accent: 'blue', soldOut: true },
    'CJC':   { name: 'CJC-1295 / DAC',   price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true },
    'EPI':   { name: 'Epitalon',         price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true },
    'SEL':   { name: 'Selank',           price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true },
    'SEM':   { name: 'Semax',            price: 0, spec: '10mg vial',  accent: 'blue', soldOut: true }
  };

  var ORDER = ['RETA','TESA','MOTS','BPC','TB500','GHK','SS31','NAD','IPA','AOD','CJC','EPI','SEL','SEM'];

  var subs = new Set();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }
  function persist(c) {
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    emit();
  }
  function emit() { subs.forEach(function (fn) { try { fn(); } catch (e) {} }); }

  function get() {
    var c = load();
    return Object.keys(c)
      .filter(function (k) { return CATALOG[k] && c[k] > 0; })
      .map(function (k) { return Object.assign({ sku: k, qty: c[k] }, CATALOG[k]); });
  }
  function count() {
    var c = load();
    return Object.keys(c).reduce(function (a, k) { return a + c[k]; }, 0);
  }
  function add(sku, qty) {
    if (!CATALOG[sku] || CATALOG[sku].soldOut) return;
    qty = qty || 1;
    var c = load();
    c[sku] = (c[sku] || 0) + qty;
    persist(c);
    toast(sku, qty);
  }

  // ---- Added-to-cart toast (works on every page that loads this file) ----
  var toastTimer = null;
  function toast(sku, qty) {
    if (typeof document === 'undefined') return;
    var item = CATALOG[sku] || { name: 'Item', spec: '' };
    var el = document.getElementById('pl-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pl-toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%) translateY(20px);' +
        'z-index:99999;display:flex;align-items:center;gap:14px;padding:12px 20px 12px 12px;border-radius:14px;' +
        "font-family:'IBM Plex Sans',-apple-system,sans-serif;color:#0e1420;" +
        'background:#ffffff;border:1px solid rgba(15,23,42,.1);box-shadow:0 16px 40px rgba(15,23,42,.2);' +
        'opacity:0;pointer-events:none;transition:opacity .25s ease, transform .25s ease;max-width:92vw;';

      var thumb = document.createElement('div');
      thumb.id = 'pl-toast-thumb';
      thumb.style.cssText = 'width:52px;height:52px;flex:none;border-radius:10px;overflow:hidden;' +
        'background:#f7f9fc;border:1px solid rgba(15,23,42,.08);position:relative;';
      var thumbImg = document.createElement('img');
      thumbImg.id = 'pl-toast-img';
      thumbImg.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;';
      thumb.appendChild(thumbImg);

      var badge = document.createElement('span');
      badge.style.cssText = 'position:absolute;top:-7px;right:-7px;min-width:20px;height:20px;padding:0 5px;' +
        'display:flex;align-items:center;justify-content:center;border-radius:999px;background:#7c3aed;' +
        "color:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;box-shadow:0 2px 6px rgba(124,58,237,.4);";
      badge.id = 'pl-toast-badge';
      thumb.appendChild(badge);

      var body = document.createElement('div');
      body.style.cssText = 'display:flex;flex-direction:column;gap:2px;padding-right:4px;';
      var eyebrow = document.createElement('span');
      eyebrow.style.cssText = "font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.12em;color:#7c3aed;";
      eyebrow.textContent = 'ADDED TO CART';
      var name = document.createElement('span');
      name.id = 'pl-toast-name';
      name.style.cssText = "font-family:'Space Grotesk',-apple-system,sans-serif;font-size:15px;font-weight:600;line-height:1.2;";
      var spec = document.createElement('span');
      spec.id = 'pl-toast-spec';
      spec.style.cssText = 'font-size:12.5px;color:#7a8494;';
      body.appendChild(eyebrow);
      body.appendChild(name);
      body.appendChild(spec);

      el.appendChild(thumb);
      el.appendChild(body);
      document.body.appendChild(el);
    }
    var img = document.getElementById('pl-toast-img');
    img.src = 'assets/vial-' + sku + '.png?v=7';
    img.alt = item.name;
    document.getElementById('pl-toast-badge').textContent = '×' + (load()[sku] || qty);
    document.getElementById('pl-toast-name').textContent = item.name;
    document.getElementById('pl-toast-spec').textContent = item.spec || '';
    requestAnimationFrame(function () {
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
    });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateX(-50%) translateY(20px)';
    }, 2400);
  }
  function setQty(sku, qty) {
    var c = load();
    if (qty <= 0) delete c[sku]; else c[sku] = qty;
    persist(c);
  }
  function remove(sku) { var c = load(); delete c[sku]; persist(c); }
  function clear() { persist({}); }
  function subscribe(fn) { subs.add(fn); return function () { subs.delete(fn); }; }

  window.addEventListener('storage', function (e) { if (e.key === KEY) emit(); });

  window.PrimagenCart = {
    CATALOG: CATALOG, ORDER: ORDER, get: get, count: count, add: add,
    setQty: setQty, remove: remove, clear: clear, subscribe: subscribe
  };
})();
