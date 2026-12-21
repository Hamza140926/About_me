const root = document.documentElement;
const hero = document.querySelector('.hero');
const heroCopy = document.querySelector('.hero-copy');
const heroTraces = document.querySelector('.hero-traces');
const zeusBadge = document.querySelector('#zeus-trigger');
const worldPanels = new Map(Array.from(document.querySelectorAll('[data-world-panel]'), panel => [panel.dataset.worldPanel, panel]));
const worldLinks = document.querySelectorAll('[data-world-link]');
const worldWipe = document.querySelector('#world-wipe');
const wipeLabel = document.querySelector('#wipe-label');
const homeWorld = document.querySelector('[data-home-world]');
const motionToggle = document.querySelector('#motion-toggle');
const motionIndicator = document.querySelector('#motion-indicator');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const scrollProgress = document.querySelector('#scroll-progress');
const uptime = document.querySelector('#uptime');
const clock = document.querySelector('#uptime-clock');
const cursor = document.querySelector('#cursor');
const cursorHud = document.querySelector('#cursor-hud');
const terminal = document.querySelector('#terminal-console');
const terminalSummary = terminal.querySelector('summary');
const commandInput = document.querySelector('#console-command');
const terminalLog = document.querySelector('#console-log');
const cursorLabels = { A: 'OPEN', BUTTON: 'PRESS', SUMMARY: 'UNLATCH', INPUT: 'TYPE' };

function readSetting(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch { /* The choice still applies here. */ }
}

let motionChoice = readSetting('zeus-motion');
const fullMotion = () => root.dataset.motion === 'full';
const canAnimate = () => fullMotion() && !document.hidden;
let transitionTimeout;
const glitchTimers = new WeakMap();

function glitch(element) {
  if (!canAnimate() || glitchTimers.has(element)) return;
  element.classList.add('is-glitching');
  glitchTimers.set(element, setTimeout(() => {
    element.classList.remove('is-glitching');
    glitchTimers.delete(element);
  }, 420));
}

function pulseCircuit() {
  if (!canAnimate()) return;
  clearTimeout(transitionTimeout);
  root.classList.add('mode-transition');
  transitionTimeout = setTimeout(() => root.classList.remove('mode-transition'), 610);
}

let worldSwapTimer;
let worldFinishTimer;
let pendingWorld;

function clearWorldWipe() {
  clearTimeout(worldSwapTimer);
  clearTimeout(worldFinishTimer);
  pendingWorld = undefined;
  worldWipe.classList.remove('is-switching');
  worldWipe.hidden = true;
  worldPanels.forEach(panel => panel.classList.remove('world-arrival'));
}

