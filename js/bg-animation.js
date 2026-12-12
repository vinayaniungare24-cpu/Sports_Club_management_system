(() => {
  if (typeof document === 'undefined' || document.querySelector('.rally-bg-canvas')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'rally-bg-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = 0;
  let lastTime = 0;

  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let scrollShift = 0;

  const sportTypes = ['basketball', 'cricket', 'football', 'tennis', 'shuttlecock'];
  let items = [];
  let rallyArcs = [];

  const createScene = () => {
    const area = width * height;
    const itemCount = Math.max(12, Math.min(24, Math.round(area / 62000)));
    items = Array.from({ length: itemCount }, (_, idx) => {
      const kind = sportTypes[idx % sportTypes.length];
      return {
        kind,
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 34,
        vy: -14 - Math.random() * 24,
        size: 17 + Math.random() * 14,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.65,
        depth: 0.5 + Math.random() * 0.7,
        alpha: 0.22 + Math.random() * 0.14,
        pulse: Math.random() * Math.PI * 2,
      };
    });

    const arcCount = Math.max(3, Math.min(6, Math.round(width / 320)));
    rallyArcs = Array.from({ length: arcCount }, (_, idx) => ({
      xFrac: (idx + 0.5) / arcCount,
      yFrac: 0.24 + (idx % 3) * 0.24,
      span: 180 + Math.random() * 140,
      arcHeight: 55 + Math.random() * 45,
      speed: 0.35 + Math.random() * 0.25,
      phase: idx * 1.4,
    }));
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createScene();
  };

  const drawCourtMarkings = (t) => {
    const px = (pointer.x - 0.5) * 18;
    const py = (pointer.y - 0.5) * 14;
    const offsetY = (scrollShift * 0.06) % 160;

    ctx.save();
    ctx.translate(px, py - offsetY * 0.3);
    ctx.strokeStyle = 'rgba(35, 107, 101, 0.12)';
    ctx.lineWidth = 1.6;

    // Center court circle & halfway line
    const cx = width * 0.5;
    const cy = height * 0.5;
    const centerRadius = Math.min(width, height) * 0.22;

    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, centerRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, centerRadius * 0.26, 0, Math.PI * 2);
    ctx.stroke();

    // Left and right court key arcs gently breathing
    const arcPulse = 1 + Math.sin(t * 0.7) * 0.03;
    const keyR = Math.min(width, height) * 0.28 * arcPulse;

    ctx.beginPath();
    ctx.arc(0, cy, keyR, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(width, cy, keyR, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();

    // Subtle cricket pitch rectangle in upper-right/lower-left rhythm
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(222, 152, 46, 0.14)';
    ctx.strokeRect(cx - centerRadius * 0.48, cy - centerRadius * 0.2, centerRadius * 0.96, centerRadius * 0.4);
    ctx.restore();
  };

  const drawRallyArcs = (t) => {
    const px = (pointer.x - 0.5) * 26;
    const py = (pointer.y - 0.5) * 20;

    for (const arc of rallyArcs) {
      const startX = arc.xFrac * width - arc.span * 0.5 + px;
      const endX = startX + arc.span;
      const baseY = arc.yFrac * height + py;
      const ctrlX = (startX + endX) * 0.5;
      const ctrlY = baseY - arc.arcHeight;

      // Dashed trajectory curve
      ctx.save();
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -t * 36 * arc.speed;
      ctx.strokeStyle = 'rgba(35, 107, 101, 0.20)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, baseY);
      ctx.stroke();
      ctx.restore();

      // Animated tracer dot moving back and forth along the rally arc
      const u = 0.5 + 0.5 * Math.sin(t * arc.speed * 1.8 + arc.phase);
      const inv = 1 - u;
      const dotX = inv * inv * startX + 2 * inv * u * ctrlX + u * u * endX;
      const dotY = inv * inv * baseY + 2 * inv * u * ctrlY + u * u * baseY;

      ctx.fillStyle = 'rgba(222, 152, 46, 0.45)';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(222, 152, 46, 0.16)';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawBasketball = (r) => {
    ctx.fillStyle = 'rgba(222, 140, 56, 0.14)';
    ctx.strokeStyle = 'rgba(186, 104, 34, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-r * 0.72, 0, r * 0.76, -0.78, 0.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.72, 0, r * 0.76, Math.PI - 0.78, Math.PI + 0.78);
    ctx.stroke();
  };

  const drawCricketBall = (r) => {
    ctx.fillStyle = 'rgba(196, 68, 62, 0.12)';
    ctx.strokeStyle = 'rgba(166, 54, 48, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stitched seam across the ball
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-r * 0.28, 0, r * 0.92, -0.95, 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.28, 0, r * 0.92, Math.PI - 0.95, Math.PI + 0.95);
    ctx.stroke();
    ctx.restore();
  };

  const drawFootball = (r) => {
    ctx.fillStyle = 'rgba(35, 107, 101, 0.12)';
    ctx.strokeStyle = 'rgba(18, 61, 48, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner pentagon + panel seams
    const pr = r * 0.42;
    ctx.fillStyle = 'rgba(18, 61, 48, 0.22)';
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(a) * pr;
      const py = Math.sin(a) * pr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * pr, Math.sin(a) * pr);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
  };

  const drawTennisBall = (r) => {
    ctx.fillStyle = 'rgba(146, 198, 56, 0.18)';
    ctx.strokeStyle = 'rgba(72, 134, 48, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-r * 0.78, 0, r * 0.72, -0.82, 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.78, 0, r * 0.72, Math.PI - 0.82, Math.PI + 0.82);
    ctx.stroke();
  };

  const drawShuttlecock = (r) => {
    ctx.fillStyle = 'rgba(47, 117, 90, 0.14)';
    ctx.strokeStyle = 'rgba(35, 107, 101, 0.42)';
    ctx.lineWidth = 1.5;

    // Feather skirt cone
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, -r * 0.65);
    ctx.lineTo(r * 0.75, -r * 0.65);
    ctx.lineTo(r * 0.28, r * 0.38);
    ctx.lineTo(-r * 0.28, r * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Feather ribs
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.65);
    ctx.lineTo(-r * 0.12, r * 0.38);
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(0, r * 0.38);
    ctx.moveTo(r * 0.35, -r * 0.65);
    ctx.lineTo(r * 0.12, r * 0.38);
    ctx.stroke();

    // Cork base
    ctx.fillStyle = 'rgba(222, 152, 46, 0.32)';
    ctx.beginPath();
    ctx.arc(0, r * 0.44, r * 0.28, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  };

  const drawSportItem = (item, t) => {
    const px = (pointer.x - 0.5) * 30 * item.depth;
    const py = (pointer.y - 0.5) * 24 * item.depth;
    const r = item.size * (0.94 + Math.sin(t * 1.4 + item.pulse) * 0.06);

    ctx.save();
    ctx.translate(item.x + px, item.y + py);
    ctx.rotate(item.angle);
    ctx.globalAlpha = item.alpha;

    if (item.kind === 'basketball') drawBasketball(r);
    else if (item.kind === 'cricket') drawCricketBall(r);
    else if (item.kind === 'football') drawFootball(r);
    else if (item.kind === 'tennis') drawTennisBall(r);
    else drawShuttlecock(r);

    ctx.restore();
  };

  const renderFrame = (now, animate = true) => {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    const t = now * 0.001;

    pointer.x += (pointer.tx - pointer.x) * 0.07;
    pointer.y += (pointer.ty - pointer.y) * 0.07;

    ctx.clearRect(0, 0, width, height);
    drawCourtMarkings(t);
    drawRallyArcs(t);

    for (const item of items) {
      if (animate) {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.angle += item.spin * dt;

        if (item.y < -45) item.y = height + 45;
        if (item.y > height + 45) item.y = -45;
        if (item.x < -45) item.x = width + 45;
        if (item.x > width + 45) item.x = -45;
      }
      drawSportItem(item, t);
    }
  };

  const tick = (now) => {
    renderFrame(now, true);
    rafId = window.requestAnimationFrame(tick);
  };

  const start = () => {
    window.cancelAnimationFrame(rafId);
    lastTime = 0;
    if (reducedMotionQuery.matches) {
      renderFrame(performance.now(), false);
      return;
    }
    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', () => {
    resize();
    if (reducedMotionQuery.matches) renderFrame(performance.now(), false);
  }, { passive: true });

  window.addEventListener('pointermove', (event) => {
    if (width <= 0 || height <= 0) return;
    pointer.tx = event.clientX / width;
    pointer.ty = event.clientY / height;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    scrollShift = window.scrollY || 0;
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      window.cancelAnimationFrame(rafId);
    } else {
      start();
    }
  });

  if (reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', start);
  }

  resize();
  start();
})();
