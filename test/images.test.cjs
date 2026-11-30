const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const source = readFileSync(require('node:path').join(__dirname, '../chatgpt-cleaner.user.js'), 'utf8');
const image = (n, extra = {}) => ({ id:`libfile_test${n}`, file_id:`file-${n}`, file_name:`Image ${n}.png`, library_file_category:'image', access_kind:'owned', mime_type:'image/png', ...extra });
function fixture({ pages, confirm = true, metadata, metadataReply, deletion, listing, path = '/', onRequest } = {}) {
  const dom = new JSDOM('<!doctype html><html lang="pt" data-theme-account-id="personal"><body></body></html>', { url:`https://chatgpt.com${path}`, runScripts:'outside-only' });
  const w = dom.window, doc = w.document, calls = [];
  w.matchMedia = () => ({ matches:false });
  w.confirm = () => confirm;
  w.console.error = () => {};
  let clock = Date.now(), userId = 'test-user';
  w.Date.now = () => clock;
  const nativeTimeout = w.setTimeout.bind(w);
  w.setTimeout = (fn, ms) => nativeTimeout(() => { if(ms < 10000) clock += ms; fn(); }, ms < 10000 ? 1 : ms);
  const all = (pages || [{items:[image(1),image(2),image(3)],cursor:null}]).flatMap(page=>page.items || []);
  const reply = (data, status = 200) => ({ ok:status>=200&&status<300, status, headers:{get:()=>null}, text:async()=>JSON.stringify(data), json:async()=>data });
  w.fetch = async (url, options = {}) => {
    calls.push({url,method:options.method || 'GET',body:options.body ? JSON.parse(options.body) : undefined});
    onRequest?.(url,options,w);
    if (url === '/api/auth/session') return reply({accessToken:'test-only-token',user:{id:userId}});
    if (url === '/backend-api/files/library') {
      if (listing) return listing(options,reply);
      const cursor = JSON.parse(options.body).cursor;
      const list = pages || [{items:all,cursor:null}];
      const index = cursor === null ? 0 : list.findIndex(page=>page.cursor===cursor)+1;
      return reply(list[index]);
    }
    if (url.includes('/thumbnail_url?')) return reply({thumbnail_url:'/backend-api/estuary/content?id=test-preview'});
    if (url.startsWith('/backend-api/files/library/files/')) {
      const id = url.split('/').at(-1).split('?')[0];
      if (options.method === 'DELETE') return deletion ? deletion(id,options,reply) : reply({success:true});
      if (metadataReply) return metadataReply(url,reply);
      return reply(metadata ? metadata(id) : all.find(file=>file.id===id));
    }
    if (url.startsWith('/backend-api/')) return reply({items:[],total:0});
    throw new Error('Unexpected request: '+url);
  };
  w.eval(source);
  const get = selector => doc.querySelector(selector);
  async function ready() {
    for(let n=0;n<200;n++) {
      if (!get('[data-image-scan]').disabled) return;
      await new Promise(resolve=>setTimeout(resolve,1));
    }
    throw new Error('Scan did not finish');
  }
  return {dom,w,doc,calls,get,ready,setUser(id){userId=id;}, async scan() {
    get('[data-view="images"]').click(); await ready();
  }, pick(n) {get('[data-image-quantity]').value=n; get('[data-image-pick]').click();}, async run(){await get('[data-image-start]').onclick();},
    deletes:()=>calls.filter(call=>call.method==='DELETE'), status:()=>get('[data-image-status]').textContent };
}