function activateWorld(world, target, focus) {
  const previous = root.dataset.world;
  if (world !== previous) {
    clearPointer();
    terminal.open = false;
    root.dataset.world = world;
    worldPanels.forEach((panel, name) => { panel.hidden = name !== world; });
    worldLinks.forEach(link => {
      if (link.dataset.worldLink === world) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    homeWorld.href = `#${world}`;
    document.querySelector('meta[name="theme-color"]').content = world === 'create' ? '#f2e8d7' : '#0b0f0c';
    saveSetting('zeus-mode', world);
    setRevealObservation();
    updateUptime();
    document.dispatchEvent(new Event('zeus:world'));
  }
  if (target) {
    target.scrollIntoView({ block: 'start' });
    if (focus) {
      const heading = target.matches('[data-world-panel]') ? target.querySelector('[tabindex="-1"]') :
        target.querySelector('h2') || target;
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  scheduleProgress();
}

function route({ initial = false, focus = false } = {}) {
  const hash = location.hash.slice(1);
  const target = hash ? document.getElementById(hash) : null;
  const targetWorld = target?.closest('[data-world-panel]')?.dataset.worldPanel;
  const previous = root.dataset.world;
  const saved = readSetting('zeus-mode') === 'create' ? 'create' : 'engineer';
  const nextWorld = targetWorld || previous || saved;
  const section = target || (initial || nextWorld !== previous ? worldPanels.get(nextWorld) : null);
  const changing = previous && nextWorld !== previous;
  clearWorldWipe();
  if (!initial && !changing && !focus) return;
  if (!changing || !canAnimate()) {
    activateWorld(nextWorld, section, focus);
    return;
  }

  const panel = worldPanels.get(nextWorld);
  pendingWorld = () => {
    activateWorld(nextWorld, section, focus);
    panel.classList.add('world-arrival');
    pulseCircuit();
  };
  worldWipe.dataset.next = nextWorld;
  wipeLabel.textContent = nextWorld === 'create' ? 'LOADING THE STUDIO' : 'HARDWARE DETECTED. COOPERATION PENDING.';
  worldWipe.hidden = false;
  worldWipe.classList.add('is-switching');
  worldSwapTimer = setTimeout(() => {
    pendingWorld?.();
    pendingWorld = undefined;
  }, 195);
  worldFinishTimer = setTimeout(() => {
    clearWorldWipe();
  }, 505);
}

function navigate(id) {
  if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
  route({ focus: true });
}

window.addEventListener('hashchange', () => route());
document.querySelectorAll('[data-world-link], [data-home-world]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    navigate(link.hash.slice(1));
  });
});
zeusBadge.hidden = false;
zeusBadge.addEventListener('click', () => {
  glitch(zeusBadge);
  pulseCircuit();
  document.dispatchEvent(new Event('zeus:signal'));
});

let progressFrame = 0;
function scheduleProgress() {
  if (progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    progressFrame = 0;
    const range = root.scrollHeight - root.clientHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
    scrollProgress.style.transform = `scaleX(${progress})`;
    if (fullMotion()) root.style.setProperty('--scroll-charge', Math.round(-progress * 220));
  });
}

window.addEventListener('scroll', scheduleProgress, { passive: true });
window.addEventListener('resize', scheduleProgress);
if ('ResizeObserver' in window) {
  new ResizeObserver(scheduleProgress).observe(document.body);
} else {
  document.addEventListener('toggle', scheduleProgress, true);
}
scheduleProgress();

let uptimeTimer;

function tickUptime() {
  const elapsed = Math.floor(performance.now() / 1000);
  const time = [Math.floor(elapsed / 3600), Math.floor(elapsed / 60) % 60, elapsed % 60];
  clock.textContent = time.map(value => String(value).padStart(2, '0')).join(':');
}

function updateUptime() {
  clearInterval(uptimeTimer);
  if (document.hidden || root.dataset.world === 'create' || uptime.getAttribute('aria-pressed') === 'true') return;
  tickUptime();
  uptimeTimer = setInterval(tickUptime, 1000);
}

uptime.addEventListener('click', () => {
  uptime.setAttribute('aria-pressed', String(uptime.getAttribute('aria-pressed') !== 'true'));
  updateUptime();
});
uptime.hidden = false;
updateUptime();

function prepareHeadline(heading) {
  const text = heading.textContent.trim();
  const spoken = document.createElement('span');
  spoken.className = 'visually-hidden';
  spoken.textContent = text;
  const visual = document.createElement('span');
  visual.className = 'title-glyphs';
  visual.dataset.text = text;
  visual.setAttribute('aria-hidden', 'true');
  let index = 0;
  text.split(' ').forEach((word, wordIndex) => {
    if (wordIndex) visual.append(' ');
    const group = document.createElement('span');
    group.className = 'title-word';
    for (const char of word) {
      const letter = document.createElement('span');
      letter.className = 'title-char';
      letter.textContent = char;
      letter.style.setProperty('--char', index++);
      group.append(letter);
    }
    visual.append(group);
  });
  heading.replaceChildren(spoken, visual);
}

