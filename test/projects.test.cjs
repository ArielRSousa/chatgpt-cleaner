const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const source = readFileSync(require('node:path').join(__dirname, '../chatgpt-cleaner.user.js'), 'utf8');
const projects = [{gizmo:{id:'g-p-alpha',display:{name:'Alpha'}}},{gizmo:{id:'g-p-beta',display:{name:'Beta'}}}];
const chats = {
  'g-p-alpha': [{id:'alpha-1',title:'Alpha one',gizmo_id:'g-p-alpha'},{id:'alpha-2',title:'Alpha two',gizmo_id:'g-p-alpha'}],
  'g-p-beta': [{id:'beta-1',title:'Beta one',gizmo_id:'g-p-beta'}],
};
function fixture({confirm=true, projectReply, patchReply}={}) {
  const dom = new JSDOM('<!doctype html><html lang="pt" data-theme-account-id="personal"><body></body></html>',{url:'https://chatgpt.com/',runScripts:'outside-only'});
  const w=dom.window, calls=[];
  w.matchMedia=()=>({matches:false}); w.confirm=()=>confirm; w.console.error=()=>{};
  const reply=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data,headers:{get:()=>null}});
  w.fetch=async(url,options={})=>{
    calls.push({url,method:options.method||'GET',body:options.body});
    if(url==='/api/auth/session') return reply({accessToken:'test-token',user:{id:'owner'}});
    if(url.startsWith('/backend-api/conversations?')) return reply({items:[],total:0});
    if(url.startsWith('/backend-api/gizmos/snorlax/sidebar?')) return reply({items:projects,cursor:null});
    const projectUrl=url.match(/^\/backend-api\/gizmos\/(g-p-[^/]+)\/conversations\?/);
    if(projectUrl) return projectReply ? projectReply(projectUrl[1],reply) : reply({items:chats[projectUrl[1]],cursor:null});
    if(url.startsWith('/backend-api/conversation/')) return patchReply ? patchReply(url,reply,w) : reply({success:true});
    throw new Error('Unexpected request '+url);
  };
  w.eval(source);
  const get=selector=>w.document.querySelector(selector);
  async function until(predicate){for(let i=0;i<1000;i++){if(predicate())return;await new Promise(r=>setTimeout(r,1));}throw new Error('Timed out');}
  async function open(){await until(()=>!get('#cclean-refresh').disabled);get('[data-view="project"]').click();await until(()=>w.document.querySelectorAll('[data-project-choice] option').length===3);}
  async function choose(id){const select=get('[data-project-choice]');select.value=id;select.dispatchEvent(new w.Event('change',{bubbles:true}));get('[data-project-load]').click();await until(()=>get('[data-project-list]').children.length>0 || get('[data-project-status]').textContent.startsWith('Erro'));}
  return {dom,w,calls,get,until,open,choose,patches:()=>calls.filter(c=>c.method==='PATCH')};
}
test('project module loads only chosen project and deletes only selected chat from it',async()=>{
  const f=fixture();try{
    await f.open();await f.choose('g-p-alpha');
    assert.deepEqual([...f.get('[data-project-list]').querySelectorAll('span')].map(e=>e.textContent),['Alpha one','Alpha two']);
    f.get('[data-project-list] input').click();
    await f.get('[data-project-delete]').onclick();
    assert.deepEqual(f.patches().map(c=>c.url),['/backend-api/conversation/alpha-1']);
    assert.match(f.get('[data-project-status]').textContent,/1\/1/);
  }finally{f.dom.window.close();}
});
test('changing project clears prior selection and prevents cross-project deletion',async()=>{
  const f=fixture();try{
    await f.open();await f.choose('g-p-alpha');f.get('[data-project-select-all]').click();
    await f.choose('g-p-beta');
    assert.equal(f.get('[data-project-delete]').disabled,true);
    assert.equal(f.get('[data-project-list]').children.length,1);
    assert.equal(f.patches().length,0);
  }finally{f.dom.window.close();}
});
test('confirmation cancel and project membership mismatch send no deletion',async()=>{
  const f=fixture({confirm:false});try{await f.open();await f.choose('g-p-alpha');f.get('[data-project-select-all]').click();await f.get('[data-project-delete]').onclick();assert.equal(f.patches().length,0);}finally{f.dom.window.close();}
  let count=0;const g=fixture({projectReply:(id,reply)=>{if(id==='g-p-alpha'&&++count>=3)return reply({items:[{id:'bad',title:'Mismatch',gizmo_id:'g-p-beta'}],cursor:null});return reply({items:chats[id],cursor:null});}});
  try{await g.open();await g.choose('g-p-alpha');g.get('[data-project-select-all]').click();await g.get('[data-project-delete]').onclick();assert.equal(g.patches().length,0);}finally{g.dom.window.close();}
});
test('account change blocks deletion and Stop leaves remaining project chats untouched',async()=>{
  const f=fixture();try{
    await f.open();await f.choose('g-p-alpha');f.get('[data-project-select-all]').click();
    f.w.document.documentElement.setAttribute('data-theme-account-id','other');
    await f.get('[data-project-delete]').onclick();
    assert.equal(f.patches().length,0);
  }finally{f.dom.window.close();}
  let g;
  g=fixture({patchReply:(url,reply)=>{g.get('[data-project-stop]').click();return reply({success:true});}});
  try{
    await g.open();await g.choose('g-p-alpha');g.get('[data-project-select-all]').click();
    await g.get('[data-project-delete]').onclick();
    assert.deepEqual(g.patches().map(c=>c.url),['/backend-api/conversation/alpha-1']);
    assert.match(g.get('[data-project-status]').textContent,/1\/2.*interrompido/);
  }finally{g.dom.window.close();}
});