test('scans images by API from a chat page without DOM or Space navigation', async () => {
  const f=fixture(); try {
    await f.scan(); assert.equal(f.w.location.pathname,'/');
    assert.equal(f.get('[data-image-list]').children.length,3);
    const call=f.calls.find(call=>call.url==='/backend-api/files/library');
    assert.deepEqual(call.body.categories,['image']); assert.equal(call.body.include_saved_entities,false);
    assert.equal(f.get('[data-image-start]').disabled,true);
  } finally {f.dom.window.close();}
});
test('opens image module directly on Space images', async () => {
  const f=fixture({path:'/space?category=images'}); try {
    await f.ready(); assert.equal(f.get('#cclean-root').dataset.module,'images');
    assert.equal(f.get('[data-image-list]').children.length,3);
    assert.equal(f.calls.some(c=>c.url.startsWith('/backend-api/conversations')),false);
  } finally {f.dom.window.close();}
});
test('paginates, deduplicates, and excludes non-owned and non-image files', async () => {
  const f=fixture({pages:[{items:[image(1),image(2,{access_kind:'shared'}),image(3,{library_file_category:'text'}),image(4,{id:'external-drive:file:4'})],cursor:'next'},{items:[image(1),image(5),image(6,{trashed_at:'2026-01-01'}),image(7,{saved_entity:{}}),image(8,{mime_type:'application/pdf'})],cursor:null}]});
  try {await f.scan(); assert.equal(f.get('[data-image-list]').children.length,2); assert.equal(f.calls.filter(c=>c.url==='/backend-api/files/library').length,2);}
  finally {f.dom.window.close();}
});
test('selection respects quantity and deletion uses confirmed soft-delete contract', async () => {
  const f=fixture(); try {
    await f.scan(); f.pick(2); await f.run();
    assert.equal(f.deletes().length,2);
    assert.ok(f.deletes().every(c=>new URL(c.url,'https://chatgpt.com').searchParams.get('soft_delete')==='true'));
    assert.equal(f.get('[data-image-list]').children.length,1);
    assert.match(f.status(),/2 imagens enviadas/);
    assert.equal(f.get('[data-image-bar]').value,2);
    assert.equal(f.get('[data-image-bar]').max,2);
    assert.match(f.get('[data-image-progress-label]').textContent,/2\/2/);
    assert.equal(f.get('[data-image-percent]').textContent,'100%');
  } finally {f.dom.window.close();}
});
test('cancelled confirmation never deletes', async () => {
  const f=fixture({confirm:false}); try {await f.scan();f.pick(2);await f.run();assert.equal(f.deletes().length,0);} finally {f.dom.window.close();}
});
test('invalid quantities never select or delete', async () => {
  const f=fixture();try {await f.scan();f.pick(0);await f.run();f.pick(1.5);await f.run();assert.equal(f.deletes().length,0);} finally {f.dom.window.close();}
});
test('metadata ownership is checked again before deletion', async () => {
  const f=fixture({metadata:id=>image(1,{id,access_kind:'shared'})});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);assert.match(f.status(),/não é mais uma imagem própria/);}finally {f.dom.window.close();}
});
test('changing workspace after scan prevents deletion', async () => {
  const f=fixture();try {await f.scan();f.pick(1);f.doc.documentElement.setAttribute('data-theme-account-id','other');await f.run();assert.equal(f.deletes().length,0);}finally {f.dom.window.close();}
});
test('changing signed-in user after scan prevents deletion', async () => {
  const f=fixture();try {await f.scan();f.pick(1);f.setUser('another-user');await f.run();assert.equal(f.deletes().length,0);}finally {f.dom.window.close();}
});
test('failed or ambiguous DELETE stops queue without retries or counting success', async () => {
  const f=fixture({deletion:()=>{throw new Error('Network failure');}});
  try {await f.scan();f.pick(3);await f.run();assert.equal(f.deletes().length,1);assert.match(f.status(),/0 exclusões confirmadas/);assert.equal(f.get('[data-image-bar]').value,0);assert.equal(f.get('[data-image-start]').disabled,true);}finally {f.dom.window.close();}
});
test('HTTP success without success:true is not counted as deletion', async () => {
  const f=fixture({deletion:(id,opt,reply)=>reply({success:false})});try {await f.scan();f.pick(2);await f.run();assert.equal(f.deletes().length,1);assert.match(f.status(),/0 exclusões confirmadas/);}finally {f.dom.window.close();}
});
test('Stop during an in-flight deletion permits only that request to finish', async () => {
  let f;
  f=fixture({deletion:(id,opt,reply)=>{f.get('[data-image-stop]').click();return reply({success:true});}});
  try {await f.scan();f.pick(3);await f.run();assert.equal(f.deletes().length,1);assert.match(f.status(),/1 exclusões confirmadas/);}finally {f.dom.window.close();}
});
test('malformed list response keeps deletion disabled', async () => {
  const f=fixture({pages:[{items:[image(1)]}]});try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);assert.equal(f.get('[data-image-start]').disabled,true);assert.match(f.status(),/formato da biblioteca mudou/);}finally {f.dom.window.close();}
});
test('repeated pagination cursor fails closed', async () => {
  const f=fixture({pages:[{items:[image(1)],cursor:'same'},{items:[image(2)],cursor:'same'}]});try {await f.scan();assert.equal(f.get('[data-image-start]').disabled,true);assert.match(f.status(),/repetido/);}finally {f.dom.window.close();}
});
test('clear selection and individual checkbox changes update exact delete targets', async () => {
  const f=fixture();try {
    await f.scan();f.pick(3);f.get('[data-image-clear]').click();
    assert.equal(f.get('[data-image-start]').disabled,true);
    f.get('[data-image-list] input').click();await f.run();assert.equal(f.deletes().length,1);assert.match(f.deletes()[0].url,/libfile_test1\?/);
  }finally {f.dom.window.close();}
});