function scramble(eyebrow) {
  if (!canAnimate() || eyebrow.dataset.scrambled) return;
  eyebrow.dataset.scrambled = 'true';
  const label = eyebrow.textContent;
  const stack = document.createElement('span');
  stack.className = 'eyebrow-text';
  const original = document.createElement('span');
  original.className = 'eyebrow-original';
  original.textContent = label;
  const noise = document.createElement('span');
  noise.className = 'eyebrow-noise';
  noise.setAttribute('aria-hidden', 'true');
  stack.append(original, noise);
  eyebrow.replaceChildren(stack);
  const glyphs = '!<>-_/[]{}=+*^?#0123456789ABCDEF';
  const started = performance.now();
  let lastFrame = -1;
  function render(now) {
    const elapsed = now - started;
    if (elapsed >= 470 || !canAnimate()) {
      stack.classList.remove('is-scrambling');
      noise.textContent = '';
      return;
    }
    const tick = Math.floor(elapsed / 48);
    if (tick !== lastFrame) {
      const revealed = Math.floor(label.length * elapsed / 470);
      noise.textContent = Array.from(label, (char, index) => index < revealed || char === ' ' ? char :
        glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
      stack.classList.add('is-scrambling');
      lastFrame = tick;
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

function prepareAtmosphere() {
  const particles = document.querySelector('#particles');
  for (let index = 0; index < 12; index++) {
    const particle = document.createElement('span');
    particle.className = 'particle';
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.setProperty('--size', `${2 + Math.random() * 2}px`);
    particle.style.setProperty('--flight', `${15 + Math.random() * 13}s`);
    particle.style.setProperty('--delay', `-${Math.random() * 20}s`);
    particle.style.setProperty('--drift', `${Math.random() * 50 - 25}px`);
    particles.append(particle);
  }
  document.querySelectorAll('.brand, .terminal-dots').forEach(element => {
    element.style.setProperty('--flicker-period', `${8 + Math.random() * 7}s`);
    element.style.setProperty('--flicker-delay', `-${Math.random() * 7}s`);
    element.classList.add('idle-flicker');
  });
  hero.classList.add('flicker-in');
  let delay = 90;
  document.querySelectorAll('[data-boot] .terminal-value').forEach(line => {
    const steps = line.textContent.length;
    const duration = steps * 22;
    line.style.setProperty('--boot-steps', steps);
    line.style.setProperty('--boot-delay', `${delay}ms`);
    line.style.setProperty('--boot-duration', `${duration}ms`);
    line.classList.add('is-booting');
    delay += duration + 95;
  });
}

const headingSelector = '.section-heading, .about .editorial-grid > div:first-child, .contact-grid > div:first-child';
const headings = document.querySelectorAll(headingSelector);
const revealTargets = `${headingSelector}, .about-copy, .pcb-card, .timeline, .combo-label, .creative-grid article`;
let revealObserver;
let atmosphereReady = false;

function setRevealObservation() {
  if (!('IntersectionObserver' in window)) return;
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        const element = entry.target;
        if (element === hero) {
          hero.classList.toggle('is-offscreen', !entry.isIntersecting);
          return;
        }
        const isHeading = element.matches(headingSelector);
        if (isHeading) {
          element.classList.toggle('is-departing', entry.boundingClientRect.top < 0 && entry.intersectionRatio < .48);
        }
        if (!entry.isIntersecting || element.classList.contains('is-revealed') || !canAnimate()) return;
        element.classList.add('is-revealed');
        if (isHeading || element.matches('.about-copy, .creative-grid article')) element.classList.add('is-entering');
        if (isHeading) glitch(element);
        if (isHeading) scramble(element.querySelector('.eyebrow'));
        if (!isHeading) observer.unobserve(element);
      });
    }, { threshold: [0, .2, .48] });
  }
  revealObserver.disconnect();
  if (!fullMotion()) return;
  revealObserver.observe(hero);
  document.querySelectorAll(revealTargets).forEach(element => {
    if (!element.classList.contains('is-revealed') || element.matches(headingSelector)) revealObserver.observe(element);
  });
}

let idleGlitchTimer;
const visibleSignals = new Map();
const glitchTargets = [zeusBadge, hero, ...document.querySelectorAll('.create-title, [data-ambient-glitch], .section-heading')];
if ('IntersectionObserver' in window) {
  const signalObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      target.classList.toggle('is-offscreen', !isIntersecting);
      if (isIntersecting && glitchTargets.includes(target)) visibleSignals.set(target, performance.now() + 3000 + Math.random() * 3500);
      else visibleSignals.delete(target);
    });
    scheduleIdleGlitch();
  }, { threshold: .18 });
  new Set([...glitchTargets, ...document.querySelectorAll('.pcb-card, .ticker, .boot-terminal, .timeline')]).forEach(target => signalObserver.observe(target));
}

