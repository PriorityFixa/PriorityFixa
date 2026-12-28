/* =====================================================================
   Smooth scrolling (Lenis) and scroll animations
   Load after lenis.min.js, both with "defer".

   - Smooths mouse-wheel and trackpad scrolling. Phones and tablets keep
     their normal touch scrolling, which is already smooth.
   - Fades the blocks listed in REVEAL gently into place as they arrive.
   - Does nothing for visitors who ask their device to reduce motion.
   - If this file or lenis.min.js fails to load, the page works as normal.
   ===================================================================== */
(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- Settings ---------- */

  // Lower = softer and slower to settle. Higher = closer to normal scrolling.
  const SMOOTHNESS = 0.12;

  // Blocks that fade up on scroll. Blocks that sit side by side follow each other.
  const REVEAL = [
    '.page-body > .container > section',
    '.cta-box',
  ];

  /* ---------- Smooth scrolling ---------- */

  if (window.Lenis) {
    // Lenis does the smoothing, so the browser's own version is switched off.
    document.documentElement.style.scrollBehavior = 'auto';

    const lenis = new window.Lenis({
      autoRaf: true,
      lerp: SMOOTHNESS,
      allowNestedScroll: true, // pop-ups and wide tables scroll by themselves
    });
    window.lenis = lenis;

    // When a menu or pop-up locks the page, pause smooth scrolling too.
    const syncLock = () => {
      if (getComputedStyle(document.body).overflowY === 'hidden') lenis.stop();
      else lenis.start();
    };
    new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
    syncLock();

    // Menu links glide to their section. The browser's own jump is cancelled so
    // the page doesn't flash to the section first. Keyboard users keep the
    // browser's jump, which also moves their focus.
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href*="#"]');
      if (!link || event.defaultPrevented || event.detail === 0 || event.button !== 0) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target === '_blank') return;
      if (link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;

      const id = decodeURIComponent(link.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target && id !== 'top') return;

      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, '', link.hash);
      // Wait a moment so a phone menu can close and unlock the page first.
      requestAnimationFrame(() => {
        syncLock();
        // Images that load on the way can push the section down, so aim once more on arrival.
        lenis.scrollTo(target || 0, { onComplete: () => lenis.scrollTo(target || 0) });
      });
    });
  }

  /* ---------- Scroll animations ---------- */

  if (!REVEAL.length || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const waiting = new Map();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const passed = entry.boundingClientRect.bottom < 0;
      if (!entry.isIntersecting && !passed) return;
      const animation = waiting.get(entry.target);
      observer.unobserve(entry.target);
      waiting.delete(entry.target);
      if (!animation) return;
      if (passed) animation.finish();
      else animation.play();
    });
  }, { rootMargin: '0px 0px -40px 0px' });

  const prepare = (root) => {
    const found = Array.from(root.querySelectorAll(REVEAL.join(','))).map((el) => ({ el, box: el.getBoundingClientRect() }));
    let row = null;
    let place = 0;

    found.forEach(({ el, box }) => {
      if (waiting.has(el) || !box.height) return;
      if (box.top < window.innerHeight) return; // already on screen: leave it alone

      // Side-by-side blocks start one after the other.
      const sameRow = row && row.parent === el.parentElement && Math.abs(row.top - box.top) < 4;
      place = sameRow ? place + 1 : 0;
      row = { parent: el.parentElement, top: box.top };

      // A paused animation holds the block at its first frame. Nothing is left
      // behind once it has played, so hover effects keep working.
      const animation = el.animate(
        [{ opacity: 0, translate: '0 28px' }, { opacity: 1, translate: '0 0' }],
        { duration: 700, delay: Math.min(place, 4) * 80, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
      );
      animation.pause();
      waiting.set(el, animation);
      observer.observe(el);
    });
  };

  prepare(document);


  // Printing shows the whole page.
  window.addEventListener('beforeprint', () => {
    waiting.forEach((animation, el) => { observer.unobserve(el); animation.finish(); });
    waiting.clear();
  });
})();
