'use strict';

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
let rail = one('.rail');
let frames = Array.from(rail.querySelectorAll('a'));
const box = one('#lightbox');
const trailer = one('#trailer');
const navigation = one('#navigation');
const menu = one('.menu');
const description = one('meta[name="description"]');
for (const strip of all('.rail')) for(const [index, link] of Array.from(strip.querySelectorAll('a')).entries()){
  link.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#expand"/></svg>');
  link.setAttribute('aria-haspopup','dialog');
  link.addEventListener('click', event => {
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showFrame(index);
    box.showModal();
  });
}
// Direct language links are temporary. A manual selection is saved on this device.
const picker = one('.languages');
const switcher = one('#choose-language');
const choices = one('#language-options');
const languageButtons = all('[data-lang]');
const languageKey = 'grigoriyarx.lang';
const url = new URL(location.href);

function supportedLocale(value) {
  const code = String(value || '').trim().toLowerCase().split(/[-_]/)[0];
  return Object.prototype.hasOwnProperty.call(translations,code) ? code : null;
}
function browserLanguage() {
  for (const tag of [...(navigator.languages || []),navigator.language]) {
    const language = supportedLocale(tag);
    if (language) return language;
  }
  return 'en';
}
let saved;
try { saved = supportedLocale(localStorage.getItem(languageKey)); } catch {}
const requested = url.searchParams.get('lang');
let selection = requested === 'auto' ? 'auto' : supportedLocale(requested) || saved || 'auto';

function setLanguage(value) {
  selection = value;
  const language = value === 'auto' ? browserLanguage() : value;
  const text = translations[language];
  document.documentElement.lang = language;
  document.title = text.title;
  description.content = text.description;
  one('meta[property="og:description"]').content = text.description;
  one('#locale').textContent = language.toUpperCase();
  const nativeName = languageButtons.find(b => b.dataset.lang === language).textContent;
  switcher.setAttribute('aria-label',text.language + ' · ' + nativeName);
  languageButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === selection)));
  all('[data-t]').forEach(el => el.textContent = text[el.dataset.t]);
  all('[data-label]').forEach(el => el.setAttribute('aria-label',text[el.dataset.label]));
  all('.rail:not(.cube-rail) a').forEach(el => el.querySelector('img').alt = text.frames[el.dataset.n-1]);
  all('.cube-rail img').forEach((img,i)=>img.alt = 'CUBENZY · '+text.shots+' '+(i+1));
  if(box.open) showFrame(current);
}
function toggleLanguages(open) {
  if (open) setMenu(false);
  switcher.setAttribute('aria-expanded',String(open));
  choices.hidden = !open;
  if (open) {
    const active = choices.querySelector('[aria-pressed="true"]');
    active.focus({preventScroll:true});
    active.scrollIntoView({block:'nearest'});
  }
}
setLanguage(selection);
picker.hidden = false;
switcher.addEventListener('click',()=>toggleLanguages(choices.hidden));
languageButtons.forEach(button => {
  button.addEventListener('click',()=>{
    const value = button.dataset.lang;
    setLanguage(value);
    try {
      if (value === 'auto') localStorage.removeItem(languageKey);
      else localStorage.setItem(languageKey,value);
    } catch {}
    const currentURL = new URL(location.href);
    if (/^https?:$/.test(currentURL.protocol)) {
      if (value === 'auto') currentURL.searchParams.delete('lang');
      else currentURL.searchParams.set('lang',value);
      history.replaceState(history.state,'',currentURL);
    }
    toggleLanguages(false);
    switcher.focus({preventScroll:true});
  });
});
picker.addEventListener('keydown',event=>{
  if (event.key==='Escape' && !choices.hidden) {
    event.preventDefault();
    toggleLanguages(false);
    switcher.focus({preventScroll:true});
    return;
  }
  const moves = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2};
  if (event.target === switcher && event.key === 'ArrowDown') {
    event.preventDefault();
    toggleLanguages(true);
    return;
  }
  const i = languageButtons.indexOf(event.target);
  if (i<0) return;
  const n = languageButtons.length;
  let target;
  if (event.key==='Home') target=0;
  else if (event.key==='End') target=n-1;
  else if (moves[event.key]) target=(i+moves[event.key]+n)%n;
  else return;
  event.preventDefault();
  languageButtons[target].focus();
});
for (const type of ['pointerdown','focusin']) {
  document.addEventListener(type,event=>{
    if (!choices.hidden && !picker.contains(event.target)) toggleLanguages(false);
  });
}
window.addEventListener('languagechange',()=>{ if (selection==='auto') setLanguage('auto'); });


