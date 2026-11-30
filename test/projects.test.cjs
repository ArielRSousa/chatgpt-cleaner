const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const source = readFileSync(require('node:path').join(__dirname, '../chatgpt-cleaner.user.js'), 'utf8');
const a = {id:'alpha-1',title:'Alpha chat',gizmo_id:'g-p-alpha'};
const b = {id:'beta-1',title:'Beta chat',gizmo_id:'g-p-beta'};
function fixture({sidebar=true}={}) {
  const dom=new JSDOM('<!doctype html><html lang="pt"><body></body></html>',{url:'https://chatgpt.com/',runScripts:'outside-only'});
  const w=dom.window, calls=[], confirms=[];
  w.matchMedia=()=>({matches:false});w.console.error=()=>{};
  w.confirm=message=>{confirms.push(message);return true;};
  const reply=data=>({ok:true,status:200,json:async()=>data});
  w.fetch=async(url,options={})=>{
    calls.push({url,method:options.method||'GET'});
    if(url==='/api/auth/session')return reply({accessToken:'test-token'});
    if(url.startsWith('/backend-api/conversations?'))return reply({items:url.includes('is_archived=true')?[]:[a,b],total:2});
    if(url.startsWith('/backend-api/gizmos/snorlax/sidebar?'))return reply({items:sidebar?[{gizmo:{gizmo:{id:'g-p-alpha',display:{name:'Alpha'}}}},{gizmo:{gizmo:{id:'g-p-beta',display:{name:'Beta'}}}}]:[],cursor:null});
    if(url.includes('/gizmos/g-p-alpha/conversations?'))return reply({items:[a],cursor:null});
    if(url.includes('/gizmos/g-p-beta/conversations?'))return reply({items:[b],cursor:null});
    if(url==='/backend-api/gizmos/g-p-alpha')return reply({gizmo:{id:'g-p-alpha',display:{name:'Alpha'}}});
    if(url==='/backend-api/gizmos/g-p-beta')return reply({gizmo:{id:'g-p-beta',display:{name:'Beta'}}});
    if(url.startsWith('/backend-api/conversation/'))return reply({success:true});
    throw Error('Unexpected '+url);
  };
  w.eval(source);
  const get=s=>w.document.querySelector(s);
  async function until(pred){for(let i=0;i<1000;i++){if(pred())return;await new Promise(r=>setTimeout(r,1));}throw Error('Timed out');}
  async function ready(){await until(()=>get('#cclean-total').textContent==='2'&&!get('#cclean-refresh').disabled);}
  function choose(id){get('#cclean-scope-trigger').click();get('#cclean-menu [data-value="projects"]').click();get('#cclean-project-trigger').click();get(`#cclean-menu [data-value="${id}"]`).click();}
  return {dom,w,calls,confirms,get,ready,until,choose,patches:()=>calls.filter(c=>c.method==='PATCH')};
}
test('sidebar projects populate filter using current owned_only=false contract',async()=>{
 const f=fixture();try{await f.ready();assert.equal(f.get('[data-view="project"]'),null);assert.match(f.calls.find(c=>c.url.includes('/gizmos/snorlax/sidebar')).url,/owned_only=false/);f.choose('g-p-alpha');assert.equal(f.get('#cclean-results').textContent,'1 resultado');assert.match(f.get('#cclean-list').textContent,/Alpha chat/);assert.doesNotMatch(f.get('#cclean-list').textContent,/Beta chat/);}finally{f.dom.window.close();}
});
test('conversation project ids still populate filter when sidebar is empty',async()=>{
 const f=fixture({sidebar:false});try{await f.ready();assert.equal(f.get('#cclean-project-count').textContent,'2');await f.until(()=>f.get('#cclean-project-label').textContent==='Todos os projetos'&&f.calls.some(c=>c.url==='/backend-api/gizmos/g-p-beta'));f.choose('g-p-beta');assert.equal(f.get('#cclean-project-label').textContent,'Beta');assert.match(f.get('#cclean-list').textContent,/Beta chat/);assert.doesNotMatch(f.get('#cclean-list').textContent,/Alpha chat/);}finally{f.dom.window.close();}
});
test('scrolling inside the project menu keeps it open',async()=>{
 const f=fixture();try{await f.ready();f.get('#cclean-project-trigger').click();assert.ok(f.get('#cclean-menu').classList.contains('open'));f.get('#cclean-project-list').dispatchEvent(new f.w.Event('scroll',{bubbles:true}));assert.ok(f.get('#cclean-menu').classList.contains('open'));}finally{f.dom.window.close();}
});
test('changing project clears old selection and deletion stays inside chosen project',async()=>{
 const f=fixture();try{await f.ready();f.get('#cclean-list .cc-row').click();assert.equal(f.get('#cclean-selected-tab').textContent,'1');f.choose('g-p-beta');assert.equal(f.get('#cclean-selected-tab').textContent,'0');f.get('#cclean-list .cc-row').click();f.get('#cclean-delete').click();await new Promise(r=>setTimeout(r,30));assert.deepEqual(f.patches().map(c=>c.url),['/backend-api/conversation/beta-1']);assert.match(f.confirms[0],/Beta/);}finally{f.dom.window.close();}
});
