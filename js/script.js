/* PriorityFixa — interactions, automation and effects */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Missing images: show a tidy fallback ---------- */
  $$('img').forEach((img) => {
    const fail = () => {
      const brand = img.closest('.brand');
      if (brand) brand.classList.add('logo-missing');
      else if (img.parentElement) img.parentElement.classList.add('img-missing');
    };
    if (img.complete && img.naturalWidth === 0) fail();
    img.addEventListener('error', fail);
  });

  /* ---------- Year ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Mobile menu ---------- */
  const toggle = $('.menu-toggle');
  const nav = $('#main-nav');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });

  /* ---------- Scroll: header, progress bar, back-to-top, process line ---------- */
  const header = $('.site-header');
  const progress = $('.scroll-progress');
  const toTop = $('.to-top');
  const processLine = $('.process-line');
  const processFill = $('.process-track span');
  const steps = $$('.process-step');
  let lastY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);

    header.classList.toggle('scrolled', y > 20);
    const goingDown = y > lastY;
    header.classList.toggle('hidden', goingDown && y > 500 && !nav.classList.contains('open'));
    lastY = y;

    toTop.classList.toggle('show', y > 900);

    if (processLine) {
      const r = processLine.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the line enters at 85% of the viewport, 1 when it reaches 40%
      const t = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.45)));
      if (processFill) processFill.style.setProperty('--progress', t.toFixed(3));
      steps.forEach((s, i) => s.classList.toggle('lit', t >= i / (steps.length - 1) - 0.02));
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => revealIO.observe(el));

  /* ---------- Active nav link ---------- */
  const links = $$('.main-nav a[href^="#"]:not(.nav-cta)');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => navIO.observe(s));
  const hero = $('#home');
  if (hero) navIO.observe(hero); // clears the highlight when back at the top

  /* ---------- Count-up numbers ---------- */
  const fmt = new Intl.NumberFormat('en-KE');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = Number(el.dataset.count);
      if (reduceMotion) { el.textContent = fmt.format(end); return; }
      const dur = 1400;
      const start = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = fmt.format(Math.round(end * eased));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- Rotating headline word ---------- */
  const word = $('.rotator-word');
  if (word && !reduceMotion) {
    const words = ['coaches.', 'trainers.', 'speakers.', 'events.', 'schools.', 'churches.'];
    let i = 0;
    setInterval(async () => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      word.classList.add('out');
      await sleep(450);
      word.textContent = words[i];
      word.classList.remove('out');
      word.classList.add('pre');
      void word.offsetWidth; // restart transition from below
      word.classList.remove('pre');
    }, 2600);
  }

  /* ---------- Auto-playing M-Pesa checkout demo ---------- */
  const screen = $('[data-demo]');
  if (screen) {
    const typeEl = $('[data-type]', screen);
    const receiptEl = $('[data-receipt]', screen);
    const pins = $$('.stk-pin span', screen);
    const ok = $('.stk-ok', screen);
    const chips = $$('.float-chip');
    const placeholder = typeEl.textContent;
    const receiptDefault = receiptEl.textContent;
    const number = '0712 345 678';

    const receipt = () => {
      const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
      let s = 'T';
      for (let k = 0; k < 9; k++) s += c[Math.floor(Math.random() * c.length)];
      return 'Receipt ' + s;
    };

    if (reduceMotion) {
      // Show the finished state without motion
      typeEl.textContent = number;
      screen.dataset.step = '4';
      chips.forEach((c) => c.classList.add('on'));
    } else {
      let visible = false;
      let wake = null;
      const waitVisible = () => (visible && !document.hidden) ? Promise.resolve() : new Promise((r) => { wake = r; });
      const resume = () => { if (visible && !document.hidden && wake) { wake(); wake = null; } };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; resume(); }, { threshold: 0.3 }).observe(screen);
      document.addEventListener('visibilitychange', resume);

      const run = async () => {
        for (;;) {
          await waitVisible();
          // reset
          screen.dataset.step = '0';
          typeEl.textContent = placeholder;
          receiptEl.textContent = receiptDefault;
          pins.forEach((p) => p.classList.remove('on'));
          chips.forEach((c) => c.classList.remove('on'));
          await sleep(1200);

          // 1 — type phone number
          screen.dataset.step = '1';
          typeEl.textContent = '';
          for (const ch of number) { typeEl.textContent += ch; await sleep(ch === ' ' ? 60 : 95); }
          await sleep(500);

          // 2 — tap Pay
          screen.dataset.step = '2';
          await sleep(1300);

          // 3 — M-Pesa prompt, PIN entry
          screen.dataset.step = '3';
          await sleep(700);
          for (const p of pins) { p.classList.add('on'); await sleep(260); }
          ok.classList.add('press');
          await sleep(220);
          ok.classList.remove('press');
          await sleep(350);

          // 4 — paid
          receiptEl.textContent = receipt();
          screen.dataset.step = '4';
          await sleep(500);
          chips[0] && chips[0].classList.add('on');
          await sleep(600);
          chips[1] && chips[1].classList.add('on');
          await sleep(3800);
        }
      };
      run();
    }
  }

  /* ---------- Pointer effects (desktop only) ---------- */
  if (finePointer && !reduceMotion) {
    // Cursor glow
    const glow = $('.cursor-glow');
    let gx = 0, gy = 0, tx = 0, ty = 0, glowOn = false;
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!glowOn) { glowOn = true; gx = tx; gy = ty; document.body.classList.add('has-pointer'); loop(); }
    }, { passive: true });
    const loop = () => {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.setProperty('--cx', gx + 'px');
      glow.style.setProperty('--cy', gy + 'px');
      requestAnimationFrame(loop);
    };

    // Spotlight cards
    $$('.spot').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
    });

    // 3D tilt
    $$('.tilt').forEach((el) => {
      const max = el.classList.contains('phone-wrap') ? 10 : 6;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = 'transform 0.1s';
        el.style.transform = `perspective(1000px) rotateY(${px * max}deg) rotateX(${-py * max}deg)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = '';
      });
    });

    // Magnetic buttons
    $$('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.25) + 'px');
        btn.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.35) + 'px');
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.setProperty('--mx', '0px');
        btn.style.setProperty('--my', '0px');
      });
    });
  }
})();