function setMenu(isOpen){
  if(isOpen) toggleLanguages(false);
  menu.setAttribute('aria-expanded',String(isOpen));
  navigation.classList.toggle('shown',isOpen);
}
menu.addEventListener('click', () => setMenu(!navigation.classList.contains('shown')));
document.addEventListener('click', event => {if(!menu.contains(event.target)) setMenu(false);});
document.addEventListener('keydown',event => {
  if(event.key === 'Escape' && navigation.classList.contains('shown')){
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',event => {if(!event.target.closest('header')) setMenu(false);});
matchMedia('(min-width:1061px)').addEventListener('change',()=>setMenu(false));

// Scroll by the measured distance between adjacent images, including the gap.
function advanceRail(step){
  const stride = frames[1].offsetLeft - frames[0].offsetLeft;
  const maxScroll = rail.scrollWidth - rail.clientWidth;
  const start = rail.scrollLeft;
  let dest = (Math.round(start/stride)+step)*stride;
  if(step > 0 && start >= maxScroll-2) dest = 0;
  if(step < 0 && start <= 2) dest = maxScroll;
  rail.scrollTo({left:dest,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
one('.gallery .prev').onclick = () => advanceRail(-1);
one('.gallery .next').onclick = () => advanceRail(1);
let current = 0;
function showFrame(index){
  current = (index + frames.length)%frames.length;
  const item = frames[current];
  const photo = one('.stage img');
  photo.src = item.href;
  photo.alt = item.querySelector('img').alt;
  one('.caption span').textContent = photo.alt;
  one('.count').textContent = (current+1) + ' / ' + frames.length;
}
one('#lightbox .prev').onclick = () => showFrame(current-1);
one('#lightbox .next').onclick = () => showFrame(current+1);
box.addEventListener('keydown',event => {
  if(event.key === 'ArrowRight') showFrame(current+1);
  if(event.key === 'ArrowLeft') showFrame(current-1);
});
let startPoint;
box.addEventListener('touchstart',event => {startPoint=event.touches.length === 1 ? event.touches[0] : null;},{passive:true});
box.addEventListener('touchend',event => {
  if(!startPoint) return;
  const end = event.changedTouches[0];
  const dx = end.clientX-startPoint.clientX;
  if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(end.clientY-startPoint.clientY)*1.6) showFrame(current+(dx<0?1:-1));
  startPoint=null;
},{passive:true});

one('#watch').addEventListener('click',event => {
  if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || location.protocol==='file:') return;
  event.preventDefault();
  const video = document.createElement('iframe');
  video.title = one('#trailer-title').textContent;
  video.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  video.allowFullscreen = true;
  video.referrerPolicy = 'strict-origin-when-cross-origin';
  video.src = 'https://www.youtube-nocookie.com/embed/Gp10nvpILbc?autoplay=1&rel=0&playsinline=1&hl='+document.documentElement.lang;
  one('.player').replaceChildren(video);
  trailer.showModal();
});
trailer.addEventListener('close',()=>one('.player').replaceChildren());
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = ()=>dialog.close();
  dialog.addEventListener('click',event => {
    if(event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});


// Keep the screenshot rail, lightbox and guide tied to the selected game.
(() => {
  const hero = one('#games');
  const deck = one('.switch');
  // Buttons list the featured game first, slides keep the original gallery order.
  const pickerButtons = [one('[data-game=anthaven]'), one('[data-game=cubenzy]')];
  const toggle = one('.auto-games');
  const overlays = all('.slides .intro');
  const rails = all('.rail');
  const help = all('.game-help');
  const titles = ['ANTHAVEN','CUBENZY'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let active = 0, timer, initialTouch;
  function freeze() {
    return document.hidden || window.scrollY > hero.offsetHeight * .35 || box.open || trailer.open ||
      !choices.hidden || navigation.classList.contains('shown') ||
      (matchMedia('(hover: hover)').matches && hero.querySelector('.intro:not([inert]) .actions a:hover, .intro:not([inert]) p:hover'));
  }
  function sync() {
    if (!timer || paused) return;
    if (freeze()) {
      if (timer.playState === 'running') timer.pause();
    } else if (timer.playState === 'paused') timer.play();
  }
  function schedule() {
    if (timer) {timer.onfinish = null;timer.cancel();timer = null;}
    toggle.classList.toggle('stopped', paused);
    toggle.dataset.label = paused ? 'gameResume' : 'gamePause';
    const message = translations[document.documentElement.lang][toggle.dataset.label];
    toggle.setAttribute('aria-label', message);
    toggle.title = message;
    if (paused) return;
    const bar = pickerButtons[active].querySelector('b');
    timer = bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
      {duration:9000,fill:'both',easing:'linear'});
    timer.onfinish = () => {
      if (freeze()) {schedule();return;}
      choose(1-active,false);
    };
    sync();
  }
  function choose(index,manual = true) {
    active = (index + titles.length) % titles.length;
    if (manual) paused = true;
    hero.classList.toggle('cube',active===1);
    hero.setAttribute('aria-labelledby',active ? 'cube-title' : 'title');
    overlays.forEach((slide,i) => {
      slide.inert = active !== i;
      slide.setAttribute('aria-hidden',String(active!==i));
      rails[i].hidden = active!==i;
      help[i].hidden = active!==i;
      pickerButtons[i].setAttribute('aria-pressed',String(active===i));
    });
    rail = rails[active];
    frames = Array.from(rail.querySelectorAll('a'));
    if (manual) {
      one('#game-choice').textContent = titles[active];
      updateLink(titles[active].toLowerCase());
    }
    schedule();
  }
  function updateLink(game) {
    if (!/^https?:$/.test(location.protocol)) return;
    const target = new URL(location.href);
    if (game) target.searchParams.set('game',game);
    else target.searchParams.delete('game');
    if (target.href !== location.href) history.replaceState(history.state,'',target);
  }
  const move = step => choose(active+step);
  function pause() {if (!paused) {paused=true;schedule();}}
  pickerButtons.forEach((button,i)=>button.onclick=()=>choose(i));
  one('.step-next').onclick=()=>move(1);
  one('.step-prev').onclick=()=>move(-1);
  toggle.onclick=()=>{paused=!paused;updateLink(paused ? titles[active].toLowerCase() : null);schedule();};
  hero.addEventListener('keydown',e=>{
    if (e.altKey||e.metaKey||e.ctrlKey) return;
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      if (!deck.contains(e.target)) pickerButtons[1-active].focus({preventScroll:true});
      move(e.key==='ArrowRight'?1:-1);
    }
  });
  hero.addEventListener('focusin',e=>{if(e.target!==toggle && e.target.matches(':focus-visible')) pause()});
  hero.addEventListener('touchstart',e=>{
    initialTouch=e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  hero.addEventListener('touchcancel',()=>{initialTouch=null});
  hero.addEventListener('touchend',e=>{
    if (!initialTouch) return;
    const dx=e.changedTouches[0].clientX-initialTouch.clientX;
    const dy=e.changedTouches[0].clientY-initialTouch.clientY;
    initialTouch=null;
    if (Math.abs(dx)>48 && Math.abs(dx)>1.6*Math.abs(dy)) move(dx<0?1:-1);
  },{passive:true});
  for (const event of ['pointerover','pointerout']) hero.addEventListener(event,()=>requestAnimationFrame(sync));
  window.addEventListener('scroll',sync,{passive:true});
  document.addEventListener('visibilitychange',sync);
  all('a[href="#gallery"],a[href="#guide"],#watch').forEach(a=>a.addEventListener('click',pause));
  motion.addEventListener('change',()=>{if (motion.matches) pause()});
  const watcher = new MutationObserver(sync);
  for (const elem of [box,trailer,navigation,choices]) watcher.observe(elem,{attributes:true,attributeFilter:['open','class','hidden']});
  new MutationObserver(()=>{toggle.title=toggle.getAttribute('aria-label')}).observe(toggle,{attributes:true,attributeFilter:['aria-label']});
  deck.hidden=false;
  const start = new URL(location.href).searchParams.get('game')?.toLowerCase();
  const selected = titles.indexOf(start?.toUpperCase());
  choose(selected === -1 ? 1 : selected, selected !== -1);
  requestAnimationFrame(()=>requestAnimationFrame(()=>hero.classList.remove('initial')));
})();
