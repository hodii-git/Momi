/** The page itself. Everything people typed is put on screen as text, never as HTML. */
import { createHash } from 'node:crypto';

const STYLE = `body{margin:0;font:15px system-ui,sans-serif;background:#f4fbfc;color:#0c1a4b}
header{position:sticky;top:0;background:#fff;padding:10px;box-shadow:0 2px 8px #0001;display:flex;flex-wrap:wrap;gap:6px}
main{padding:12px;max-width:900px;margin:auto}h2{font-size:17px}
button,input{font:inherit;padding:8px 12px;border-radius:10px;border:1px solid #cfe6ec;background:#fff;color:inherit}
button.on{background:#01c3cc;color:#fff}button.danger{color:#c81e1e;border-color:#f3b4b4}
.row{background:#fff;border-radius:14px;padding:12px;margin:8px 0;box-shadow:0 2px 8px #1496aa14}
.cell{display:flex;gap:8px;padding:2px 0}.cell b{min-width:110px;color:#35436c}.cell span{white-space:pre-wrap;overflow-wrap:anywhere}
.acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#msg{color:#c2410c;font-weight:600}`;

const SCRIPT = `const $=(id)=>document.getElementById(id);
let token=sessionStorage.getItem('t')||'',at={view:'overview',q:''};
const VIEWS=['overview','people','reports','chat','feedback','blocks','activity','log'];
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const button=(label,run,cls)=>{const b=el('button',label,cls);b.type='button';b.onclick=run;return b};
async function call(path,body){
  const r=await fetch(path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+token},body:body&&JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&!path.endsWith('login')){token='';sessionStorage.removeItem('t');show()}
  if(!r.ok)throw new Error(j.error&&j.error.message||'Failed');return j}
const fail=(e)=>{$('msg').textContent=e.message};
function go(view,q){at={view,q:q||''};show()}
async function act(a){
  let text;
  if(a.ask==='text'){text=prompt(a.label);if(!text)return}
  if(a.ask==='confirm'&&!confirm(a.label+'? This cannot be taken back.'))return;
  try{await call('/admin/act',{action:a.action,id:a.id,...(text?{text}:{})});if(a.action==='erase')at={view:'people',q:''};show()}catch(e){fail(e)}}
const actions=(list)=>{const box=el('div',null,'acts');(list||[]).forEach(a=>box.append(button(a.label,()=>act(a),a.danger?'danger':'')));return box};
let turn=0;
async function show(){
  const mine=++turn,head=$('head'),main=$('main');head.textContent='';main.textContent='';$('msg').textContent='';
  if(!token){
    const input=el('input');input.type='password';input.placeholder='Admin password';input.autocomplete='current-password';
    const enter=async()=>{try{token=(await call('/admin/login',{password:input.value})).token;sessionStorage.setItem('t',token);show()}catch(e){fail(e)}};
    input.onkeydown=(e)=>{if(e.key==='Enter')enter()};
    main.append(el('h2','Momi admin'),input,' ',button('Sign in',enter));return}
  VIEWS.forEach(v=>head.append(button(v,()=>go(v),v===at.view?'on':'')));
  head.append(button('Sign out',()=>{token='';sessionStorage.removeItem('t');show()}));
  if(at.view==='people'){const s=el('input');s.placeholder='Search name or id';s.value=at.q;s.onkeydown=(e)=>{if(e.key==='Enter')go('people',s.value.trim())};main.append(s)}
  try{
    const data=await call('/admin/api/'+at.view+'?q='+encodeURIComponent(at.q));
    if(mine!==turn)return;
    data.sections.forEach(sec=>{
      main.append(el('h2',sec.title),actions(sec.actions));
      if(!sec.rows.length)main.append(el('p','Nothing here.'));
      sec.rows.forEach(row=>{
        const card=el('div',null,'row');
        Object.entries(row.cells).forEach(([k,v])=>{if(v===''||v==null)return;const line=el('div',null,'cell');line.append(el('b',k),el('span',typeof v==='object'?JSON.stringify(v):String(v)));card.append(line)});
        const box=actions(row.actions);
        if(row.open&&at.view!=='person')box.prepend(button('Open person',()=>go('person',row.open)));
        card.append(box);main.append(card)})})
  }catch(e){fail(e)}}
show();`;

const pin = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
export const PAGE_CSP = `default-src 'none'; script-src ${pin(SCRIPT)}; style-src ${pin(STYLE)}; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export const ADMIN_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Momi admin</title><style>${STYLE}</style></head><body><header id="head"></header><main><div id="msg" role="alert"></div><div id="main"></div></main><script>${SCRIPT}</script></body></html>`;
