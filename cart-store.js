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
