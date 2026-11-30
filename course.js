// Staying on course: a dot travels the planned line from today to your goal, through Coach's blocks. Days push it off
// the line; Phase nudges it back, and once a week a check pulses on the trail. It arrives, rests, and runs again.
// Shows the whole trail, without motion, for visitors who ask for reduced motion.
(() => {
  const svg = document.getElementById('course');
  if (!svg) return;
  const NS = 'http://www.w3.org/2000/svg';
  const X0 = 20, X1 = 770, Y = 80, DAYS = 28;

  // The way it actually goes: a little wind every day, a nudge back toward the line, a couple of bigger gusts.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pts = [[X0, Y]];
  let y = Y, v = 0;
  for (let k = 1; k < DAYS; k++) {
    const gust = k >= 8 && k <= 10 ? -9 : k >= 17 && k <= 19 ? 8 : 0;
    v = v * 0.55 + (rnd() - 0.5) * 9 + gust - (y - Y) * 0.42;
    y = Math.max(Y - 44, Math.min(Y + 44, y + v));
    pts.push([X0 + (X1 - X0) * k / DAYS, y]);
  }
  pts.push([X1, Y]);

  // A smooth curve through the days (Catmull-Rom as cubic Béziers).
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  const trail = svg.querySelector('.trail'), you = svg.querySelector('.you'), goal = svg.querySelector('.goal');
  trail.setAttribute('d', d);
  const len = trail.getTotalLength();
  trail.style.strokeDasharray = `${len} ${len}`;

  // Weekly checks, where the trail crosses each seventh day.
  const lengthAtX = x => { let lo = 0, hi = len; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; (trail.getPointAtLength(m).x < x ? lo = m : hi = m); } return lo; };
  const checks = [7, 14, 21].map(k => {
    const at = lengthAtX(pts[k][0]), p = trail.getPointAtLength(at);
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'check'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 5);
    svg.insertBefore(c, you);
    return { at, c };
  });

  const place = L => {
    const p = trail.getPointAtLength(L);
    you.setAttribute('cx', p.x); you.setAttribute('cy', p.y);
    trail.style.strokeDashoffset = len - L;
  };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    place(len); checks.forEach(k => k.c.classList.add('seen')); return;
  }

  const RUN = 9000, REST = 1800, FADE = 600;
  let start = null, running = false, raf = 0;
  const frame = t => {
    if (start === null) start = t;
    const e = t - start;
    if (e < RUN) {
      const L = len * (e / RUN);
      place(L);
      svg.classList.remove('fading');
      for (const k of checks) if (L >= k.at && !k.c.classList.contains('seen')) k.c.classList.add('seen', 'pulse');
    } else if (e < RUN + REST) {
      place(len); goal.classList.add('pulse');
    } else if (e < RUN + REST + FADE) {
      svg.classList.add('fading');
    } else {
      start = t; goal.classList.remove('pulse');
      checks.forEach(k => k.c.classList.remove('seen', 'pulse'));
    }
    if (running) raf = requestAnimationFrame(frame);
  };
  place(0);
  new IntersectionObserver(es => {
    const on = es.some(x => x.isIntersecting);
    if (on && !running) { running = true; start = null; raf = requestAnimationFrame(frame); }
    if (!on && running) { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0.3 }).observe(svg);
})();