function scheduleIdleGlitch() {
  clearTimeout(idleGlitchTimer);
  if (!canAnimate() || !visibleSignals.size) return;
  const next = Math.min(...visibleSignals.values());
  idleGlitchTimer = setTimeout(() => {
    const now = performance.now();
    const [target] = [...visibleSignals].sort((a, b) => a[1] - b[1])[0] || [];
    if (target) {
      if (!target.closest('[hidden]')) glitch(target);
      visibleSignals.set(target, now + 5500 + Math.random() * 5700);
      visibleSignals.forEach((due, element) => {
        if (due < now + 850) visibleSignals.set(element, now + 850 + Math.random() * 900);
      });
    }
    scheduleIdleGlitch();
  }, Math.max(0, next - performance.now()));
}

function applyMotion() {
  const enabled = motionChoice === 'full' || (motionChoice !== 'calm' && !reduceMotion.matches);
  root.dataset.motion = enabled ? 'full' : 'calm';
  motionToggle.setAttribute('aria-pressed', String(enabled));
  motionIndicator.textContent = enabled ? 'ON' : 'OFF';
  if (enabled && !atmosphereReady) {
    atmosphereReady = true;
    prepareAtmosphere();
    headings.forEach(section => prepareHeadline(section.querySelector('h2')));
    document.querySelectorAll('.pcb-card').forEach(card => {
      const scan = document.createElement('span');
      scan.className = 'pcb-scan';
      scan.setAttribute('aria-hidden', 'true');
      card.append(scan);
    });
  }
  if (!enabled) {
    clearPointer();
    pendingWorld?.();
    clearWorldWipe();
  }
  setRevealObservation();
  scheduleIdleGlitch();
  scheduleProgress();
}

motionToggle.addEventListener('click', () => {
  motionChoice = fullMotion() ? 'calm' : 'full';
  saveSetting('zeus-motion', motionChoice);
  applyMotion();
});
motionToggle.hidden = false;
reduceMotion.addEventListener('change', applyMotion);

let pointerFrame = 0;
let pendingPointer;
let cursorX;
let cursorY;
let nextX;
let nextY;
let cardSurface;
let buttonSurface;
let heroBounds;

function selectSurface(surface, element, reset) {
  if (surface?.element === element) return surface;
  if (surface) reset(surface.element);
  return element ? { element, bounds: element.getBoundingClientRect() } : undefined;
}

function resetCard(card) {
  card.classList.remove('is-tilted');
}

function resetButton(button) {
  button.style.removeProperty('--magnet-x');
  button.style.removeProperty('--magnet-y');
}

function resetParallax() {
  if (!heroBounds) return;
  heroBounds = undefined;
  hero.classList.remove('is-probing');
  hero.style.removeProperty('--probe-charge');
  [heroCopy, heroTraces].forEach(element => {
    element.style.removeProperty('--hero-x');
    element.style.removeProperty('--hero-y');
  });
}

function clearSurfaces() {
  cardSurface = selectSurface(cardSurface, null, resetCard);
  buttonSurface = selectSurface(buttonSurface, null, resetButton);
  resetParallax();
}

function clearPointer() {
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  pendingPointer = undefined;
  cursorX = undefined;
  cursor.classList.remove('is-visible');
  clearSurfaces();
}

function relativePointer(bounds) {
  return {
    x: Math.max(-.5, Math.min(.5, (nextX - bounds.left) / bounds.width - .5)),
    y: Math.max(-.5, Math.min(.5, (nextY - bounds.top) / bounds.height - .5))
  };
}

