/* PriorityFixa — motion and automation add-on.
   Load after js/script.js. It adds behaviour on top of the existing page
   and leaves the menu and scroll reveals to script.js. */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const WHATSAPP = 'https://wa.me/254739685458?text=Hi%2C%20I%27d%20like%20to%20talk%20about%20a%20website%20for%20my%20business.';

  /* ---------- Safety net: never leave the page blank ----------
     style.css hides .reveal sections until js/script.js adds "visible".
     If script.js is missing or stops with an error, show every section
     straight away instead of leaving the page empty. */
  const showAll = () => document.querySelectorAll('.reveal:not(.visible)').forEach((el) => el.classList.add('visible'));
  window.addEventListener('error', (e) => {
    if (e.filename && /\/js\/script\.js/.test(e.filename)) showAll();
  });
  setTimeout(() => {
    // 2 seconds in: if something on screen is still hidden, script.js did not do its job.
    const stuck = Array.from(document.querySelectorAll('.reveal:not(.visible)')).some((el) => {
      const r = el.getBoundingClientRect();
      return r.top < innerHeight && r.bottom > 0 && getComputedStyle(el).opacity === '0';
    });
    if (stuck) showAll();
  }, 2000);

  /* ---------- Injected helpers: progress bar, WhatsApp button, back to top ---------- */
  const progress = document.createElement('div');
  progress.className = 'fx-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.prepend(progress);

  const fab = document.createElement('a');
  fab.className = 'fx-fab';
  fab.href = WHATSAPP;
  fab.target = '_blank';
  fab.rel = 'noopener';
  fab.setAttribute('aria-label', 'Message PriorityFixa on WhatsApp');
  fab.innerHTML = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>';
  document.body.append(fab);

  const toTop = document.createElement('button');
  toTop.className = 'fx-top';
  toTop.type = 'button';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = '<i class="fa-solid fa-arrow-up" aria-hidden="true"></i>';
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  document.body.append(toTop);

  /* ---------- On scroll: progress bar, header shadow, back-to-top ---------- */
  const header = $('.site-header');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--fx-p', max > 0 ? (y / max).toFixed(4) : 0);
    if (header) header.classList.toggle('fx-scrolled', y > 10);
    toTop.classList.toggle('show', y > 800);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- Underline the menu link for the section on screen ---------- */
  const links = $$('.main-nav a[href^="#"]:not(.nav-cta)');
  const watched = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const hero = $('#home');
  if (hero) watched.push(hero);
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('fx-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  watched.forEach((s) => navIO.observe(s));

  /* ---------- Prices count up when they come into view ----------
     The real price stays in the page text; the moving number is drawn over it by CSS (data-fx-now),
     so search engines and link previews never read a part-way price. */
  const fmt = new Intl.NumberFormat('en-KE');
  $$('.package-price').forEach((el) => {
    el.innerHTML = el.innerHTML.replace(/(\d[\d,]*)/, (m) => `<span class="fx-count" data-fx-to="${m.replace(/,/g, '')}">${m}</span>`);
  });
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = Number(el.dataset.fxTo);
      if (reduceMotion || !end) return;
      const dur = 1300;
      let start = null; // first frame's own time: performance.now() can be later than it, which made prices negative
      let done = false;
      const tick = (now) => {
        if (done) return;
        if (start === null) start = now;
        const k = Math.min(1, (now - start) / dur);
        el.dataset.fxNow = fmt.format(Math.round(end * (1 - Math.pow(1 - k, 4))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      // Always show the real price at the end, even if the browser stops drawing frames part-way
      setTimeout(() => { done = true; delete el.dataset.fxNow; }, dur + 200);
    });
  }, { threshold: 0.6 });
  $$('.fx-count').forEach((el) => countIO.observe(el));

  /* ---------- "How it works": the highlighted step moves along by itself ---------- */
  const steps = $$('.process-step');
  if (steps.length && !reduceMotion) {
    const original = steps.findIndex((s) => s.classList.contains('active'));
    let timer = null;
    let i = 0;
    const show = (n) => steps.forEach((s, k) => s.classList.toggle('active', k === n));
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) {
        i = 0; show(i);
        timer = setInterval(() => { i = (i + 1) % steps.length; show(i); }, 2200);
      } else if (!e.isIntersecting && timer) {
        clearInterval(timer); timer = null;
        if (original >= 0) show(original);
      }
    }, { threshold: 0.5 }).observe($('.process-line') || steps[0]);
  }

  /* ---------- Gentle lift on cards (desktop) ----------
     Uses the separate CSS "translate" property through the Web Animations API,
     so it never overrides the hover styles already in style.css. */
  if (canHover && !reduceMotion) {
    $$('.service-card, .sample-card, .pricing-card, .project-browser').forEach((el) => {
      const lift = (to) => el.animate(
        [{ translate: getComputedStyle(el).translate === 'none' ? '0 0' : getComputedStyle(el).translate }, { translate: to }],
        { duration: 350, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
      el.addEventListener('pointerenter', () => lift('0 -6px'));
      el.addEventListener('pointerleave', () => lift('0 0'));
    });
  }

  /* ---------- Headline arrives word by word ----------
     Words are wrapped only while they move, then the original heading is put
     back, so search engines and screen readers always get the normal text. */
  const headline = $('.hero h1');
  if (headline && !reduceMotion && headline.animate) {
    const original = headline.innerHTML;
    const words = [];
    const wrap = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) { wrap(child); return; }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const parts = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) { parts.append(part); return; }
          const word = document.createElement('fx-word'); // not a span: style.css colours those orange
          word.textContent = part;
          words.push(word);
          parts.append(word);
        });
        child.replaceWith(parts);
      });
    };
    wrap(headline);
    const moves = words.map((word, n) => word.animate(
      [{ opacity: 0, transform: 'translateY(0.55em)' }, { opacity: 1, transform: 'none' }],
      { duration: 750, delay: 120 + n * 75, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
    ));
    Promise.allSettled(moves.map((move) => move.finished)).then(() => { headline.innerHTML = original; });
  }

  /* ---------- Soft light follows the mouse across the package cards ---------- */
  if (canHover && !reduceMotion) {
    $$('.pricing-card').forEach((card) => {
      card.classList.add('fx-spot');
      card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--fx-x', `${(e.clientX - box.left).toFixed(0)}px`);
        card.style.setProperty('--fx-y', `${(e.clientY - box.top).toFixed(0)}px`);
      });
    });
  }

  /* ---------- Online shop video ----------
     Loads and plays only while it is on screen. Visitors can pause it, and it
     waits for a tap if their device asks for less motion or less data. */
  const shopVideo = $('.shop-video video');
  if (shopVideo && 'IntersectionObserver' in window) {
    const saveData = navigator.connection && navigator.connection.saveData;
    let wanted = !reduceMotion && !saveData;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'shop-video-toggle';
    const icon = document.createElement('i');
    icon.setAttribute('aria-hidden', 'true');
    toggle.append(icon);
    const label = () => {
      icon.className = `fa-solid ${shopVideo.paused ? 'fa-play' : 'fa-pause'}`;
      toggle.setAttribute('aria-label', shopVideo.paused ? 'Play video' : 'Pause video');
    };
    const play = () => shopVideo.play().catch(label); // some phones block it in low-power mode
    shopVideo.removeAttribute('controls');
    shopVideo.muted = true;
    shopVideo.after(toggle);
    ['play', 'pause'].forEach((type) => shopVideo.addEventListener(type, label));
    toggle.addEventListener('click', () => {
      wanted = shopVideo.paused;
      if (wanted) play(); else shopVideo.pause();
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) shopVideo.pause();
      else if (wanted) play();
    }, { threshold: 0.35 }).observe(shopVideo);
    label();
  }

  /* ---------- Phone floats gently ---------- */
  const phone = $('.phone');
  if (phone && !reduceMotion && phone.animate) {
    phone.animate([{ translate: '0 0' }, { translate: '0 -10px' }], {
      duration: 3500, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out',
    });
  }

  /* ---------- Auto-playing M-Pesa checkout demo ---------- */
  const screen = $('.phone-screen');
  if (screen) {
    const numberEl = $('.phone-field span', screen);
    const pay = $('.phone-pay', screen);
    const receiptEl = $('.phone-done small', screen);
    if (!numberEl || !pay) return;

    screen.classList.add('fx-demo');

    // Typing target + caret
    const placeholder = numberEl.textContent;
    const typed = document.createElement('span');
    typed.textContent = placeholder;
    const caret = document.createElement('i');
    caret.className = 'fx-caret';
    numberEl.textContent = '';
    numberEl.append(typed, caret);

    // Pay button: normal label + "Check your phone…" state
    const payText = pay.textContent.trim();
    pay.innerHTML = `<span class="fx-pay-label">${payText}</span><span class="fx-pay-wait"><span class="fx-spinner"></span> Check your phone&hellip;</span>`;

    // M-Pesa prompt overlay
    const stk = document.createElement('div');
    stk.className = 'fx-stk';
    stk.setAttribute('aria-hidden', 'true');
    stk.innerHTML = `
      <div class="fx-stk-card">
        <p class="fx-stk-title">M-PESA</p>
        <p>Pay <b>KES 6,500</b> to <b>YOUR BUSINESS</b>?</p>
        <p>Enter M-PESA PIN</p>
        <div class="fx-stk-pin"><span></span><span></span><span></span><span></span></div>
        <div class="fx-stk-ok">OK</div>
      </div>`;
    screen.append(stk);
    const pins = $$('.fx-stk-pin span', stk);
    const ok = $('.fx-stk-ok', stk);
    const receiptDefault = receiptEl ? receiptEl.textContent : '';
    const number = '0712 345 678';

    const fakeReceipt = () => {
      const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
      let s = 'T';
      for (let k = 0; k < 9; k++) s += c[Math.floor(Math.random() * c.length)];
      return 'Receipt ' + s;
    };

    if (reduceMotion) {
      screen.dataset.fxStep = '4';
      return;
    }

    let visible = false;
    let wake = null;
    const ready = () => visible && !document.hidden;
    const waitUntilVisible = () => ready() ? Promise.resolve() : new Promise((r) => { wake = r; });
    const resume = () => { if (ready() && wake) { wake(); wake = null; } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; resume(); }, { threshold: 0.3 }).observe(screen);
    document.addEventListener('visibilitychange', resume);

    (async () => {
      for (;;) {
        await waitUntilVisible();

        // 0 — order shown, empty number
        screen.dataset.fxStep = '0';
        typed.textContent = placeholder;
        if (receiptEl) receiptEl.textContent = receiptDefault;
        pins.forEach((p) => p.classList.remove('on'));
        await sleep(1400);

        // 1 — buyer types their number
        screen.dataset.fxStep = '1';
        typed.textContent = '';
        for (const ch of number) { typed.textContent += ch; await sleep(ch === ' ' ? 60 : 95); }
        await sleep(500);

        // 2 — taps Pay with M-Pesa
        screen.dataset.fxStep = '2';
        await sleep(1300);

        // 3 — M-Pesa prompt, enters PIN
        screen.dataset.fxStep = '3';
        await sleep(700);
        for (const p of pins) { p.classList.add('on'); await sleep(250); }
        ok.classList.add('press');
        await sleep(200);
        ok.classList.remove('press');
        await sleep(350);

        // 4 — payment received
        if (receiptEl) receiptEl.textContent = fakeReceipt();
        screen.dataset.fxStep = '4';
        await sleep(4200);
      }
    })();
  }
})();
