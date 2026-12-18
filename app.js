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
  const clearStatus = () => { status.textContent = ''; };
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
    clearStatus();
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

  // Inquiry drafts use textContent only. The recipient and subject never contain user input.
  form.hidden = false;
  $$('[data-intent]').forEach(link => link.addEventListener('click', () => {
    intent.value = link.dataset.intent;
    clearStatus();
    updateIntent();
  }));
  intent.addEventListener('change', updateIntent);
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    clearStatus();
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
  $('#copy').addEventListener('click', async () => {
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
  draft.addEventListener('close', () => {
    $('#retry').href = 'mailto:' + config.email;
    $('#draft textarea').value = '';
  });
  async function post(payload) {
    submit.disabled = true;
    updateIntent();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(config.endpoint, {
        method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(payload), credentials:'omit', redirect:'error', signal:controller.signal
      });
      if (!response.ok || (await response.json()).ok !== true) throw new Error('Unconfirmed');
      status.textContent = ui('received');
      form.reset();
    } catch {
      status.textContent = ui('failed') + ' ' + config.email + '.';
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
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
    if (config.endpoint && location.protocol !== 'file:') post(payload);
    else prepareEmail(payload);
  });
})();

// Optical threads form a moving banknote engraving. The artwork itself stays unwarped.
(() => {
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const motion = stage.querySelector('.motion');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = preference.matches;
  let visible = true, frame = 0, elapsed = 0, previous = 0;
  let width, height, targetX=0.7, targetY=0.6, x=targetX, y=targetY;
  const ink=['#283aff','#3975ff','#448cff','#7361ff','#607dff'];

  function size() {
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
    if (!previous) previous=now;
    if (now-previous>=1000/30) {
      elapsed+=Math.min(55,now-previous);
      previous=now;
      x+=(targetX-x)*.054; y+=(targetY-y)*.054;
      draw();
    }
    frame=requestAnimationFrame(step);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous=0;
    motion.classList.toggle('paused', paused);
    stage.classList.toggle('paused',paused);
    if (!paused && visible && !document.hidden) frame=requestAnimationFrame(step);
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
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(stage);
  new ResizeObserver(size).observe(canvas);
  size();sync();
})();
