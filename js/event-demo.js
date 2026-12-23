(() => {
  /* ---- Easy settings ---- */
  const NAME = 'James Kariuki';
  const AMOUNT = '2,500';                // the price, prompt and receipt amounts are in the HTML above
  const SPEED = 1;                       // 0.8 is slower, 1.2 is faster
  /* One entry per payment method. Headlines have two lines each; words between * are coloured. */
  const PHONE_FIELD = 'Phone';
  const METHODS = {
    mpesa: {
      field: 'M-Pesa phone number', row: PHONE_FIELD, value: '0712 345 678', brand: 'M-PESA', pin: 'Enter M-PESA PIN',
      heads: [['Let guests register and', 'pay by *M-Pesa*'], ['They enter their PIN.', '*That’s it.*']],
      end: ['M-Pesa', 'Paid straight to your own till.', 'No commission on tickets.', 'Demo with example names and payments'],
    },
    airtel: {
      field: 'Airtel phone number', row: PHONE_FIELD, value: '0733 000 000', brand: 'Airtel Money', pin: 'Enter Airtel Money PIN',
      heads: [['Let guests register and', 'pay by *Airtel Money*'], ['They enter their PIN.', '*That’s it.*']],
      end: ['Airtel Money', 'Paid into your own account.', 'We take no cut of your tickets.', 'Demo with example details. Provider fees apply.'],
    },
    paystack: {
      field: 'Email', row: 'Email', value: 'james@example.com', brand: 'Card', card: '4084 0840 8408 4081',
      heads: [['Let guests register and', '*pay their way*'], ['Card, M-Pesa or', '*Airtel Money*']],
      end: ['Paystack', 'Card, M-Pesa or Airtel Money.', 'Paid into your own account.', 'Demo with example details. Provider fees apply.'],
    },
  };
  const FIRST = ['Still tracking event', 'payments like this?'];
  const LAST_TWO = [['Payment confirmed.', '*No screenshots.*'], ['Your guest list', '*updates itself*']];

  const root = document.querySelector('.pfr');
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const out = (x) => 1 - Math.pow(1 - x, 3);
  const mix = (a, b, k) => a + (b - a) * k;

  const sheet = $('.pfr-sheet'), phone = $('.pfr-phone'), pen = $('.pfr-pen'), shadow = $('.pfr-shadow');
  const view = (n) => $(`[data-v="${n}"]`), form = view('form'), paid = view('paid'), list = view('list');
  const strokes = $$('.pfr-ink [data-ms]');
  const field = (n) => { const e = $(`[data-f="${n}"]`); return { e, s: e.querySelector('span'), c: e.querySelector('i') }; };
  const fName = field('name'), fTel = field('tel'), fAmt = field('amt');
  const dim = view('dim'), stk = view('stk'), ps = view('ps'), ways = $('.pfr-ways'), card = $('.pfr-card'), dots = $$('.pfr-pin i'), ok = $('.pfr-act .ok'), tap2 = $('.pfr-tap2');
  const btn = $('.pfr-b'), spin = $('.pfr-spin'), bt = $('.pfr-bt'), tap = $('.pfr-tap'), rows = $$('.pfr-l');
  $$('[data-out="name"]').forEach((e) => { e.textContent = NAME; });

  /* Handwritten words are uncovered along the pen's path; lines are drawn with a dash */
  const NS = 'http://www.w3.org/2000/svg';
  const words = strokes.map((s, i) => {
    if (!s.dataset.t) return null;
    const pts = s.dataset.t.split(' ').map((p) => p.split(',').map(Number));
    const c = document.createElementNS(NS, 'clipPath'), r = document.createElementNS(NS, 'rect');
    c.id = 'pfrC' + i; c.append(r); $('.pfr-ink defs').append(c);
    r.setAttribute('x', pts[0][0] - 12); r.setAttribute('y', 0); r.setAttribute('height', 440);
    s.setAttribute('clip-path', `url(#${c.id})`);
    return { pts, r };
  });
  let lens;
  const measure = () => {
    const w = $('.pfr-x').offsetWidth || 92, k = $('.pfr-k').offsetWidth || 44;
    $('[data-k="strike"]').setAttribute('d', `M39 245C${39 + w * .3} 238 ${39 + w * .6} 246 ${50 + w} 237`);
    let d = 'M41 300';
    for (let i = 1; i <= 15; i++) {          // zigzag across the misspelled name, then back over it
      const f = i <= 9 ? i / 9 : 1 - (i - 9) / 7;
      d += `L${(41 + (k + 5) * f + (i % 2 ? 3 : -2)).toFixed(1)} ${(i % 2 ? 287 + (i * 7) % 4 : 303 - (i * 5) % 4)}`;
    }
    $('[data-k="scribble"]').setAttribute('d', d);
    lens = strokes.map((s, i) => words[i] ? 0 : s.getTotalLength());
    strokes.forEach((s, i) => { if (!words[i]) s.style.strokeDasharray = `${lens[i]} ${lens[i] + 9}`; });
  };
  measure();
  if (document.fonts) document.fonts.ready.then(measure);

  /* ---- Timeline, in milliseconds ---- */
  let clock = 500;
  const INK = strokes.map((s) => { const a = clock + +s.dataset.gap; clock = a + +s.dataset.ms; return [a, clock]; });
  const LAST = INK.length - 1, SCR = INK[strokes.findIndex((s) => s.dataset.k === 'scribble')];
  const T1 = clock + 1300, N0 = T1 + 1600, N1 = N0 + NAME.length * 95, P0 = N1 + 450;
  let how, P1, A0, A1, TAP, STK, PICK, PIN, OK, PAID, LIST, END;   // set for each payment method in choose()

  const at = (i, k) => {
    if (words[i]) {
      const q = words[i].pts, f = k * (q.length - 1), n = Math.min(q.length - 2, Math.floor(f)), m = f - n;
      return [mix(q[n][0], q[n + 1][0], m), mix(q[n][1], q[n + 1][1], m)];
    }
    const p = strokes[i].getPointAtLength(lens[i] * k); return [p.x, p.y];
  };
  const pace = (i, t) => { const k = seg(t, ...INK[i]); return words[i] || strokes[i].dataset.k === 'scribble' ? k : ease(k); };
  const penAt = (t) => {
    const off = [330, 330];
    if (t < INK[0][0]) { const k = ease(seg(t, 500, INK[0][0])), b = at(0, 0); return [mix(off[0], b[0], k), mix(off[1], b[1], k), 1 - k]; }
    for (let i = 0; i <= LAST; i++) {
      if (t <= INK[i][1]) return [...at(i, pace(i, t)), 0];
      if (i < LAST && t < INK[i + 1][0]) {
        const k = ease(seg(t, INK[i][1], INK[i + 1][0])), a = at(i, 1), b = at(i + 1, 0);
        return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.sin(k * Math.PI) * .6];
      }
    }
    const k = ease(seg(t, INK[LAST][1] + 80, INK[LAST][1] + 750)), a = at(LAST, 1);
    return [mix(a[0], off[0], k), mix(a[1], off[1], k), k];
  };
  const show = (e, o) => { e.style.opacity = o; e.style.visibility = o > 0 ? 'visible' : 'hidden'; };
  const type = (f, text, t, a, b, from, to) => {
    f.s.textContent = text.slice(0, Math.floor(seg(t, a, b) * text.length + 1e-6));
    const on = t >= from && t < to;
    f.e.classList.toggle('on', on);
    f.c.style.visibility = on && (t > a && t < b || Math.floor(t / 450) % 2 === 0) ? 'visible' : 'hidden';
  };

  const render = (t) => {
    // paper list and pen
    const sIn = out(seg(t, 0, 500)), sOut = ease(seg(t, T1, T1 + 700));
    show(sheet, sIn * (1 - seg(t, T1 + 150, T1 + 480)));
    const jolt = Math.sin(seg(t, ...SCR) * Math.PI) * Math.sin(t * .05);   // paper shakes under the scribble
    sheet.style.transform = `translate(${-90 * sOut + jolt * 1.6}px,${mix(24, 0, sIn)}px) rotate(${-2 - 9 * sOut + jolt * .5}deg)`;
    strokes.forEach((s, i) => {
      const k = pace(i, t);
      if (words[i]) words[i].r.setAttribute('width', k < 1 ? Math.max(0, at(i, k)[0] - words[i].pts[0][0] + 13.5) : 400);
      else s.style.strokeDashoffset = lens[i] * (1 - k);
      s.style.visibility = k > 0 ? 'visible' : 'hidden';
    });
    const [x, y, lift] = penAt(t), po = seg(t, 500, 750) * (1 - seg(t, INK[LAST][1] + 500, INK[LAST][1] + 750));
    const rot = 34 + (x - 200) * .03;
    pen.setAttribute('transform', `translate(${x} ${y - lift * 14}) rotate(${rot})`);
    shadow.setAttribute('transform', `translate(${x + 3 + lift * 12} ${y + 2 + lift * 10}) rotate(${rot + 11})`);
    pen.style.opacity = shadow.style.opacity = po;

    // phone
    const pIn = out(seg(t, T1 + 430, T1 + 1050)), pOut = seg(t, END - 450, END);
    show(phone, pIn * (1 - pOut));
    phone.style.transform = `translateY(${mix(46, 0, pIn)}px)`;

    // form
    show(form, 1 - seg(t, PAID, PAID + 160));
    type(fName, NAME, t, N0, N1, N0 - 400, P0 - 250);
    type(fTel, how.value, t, P0, P1, P0 - 250, A0 - 250);
    type(fAmt, AMOUNT, t, A0, A1, A0 - 250, TAP - 100);
    const wait = t > TAP + 200;
    spin.style.display = wait ? 'block' : 'none';
    spin.style.transform = `rotate(${t * .45}deg)`;
    bt.textContent = t > OK + 150 ? 'Confirming…' : wait ? (how.card ? 'Opening checkout…' : 'Check your phone…') : 'Submit and pay';
    btn.style.transform = `scale(${1 - .05 * Math.sin(seg(t, TAP - 60, TAP + 240) * Math.PI)})`;
    tap.style.opacity = seg(t, TAP - 350, TAP - 120) * (1 - seg(t, TAP + 60, TAP + 320));
    tap.style.transform = `scale(${t < TAP ? mix(1.5, .85, ease(seg(t, TAP - 350, TAP))) : mix(.85, 1.8, seg(t, TAP, TAP + 320))})`;

    // phone prompt (four PIN dots, then OK) or the Paystack checkout (choose card, type it, pay)
    const up = out(seg(t, STK, STK + 300)), gone = seg(t, OK + 150, OK + 350), pop1 = how.card ? ps : stk;
    show(dim, up * (1 - gone)); show(stk, 0); show(ps, 0); show(pop1, up * (1 - gone));
    pop1.style.transform = `translateY(${mix(30, 0, up)}px) scale(${mix(.94, 1, up)})`;
    const press = (e, at) => {
      e.style.opacity = seg(t, at - 350, at - 120) * (1 - seg(t, at + 60, at + 300));
      e.style.transform = `scale(${t < at ? mix(1.5, .85, ease(seg(t, at - 350, at))) : mix(.85, 1.8, seg(t, at, at + 300))})`;
    };
    if (how.card) {
      const open = seg(t, PICK + 200, PICK + 420);
      show(ways, up * (1 - gone) * (1 - open)); show(card, up * (1 - gone) * open);
      ways.firstElementChild.classList.toggle('on', t > PICK - 40);
      press($('.pfr-tap3'), PICK); press($('.pfr-tap4'), OK);
      const typed = (sel, text, a, b) => { $(sel).textContent = text.slice(0, Math.floor(seg(t, a, b) * text.length + 1e-6)); };
      typed('[data-c="num"]', how.card, PIN, PIN + 1300);
      typed('[data-c="exp"]', '08 / 28', PIN + 1450, PIN + 1850);
      typed('[data-c="cvv"]', '•••', PIN + 2000, PIN + 2250);
    } else {
      dots.forEach((d, i) => d.classList.toggle('on', t >= PIN + i * 330));
      ok.classList.toggle('on', t > OK - 40);
      press(tap2, OK);
    }

    // payment completed
    show(paid, seg(t, PAID + 150, PAID + 400) * (1 - seg(t, LIST, LIST + 160)));
    const pop = seg(t, PAID + 150, PAID + 600);
    paid.firstElementChild.style.transform = `scale(${pop < 1 ? out(pop) * (1 + .15 * Math.sin(pop * Math.PI)) : 1})`;
    $('.pfr-ck').style.strokeDashoffset = 1 - out(seg(t, PAID + 450, PAID + 850));

    // list that fills itself in
    show(list, seg(t, LIST + 150, LIST + 400));
    const add = ease(seg(t, LIST + 900, LIST + 1400));
    rows.forEach((r, i) => { r.style.transform = `translateY(${i ? (i - 1 + add) * 56 : 0}px)`; });
    rows[0].style.opacity = seg(t, LIST + 1150, LIST + 1500);
    rows[0].firstElementChild.style.opacity = 1 - seg(t, LIST + 2000, LIST + 2900);
    $('.pfr-n').textContent = add > .5 ? '5' : '4';

  };

  /* The same cut as the social video: the paper part plays faster, then the closing screen */
  const FROM = 700, FORM = T1 + 300, FAST = 1.4, QUICK = 1.25, FORM_V = (FORM - FROM) / FAST;
  const toVideo = (a) => a < FORM ? (a - FROM) / FAST : FORM_V + (a - FORM) / QUICK;
  let STOP, STOP_V, TOTAL, marks, heads, shown;
  const cap = $('.pfr-cap'), stage = $('.pfr-stage'), end = $('.pfr-end');
  const headline = (lines) => lines.map((line) => {
    const row = document.createElement('span');
    line.split('*').forEach((x, i) => { const e = document.createElement(i % 2 ? 'b' : 'span'); e.textContent = x; row.append(e); });
    return row;
  });
  const choose = (name) => {
    how = METHODS[name];
    P1 = P0 + (how.card ? 1500 : how.value.length * 170); A0 = P1 + 450; A1 = A0 + AMOUNT.length * 190;
    TAP = A1 + 650; STK = TAP + 900; PICK = STK + 1700;
    PIN = how.card ? PICK + 700 : STK + 1300; OK = PIN + (how.card ? 3000 : 1900);
    PAID = OK + 1100; LIST = PAID + 3700; END = LIST + 3600;
    STOP = LIST + 3100; STOP_V = toVideo(STOP); TOTAL = STOP_V + 3300;
    marks = [0, T1 + 350, STK, PAID + 150, LIST + 150].map((a, i) => i ? toVideo(a) : 0);
    heads = [FIRST, ...how.heads, ...LAST_TWO].map(headline); shown = -1;
    root.dataset.pay = name;
    fTel.e.querySelector('small').textContent = how.field;
    $('[data-out="row"]').textContent = how.row;
    $('[data-out="tel"]').textContent = how.value;
    $$('[data-out="brand"]').forEach((e) => { e.textContent = how.brand; });
    $('[data-out="pin"]').textContent = how.pin || '';
    ['method', 'one', 'two', 'note'].forEach((k, i) => { $(`[data-end="${k}"]`).textContent = how.end[i]; });
    root.setAttribute('aria-label', `A paper list of event entries is marked by hand. Then a guest registers on a phone, pays with ${how.end[0]}, and appears on the list as paid.`);
    root.pfrTimes = { FORM_V, TOTAL, STK: toVideo(STK), PICK: toVideo(PICK), PIN: toVideo(PIN), OK: toVideo(OK), PAID: toVideo(PAID), LIST: toVideo(LIST), STOP_V };
  };
  const play = (v) => {
    render(v < FORM_V ? FROM + v * FAST : Math.min(STOP, FORM + (v - FORM_V) * QUICK));
    const c = marks.filter((m) => v >= m).length - 1, leave = seg(v, STOP_V, STOP_V + 350), enter = seg(v, STOP_V + 200, STOP_V + 550);
    if (c !== shown) { cap.replaceChildren(...heads[c]); shown = c; }
    cap.style.opacity = (c ? seg(v, marks[c], marks[c] + 220) : 1) * (1 - leave);
    show(stage, 1 - leave);
    show(end, enter);
    end.style.transform = `translateY(${(1 - enter) ** 2 * 18}px)`;
  };

  const tabs = [...document.querySelectorAll('.pfr-tabs button')];
  let t = 0, last = 0, seen = false, held = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  choose(root.dataset.pay || 'mpesa');
  tabs.forEach((b) => b.addEventListener('click', () => {      // skip the paper list and go straight to the phone
    tabs.forEach((x) => x.setAttribute('aria-pressed', x === b));
    choose(b.dataset.pay);
    t = FORM_V; play(still ? toVideo(PAID + 2000) : t);
  }));
  root.pfrSeek = (ms) => { held = true; play(ms); };

  /* Visitors who turned motion off see the finished payment */
  if (still) { play(toVideo(PAID + 2000)); return; }

  const frame = (now) => {
    if (!seen || held) return;
    t = (t + Math.max(0, Math.min(60, now - last)) * SPEED) % TOTAL; last = now;
    play(t); requestAnimationFrame(frame);
  };
  play(0);
  new IntersectionObserver(([e]) => {
    const was = seen; seen = e.isIntersecting;
    if (seen && !was) { last = performance.now(); requestAnimationFrame(frame); }
  }, { threshold: .2 }).observe(root);
})();
