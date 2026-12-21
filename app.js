(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const config = JSON.parse($('#settings').textContent);
  const form = $('#inquiry');
  const intent = form.elements.intent;
  const submit = $('#submit');
  const status = $('#request-status');
  const header = $('#header');
  const menu = $('.menu');
  const draft = $('#draft');
  const locale = () => document.documentElement.lang;
  const localize = pair => pair[locale() === 'en' ? 0 : 1];
  const ui = key => localize(config.ui[key]);
  const updateIntent = () => { submit.textContent = submit.disabled ? ui('busy') : localize(config.submit[intent.value]); };
  let statusKey = '';
  function setStatus(key = '') {
    statusKey = key;
    status.textContent = key ? ui(key) : '';
    if (key === 'failed') status.append(' ', $('.contact-intro .email').cloneNode(true), '.');
  }
  const hideMenu = () => {
    header.classList.remove('expanded');
    menu.setAttribute('aria-expanded','false');
  };
  menu.addEventListener('click', () => {
    const open = header.classList.toggle('expanded');
    menu.setAttribute('aria-expanded', String(open));
    if (open) $('#navigation a').focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      hideMenu();
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => { if (!header.contains(event.target)) hideMenu(); });
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) hideMenu();
  });
  menu.hidden = false;
  const sections = $$('main > section[id]');
  const syncHeader = () => {
    header.classList.toggle('solid', scrollY > 12);
    const active = sections.findLast(s => s.getBoundingClientRect().top <= header.offsetHeight + 60);
    const id = active?.id === 'blueprints' ? 'track-record' : active?.id;
    $$('#navigation a').forEach(a => {
      if (id && a.hash === '#' + id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  };
  let tick = 0;
  addEventListener('scroll', () => {
    if (!tick) tick = requestAnimationFrame(() => { syncHeader(); tick = 0; });
  }, {passive:true});
  matchMedia('(max-width:1200px)').addEventListener('change', hideMenu);
  addEventListener('resize', syncHeader);
  document.fonts.ready.then(syncHeader);
  syncHeader();

  function setLanguage(next, writeUrl = false) {
    if (!['en','es-MX'].includes(next) || locale() === next) return;
    document.documentElement.lang = next;
    $$('[data-alt]').forEach(element => {
      const previous = element.textContent;
      element.textContent = element.dataset.alt;
      element.dataset.alt = previous;
    });
    $$('[data-lang]').forEach(link => {
      if (link.dataset.lang === next) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    });
    document.title = localize(config.meta.title);
    $('meta[name=description]').content = localize(config.meta.description);
    $('meta[property="og:title"]').content = document.title;
    $('meta[property="og:description"]').content = localize(config.meta.description);
    const page = $('link[rel="alternate"][hreflang="' + next + '"]');
    if (page) {
      $('link[rel="canonical"]').href = page.href;
      $('meta[property="og:url"]').content = page.href;
    }
    setStatus(statusKey);
    updateIntent();
    $$('input, textarea').forEach(field => field.setCustomValidity(''));
    if (writeUrl && /^https?:$/.test(location.protocol)) {
      const url = new URL(location.href);
      url.searchParams.set('lang',next === 'en' ? 'en' : 'es');
      history.replaceState(null,'',url);
    }
  }
  $$('[data-lang]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setLanguage(link.dataset.lang,true);
  }));
  const initialLanguage = new URLSearchParams(location.search).get('lang');
  if (initialLanguage) setLanguage(initialLanguage === 'es' ? 'es-MX' : initialLanguage);

  function switchPanels(container) {
    const items = $$(container + ' button');
    const choose = selected => {
      items.forEach(button => {
        const active = button === selected;
        button.setAttribute('aria-pressed', String(active));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
      });
    };
    items.forEach(button => button.addEventListener('click', () => choose(button)));
    choose(items.find(b => '#'+b.getAttribute('aria-controls') === location.hash) || items[0]);
    $(container).hidden = false;
  }
  switchPanels('.case-options');
  switchPanels('.switch-options');

  const measures = $$('[data-benchmark]');
  function showMeasure(active) {
    measures.forEach((item,i) => {
      item.setAttribute('aria-expanded',String(active === item));
      $('#metric-'+i).hidden = item !== active;
    });
    if (active && $('.record-info').getBoundingClientRect().bottom > innerHeight)
      $('.record-info').scrollIntoView({block:'nearest'});
  }
  measures.forEach((item,i) => {
    item.addEventListener('click', () => showMeasure(item.getAttribute('aria-expanded')==='true'?null:item));
    $('#metric-'+i+' button').addEventListener('click', () => { showMeasure(null);item.focus(); });
  });
  showMeasure(null);

  // At narrow widths, the details sit immediately under their summary.
  const wideScreen = matchMedia('(min-width: 961px)');
  const domains = $$('.domains details');
  const copy = $('.domain-copy');
  function renderDomain() {
    const open = domains.find(el => el.open);
    if (wideScreen.matches && open) {
      copy.replaceChildren(open.querySelector('.technical').cloneNode(true));
      $('.domain-layout').classList.add('enhanced');
    } else {
      copy.replaceChildren();
      $('.domain-layout').classList.remove('enhanced');
    }
  }
  domains.forEach(entry => {
    entry.addEventListener('toggle', () => {
      if (wideScreen.matches && !domains.some(el => el.open)) entry.open=true;
      renderDomain();
    });
    entry.querySelector('summary').addEventListener('click',e=>{
      if (entry.open && wideScreen.matches) e.preventDefault();
    });
  });
  wideScreen.addEventListener('change', () => {
    if (wideScreen.matches && !domains.some(el=>el.open)) domains[0].open=true;
    renderDomain();
  });
  function showDomain(hash) {
    const entry = document.getElementById(hash.slice(1));
    if (!domains.includes(entry)) return;
    entry.open = true;
    renderDomain();
  }
  $$('.scope a').forEach(a => a.addEventListener('click',event=>{
    event.preventDefault();
    showDomain(a.hash);
    if (location.protocol !== 'file:') history.pushState(null,'',a.hash);
    const entry = document.getElementById(a.hash.slice(1));
    entry.querySelector('summary').focus({preventScroll:true});
    (wideScreen.matches?$('.domain-layout'):entry).scrollIntoView({block:'start'});
  }));
  addEventListener('hashchange', () => showDomain(location.hash));
  showDomain(location.hash);
  renderDomain();

  // The payment walkthrough is a local example with no transaction or external API.
  const steps = $$('.stations button');
  const simulate = $('#simulate');
  const mismatch = $('#discrepancy');
  const finalStage = $('#trace-'+(steps.length-1));
  function showException(active) {
    mismatch.hidden = !active;
    finalStage.hidden = active;
    simulate.firstElementChild.hidden = active;
    simulate.lastElementChild.hidden = !active;
  }
  simulate.addEventListener('click', () => showException(mismatch.hidden));
  let current=0;
  function moveTo(i) {
    current=i;
    simulate.hidden=i!==steps.length-1;
    showException(false);
    steps.forEach((node,index)=>{
      node.setAttribute('aria-pressed',String(index===i));
      node.classList.toggle('done',index<i);
      $('#trace-'+index).hidden=index!==i;
    });
    $('#previous').disabled=i===0;
    $('#next > span:first-child').hidden=i===steps.length-1;
    $('#next > span:last-child').hidden=i!==steps.length-1;
    $('.trace-line').className='trace-line progress-'+i;
  }
  steps.forEach((node,i)=>node.addEventListener('click',()=>moveTo(i)));
  $('#previous').addEventListener('click',()=>moveTo(Math.max(0,current-1)));
  $('#next').addEventListener('click',()=>moveTo((current+1)%steps.length));
  $('#trace').addEventListener('close',()=>moveTo(0));
  moveTo(0);
  let printHidden=[];
  let folded=[];
  let initialDomain;
  addEventListener('beforeprint', () => {
    initialDomain=domains.find(d=>d.open);
    printHidden=$$('main article[hidden]');
    printHidden.forEach(a=>a.hidden=false);
    folded = $$('details:not([open])');
    domains.forEach(d=>d.removeAttribute('name'));
    folded.forEach(block => block.open = true);
  });
  addEventListener('afterprint', () => {
    printHidden.forEach(a=>a.hidden=true);
    folded.forEach(block => block.open = false);
    domains.forEach(d=>d.setAttribute('name','technology'));
    if(initialDomain) initialDomain.open=true;
  });
  $$('[data-dialog]').forEach(b => {
    b.hidden = false;
    b.addEventListener('click', () => document.getElementById(b.dataset.dialog).showModal());
  });
  $$('dialog').forEach(dialog => dialog.addEventListener('click', e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  }));

  // The offline version prepares a draft. Configured sites submit directly.
  form.hidden = false;
  $$('[data-intent]').forEach(link => link.addEventListener('click', () => {
    if (submit.disabled) return;
    intent.value = link.dataset.intent;
    setStatus();
    updateIntent();
  }));
  intent.addEventListener('change', updateIntent);
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    setStatus();
  });
  updateIntent();
  function prepareEmail(payload) {
    const lines = [ui('greeting'),''];
    for (const key of ['intent','nameRole','email','entity','scope','timeline']) {
      const field = form.elements[key];
      const label = field.labels[0].firstElementChild.textContent;
      const value = field.tagName === 'SELECT' ? field.selectedOptions[0].text : payload[key];
      lines.push(label + ' — ' + value);
    }
    const message = lines.join('\r\n');
    const subject = 'Kogni.Studio | ' + intent.selectedOptions[0].text;
    const href = 'mailto:' + config.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
    $('#retry').href = href;
    $('#draft textarea').value = message;
    $('#draft [role=status]').textContent = '';
    draft.showModal();
    // Keep a readable fallback if the OS has no registered mail handler.
    if (href.length <= 1900) location.href = href;
  }
  $('#copy')?.addEventListener('click', async () => {
    const box = $('#draft textarea');
    try {
      await navigator.clipboard.writeText(box.value);
      $('#draft [role=status]').textContent = ui('copied');
    } catch {
      box.focus();
      box.select();
      $('#draft [role=status]').textContent = ui('manual');
    }
  });
  draft?.addEventListener('close', () => {
    $('#retry').href = 'mailto:' + config.email;
    $('#draft textarea').value = '';
  });
  async function post(payload) {
    // Prevent edits and duplicate sends while the response is outstanding.
    const fields = $$('#inquiry input, #inquiry select, #inquiry textarea, #submit');
    fields.forEach(field => { field.disabled = true; });
    updateIntent();
    setStatus('busy');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      if (location.protocol === 'file:') throw new Error('Open the hosted form to submit');
      const response = await fetch(config.endpoint, {
        method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(payload), mode:'cors', credentials:'omit', redirect:'error',
        referrerPolicy:'no-referrer', cache:'no-store', signal:controller.signal
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error('Unconfirmed');
      form.reset();
      setStatus('received');
    } catch {
      setStatus('failed');
    } finally {
      clearTimeout(timer);
      fields.forEach(field => { field.disabled = false; });
      updateIntent();
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submit.disabled) return;
    const payload = {locale:locale()};
    for (const [key, raw] of new FormData(form)) {
      payload[key] = raw.trim();
      const input = form.elements[key];
      if (input.minLength > 0 && [...payload[key]].length < input.minLength) {
        input.setCustomValidity(ui('invalid'));
        input.reportValidity();
        return;
      }
    }
    if (config.endpoint) post(payload);
    else prepareEmail(payload);
  });
})();

