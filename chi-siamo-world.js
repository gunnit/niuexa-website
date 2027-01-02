/* Scroll-world configuration for chi-siamo.html — "La nostra storia".
   Six clay-diorama scenes, no connector clips: scene changes are dissolves.
   Every leg after the first was rendered as a "fly-through" that opens on the
   desk shot the first leg ends on, pushes through the monitor and only then
   flies to its own scene — so each of those legs is trimmed to start after that
   opening, and its still poster is the first scrubbed frame. */
(function () {
  'use strict';

  var SECTIONS = [
    {
      id: 'origine', label: 'Chi siamo', accent: '#1F64AE',
      still: 'img/storia/origine.webp', clip: 'img/storia/vid/origine.mp4',
      scroll: 1.7, linger: 0.35,
      eyebrow: 'Niuexa',
      cta: { primary: { label: 'Conosci i fondatori', href: '#fondatori' } }
    },
    {
      id: 'nascita', label: 'Fondazione', accent: '#237DA6',
      still: 'img/storia/nascita.webp', clip: 'img/storia/vid/nascita.mp4',
      trim: 1.917,
      scroll: 1.5, linger: 0.4,
      eyebrow: 'La fondazione',
      title: 'Da Torino a Milano.',
      body: 'I primi progetti di automazione risalgono al 2024. Nel 2026 è nata NIUEXA S.R.L., con sede legale a Torino e un ufficio a Milano.',
      tags: ['Milano', 'Torino']
    },
    {
      id: 'persone', label: 'Persone', accent: '#06B6D4',
      still: 'img/storia/persone.webp', clip: 'img/storia/vid/persone.mp4',
      trim: 1.333,
      scroll: 1.5, linger: 0.4,
      eyebrow: 'Le persone',
      title: 'Chi c’è dietro il lavoro.',
      body: 'Gregor Maric e Roberto Botto, e un team che unisce competenza tecnologica e capacità di far crescere i prodotti sul mercato.',
      tags: ['Gregor Maric', 'Roberto Botto', 'Gruppo LBBG']
    },
    {
      id: 'metodo', label: 'Metodo', accent: '#0E9C9A',
      still: 'img/storia/metodo.webp', clip: 'img/storia/vid/metodo.mp4',
      trim: 1.25,
      scroll: 1.4, linger: 0.35,
      eyebrow: 'Il metodo',
      title: 'Come valutiamo un progetto AI.',
      body: 'Misuriamo il tempo e gli errori di un’attività ripetitiva. Dopo una prova con il team, confrontiamo i risultati per decidere se estendere l’automazione.',
      tags: ['Assessment', 'Pilota', 'Roll-out']
    },
    {
      id: 'aula', label: 'Formazione', accent: '#2C8A4C',
      still: 'img/storia/aula.webp', clip: 'img/storia/vid/aula.mp4',
      trim: 1.083,
      scroll: 1.4, linger: 0.35,
      eyebrow: 'La formazione',
      title: 'Formazione sul lavoro quotidiano.',
      body: 'Nei corsi Niuexa i partecipanti provano l’AI sui propri processi e imparano a controllare le risposte prima di usarle con un cliente.',
      tags: ['Workshop', 'Team', 'In presenza o online']
    },
    {
      id: 'impatto', label: 'Impatto', accent: '#43AE68',
      still: 'img/storia/impatto.webp', clip: 'img/storia/vid/impatto.mp4',
      trim: 1.125,
      scroll: 1.9, linger: 0.45,
      eyebrow: 'L’impatto',
      title: 'Come misuriamo i risultati.',
      body: 'Per esempio, per un ordine ricevuto via email contiamo i minuti di lavoro e le correzioni necessarie. Nel costo per ordine includiamo anche il tempo dedicato alla verifica.',
      tags: ['Obiettivi', 'Indicatori', 'Misura'],
      cta: {
        primary: { label: 'Raccontaci la tua esigenza', href: 'contatti.html' },
        secondary: { label: 'Verifica la visibilità AI', href: 'consulenza-aeo-geo.html' }
      }
    }
  ];

  // Keep the static introduction for small windows, touch and reduced motion.
  var standardPage = window.matchMedia('(max-width: 860px), (max-height: 610px), (hover: none) and (pointer: coarse), (prefers-reduced-motion: reduce)');

  function start() {
    var host = document.getElementById('storia-world');
    if (!host || typeof window.mountScrollWorld !== 'function') return;

    if (standardPage.matches) {
      // Mark it so the CSS can collapse the wrapper; never mount the engine.
      document.documentElement.classList.add('storia-no-world');
      return;
    }

    var hero = document.querySelector('.about-hero');
    var content = hero.querySelector('.hero-content');
    var title = content.querySelector('h1');
    var answer = content.querySelector('.hero-subtitle');

    mountScrollWorld(host, {
      nav: false,              // the site's own navbar is the only nav
      atmosphere: true,
      crossfade: 0.35,         // scene changes are dissolves, not frame-matched cuts
      hint: 'Scorri per la nostra storia',
      sections: SECTIONS,
      connectors: []           // architecture A: the legs are the journey
    });

    // Silent decorative footage accompanies the chapter text. All six stills
    // have the same intrinsic size. Keep these details local to this film.
    var stage = host.querySelector('.sw-stage');
    stage.setAttribute('aria-hidden', 'true');
    stage.querySelectorAll('.sw-scene__still').forEach(function (poster) {
      poster.width = 1600;
      poster.height = 900;
    });

    // Reuse the actual heading and answer so the desktop story starts with
    // the same single h1 as mobile, including when the viewport changes.
    var chapter = host.querySelector('.sw-copy');
    var actions = chapter.querySelector('.sw-copy__cta');
    function placeIntro() {
      var plain = standardPage.matches;
      wrap.hidden = plain;
      hero.hidden = !plain;
      title.className = plain ? 'hero-title' : 'sw-copy__title';
      answer.className = plain ? 'hero-subtitle' : 'sw-copy__body';
      if (plain) content.append(title, answer);
      else actions.before(title, answer);
      // A resize event may run before the media query change, when the
      // hidden wrapper has no height. Measure it again after restoring it.
      mark();
    }

    /* Every layer the engine builds is position:fixed, so once the flight is
       over they would keep painting on top of the article content below.
       Flag the wrapper as soon as its bottom clears the viewport. */
    var wrap = host.parentElement;
    var ticking = false;
    function mark() {
      ticking = false;
      var past = host.getBoundingClientRect().bottom <= 0;
      wrap.classList.toggle('is-past', past);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(mark); }
    }, { passive: true });
    window.addEventListener('resize', mark);
    standardPage.addEventListener('change', placeIntro);
    placeIntro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