function updatePointerTargets(event) {
  const { clientX, clientY, target } = event;
  nextX = clientX;
  nextY = clientY;
  const interactive = target.closest('a, button, summary, input');
  const card = interactive ? null : target.closest('.pcb-card');
  const magnetic = target.closest('[data-magnetic]');
  const overHero = hero.contains(target);

  cardSurface = selectSurface(cardSurface, card, resetCard);
  buttonSurface = selectSurface(buttonSurface, magnetic, resetButton);
  if (overHero && !heroBounds) heroBounds = hero.getBoundingClientRect();
  if (!overHero) resetParallax();
  if (cardSurface) {
    const { x, y } = relativePointer(cardSurface.bounds);
    card.style.setProperty('--tilt-x', `${-7 * y}deg`);
    card.style.setProperty('--tilt-y', `${8 * x}deg`);
    card.classList.add('is-tilted');
  }
  if (buttonSurface) {
    const { x, y } = relativePointer(buttonSurface.bounds);
    magnetic.style.setProperty('--magnet-x', `${x * 13}px`);
    magnetic.style.setProperty('--magnet-y', `${y * 10}px`);
  }
  if (heroBounds) {
    const { x, y } = relativePointer(heroBounds);
    hero.classList.add('is-probing');
    hero.style.setProperty('--probe-charge', Math.round(-((x + .5) * 66 + (y + .5) * 34)));
    heroTraces.style.setProperty('--hero-x', `${-24 * x}px`);
    heroTraces.style.setProperty('--hero-y', `${-19 * y}px`);
    heroCopy.style.setProperty('--hero-x', `${9 * x}px`);
    heroCopy.style.setProperty('--hero-y', `${7 * y}px`);
  }
  cursor.classList.add('is-visible');
  cursor.classList.toggle('is-interactive', Boolean(interactive));
  cursor.classList.toggle('is-left', root.clientWidth - nextX < 105);
  cursor.classList.toggle('is-above', root.clientHeight - nextY < 40);
  const label = interactive ? cursorLabels[interactive.tagName] : card ? 'INSPECT' : 'READY';
  if (cursorHud.textContent !== label) cursorHud.textContent = label;
}

function renderPointer() {
  pointerFrame = 0;
  if (!canAnimate()) return;
  if (pendingPointer) {
    updatePointerTargets(pendingPointer);
    pendingPointer = undefined;
  }
  cursorX ??= nextX;
  cursorY ??= nextY;
  const settling = Math.abs(nextX - cursorX) + Math.abs(nextY - cursorY) > .65;
  cursorX = settling ? cursorX + (nextX - cursorX) * .23 : nextX;
  cursorY = settling ? cursorY + (nextY - cursorY) * .23 : nextY;
  cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
  if (settling) pointerFrame = requestAnimationFrame(renderPointer);
}

document.addEventListener('pointermove', event => {
  if (!canAnimate() || !finePointer.matches || event.pointerType !== 'mouse') return;
  pendingPointer = event;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(renderPointer);
}, { passive: true });
root.addEventListener('pointerleave', clearPointer);
window.addEventListener('blur', clearPointer);
window.addEventListener('scroll', clearSurfaces, { passive: true });
window.addEventListener('resize', clearPointer);
finePointer.addEventListener('change', clearPointer);
document.addEventListener('visibilitychange', () => {
  root.toggleAttribute('data-paused', document.hidden);
  if (document.hidden) clearPointer();
  updateUptime();
  scheduleIdleGlitch();
});
root.toggleAttribute('data-paused', document.hidden);
applyMotion();
route({ initial: true });

const inspections = new WeakMap();
document.querySelectorAll('.inspection').forEach(details => {
  const summary = details.querySelector('summary');
  const body = details.querySelector('.inspection-body');
  summary.addEventListener('click', event => {
    if (event.defaultPrevented || !canAnimate() || !body.animate) return;
    event.preventDefault();
    const previous = inspections.get(details);
    const opening = previous ? !previous.opening : !details.open;
    const from = details.open ? body.getBoundingClientRect().height : 0;
    previous?.animation.cancel();
    if (opening) details.open = true;
    const target = opening ? body.scrollHeight : 0;
    body.style.overflow = 'hidden';
    const animation = body.animate([{ height: `${from}px` }, { height: `${target}px` }], {
      duration: 240, easing: 'cubic-bezier(.2,.75,.3,1)'
    });
    inspections.set(details, { animation, opening });
    if (opening) pulseCircuit();
    animation.onfinish = () => {
      details.open = opening;
      body.style.overflow = '';
      inspections.delete(details);
    };
  });
});

