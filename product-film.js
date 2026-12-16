(() => {
  const videos = document.querySelectorAll('.product-film video');
  const offscreen = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting && document.pictureInPictureElement !== target && !target.webkitDisplayingFullscreen) {
        target.pause();
      }
    }
  });

  videos.forEach(video => {
    const start = video.nextElementSibling;
    if (!start || !video.canPlayType('video/mp4')) return;
    video.controls = false;
    start.hidden = false;
    start.addEventListener('click', () => {
      start.hidden = true;
      video.controls = true;
      video.focus({ preventScroll: true });
      // Keep native controls available if playback is blocked.
      video.play().catch(() => { video.controls = true; });
    });
    video.addEventListener('play', () => {
      videos.forEach(other => { if (other !== video) other.pause(); });
    });
    if (offscreen) offscreen.observe(video);
  });

  const index = document.querySelector('.catalog-index');
  if (!index) return;
  const links = Array.from(index.querySelectorAll('a'));
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let current;
  function markProduct() {
    const threshold = Math.max(150, window.innerHeight * .42);
    const active = sections.findIndex(section => section.getBoundingClientRect().bottom > threshold);
    if (current === active) return;
    if (links[current]) links[current].removeAttribute('aria-current');
    if (links[active]) links[active].setAttribute('aria-current', 'location');
    current = active;
  }
  window.addEventListener('scroll', markProduct, { passive: true });
  window.addEventListener('resize', markProduct);
  markProduct();
})();