test('HTTP 429 on a read is retried, without issuing deletions', async () => {
  let attempts=0;
  const f=fixture({listing:(opt,reply)=>++attempts===1 ? reply({},429) : reply({items:[image(1)],cursor:null})});
  try {await f.scan();assert.equal(attempts,2);assert.equal(f.get('[data-image-list]').children.length,1);assert.equal(f.deletes().length,0);}finally {f.dom.window.close();}
});
test('a second-page failure does not enable deletion of partial results', async () => {
  const f=fixture({listing:(opt,reply)=>JSON.parse(opt.body).cursor===null ? reply({items:[image(1)],cursor:'next'}) : reply({},500)});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);assert.match(f.status(),/HTTP 500/);}finally {f.dom.window.close();}
});
test('Space page is not required even after SPA navigation', async () => {
  const f=fixture();try {await f.scan();f.pick(1);f.w.history.pushState({},'', '/c/current-chat');await f.run();assert.equal(f.deletes().length,1);}finally {f.dom.window.close();}
});

test('metadata 404 uses the native /node fallback and preserves node filename/directory', async () => {
  const f=fixture({metadataReply:(url,reply)=>url.endsWith('/node') ? reply(image(1,{file_name:null,name:'Node name.png',parent_directory_id:'libdir_parent'})) : reply({},404)});
  try {
    await f.scan();f.pick(1);await f.run();
    assert.equal(f.deletes().length,1);
    assert.equal(f.calls.filter(c=>c.url.endsWith('/node')).length,1);
    const params=new URL(f.deletes()[0].url,'https://chatgpt.com').searchParams;
    assert.equal(params.get('file_name'),'Node name.png');assert.equal(params.get('parent_directory_id'),'libdir_parent');
    assert.match(f.status(),/1 imagens enviadas/);
  } finally {f.dom.window.close();}
});
test('404 on both metadata endpoints stops without deleting', async () => {
  const f=fixture({metadataReply:(url,reply)=>reply({},404)});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);assert.match(f.status(),/metadados \/node.*HTTP 404/);}finally {f.dom.window.close();}
});
test('metadata authorization errors do not trigger the 404 fallback', async () => {
  const f=fixture({metadataReply:(url,reply)=>reply({},403)});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);assert.equal(f.calls.some(c=>c.url.endsWith('/node')),false);}finally {f.dom.window.close();}
});
test('DELETE 404 is identified as deletion and is never retried or sent to /node', async () => {
  const f=fixture({deletion:(id,opt,reply)=>reply({},404)});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,1);assert.equal(f.calls.some(c=>c.url.endsWith('/node')),false);assert.match(f.status(),/exclusão.*HTTP 404/);}finally {f.dom.window.close();}
});
test('a shared node returned by fallback remains ineligible', async () => {
  const f=fixture({metadataReply:(url,reply)=>url.endsWith('/node') ? reply(image(1,{access_kind:'shared'})) : reply({},404)});
  try {await f.scan();f.pick(1);await f.run();assert.equal(f.deletes().length,0);}finally {f.dom.window.close();}
});

test('removed intro and Space link are absent from the image panel', async () => {
  const f=fixture();try {await f.scan();assert.equal(f.get('[data-image-title]'),null);assert.equal(f.get('[data-image-help]'),null);assert.equal(f.get('[data-image-link]'),null);}finally {f.dom.window.close();}
});
test('preview loads a thumbnail without selecting or deleting the image', async () => {
  const f=fixture();try {
    await f.scan();f.get('[data-image-preview-button]').click();
    for(let i=0;i<10;i++) await new Promise(r=>setTimeout(r,1));
    assert.equal(f.get('[data-image-preview]').open,true);
    assert.match(f.get('[data-image-preview] img').src,/chatgpt.com\/backend-api\/estuary/);
    assert.equal(f.get('[data-image-list] input').checked,false);
    assert.equal(f.deletes().length,0);
    assert.equal(f.calls.filter(c=>c.url.includes('/thumbnail_url?')).length,1);
    f.get('[aria-label="Fechar prévia"]').click();assert.equal(f.get('[data-image-preview]').open,false);
  }finally {f.dom.window.close();}
});
test('preview never uses an untrusted URL supplied as a thumbnail', async () => {
  const f=fixture({pages:[{items:[image(1,{thumbnail_url:'https://untrusted.example/image.png'})],cursor:null}]});
  try {
    await f.scan();f.get('[data-image-preview-button]').click();
    for(let i=0;i<10;i++) await new Promise(r=>setTimeout(r,1));
    assert.match(f.get('[data-image-preview] img').src,/chatgpt.com/);
    assert.equal(f.calls.some(c=>c.url.includes('untrusted.example')),false);
  }finally {f.dom.window.close();}
});