(()=>{
'use strict';
/* Dopamina.Media · Opera Game
   All times are seconds. One step is one side's turn, also called a ply.
   Board axes in model space: a1 is (-3.5, -3.5), positive Z is up. */
const notation = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ');
const moves = 'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8'.split(' ');
const CAM = [[2.0475270748138428,1.1061580181121826,-0.38497835397720337,14.79367446899414],[0.619557797908783,-1.6570820808410645,-2.115529775619507,13.349456787109375],[-0.22346603870391846,0.5976868867874146,-0.7699567079544067,28.46452522277832]];
const CELLS = {"p":{"x":0,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"r":{"x":270,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"k":{"x":540,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"q":{"x":810,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"b":{"x":1080,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"n":{"x":1350,"y":0,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"P":{"x":0,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"R":{"x":270,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"K":{"x":540,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"Q":{"x":810,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"B":{"x":1080,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256},"N":{"x":1350,"y":438,"w":270,"h":438,"ax":135,"ay":342,"ppu":256}};
const N = moves.length;
const TAU = 2*Math.PI;
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix = (a,b,t)=>a+(b-a)*t;
const smooth = t=>(t=clamp(t), t*t*(3-2*t));
const ease = t=>(t=clamp(t), t*t*t*(10+t*(6*t-15)));
const square = s => [s.charCodeAt(0)-100.5,Number(s[1])-4.5];
const state = {};
['RNBQKBNR','PPPPPPPP','','','','','pppppppp','rnbqkbnr'].forEach((row,r)=>{
  [...row].forEach((letter,i)=>{state['abcdefgh'[i]+(r+1)]=letter;});
});
const history = [{...state}];
const phases = [{step:0, start:0, land:0, end:1.15, san:'', uci:''}];
moves.forEach((uci,index)=>{
  const from=uci.slice(0,2), to=uci.slice(2), step=index+1;
  const piece=state[from], victim=state[to], san=notation[index];
  const castle=san==='O-O-O', knight=piece.toUpperCase()==='N';
  const [x,y]=square(from), [u,v]=square(to);
  const start=phases[index].end;
  const travel=castle?1.42:step===33?1.28:step===31?1.05:
    knight?.85:Math.min(.98,.57+.074*Math.hypot(u-x,v-y));
  const hold=step===33?4.4:step===31?1.65:step===32?1.11:
    castle?.92:san.endsWith('+')?1.01:step===19||step===25?.98:.69;
  phases.push({step,from,to,x,y,u,v,piece,victim,san,uci,castle,knight,start,land:start+travel,end:start+travel+hold,travel});
  delete state[from]; state[to]=piece;
  if(castle){delete state.a1; state.d1='R';}
  history.push({...state});
});
const duration=phases[N].end;
function frameAt(seconds) {
  const time=clamp(seconds,0,duration);
  const phase=phases.find(p=>p.end>time)||phases[N];
  const t=phase.step?clamp((time-phase.start)/phase.travel):1;
  return {time,phase,t,index:phase.step,settled:phase.step-Number(t<1)};
}
function project(x,y,z=0) {
  const dot=m=>x*m[0]+y*m[1]+z*m[2]+m[3], d=dot(CAM[2]);
  return {x:dot(CAM[0])/d,y:dot(CAM[1])*.85/d,k:29/12.58/d,d};
}
function layer(kind,x,y,z=0,alpha=1,active=false) {
  const point=project(x,y,z),foot=project(x,y,0);
  return {kind,x,y,z,point,foot,alpha,active};
}
function figures(frame) {
  const {phase:p,index,t}=frame, list=[];
  const sliding=index>0 && t<1;
  const map=history[sliding?index-1:index];
  for (const [s,k] of Object.entries(map)) {
    if(sliding && (s===p.from || (p.castle&&s==='a1')))continue;
    const victim=sliding && p.victim && s===p.to;
    const vanish=victim?smooth((t-.36)/.35):0;
    if(vanish>=1)continue;
    list.push(layer(k,...square(s),.16*vanish,1-vanish,!sliding && s===p.to));
  }
  if(sliding) {
    const move=p.castle?clamp(t/.56):t;
    const progress=ease(move);
    const arc=Math.sin(Math.PI*move);
    const lift=p.knight?1.14:p.victim?.32:p.castle?.18:.149;
    list.push(layer(p.piece,mix(p.x,p.u,progress),mix(p.y,p.v,progress),lift*arc*arc,1,true));
    if(p.castle) {
      const rr=clamp((t-.37)/.63), jump=Math.sin(Math.PI*rr)**2;
      // The rook clears the newly castled king on a short arc above rank one.
      list.push(layer('R',mix(-3.5,-.5,ease(rr)),-3.5-.09*jump,1.98*jump,1,true));
    }
  }
  return list.sort((a,b)=>b.point.d-a.point.d || a.z-b.z);
}
function createPainter(ctx,atlas) {
  const pts = s=>project(...square(s));
  function tile(s,edge,fill,w) {
    const [x,y]=square(s);
    ctx.beginPath();
    for (let i=0;i<4;i++) {
      const a=project(x+[-.474,.474,.474,-.474][i],y+[-.474,-.474,.474,.474][i],.008);
      if(i)ctx.lineTo(a.x,a.y);else ctx.moveTo(a.x,a.y);
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=edge;ctx.lineWidth=w;ctx.lineJoin='round';ctx.stroke();
  }
  function ellipse(x,y,rx,ry,fill,angle=0) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);ctx.fillStyle=fill;ctx.fill();
  }
  function wash(p,rx,ry,rgb,opacity,rotation=0) {
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(rotation);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,.04,0,0,1);
    g.addColorStop(0,'rgba('+rgb+','+opacity+')');
    g.addColorStop(.51,'rgba('+rgb+','+opacity*.45+')');
    g.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function shadow(f) {
    const p=f.foot, r=p.k*(f.kind.toUpperCase()==='P'?.275:.385);
    const k=f.z, wide=r*(1.6+k*.63);
    wash({x:p.x+r*.25+k*.009,y:p.y-r*.1},wide,wide*.64,'3,4,66',f.alpha*.68/(1+k*2),.17);
    if(k<.29)wash(p,r*1.18,r*.97,'0,0,46',f.alpha*.78*(1-k/.29),.18);
  }
  function man(f,final) {
    const a=CELLS[f.kind], p=f.point;
    const s=p.k/a.ppu*(f.active?1+.077*final:1);
    // The vertical vanishing point is finite. Project each axis from the same camera.
    const top=project(f.x,f.y,f.z+1);
    const h=p.k*.63808;
    ctx.save();ctx.globalAlpha=f.alpha;
    ctx.translate(p.x,p.y);
    ctx.transform(s,0,-(top.x-p.x)*s/h,clamp((p.y-top.y)/h,.84,1.19)*s,0,0);
    ctx.drawImage(atlas,a.x,a.y,a.w,a.h,-a.ax,-a.ay,a.w,a.h);
    ctx.restore();
  }
  function ring(p,size,color,lw) {
    ctx.beginPath();ctx.ellipse(p.x,p.y,size,size*.76,.16,0,TAU);
    ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.stroke();
  }
  function trail(a,b,frac,opacity,heavy,knight) {
    if(frac<.005||opacity<.005)return;
    ctx.save();ctx.globalAlpha=opacity;
    const route=u=>{
      const hop=knight?Math.sin(u*Math.PI):0;
      return project(mix(a[0],b[0],u),mix(a[1],b[1],u),.015+hop*.59);
    };
    const start=route(0),end=route(frac);
    ctx.beginPath();ctx.moveTo(start.x,start.y);
    for(let j=1;j<=22;j++){const z=route(frac*j/22);ctx.lineTo(z.x,z.y);}
    ctx.lineCap='round';ctx.lineJoin='round';
    for (const [w,c] of [[.009,'rgba(30,123,255,.28)'],[.0046,'rgba(38,210,255,.5)'],[.00155,'#E7FFFF']]) {
      ctx.lineWidth=w*(heavy?1.27:.91);ctx.strokeStyle=c;ctx.stroke();
    }
    ring(start,start.k*.115,'#C1FDFF',.0016);
    const length=Math.hypot(start.x-end.x,start.y-end.y);
    for(let j=1;j<Math.floor(length*146);j++){
      const u=(j*.61803398875)%1, z=route(frac*u);
      const x=z.x+Math.cos(j*261)*(.002+u*.009),y=z.y+Math.sin(j*519)*(.003+u*.01);
      const R=(.00045+.00082*Math.abs(Math.cos(j*59)))*(heavy?1.2:1);
      ellipse(x,y,R,R,'#C6FFFF');
    }
    ctx.restore();
  }
  function motes(s,amount,count,force) {
    if(amount<=0||amount>=1)return;
    const [x,y]=square(s);ctx.save();
    ctx.globalAlpha=Math.sin(amount*Math.PI)**.7;
    for(let j=0;j<count;j++){
      const theta=j*2.39996, spread=(.25+.47*Math.sin(j*25)**2)*(.45+amount*force);
      const p=project(x+spread*Math.sin(theta),y+spread*Math.cos(theta),
        (.1+Math.sin(j*2.11)**2)*Math.sin(amount*Math.PI*.87)*force);
      const radius=p.k*(.007+.015*Math.sin(j*4.03)**2)*(1-.45*amount);
      ellipse(p.x,p.y,radius,radius,j%3===0?'#78DBFF':'#F1FFFF');
    }
    ctx.restore();
  }
  function paint(frame) {
    const {index,phase:p,t,time}=frame;
    const all=figures(frame), last=index===N;
    ctx.save();
    ctx.setTransform(ctx.canvas.width,0,0,ctx.canvas.height/.85,0,0);
    ctx.clearRect(0,0,1,.85);
    if(index) {
      const alpha=last?1:1-.54*smooth((time-p.land)/.59);
      ctx.save();ctx.globalAlpha=alpha;
      tile(p.from,'#91CFFF','rgba(79,189,255,.21)',.0011);
      tile(p.to,'#A6FFFF','rgba(44,187,255,.36)',.00165);
      if(p.castle){tile('d1','#BCFFFE','rgba(51,166,250,.30)',.0013);}
      const at=pts(p.to);
      wash(at,at.k*.89,at.k*.65,'39,210,255',.50);
      ctx.restore();
      const k=ease(p.castle?t/.56:t);
      trail([p.x,p.y],[p.u,p.v],k,alpha,last,p.knight);
      if(p.castle)trail(square('a1'),square('d1'),ease((t-.37)/.63),alpha*.78,false,false);
      if((p.san.endsWith('+')||last)&&t>.75){
        ctx.save();ctx.globalAlpha=smooth((t-.75)/.25)*(last?.49:.8);
        tile('e8','#D8C1FF','rgba(190,126,255,.36)',.0016);ctx.restore();
      }
    }
    for(const f of all)shadow(f);
    for(const f of all) {
      if(f.active && index && t>.75){
        const glow=last?1:clamp(1-(time-p.land)/.59,.32,1);
        wash(f.foot,f.foot.k*.68,f.foot.k*.51,'56,212,255',.66*glow);
        ring(f.foot,f.foot.k*(f.kind.toLowerCase()==='p'?.31:.424),'rgba(193,252,255,'+glow+')',.0018);
      }
      man(f,last?smooth((t-.68)/.32):0);
    }
    if(index){
      if(p.victim)motes(p.to,(time-p.start-.40*p.travel)/.68,40,1.12);
      motes(p.to,(time-p.land+.055)/(last?.93:.43),last?64:17,last?1.2:.74);
      const landing=clamp((time-p.land+.05)/(last?.94:.39));
      if(landing<1&&landing>0){
        const at=pts(p.to);
        ring(at,at.k*(.25+.44*landing),'rgba(192,245,255,'+(.85*(1-landing))+')',.00125);
      }
    }
    ctx.restore();
  }
  return {paint};
}
async function loadArtwork(image) {
  // A browser can reject decode() even when the image is ready to draw.
  if (image.decode) {
    try { await image.decode(); return; }
    catch { /* Check the actual load state below. */ }
  }
  if (!image.complete) {
    await new Promise((resolve,reject)=>{
      image.addEventListener('load',resolve,{once:true});
      image.addEventListener('error',reject,{once:true});
    });
  }
  if (!image.naturalWidth) throw new Error('Chess artwork unavailable');
}

// The hero owns the animation clock so the board and engraved lines pause together.
class OperaGame extends HTMLElement {
  connectedCallback() {
    if (!this.canvas) {
      this.canvas=this.querySelector('canvas');
      this.board=this.querySelector('.opera-board');
      this.poster=this.querySelector('.opera-poster');
      this.time=0;
      this.canvas.addEventListener('contextlost',()=>this.showPoster());
      this.canvas.addEventListener('contextrestored',()=>{this.ready=this.init()});
      this.onResize=()=>this.resize();
      if ('ResizeObserver' in window) this.resizeObserver=new ResizeObserver(this.onResize);
      this.ready=this.init();
    }
    if (this.resizeObserver) this.resizeObserver.observe(this);
    else window.addEventListener('resize',this.onResize);
    this.resize();
  }
  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize',this.onResize);
  }
  showPoster() {
    this.painter=null;
    this.painted=undefined;
    this.board.hidden=this.canvas.hidden=true;
    this.poster.hidden=false;
    this.poster.style.opacity='';
  }
  async init() {
    const atlas=this.querySelector('.opera-atlas');
    try {
      await Promise.all([loadArtwork(this.board),loadArtwork(atlas)]);
      const ctx=this.canvas.getContext('2d');
      if(!ctx || ctx.isContextLost?.())throw new Error('Canvas unavailable');
      this.painter=createPainter(ctx,atlas);
      this.resize();
    } catch {
      this.showPoster();
    }
  }
  resize() {
    if(!this.painter||!this.clientWidth)return;
    const width=clamp(Math.round(this.clientWidth*Math.min(2.5,window.devicePixelRatio||1)),260,2240);
    if(width===this.canvas.width && this.painted!==undefined)return;
    this.canvas.width=width;
    this.canvas.height=Math.round(width*.85);
    // Reveal both live layers together after the first full frame is drawn.
    this.draw(true);
    this.board.hidden=this.canvas.hidden=false;
  }
  advance(seconds) {
    if(!this.painter || this.painted===undefined)return;
    this.time=(this.time+seconds)%duration;
    this.draw();
  }
  draw(force=false) {
    const frame=frameAt(this.time);
    const {phase:p,index,time}=frame;
    const still=!index || time>p.land+(index===N?.94:.65);
    if(force||!still||this.painted!==index||!this.still)this.painter.paint(frame);
    this.painted=index;
    this.still=still;
    // Dissolve into the opening position without ever showing an empty board.
    const reset=smooth((time-duration+.48)/.48);
    if (reset>0) {
      this.poster.style.opacity=String(reset);
      this.poster.hidden=false;
    } else if (!this.poster.hidden) {
      this.poster.hidden=true;
    }
  }
}
if(!customElements.get('opera-game'))customElements.define('opera-game',OperaGame);
})();

// Optical threads form a moving banknote engraving. The artwork itself stays unwarped.
(() => {
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('.filaments');
  const game = stage.querySelector('opera-game');
  const motion = stage.querySelector('.motion');
  const ctx = canvas?.getContext('2d');

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = preference.matches;
  let visible = true, frame = 0, elapsed = 0, previous = 0, lastMove = 0;
  let width, height, targetX=0.7, targetY=0.6, x=targetX, y=targetY;
  const ink=['#283aff','#3975ff','#448cff','#7361ff','#607dff'];

  function size() {
    if (!ctx) return;
    const ratio=Math.min(2,window.devicePixelRatio||1);
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    canvas.width=Math.round(ratio*width);
    canvas.height=Math.round(ratio*height);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }

  function draw() {
    if (!width || !height) return;
    ctx.clearRect(0,0,width,height);
    const seconds=elapsed/1000;
    const compact=width<800;
    const origin = compact ? height-31 : height-46;
    const amplitude = compact ? 29 : 59;
    const drift = Math.sin(seconds*.38)*.35;
    const count = compact ? 28 : 50;
    // The same parametric curves drive the engraved lines and their travelling highlights.
    const curve = (u,q) => {
      const dy = Math.exp(-Math.pow((u-x)*4.6,2))*(y-.5)*23;
      const oscillation = Math.sin(u*7.3+q*2.5+drift)*.66 + Math.cos(u*10.7-q*1.45+drift)*.38;
      const spread = (q-.5)*(.9+.52*Math.cos(u*11+seconds*.16));
      const lift = compact ? .05 : Math.pow(u,3.6)*2.15;
      return origin + dy + amplitude * (oscillation*.65+spread-lift);
    };
    const line = ctx.createLinearGradient(0,0,width,0);
    line.addColorStop(0,'#6986ff'); line.addColorStop(.19,'#2853ec');
    line.addColorStop(.42,'#7976ff'); line.addColorStop(.57,'#428eff');
    line.addColorStop(.9,'#3549d9'); line.addColorStop(1,'#657dff');
    ctx.globalCompositeOperation='lighter';
    for(let n=0;n<count;n++) {
      const q=n/(count-1);
      ctx.beginPath();
      for(let px=0;px<width+8;px+=7) ctx.lineTo(px,curve(px/width,q));
      ctx.globalAlpha=compact?.22:.22+.08*Math.cos(q*13);
      ctx.strokeStyle=line;
      ctx.lineWidth=compact?.55:.65;
      ctx.stroke();
    }
    for(let i=0;i<(compact?6:14);i++) {
      const u=(seconds*(.031+i%4*.009)+i*.61803399)%1.1;
      const q=(i*.382)%1;
      const px=u*width, py=curve(u,q);
      const tail = ctx.createLinearGradient(px-62,0,px,0);
      tail.addColorStop(0,'transparent'); tail.addColorStop(1,ink[i%5]);
      ctx.strokeStyle=tail;ctx.lineWidth=1;ctx.globalAlpha=.78;
      ctx.beginPath();
      for(let a=-62;a<=0;a+=2)ctx.lineTo(px+a,curve((px+a)/width,q));
      ctx.stroke();
      const aura=ctx.createRadialGradient(px,py,0,px,py,7);
      aura.addColorStop(0,'#e6f7ff'); aura.addColorStop(.23,ink[i%5]); aura.addColorStop(1,'transparent');
      ctx.fillStyle=aura; ctx.fillRect(px-7,py-7,14,14);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  function step(now) {
    if (lastMove) game.advance?.(Math.min(.115,(now-lastMove)/1000));
    lastMove=now;
    if (!previous) previous=now;
    if (ctx && now-previous>=1000/30) {
      elapsed+=Math.min(55,now-previous);
      previous=now;
      x+=(targetX-x)*.054; y+=(targetY-y)*.054;
      draw();
    }
    frame=requestAnimationFrame(step);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous=lastMove=0;
    motion.classList.toggle('paused', paused);
    if (!paused && visible && !document.hidden) frame=requestAnimationFrame(step);
  }
  // Restoring a tab or history entry need not trigger a new intersection event.
  function restore() {
    const box = stage.getBoundingClientRect();
    visible = box.bottom > 0 && box.top < window.innerHeight;
    sync();
  }
  stage.addEventListener('pointermove',event=>{
    if(paused||event.pointerType!=='mouse') return;
    const r=stage.getBoundingClientRect();
    targetX=(event.clientX-r.left)/r.width;
    targetY=(event.clientY-r.top)/r.height;
  });
  stage.addEventListener('pointerleave',()=>{targetX=.7;targetY=.6;});
  motion.hidden=false;
  motion.addEventListener('click',()=>{paused=!paused;sync();});
  preference.addEventListener('change',()=>{paused=preference.matches;sync();});
  document.addEventListener('visibilitychange',restore);
  window.addEventListener('pageshow',restore);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      sync();
    }).observe(stage);
  } else {
    window.addEventListener('scroll',restore,{passive:true});
  }
  if (ctx && 'ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
  else window.addEventListener('resize',size);
  size();sync();
})();

(()=>{
'use strict';
/* Dopamina.Media · Glass fingerprint
   A rigid, beveled scanner passes over the full relief in each direction.
   All positions are in the original artwork's image coordinates. */
const WIDTH=1415, HEIGHT=1112, PERIOD=8;
const LOW=91, HIGH=1002, PITCH=.030, AXIS=736;
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const tau=Math.PI*2;
function position(t) {
  // The fundamental and third harmonic give an even sweep with soft reversals.
  const a=t*tau/PERIOD;
  return (LOW+HIGH)*.5+(HIGH-LOW)*.5*(.940*Math.cos(a)+.060*Math.cos(3*a));
}
const START=1.508;
function makeScanner(image,makeCanvas) {
  const sx=312, sw=860, y0=28, sy=HEIGHT+2*y0;
  const plate=makeCanvas(sw,sy);
  const p=plate.getContext('2d',{willReadFrequently:true});
  // In scanner coordinates each horizontal row is the cross-section of the
  // print met by the inclined prism. The underlying artwork always stays still.
  p.setTransform(1,PITCH,0,1,-sx,y0-PITCH*AXIS);
  p.drawImage(image,0,0,WIDTH,HEIGHT);
  const active=makeCanvas(sw,sy), light=active.getContext('2d');
  const map=p.getImageData(0,0,sw,sy), pix=map.data;
  const flux=new Float32Array(sw*sy);
  for(let j=0,k=0;j<pix.length;j+=4,k++){
    const g=pix[j+1], b=pix[j+2];
    const f=clamp((b*.41+g*.59-31)/148);
    flux[k]=f;
    const energy=Math.pow(f,.86);
    pix[j]=Math.min(255,energy*(52+g*.59));
    pix[j+1]=Math.min(255,energy*(170+g*.45));
    pix[j+2]=Math.min(255,energy*308);
    pix[j+3]=255;
  }
  light.putImageData(map,0,0);
  const power=(x,h)=>flux[clamp(Math.round(h)+y0,0,sy-1)*sw+clamp(Math.round(x)-sx,0,sw-1)];
  const rayX=h=>736-(h-546)*.067;
  // A contact line crossing the front face at an angle conveys depth.
  const contact=(x,h)=>-1.8-.044*(x-rayX(h));
  // Precompute each particle's emission time on a luminous ridge. Use the
  // same periodic time basis throughout, including when reversing direction.
  let seed=700185;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const bins=Array.from({length:PERIOD*30},()=>[]);
  for(let j=0;j<62800;j++){
    const birth=j*PERIOD/62800, h=position(birth), x=425+random()*640;
    const offset=contact(x,h)+(random()+random()-1)*6;
    const lit=power(x,h+offset);
    if(lit<.052 || random()>.14+.90*Math.sqrt(lit))continue;
    const fade=.14+random()**2*.38;
    const large=random()>.963;
    const v=(position(birth+.005)-position(birth-.005))*100;
    const particle={birth,x,h,offset,fade,lit,vy:-(random()**2*235+42)-v*.08,
      vx:(random()-.72)*78,size:large?1.55+random()*1.6:.68+random()*1.43,
      large,phase:random()*tau};
    for(let b=Math.floor(birth*30);b<=Math.floor((birth+fade)*30);b++)bins[b%bins.length].push(particle);
  }
  function gradient(ctx,x0,y0,x1,y1,stops){
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    for(const [a,c] of stops)g.addColorStop(a,c);
    return g;
  }
  function haloSprite(stops){
    const out=makeCanvas(128,128), ctx=out.getContext('2d');
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    for(const [a,c] of stops)g.addColorStop(a,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    return out;
  }
  const halo=haloSprite([[0,'#e7fdff'],[.09,'#94f6fff0'],[.24,'#21c7ff99'],[.48,'#195dff4a'],[.81,'#0a34ff12'],[1,'#071aff00']]);
  const soft=haloSprite([[0,'#1ca8ffca'],[.32,'#126bff78'],[.68,'#073bff2b'],[1,'#081cff00']]);
  const prismHalf=365;
  function draw(ctx,t) {
    const clock=((t%PERIOD)+PERIOD)%PERIOD;
    const h=position(clock), mid=rayX(h);
    const phase=clock*tau/PERIOD;
    const velocity=(position(clock+.005)-position(clock-.005))*100;
    const after=clamp(-velocity/308,-1,1);
    const center=mid-sx;
    ctx.save();
    ctx.translate(mid,h-PITCH*(mid-AXIS));
    ctx.transform(1,-PITCH,0,1,0,0);
    const L=-prismHalf,R=prismHalf;
    // Extruded cross-section of the prism, projected in parallel perspective.
    const A=[L,-15],B=[R-20,-15],C=[R,-8],D=[L+20,-8],
      E=[L,9],F=[R-20,9],G=[R,16],H=[L+20,16];
    function path(points,closed=false) {
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      if(closed)ctx.closePath();
    }
    function polygon(points,color){path(points,true);ctx.fillStyle=color;ctx.fill()}
    function edge(points,width,color){
      path(points);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    function glow(x,y,rx,ry,intensity=1,sprite=halo) {
      ctx.globalAlpha=clamp(intensity);
      ctx.drawImage(sprite,x-rx,y-ry,rx*2,ry*2);
      ctx.globalAlpha=1;
    }
    function strip(src,y,offset,height,srcHeight,dx=0){
      ctx.drawImage(src,center+L-5+dx,y0+h+offset,2*prismHalf+10,srcHeight,L-5,y,2*prismHalf+10,height);
    }
    ctx.lineJoin='round';ctx.lineCap='round';
    // Locally illuminate the actual surface detail with a shallow afterglow.
    const above=64-30*after, below=64+30*after;
    ctx.globalCompositeOperation='lighter';
    glow(0,0,428,84,.22,soft);
    glow(0,0,406,34,.28,soft);
    const windows=[[above,below,.035],[above*.82,below*.82,.04],[above*.68,below*.68,.05],[above*.54,below*.54,.055],[above*.4,below*.4,.065],[above*.3,below*.3,.075],[15,15,.09],[10,10,.105]];
    for(const [a,b,intensity] of windows){
      ctx.globalAlpha=intensity;
      strip(active,-a,-a,a+b,a+b);
    }
    ctx.globalAlpha=1;
    // Refract the stationary ridges through the top, front and bottom bevels.
    ctx.globalCompositeOperation='source-over';
    function glass(points,top,height,offset,depth,shift,alpha){
      ctx.save();path(points,true);ctx.clip();
      ctx.globalAlpha=alpha;
      strip(plate,top,offset,height,depth,shift);ctx.restore();
    }
    glass([A,B,C,D],-16,9,-20,4,6,.72);
    glass([D,C,G,H],-9,26,-6,17,-4,.72);
    glass([E,F,G,H],8,9,13,5,7,.60);
    polygon([D,C,G,H],gradient(ctx,0,-8,0,16,[
      [0,'#4bbbff97'],[.09,'#084ece70'],[.38,'#051d831b'],[.68,'#00296750'],[.89,'#164bc687'],[1,'#c5ffffaa']
    ]));
    polygon([A,B,C,D],gradient(ctx,L,0,R,0,[
      [0,'#a2e5ffed'],[.08,'#428dff77'],[.43,'#0d6dff3a'],[.8,'#57cbff69'],[1,'#b8ecffe6']
    ]));
    polygon([E,F,G,H],gradient(ctx,0,9,0,16,[[0,'#319dff24'],[.45,'#0e48ce8a'],[1,'#75d8ffc1']]));
    ctx.globalCompositeOperation='lighter';
    const rim=gradient(ctx,L,0,R,0,[[0,'#ddffff'],[.05,'#67bfff'],[.25,'#1b88ea'],[.49,'#4b9aff'],[.69,'#1b81af'],[.92,'#46acff'],[1,'#bdffff']]);
    for(const [points,alpha,width] of [[[A,B],.95,1.65],[[D,C],.69,1.12],[[E,F],.62,1.15],[[H,G],.94,1.65]]){
      ctx.globalAlpha=alpha*.24;edge(points,width*4.3,'#147aff');
      ctx.globalAlpha=alpha;edge(points,width,rim);
    }
    ctx.globalAlpha=1;
    // Reflecting end facets and narrow moving highlights on polished edges.
    for(const X of [L,R-20]){
      const a=[X,-15],d=[X+20,-8],e=[X,9],f=[X+20,16];
      ctx.globalCompositeOperation='source-over';
      polygon([a,d,f,e],gradient(ctx,X,-12,X+20,15,[
        [0,'#c2edffde'],[.18,'#2376ecb5'],[.44,'#10147e91'],[.75,'#0057b1a3'],[1,'#c9efffe3']
      ]));
      polygon([a,[X+9,-3],d],'#8ae2ffb2');
      polygon([e,[X+10,4],f],'#59c6ffe9');
      ctx.globalCompositeOperation='lighter';
      edge([a,d,f,e,a],1.35,'#82d3ff');
      edge([a,d],2.5,'#b5edff');edge([e,f],2.1,'#77caff');
      edge([[X+2,-9],[X+17,0]],1.3,'#3e8bee');
      edge([[X+2,3],[X+18,10]],1.4,'#318af8');
      glow(X+10,1,50,45,.49,soft);
      glow(X+3,-13,29,10,.87);glow(X+18,14,25,10,.79);
    }
    const glint=313*Math.sin(phase+.27);
    glow(glint,-14.6,99,3.5,.68);glow(-glint,15.5,82,3,.55);
    // The scan is brightest where the beam strikes an actual ridge.
    let strength=0;
    for(let x=-310;x<=312;x+=4){
      const y=contact(mid+x,h),r=power(mid+x,h+y);
      const z=Math.max(r,.52*power(mid+x,h+y-3),.6*power(mid+x,h+y+4));
      if(z<.04)continue;
      strength+=z;
      const pulse=.86+.14*Math.sin(phase*8+x*.109);
      glow(x,y,19,13,z*.65*pulse);
      glow(x,y,11,3.4,z*.87*pulse);
      if(z>.24)glow(x,y,-1+18*z,19+17*z,.28*z,soft);
    }
    const lum=clamp(strength/26);
    ctx.save();ctx.transform(1,-.044,0,1,0,-1.8);
    glow(0,0,307,7,.35*lum);
    glow(0,0,380,26,.22*lum,soft);
    ctx.restore();
    const live=bins[Math.floor(clock*30)%bins.length];
    for(const s of live){
      const age=(clock-s.birth+PERIOD)%PERIOD, f=age/s.fade;
      if(f>=1)continue;
      const tail=1-f;
      const x=s.x-mid+s.vx*age+Math.sin(9*age+s.phase)*age*9;
      const y=(s.h-h)*(.083+.21*f)+s.offset+s.vy*age+78*age*age;
      const a=tail*Math.sqrt(tail)*(.54+.46*Math.sin(s.phase+age*13)**2)*(.48+.52*s.lit);
      const r=s.size*(1-.38*f);
      if(s.large){
        glow(x,y,r*4.6,r*4.6,a*.92);
        if(a>.55)glow(x,y,1.4,8,a*.60);
      }
      ctx.fillStyle=s.large?'#f4ffff':'#7be9ff';ctx.globalAlpha=clamp(a*2.3);
      ctx.fillRect(x-r/2,y-r/2,r,r);
    }
    ctx.restore();
  }
  return {draw};
}

// Keep the supplied scan on its own clock and leave document language to the site.
const stage=document.querySelector('#perimeter .fingerprint');
if(!stage)return;
const artwork=stage.querySelector('img'),screen=stage.querySelector('canvas'),control=stage.querySelector('button');
const ctx=screen.getContext('2d',{alpha:false});
if(!ctx)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!motion.matches, inView=!('IntersectionObserver' in window);
let clock=START,previous=0,task=0,ready=false,lastY=0,renderer,back;
let kx=1,ky=1;
const create=(width,height)=>{
  const c=document.createElement('canvas');c.width=width;c.height=height;return c;
};
function draw(){
  const y=position(clock);
  // Repaint only the part of the image the glass and its light can touch.
  const left=Math.floor(248*kx),top=Math.max(0,Math.floor((Math.min(lastY,y)-213)*ky));
  const w=Math.ceil(973*kx),h=Math.min(screen.height,Math.ceil((Math.max(lastY,y)+213)*ky))-top;
  ctx.drawImage(back,left,top,w,h,left,top,w,h);
  ctx.save();ctx.scale(kx,ky);renderer.draw(ctx,clock);ctx.restore();
  lastY=y;
}
function fit(){
  if(!ready||!stage.clientWidth)return;
  const w=Math.round(clamp(stage.getBoundingClientRect().width*Math.min(3,window.devicePixelRatio||1),320,1800));
  const h=Math.round(w*HEIGHT/WIDTH);
  if(back&&w===screen.width&&h===screen.height)return;
  screen.width=w;screen.height=h;kx=w/WIDTH;ky=h/HEIGHT;
  back=create(w,h);const b=back.getContext('2d');
  b.imageSmoothingQuality='high';b.drawImage(artwork,0,0,w,h);
  ctx.drawImage(back,0,0);lastY=position(clock);draw();
  screen.hidden=false;
}
function frame(now){
  if(!playing||!inView||document.hidden)return;
  if(previous){
    const dt=now-previous;
    if(dt<1000/65){task=requestAnimationFrame(frame);return}
    clock=(clock+Math.min(.1,dt/1000))%PERIOD;
  }
  previous=now;draw();task=requestAnimationFrame(frame);
}
function refresh(){
  cancelAnimationFrame(task);
  task=0;
  previous=0;
  control.classList.toggle('paused',!playing);
  if(!inView||document.hidden||!artwork.naturalWidth)return;
  if(!ready){
    try {
      renderer=makeScanner(artwork,create);
      ready=true;
      fit();
    } catch {
      // The original still remains visible if the browser cannot sample the artwork.
      ready=false;
      return;
    }
    control.hidden=false;
  }
  if(playing)task=requestAnimationFrame(frame);
}
control.addEventListener('click',()=>{playing=!playing;refresh()});
motion.addEventListener('change',event=>{playing=!event.matches;refresh()});
document.addEventListener('visibilitychange',refresh);
window.addEventListener('pageshow',refresh);
if('ResizeObserver' in window)new ResizeObserver(fit).observe(stage);
else window.addEventListener('resize',fit);
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  inView=entries[entries.length-1].isIntersecting;
  refresh();
}).observe(stage);
if(artwork.complete)refresh();
else artwork.addEventListener('load',refresh,{once:true});
})();
