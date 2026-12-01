// Scrolling card strips on the homepages ([data-marquee]). A hidden copy of the list
// closes the loop. Without this script, or with reduced motion, the list stays the
// static grid from event-cards.css. Button labels come from data-pause-label and
// data-resume-label so the same file serves the Italian and English pages.
(function () {
    if (!window.matchMedia) { return; }
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelectorAll('[data-marquee]').forEach(function (marquee) {
        var list = marquee.querySelector('.events-strip__list');
        if (!list) { return; }
        var copy = list.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('inert', '');
        copy.querySelectorAll('a').forEach(function (link) { link.setAttribute('tabindex', '-1'); });
        marquee.appendChild(copy);
        var toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'initiatives-marquee__toggle';
        // Two strips share the same button text: tie each button to its section title.
        var section = marquee.closest('[aria-labelledby]');
        if (section) { toggle.setAttribute('aria-describedby', section.getAttribute('aria-labelledby')); }
        marquee.parentNode.insertBefore(toggle, marquee);
        var pause = marquee.getAttribute('data-pause-label') || 'Metti in pausa';
        var resume = marquee.getAttribute('data-resume-label') || 'Riprendi lo scorrimento';
        function label() {
            toggle.textContent = marquee.classList.contains('is-paused') ? resume : pause;
        }
        toggle.addEventListener('click', function () {
            marquee.classList.toggle('is-paused');
            label();
        });
        // Focus stops the loop so the focused card can be scrolled into view; reset on the way out.
        marquee.addEventListener('focusout', function (event) {
            if (!marquee.contains(event.relatedTarget)) { marquee.scrollLeft = 0; }
        });
        function apply() {
            var moving = !still.matches;
            marquee.classList.toggle('is-moving', moving);
            copy.hidden = !moving;
            toggle.hidden = !moving;
        }
        label();
        apply();
        if (still.addEventListener) { still.addEventListener('change', apply); } else if (still.addListener) { still.addListener(apply); }
    });
})();
