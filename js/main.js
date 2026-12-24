// Folder desktop: each #hash opens the matching window, so links and the back button work.
const root = document.documentElement;
const wins = [...document.querySelectorAll('.win')];
const phone = matchMedia('(max-width: 760px)');
let zTop = 10;

// Build each window's file list from its articles
for (const win of wins) {
  const files = win.querySelector('.files');
  if (!files) continue;
  const panes = [...win.querySelectorAll('article')];
  const show = (name) => {
    panes.forEach((p) => (p.hidden = p.dataset.file !== name));
    files.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === name));
    win.querySelector('.panes').scrollTop = 0;
  };
  for (const p of panes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.dataset.file;
    b.addEventListener('click', () => show(p.dataset.file));
    files.append(b);
  }
  show(panes[0].dataset.file);
}

const icon = (win) => document.querySelector(`.icon[href="#${win.id}"]`);
const isOpen = (win) => win.classList.contains('open');
const frontWindow = () => wins.filter(isOpen).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];

function place(win) {
  // Cascade new windows from the centre, always fully on screen
  const step = (wins.filter(isOpen).length - 1) * 32;
  const x = (innerWidth - win.offsetWidth) / 2 + step;
  const y = (innerHeight - win.offsetHeight) / 2 + step;
  win.style.left = Math.max(8, Math.min(x, innerWidth - win.offsetWidth - 8)) + 'px';
  win.style.top = Math.max(8, Math.min(y, innerHeight - win.offsetHeight - 8)) + 'px';
}

function openWin(win) {
  const fresh = !isOpen(win);
  win.classList.add('open');
  icon(win).classList.add('open');
  win.style.zIndex = ++zTop;
  if (fresh) place(win);
  root.classList.add('reading');
  win.querySelector('h2').focus({ preventScroll: true });
}

function closeWin(win) {
  win.classList.remove('open');
  icon(win).classList.remove('open');
  const next = phone.matches ? null : frontWindow();
  if (phone.matches) wins.filter(isOpen).forEach((w) => { w.classList.remove('open'); icon(w).classList.remove('open'); });
  if (!next) root.classList.remove('reading');
  history.pushState(null, '', next ? '#' + next.id : location.pathname + location.search);
  (next ? next.querySelector('h2') : icon(win)).focus({ preventScroll: true });
}

function route() {
  const win = wins.find((w) => '#' + w.id === location.hash);
  if (win) return openWin(win);
  wins.filter(isOpen).forEach((w) => { w.classList.remove('open'); icon(w).classList.remove('open'); });
  root.classList.remove('reading');
}

document.querySelectorAll('.icon[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    route();
  }));

for (const win of wins) {
  win.querySelector('.x').addEventListener('click', (e) => { e.preventDefault(); closeWin(win); });
  win.addEventListener('pointerdown', () => { win.style.zIndex = ++zTop; });

  // Drag by the title bar
  const bar = win.querySelector('.bar');
  bar.addEventListener('pointerdown', (e) => {
    if (phone.matches || e.button || e.target.closest('.x')) return;
    const dx = e.clientX - win.offsetLeft, dy = e.clientY - win.offsetTop;
    bar.setPointerCapture(e.pointerId);
    const move = (m) => {
      win.style.left = Math.max(120 - win.offsetWidth, Math.min(m.clientX - dx, innerWidth - 120)) + 'px';
      win.style.top = Math.max(0, Math.min(m.clientY - dy, innerHeight - 46)) + 'px';
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), { once: true });
  });
}

addEventListener('keydown', (e) => { if (e.key === 'Escape' && frontWindow()) closeWin(frontWindow()); });
addEventListener('popstate', route);
addEventListener('hashchange', route);
addEventListener('resize', () => { if (!phone.matches) wins.filter(isOpen).forEach(place); });
route();
