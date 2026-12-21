(() => {
  const canvas = document.querySelector('#print-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const paper = document.createElement('canvas');
  const paperCtx = paper.getContext('2d');
  if (!paperCtx) return;

  const frame = canvas.parentElement;
  const root = document.documentElement;
  const label = document.querySelector('#print-name');
  const controls = document.querySelector('#print-controls');
  const shuffle = document.querySelector('#print-shuffle');
  const presets = { ink: 'Ink field', moire: 'Interference', plotter: 'Plotter' };
  const palette = ['#ffcf8b', '#fa9c62', '#fa6133', '#e74724', '#a7482f'];
  const width = 640;
  const height = 500;
  const tau = Math.PI * 2;
  let preset = 'ink';
  let seed = .72;
  let phase = 0;
  let visible = false;
  let ready = false;
  let frameId = 0;
  let lastDraw = 0;
  let point = { x: 0, y: 0 };
  let compact = false;

  function drawPaper() {
    paperCtx.setTransform(paper.width / width, 0, 0, paper.height / height, 0, 0);
    paperCtx.fillStyle = '#24130f';
    paperCtx.fillRect(0, 0, width, height);
    paperCtx.fillStyle = '#69412d';
    for (let y = 20; y < height; y += 23) {
      for (let x = 20; x < width; x += 23) paperCtx.fillRect(x, y, 1.1, 1.1);
    }
    paperCtx.strokeStyle = '#8e5237';
    paperCtx.lineWidth = .8;
    paperCtx.strokeRect(19.5, 19.5, 601, 461);
    paperCtx.beginPath();
    for (const [x, y] of [[38, 39], [602, 39], [38, 461], [602, 461]]) {
      paperCtx.moveTo(x - 5, y);
      paperCtx.lineTo(x + 5, y);
      paperCtx.moveTo(x, y - 5);
      paperCtx.lineTo(x, y + 5);
    }
    paperCtx.stroke();
  }

  function stroke(layer, color = palette[Math.min(4, Math.floor(layer * 5))]) {
    ctx.globalAlpha = .88 - .18 * layer;
    ctx.lineWidth = layer < .2 ? 1.18 : .87;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function ink(time) {
    const lines = compact ? 45 : 57;
    const segments = compact ? 117 : 156;
    for (let line = 0; line < lines; line++) {
      const r = line / (lines - 1);
      const drift = r * 1.05 + seed;
      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const u = i * tau / segments;
        const x = 310 + (140 + 76 * r) * Math.cos(u + drift * .37) +
          (26 + r * 39) * Math.sin(2 * u + time + drift) + 34 * Math.cos(3 * u + .8 * drift + point.x);
        const y = 239 + (84 + 59 * r) * Math.sin(u - .4 * drift) +
          (27 + 46 * r) * Math.sin(2 * u + 1.08 + time + drift) + 24 * Math.cos(3 * u + point.y);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      stroke(r);
    }
  }

  function moire(time) {
    for (let family = 0; family < 2; family++) {
      ctx.save();
      ctx.translate(320 + (family - .5) * 78 + point.x * 19, 248 + point.y * 19);
      ctx.rotate((family ? -.48 : .48) + time * .32);
      for (let line = 0; line < 30; line++) {
        const r = line / 29;
        ctx.beginPath();
        const offset = Math.sin(r * 4 + seed + time) * 20;
        ctx.ellipse(offset, 0, 64 + r * 155, 20 + r * 103, r * .13, 0, tau);
        stroke(r, family ? '#ff9c57' : '#fbdfab');
      }
      ctx.restore();
    }
  }

  function plotter(time) {
    for (let line = 0; line < 60; line++) {
      const r = line / 59;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const swell = Math.sin(Math.PI * u) ** 2;
        const x = 44 + 552 * u + Math.sin(r * tau + time * 1.1) * 16 * swell;
        const y = 80 + 339 * r + swell *
          (Math.sin(u * 14 + r * 7 + seed + time + point.x) * 58 + Math.cos(r * 6 + point.y) * 38);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      stroke(r, palette[(line + 1) % palette.length]);
    }
  }

  function draw(time) {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(paper, 0, 0, width, height);
    ({ ink, moire, plotter })[preset](time);
    ctx.globalAlpha = 1;
  }

  function resize() {
    const box = frame.getBoundingClientRect();
    if (!box.width || !box.height) return;
    compact = box.width < 550;
    const resolution = Math.min(devicePixelRatio || 1, compact ? 1.25 : 1.6);
    const pixelWidth = Math.max(1, Math.round(box.width * resolution));
    const pixelHeight = Math.max(1, Math.round(box.height * resolution));
    if (ready && canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = paper.width = pixelWidth;
    canvas.height = paper.height = pixelHeight;
    drawPaper();
    draw(phase);
    if (!ready) {
      ready = true;
      canvas.hidden = false;
      frame.querySelector('.print-fallback').hidden = true;
      controls.hidden = false;
      shuffle.hidden = false;
    }
  }

  function animating() {
    return visible && ready && !document.hidden && root.dataset.world === 'create' && root.dataset.motion === 'full';
  }

  function animate(now) {
    frameId = 0;
    if (!animating()) return;
    if (now - lastDraw >= 34) {
      phase += Math.min(60, now - lastDraw) * .00058;
      draw(phase);
      lastDraw = now;
    }
    frameId = requestAnimationFrame(animate);
  }

  function syncAnimation() {
    if (animating() && !frameId) {
      lastDraw = performance.now();
      frameId = requestAnimationFrame(animate);
    } else if (!animating() && frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  function refresh() {
    if (root.dataset.world === 'create') resize();
    syncAnimation();
  }

  function newVariation() {
    seed = Math.random() * tau;
    if (ready) draw(phase);
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-print]');
    if (!button) return;
    preset = button.dataset.print;
    controls.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    label.textContent = presets[preset];
    draw(phase);
  });
  shuffle.addEventListener('click', newVariation);
  canvas.addEventListener('click', newVariation);
  canvas.addEventListener('pointermove', event => {
    if (!animating() || event.pointerType !== 'mouse') return;
    point = { x: event.offsetX / canvas.clientWidth * 2 - 1, y: event.offsetY / canvas.clientHeight * 2 - 1 };
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { point = { x: 0, y: 0 }; });
  document.addEventListener('zeus:signal', () => { if (root.dataset.world === 'create') newVariation(); });
  document.addEventListener('zeus:world', refresh);
  document.addEventListener('visibilitychange', syncAnimation);
  new MutationObserver(syncAnimation).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    }, { threshold: .05 }).observe(frame);
  } else {
    visible = true;
  }
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(frame);
  else window.addEventListener('resize', refresh);
  refresh();
})();