const commandHistory = [];
let historyIndex = 0;
let historyDraft = '';
const consoleWelcome = 'Type help to see the local commands.';
const simulatedLogs = [
  '[Simulated debug log]',
  '[WARN] HC-SR04: no echo. Again.',
  '[ERROR] Arduino camera: negotiations unsuccessful.',
  '[INFO] Coffee dependency resolved.',
  '[INFO] Agribot: pending agricultural consultant.'
];

function appendLog(line, echo = false, follow = true) {
  const row = document.createElement('p');
  row.textContent = echo ? `$ ${line}` : line;
  if (echo) row.className = 'console-echo';
  terminalLog.append(row);
  if (terminalLog.children.length > 70) terminalLog.firstElementChild.remove();
  if (follow) terminalLog.scrollTop = terminalLog.scrollHeight;
}

function visitSection(id) {
  terminal.open = false;
  navigate(id);
  pulseCircuit();
}

const commands = new Map([
  ['help', () => ['help / whoami / projects / skills / experience', 'create / engineer / coffee / debug / agribot / camera / clear', 'Up and down recall commands. Escape minimizes this terminal.']],
  ['whoami', () => ['Hamza Slimani (ZEUS), fourth-year Computer Engineering student at ESPRIT.', 'Embedded Systems & IoT. Debugging since forever.']],
  ['projects', () => { visitSection('projects'); return ['Loading the bench notes.']; }],
  ['skills', () => { visitSection('skills'); return ['Stack and specs loaded.']; }],
  ['experience', () => { visitSection('experience'); return ['Loading career.log. Internship combo still at ×2.']; }],
  ['create', () => { visitSection('create'); return ['Loading the studio. Watch your step around the wet ink.']; }],
  ['engineer', () => { visitSection('engineer'); return ['Returning to the bench. Hardware detected. Cooperation pending.']; }],
  ['coffee', () => ['[Simulated] Coffee.exe running. Dependency resolved.']],
  ['debug', () => simulatedLogs],
  ['agribot', () => ['[Simulated] Agribot: archived concept. Pending agricultural consultant.']],
  ['camera', () => ['[Simulated] Arduino camera: negotiations unsuccessful. AutoCare desktop app still works.']],
  ['clear', () => { terminalLog.replaceChildren(); return []; }]
]);

document.querySelector('#console-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = commandInput.value.trim();
  if (!input) return;
  if (commandHistory.at(-1) !== input) commandHistory.push(input);
  if (commandHistory.length > 50) commandHistory.shift();
  historyIndex = commandHistory.length;
  historyDraft = '';
  commandInput.value = '';
  appendLog(input, true);
  const command = commands.get(input.toLowerCase());
  const lines = command ? command() : ['Unknown local command. Try help.'];
  lines.forEach(line => appendLog(line));
  if (terminal.open) commandInput.focus({ preventScroll: true });
});

commandInput.addEventListener('keydown', event => {
  if (!['ArrowUp', 'ArrowDown'].includes(event.key) || !commandHistory.length) return;
  event.preventDefault();
  if (historyIndex === commandHistory.length) historyDraft = commandInput.value;
  historyIndex = Math.max(0, Math.min(commandHistory.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
  commandInput.value = historyIndex === commandHistory.length ? historyDraft : commandHistory[historyIndex];
});

terminal.addEventListener('toggle', () => {
  if (!terminal.open) return;
  commandInput.focus();
  if (!terminalLog.children.length) appendLog(consoleWelcome, false, false);
  pulseCircuit();
});

document.addEventListener('keydown', event => {
  const shortcut = event.ctrlKey && event.code === 'Backquote' && !event.altKey && !event.metaKey;
  const escape = event.key === 'Escape' && terminal.open && terminal.contains(document.activeElement);
  if ((!shortcut && !escape) || event.repeat) return;
  event.preventDefault();
  if (shortcut && root.dataset.world === 'create') {
    navigate('terminal');
    return;
  }
  terminal.open = !terminal.open;
  if (!terminal.open) terminalSummary.focus();
  else if (shortcut) terminalSummary.scrollIntoView({ block: 'nearest' });
});
terminal.hidden = false;
