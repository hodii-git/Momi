/** The page itself. Everything people typed is put on screen as text, never as HTML. */
import { createHash } from 'node:crypto';
import { MOMI_ART } from './adminArt.ts';

const STYLE = `:root{--teal:#01b7c2;--deep:#0a8f9a;--navy:#0c1a4b;--soft:#35436c;--line:#e3f0f4}
*{box-sizing:border-box}body{margin:0;min-height:100vh;font:15px/1.45 Inter,system-ui,sans-serif;color:var(--navy);background:linear-gradient(#e2f8fb,#fbfeff 340px) no-repeat,#fbfeff}
header{position:sticky;top:0;z-index:2;background:#fffffff2;box-shadow:0 4px 18px #1496aa1f;border-radius:0 0 22px 22px}header:empty{display:none}
.bar{display:flex;justify-content:space-between;align-items:center;max-width:960px;margin:auto;padding:12px 16px 4px}
.brand{font-weight:900;font-size:22px;letter-spacing:2px;color:var(--teal)}.brand small{font-size:11px;color:var(--soft);margin-left:8px}
nav{display:flex;gap:8px;overflow-x:auto;max-width:960px;margin:auto;padding:8px 16px 12px}nav button{white-space:nowrap}
main{max-width:960px;margin:auto;padding:12px 16px 48px}h2{font-size:17px;font-weight:900;margin:22px 0 10px}
button,input{font:inherit;font-weight:700;border-radius:999px;border:1.5px solid var(--line);background:#fff;color:var(--soft);padding:9px 16px}
button{cursor:pointer}button.on,button.main{border:0;color:#fff;background:linear-gradient(135deg,#08d3ce,var(--deep));box-shadow:0 6px 14px #01b7c244}
button.danger{color:#d92d4b;border-color:#ffd0d8;background:#fff5f6}input{width:100%;font-weight:500;padding:13px 18px}input:focus{outline:2px solid var(--teal)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.row{background:#fff;border:1px solid var(--line);border-radius:20px;padding:14px 16px;box-shadow:0 8px 22px #1496aa14}
.cell{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--line)}.cell:last-of-type{border:0}
.cell b{color:#7a86a8;font-size:12px;font-weight:800}.cell span{text-align:right;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}
.cell.long{display:block}.cell.long span{display:block;text-align:left;background:#f2fbfc;border-radius:12px;padding:8px 10px;margin-top:4px}
.stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}
.stat{border-radius:20px;padding:16px;color:#fff;background:linear-gradient(140deg,#08d3ce,#0a7db8)}.stat:nth-child(3n+2){background:linear-gradient(140deg,#ffb02e,#f2416b)}.stat:nth-child(3n){background:linear-gradient(140deg,#8b7bff,#361570)}
.stat strong{display:block;font-size:32px;font-weight:900}.stat span{font-size:12px;font-weight:800}
.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.acts:empty{display:none}
.empty{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;background:linear-gradient(#e3fafc,#fff);border:1px solid var(--line);border-radius:24px;padding:24px;box-shadow:0 8px 22px #1496aa1f}.empty img{width:96px}.empty strong{font-size:17px;font-weight:900}.empty span{color:#5c6890}
.login{max-width:360px;margin:8vh auto;background:#fff;border-radius:28px;padding:26px;text-align:center;box-shadow:0 18px 44px #1496aa2b}
.login img{width:140px}.login input{margin:8px 0 12px;text-align:center}.login button{width:100%;padding:13px}
#msg{color:#c2410c;font-weight:700;text-align:center}`;

const SCRIPT = `const $=(id)=>document.getElementById(id);
let token=sessionStorage.getItem('t')||'',at={view:'overview',q:''};
const VIEWS=['overview','people','reports','chat','feedback','blocks','activity','log'];
const words=(k)=>{const w=k.replace(/([A-Z])/g,' $1').toLowerCase();return w[0].toUpperCase()+w.slice(1)};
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
const EMPTY={overview:['All clear','Nothing needs you right now.'],people:['No people found','Try another name or id.'],reports:['No reports here','Reports from the community show up here.'],chat:['It’s quiet in chat','Messages show up here.'],feedback:['No feedback here','Messages from people show up here.'],blocks:['No blocks','Nobody has blocked anyone.'],activity:['No activity yet','New activity shows up here.'],log:['Nothing done yet','Your actions here are recorded.'],person:['Nothing saved here','This person has nothing in this section.']};
let turn=0;
async function show(){
  const mine=++turn,head=$('head'),main=$('main');head.textContent='';main.textContent='';$('msg').textContent='';
  if(!token){
    const input=el('input');input.type='password';input.placeholder='Admin password';input.autocomplete='current-password';
    const enter=async()=>{try{token=(await call('/admin/login',{password:input.value})).token;sessionStorage.setItem('t',token);show()}catch(e){fail(e)}};
    input.onkeydown=(e)=>{if(e.key==='Enter')enter()};
    const card=el('div',null,'login'),art=el('img');art.src='${MOMI_ART}';art.alt='Momi';
    card.append(art,el('div','MOMI','brand'),el('p','Admin sign in'),input,button('Sign in',enter,'main'));main.append(card);return}
  const bar=el('div',null,'bar'),brand=el('div','MOMI','brand'),nav=el('nav');brand.append(el('small','ADMIN'));
  bar.append(brand,button('Sign out',()=>{token='';sessionStorage.removeItem('t');show()}));
  VIEWS.forEach(v=>nav.append(button(words(v),()=>go(v),v===at.view?'on':'')));head.append(bar,nav);
  if(at.view==='people'){const s=el('input');s.placeholder='Search name or id';s.value=at.q;s.onkeydown=(e)=>{if(e.key==='Enter')go('people',s.value.trim())};main.append(s)}
  try{
    const data=await call('/admin/api/'+at.view+'?q='+encodeURIComponent(at.q));
    if(mine!==turn)return;
    data.sections.forEach(sec=>{
      main.append(el('h2',sec.title),actions(sec.actions));
      if(!sec.rows.length){const box=el('div',null,'empty'),art=el('img'),say=EMPTY[at.view==='person'?'person':at.view]||EMPTY.person;art.src='${MOMI_ART}';art.alt='';box.append(art,el('strong',sec.title==='Open reports'?'No open reports':say[0]),el('span',say[1]));main.append(box);return}
      if(sec.title==='Right now'){const stats=el('div',null,'stats');Object.entries(sec.rows[0].cells).forEach(([k,v])=>{const t=el('div',null,'stat');t.append(el('strong',String(v)),el('span',words(k)));stats.append(t)});main.append(stats);return}
      const grid=el('div',null,'grid');main.append(grid);
      sec.rows.forEach(row=>{
        const card=el('div',null,'row');
        Object.entries(row.cells).forEach(([k,v])=>{if(v===''||v==null)return;const text=typeof v==='object'?JSON.stringify(v):String(v);
          const line=el('div',null,text.length>28?'cell long':'cell');line.append(el('b',words(k)),el('span',text));card.append(line)});
        const box=actions(row.actions);
        if(row.open&&at.view!=='person')box.prepend(button('Open person',()=>go('person',row.open)));
        card.append(box);grid.append(card)})})
  }catch(e){fail(e)}}
show();`;

const pin = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
export const PAGE_CSP = `default-src 'none'; script-src ${pin(SCRIPT)}; style-src ${pin(STYLE)}; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export const ADMIN_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Momi admin</title><style>${STYLE}</style></head><body><header id="head"></header><main><div id="msg" role="alert"></div><div id="main"></div></main><script>${SCRIPT}</script></body></html>`;
