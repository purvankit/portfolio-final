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

// Skills map: what each skill did in each project
const used = {
  'Wazuh (SIEM)': { 'soc-home-lab': 'Collects every log and runs my 13 detection rules' },
  'Sysmon': { 'soc-home-lab': 'Records what programs do on the Windows machines' },
  'Sigma': { 'soc-home-lab': 'A copy of my rules that other tools can read' },
  'MITRE ATT&CK': { 'soc-home-lab': 'My rules cover 12 of its techniques' },
  'Log analysis': { 'soc-home-lab': 'Traced each attack through Windows and AWS logs', 'can-bus': 'Found floods and replays in a recording', 'iot-on-aws': 'Found a rejected attack in the AWS logs' },
  'Incident response': { 'soc-home-lab': '3 incident reports and one automatic block' },
  'Windows Server': { 'soc-home-lab': 'Runs the domain controller' },
  'Active Directory': { 'soc-home-lab': 'The company network that I attack and defend' },
  'Linux': { 'soc-home-lab': 'Kali is the attacking machine', 'sdn-substation': 'The whole testbed runs on Ubuntu' },
  'VirtualBox': { 'soc-home-lab': 'Keeps the lab network isolated', 'sdn-substation': 'Hosts the testbed machine' },
  'TCP/IP': { 'soc-home-lab': 'Planned the lab network and its addresses', 'iot-on-aws': 'Encrypted MQTT from every device', 'sdn-substation': 'Captured and checked traffic from every run' },
  'SDN': { 'sdn-substation': 'The controller decides which messages may pass' },
  'ESP32': { 'can-bus': 'The boards that talk on the bus' },
  'AWS': { 'soc-home-lab': 'Sends its sign-in records to the lab', 'iot-on-aws': 'Runs the whole platform' },
  'Docker': { 'soc-home-lab': 'Runs Wazuh', 'iot-on-aws': 'Packages the detector' },
  'Terraform': { 'iot-on-aws': 'Defines all of the infrastructure' },
  'Python': { 'can-bus': 'Records the bus and finds the attacks', 'iot-on-aws': 'The detector and the simulated devices', 'sdn-substation': 'The controller, the attacks and the analysis' },
  'SQL': {},
  'Git': { 'soc-home-lab': 'Rules, reports and evidence', 'can-bus': 'Firmware and scripts', 'iot-on-aws': 'Every push is tested, scanned and deployed', 'sdn-substation': 'Code and results' },
};
const map = document.querySelector('.map');
const wires = map.querySelector('.wires');
const skills = [...map.querySelectorAll('.skill')];
const list = map.querySelector('.nodes');
const nodes = [...list.children];
const aside = document.querySelector('.aside');
let picked = [], started = false;

// On a phone the project list sits right under the group of the tapped skill
function placeList(skill) {
  const before = skill.getBoundingClientRect().top;
  if (phone.matches) skill.closest('.skills > div').after(list, aside);
  else if (list.parentNode !== map) { map.append(list); map.after(aside); }
  if (started) scrollBy({ top: skill.getBoundingClientRect().top - before, behavior: 'instant' });
}

function drawWires(animate) {
  const box = map.getBoundingClientRect();
  wires.innerHTML = '';
  if (phone.matches && new Set(picked.map((p) => p[0])).size > 1) return;
  for (const [skill, node] of picked) {
    const s = skill.getBoundingClientRect(), n = node.getBoundingClientRect();
    const x2 = n.left - box.left + 11, y2 = n.top - box.top + 22;
    let d;
    if (phone.matches) {
      // Behind the buttons to the gap beside the project list, then along the left edge into the dot
      const l = list.getBoundingClientRect(), dir = s.top < l.top ? 1 : -1;
      const x1 = s.left - box.left + s.width / 2, y1 = s.top - box.top + s.height / 2, edge = -9;
      const turn = (dir > 0 ? l.top : l.bottom) - box.top - 16 * dir, r = 10 * dir;
      d = `M${x1} ${y1}V${turn - r}Q${x1} ${turn} ${x1 - 10} ${turn}H${edge + 10}Q${edge} ${turn} ${edge} ${turn + r}V${y2 - r}Q${edge} ${y2} ${edge + 10} ${y2}H${x2}`;
    } else {
      const x1 = s.right - box.left - 4, y1 = s.top - box.top + s.height / 2, bend = Math.max(60, (x2 - x1) / 2);
      d = `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`;
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', node.classList[0]);
    if (animate) { path.setAttribute('pathLength', 1); path.setAttribute('stroke-dasharray', 1); }
    else path.style.animation = 'none';
    wires.prepend(path);
  }
}

function pick(pairs, chosen, note) {
  picked = pairs;
  skills.forEach((s) => { const on = s === chosen || pairs.some((p) => p[0] === s); s.classList.toggle('on', on); s.setAttribute('aria-pressed', on); });
  nodes.forEach((n) => {
    n.classList.toggle('on', n === chosen || pairs.some((p) => p[1] === n));
    n.querySelector('p').textContent = note(n);
  });
  aside.hidden = chosen.textContent !== 'SQL';
  // A project colours its skills. On a phone the colour is enough, as that many wires would be a tangle.
  skills.forEach((s) => (s.style.background = nodes.includes(chosen) && s.classList.contains('on') ? getComputedStyle(chosen).getPropertyValue('--c') : ''));
  drawWires(true);
}
const pickSkill = (s) => {
  const uses = used[s.textContent];
  placeList(s);
  pick(nodes.filter((n) => uses[n.dataset.project]).map((n) => [s, n]), s, (n) => uses[n.dataset.project] || '');
};
const pickProject = (n) => {
  const from = skills.filter((s) => used[s.textContent][n.dataset.project]);
  pick(from.map((s) => [s, n]), n, (m) => (m === n ? `Uses ${from.length} of these skills` : ''));
};
skills.forEach((s) => s.addEventListener('click', () => pickSkill(s)));
nodes.forEach((n) => n.querySelector('button').addEventListener('click', () => pickProject(n)));
new ResizeObserver(() => drawWires(false)).observe(map);
pickSkill(skills.find((s) => s.textContent === 'Python'));
started = true;
phone.addEventListener('change', () => placeList(skills.find((s) => s.classList.contains('on')) || skills[0]));
