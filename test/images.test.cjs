const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const source = readFileSync(require('node:path').join(__dirname, '../chatgpt-cleaner.user.js'), 'utf8');

function fixture({ count = 3, path = '/space?category=images', confirm = true, dialog = true } = {}) {
  const dom = new JSDOM('<!doctype html><html lang="pt"><body><main><div id="rows"></div><button id="delete">Excluir</button></main></body></html>', { url: `https://chatgpt.com${path}`, runScripts: 'outside-only' });
  const w = dom.window;
  const doc = w.document;
  Object.defineProperty(doc, 'scrollingElement', { value:doc.documentElement });
  const requests = [], batches = [];
  w.matchMedia = () => ({matches:false});
  Object.defineProperty(w.HTMLElement.prototype, 'innerText', { get() { return this.textContent; } });
  w.HTMLElement.prototype.getClientRects = function () { return this.isConnected && !this.hidden && this.style.display !== 'none' ? [{}] : []; };
  w.HTMLElement.prototype.scrollIntoView = function () {};
  const setTimeout = w.setTimeout.bind(w);
  w.setTimeout = (fn, delay) => setTimeout(fn, Math.min(delay, 1));
  w.confirm = () => confirm;
  w.console.warn = () => {};
  w.fetch = async url => { requests.push(url); return {ok:true,json:async()=>url.includes('/auth/') ? {accessToken:'test-only'} : {items:[],total:0}}; };
  function addRows(n) {
    for (let i = 0; i < n; i++) {
      const row = doc.createElement('div'); row.className = 'image-row';
      row.innerHTML = `<input type="checkbox"><span>picture-${doc.querySelectorAll('.image-row').length}.png</span>`;
      doc.querySelector('#rows').append(row);
    }
  }
  addRows(count);
  doc.querySelector('#delete').onclick = () => {
    const rows = [...doc.querySelectorAll('.image-row')].filter(row=>row.querySelector('input').checked);
    batches.push(rows.length);
    if (!dialog) { rows.forEach(row=>row.remove()); return; }
    const modal = doc.createElement('div'); modal.setAttribute('role','dialog');
    modal.innerHTML = '<p>Excluir imagens?</p><button>Excluir</button>';
    modal.querySelector('button').onclick = () => { rows.forEach(row=>row.remove()); modal.remove(); };
    doc.body.append(modal);
  };
  w.eval(source);
  return { dom,w,doc,requests,batches,addRows, async run(n) {
    doc.querySelector('[data-image-quantity]').value = n;
    await doc.querySelector('[data-image-start]').onclick();
  }};
}

test('Space Images opens the integrated module without reading chat session', async () => {
  const f = fixture();
  try {
    assert.equal(f.doc.querySelector('#cclean-root').dataset.module, 'images');
    assert.equal(f.doc.querySelector('[data-image-tab]').textContent, 'Imagens');
    assert.equal(f.doc.querySelector('#cclean-images').hidden, false);
    assert.deepEqual(f.requests, []);
  } finally { f.dom.window.close(); }
});
test('deletes exactly requested total across bounded batches', async () => {
  const f = fixture({count:35});
  try { await f.run(30); assert.deepEqual(f.batches,[25,5]); assert.equal(f.doc.querySelectorAll('.image-row').length,5); assert.match(f.doc.querySelector('[data-image-status]').textContent,/30 imagens removidas/); }
  finally { f.dom.window.close(); }
});
test('cancelled confirmation and invalid quantities never delete', async () => {
  const f = fixture({confirm:false});
  try { await f.run(2); await f.run(0); await f.run(1.5); assert.deepEqual(f.batches,[]); }
  finally { f.dom.window.close(); }
});
test('rejects preselected items that are not image rows', async () => {
  const f = fixture();
  try {
    const other = f.doc.createElement('input'); other.type='checkbox'; other.checked=true;
    f.doc.body.append(other);
    await f.run(2);
    assert.deepEqual(f.batches,[]);
    assert.match(f.doc.querySelector('[data-image-status]').textContent,/seleção fora/);
  } finally { f.dom.window.close(); }
});
test('Stop prevents delete requests while selecting', async () => {
  const f = fixture();
  try {
    f.doc.querySelector('.image-row input').addEventListener('click',()=>f.doc.querySelector('[data-image-stop]').click());
    await f.run(3); assert.deepEqual(f.batches,[]);
    assert.equal(f.doc.querySelector('[data-image-start]').disabled,false);
  } finally { f.dom.window.close(); }
});
test('scrolling loads more image rows between batches', async () => {
  const f = fixture({count:2});
  try {
    const scroll = f.doc.documentElement;
    let added = false;
    scroll.addEventListener('scroll',()=> { if(!added) {added=true; f.addRows(3);} });
    await f.run(5); assert.deepEqual(f.batches,[2,3]);
  } finally { f.dom.window.close(); }
});
test('leaving Images while selecting aborts before delete', async () => {
  const f = fixture();
  try {
    f.doc.querySelector('.image-row input').addEventListener('click',()=>f.w.history.pushState({},'', '/space?category=pages'));
    await f.run(3); assert.deepEqual(f.batches,[]);
  } finally { f.dom.window.close(); }
});
test('other Space categories cannot start image deletion', async () => {
  const f = fixture({path:'/space?category=pages'});
  try {
    f.doc.querySelector('[data-view="images"]').click();
    assert.equal(f.doc.querySelector('[data-image-start]').disabled,true);
    await f.run(1); assert.deepEqual(f.batches,[]);
  } finally { f.dom.window.close(); }
});
