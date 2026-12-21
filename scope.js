(() => {
  const canvas = document.querySelector('.scope-canvas');
  if (!canvas || !('IntersectionObserver' in window)) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scope = canvas.parentElement;
  const root = document.documentElement;
  const sampleRate = 240;
  const windowSeconds = 3.6;
  const windowTicks = Math.round(windowSeconds * sampleRate);
  const samples = new Float32Array(windowTicks + 1);
  const tau = 2 * Math.PI;
  const waveforms = [
    phase => Math.sin(tau * phase),
    phase => phase < .5 ? 1 : -1,
    (phase, duty) => phase < duty ? 1 : -1,
    phase => 1 - 4 * Math.abs(phase - .5),
    phase => 2 * phase - 1,
    phase => Math.sin(tau * 5 * phase) * Math.exp(-4 * phase)
  ];
  const range = (min, max) => min + Math.random() * (max - min);

  let remainingTypes = [];
  let type = -1;
  let wave;
  let nextChange = range(3, 7);
  let head = 0;
  let voltage = 0;
  let time = 0;
  let tick = 0;
  let width = 0;
  let height = 0;
  let pixelRatio = 0;
  let visible = false;
  let frame = 0;
  let lastFrame;

  function selectWave(start) {
    if (!remainingTypes.length) {
      remainingTypes = waveforms.map((_, index) => index);
      for (let i = remainingTypes.length - 1; i > 0; i--) {
        const j = Math.floor(range(0, i + 1));
        [remainingTypes[i], remainingTypes[j]] = [remainingTypes[j], remainingTypes[i]];
      }
      const last = remainingTypes.length - 1;
      if (remainingTypes[last] === type) {
        [remainingTypes[0], remainingTypes[last]] = [remainingTypes[last], remainingTypes[0]];
      }
    }
    type = remainingTypes.pop();
    wave = {
      start,
      phase: Math.random(),
      amplitude: range(.32, .72),
      frequency: range(.78, 1.65),
      duty: Math.random() < .5 ? range(.16, .36) : range(.64, .84)
    };
  }

  function acquire(at) {
    if (at >= nextChange) {
      selectWave(at);
      nextChange = at + range(3, 7);
    }
    const phase = (wave.phase + (at - wave.start) * wave.frequency) % 1;
    const target = wave.amplitude * waveforms[type](phase, wave.duty);
    // A short rise time keeps the leading edge continuous through signal changes.
    voltage += (target - voltage) * .58;
    samples[head] = voltage;
    head = (head + 1) % samples.length;
  }

  selectWave(-windowSeconds);
  for (let i = -windowTicks; i <= 0; i++) acquire(i / sampleRate);

  function draw() {
    const right = width - Math.min(10, width * .025);
    const spacing = right / windowTicks;
    const offset = (time * sampleRate - tick) * spacing;
    const center = height / 2;
    const scale = height * .45;

    ctx.clearRect(0, 0, width, height);
    ctx.beginPath();
    ctx.moveTo(-offset, center - samples[head] * scale);
    for (let i = 1; i <= windowTicks; i++) {
      ctx.lineTo(i * spacing - offset, center - samples[(head + i) % samples.length] * scale);
    }
    ctx.globalAlpha = .15;
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.globalAlpha = .76;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const x = right - offset;
    const y = center - voltage * scale;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, tau);
    ctx.globalAlpha = .19;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 2.15, 0, tau);
    ctx.globalAlpha = .96;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function resize() {
    width = scope.clientWidth;
    height = scope.clientHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (!width || !height) return;

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(scope).getPropertyValue('--accent').trim();
    ctx.lineJoin = ctx.lineCap = 'round';
    if (scope.classList.contains('is-live')) draw();
  }

  function isRunning() {
    return visible && width > 0 && height > 0 && !document.hidden &&
      root.dataset.world === 'engineer' && root.dataset.motion === 'full';
  }

  function animate(now) {
    frame = 0;
    if (!isRunning()) {
      lastFrame = undefined;
      return;
    }

    if (pixelRatio !== Math.min(window.devicePixelRatio || 1, 2)) resize();
    if (lastFrame !== undefined) time += Math.min((now - lastFrame) / 1000, .1);
    lastFrame = now;
    const nextTick = Math.floor(time * sampleRate);
    while (tick < nextTick) acquire(++tick / sampleRate);
    draw();
    if (canvas.hidden) {
      canvas.hidden = false;
      scope.classList.add('is-live');
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    if (isRunning()) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = undefined;
    }
  }

  function updateSize() {
    resize();
    sync();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(scope);
  if ('ResizeObserver' in window) new ResizeObserver(updateSize).observe(scope);
  window.addEventListener('resize', updateSize);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('zeus:world', updateSize);
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  updateSize();
})();
