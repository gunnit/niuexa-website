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
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { const o = btns.find(function(b){ return b.getAttribute('aria-expanded') === 'true'; }); closeAll(); solid(); if (o) o.focus(); if (!mp.hidden) shut(); } });
/* mobile menu */
const mp = document.getElementById('mpanel'), burger = document.getElementById('burger');
const shut = function(){ mp.hidden = true; burger.setAttribute('aria-expanded','false'); document.body.style.overflow = ''; burger.focus(); };
burger.addEventListener('click', function(){ mp.hidden = false; burger.setAttribute('aria-expanded','true'); document.body.style.overflow = 'hidden'; document.getElementById('mclose').focus(); });
document.getElementById('mclose').addEventListener('click', shut);
document.getElementById('mcta').addEventListener('click', function(){ mp.hidden = true; burger.setAttribute('aria-expanded','false'); document.body.style.overflow = ''; });
/* gentle reveal */
const rs = document.querySelectorAll('.rise');
if ('IntersectionObserver' in window && !reduce) { const io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12}); rs.forEach(function(r){ io.observe(r); }); } else { rs.forEach(function(r){ r.classList.add('in'); }); }
})();
