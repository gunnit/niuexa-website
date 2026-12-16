(() => {
  const videos = document.querySelectorAll('.product-film video');
  let loading;
  const offscreen = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting && document.pictureInPictureElement !== target && !target.webkitDisplayingFullscreen) {
        if (loading?.video === target) loading.controller.abort();
        target.pause();
      }
    }
  });

  videos.forEach(video => {
    const start = video.nextElementSibling;
    if (!start || !video.canPlayType('video/mp4')) return;
    video.controls = false;
    start.hidden = false;
    const label = start.getAttribute('aria-label');
    const status = start.querySelector('span');
    const duration = status.textContent;
    start.addEventListener('click', async () => {
      if (loading) {
        loading.controller.abort();
        if (loading.video === video) return;
      }
      videos.forEach(other => { if (other !== video) other.pause(); });

      // The static host sends 200 even for byte ranges, leaving the native
      // seekable range empty. Only fetch the selected short clip (under 6 MB).
      // A blob gives the player random access and lives as long as this page.
      if (window.fetch && window.AbortController && URL.createObjectURL) {
        const controller = new AbortController();
        const { signal } = controller;
        loading = { video, controller };
        start.setAttribute('aria-label', 'Annulla il caricamento del video');
        status.textContent = 'Caricamento… Annulla';
        try {
          const response = await fetch(video.src, { signal });
          if (!response.ok) throw new Error('Video HTTP ' + response.status);
          const clip = await response.blob();
          if (signal.aborted || document.hidden) return;
          video.src = URL.createObjectURL(clip);
        } catch {
          // A canceled request stays on the poster. For a network error, let
          // the browser retry the original MP4 using its own media controls.
          if (signal.aborted || document.hidden) return;
        } finally {
          if (loading?.video === video) loading = null;
          start.setAttribute('aria-label', label);
          status.textContent = duration;
        }
      }
      const focused = document.activeElement === start;
      start.hidden = true;
      video.controls = true;
      if (focused) video.focus({ preventScroll: true });
      // Some mobile browsers require another gesture after an async fetch.
      video.play().catch(() => { video.controls = true; });
    });
    video.addEventListener('play', () => {
      if (loading && loading.video !== video) loading.controller.abort();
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
