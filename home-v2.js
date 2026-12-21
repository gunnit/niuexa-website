(function(){
const track = document.getElementById('track');
const first = track.querySelector('ul');
const copy = first.cloneNode(true); copy.setAttribute('aria-hidden','true'); copy.querySelectorAll('img').forEach(function(i){ i.alt = ''; }); track.appendChild(copy);
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = document.getElementById('pause'), mq = document.getElementById('marquee');
pause.addEventListener('click', function(){ const p = mq.classList.toggle('paused'); pause.setAttribute('aria-pressed', p); pause.textContent = p ? 'Riprendi' : 'Metti in pausa'; });
if (reduce) pause.hidden = true;
/* nav: transparent over the photo, solid once you scroll */
const nav = document.getElementById('nav');
// The safety notice wraps at narrow widths and after fonts load.
function measureHeader() {
  document.documentElement.style.setProperty('--header-height', Math.ceil(nav.getBoundingClientRect().height) + 'px');
}
measureHeader();
if ('ResizeObserver' in window) new ResizeObserver(measureHeader).observe(nav);
else window.addEventListener('resize', measureHeader);
const solid = function(){ nav.classList.toggle('solid', window.scrollY > 40); };
solid(); window.addEventListener('scroll', solid, {passive:true});
/* dropdowns */
const btns = Array.from(document.querySelectorAll('.menu button[aria-controls]'));
const closeAll = function(except){ btns.forEach(function(b){ if (b !== except) { b.setAttribute('aria-expanded','false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; } }); };
btns.forEach(function(b){
  const dd = document.getElementById(b.getAttribute('aria-controls'));
  b.addEventListener('click', function(e){ e.stopPropagation(); const open = b.getAttribute('aria-expanded') !== 'true'; closeAll(b); b.setAttribute('aria-expanded', open); dd.hidden = !open; if (open) nav.classList.add('solid'); else solid(); });
});
document.addEventListener('click', function(){ closeAll(); solid(); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { const o = btns.find(function(b){ return b.getAttribute('aria-expanded') === 'true'; }); closeAll(); solid(); if (o) o.focus(); } });
/* mobile menu */
const mp = document.getElementById('mpanel'), burger = document.getElementById('burger');
// Native dialog keeps keyboard focus in the menu and restores it on Escape.
burger.addEventListener('click', function(){
  mp.showModal();
  burger.setAttribute('aria-expanded','true');
  document.getElementById('mclose').focus();
});
mp.addEventListener('close', function(){ burger.setAttribute('aria-expanded','false'); });
document.getElementById('mclose').addEventListener('click', function(){ mp.close(); });
mp.addEventListener('click', function(e){ if (e.target.closest('a')) mp.close(); });
const desktop = window.matchMedia('(min-width: 1081px)');
function closeOnDesktop(e){ if (e.matches && mp.open) mp.close(); }
if (desktop.addEventListener) desktop.addEventListener('change', closeOnDesktop);
else if (desktop.addListener) desktop.addListener(closeOnDesktop);
if (typeof mp.showModal === 'function') nav.classList.add('ready');
nav.addEventListener('focusout', function(e){
  if (!nav.contains(e.relatedTarget)) { closeAll(); solid(); }
});
/* Only animate sections that are below the first viewport. */
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  });
  document.querySelectorAll('.rise').forEach(function(el){
    if (el.getBoundingClientRect().top > window.innerHeight) io.observe(el);
  });
}
})();
