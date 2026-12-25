// "Run the attack": a short illustrated replay on the first page of each project.
// The nodes and links are plain HTML. This file moves the messages between them.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// Every time in the replays is multiplied by this: higher is slower
const SLOW = 1.6;
const pause = (ms) => new Promise((done) => setTimeout(done, ms * SLOW));

const scenes = {
  'soc-home-lab': async ({ say, send, light, tag }) => {
    say('Kali tries one password on many accounts.');
    await send(['kali', 'dc'], { n: 6, gap: 260, bad: true });
    await send(['dc', 'wazuh'], { n: 4, gap: 120 });
    light('wazuh');
    say('<b>0 s</b> Wazuh detects a password spray.');
    await pause(1300);
    await send(['kali', 'dc'], { bad: true });
    light('dc');
    say('<b>4.6 s</b> One password works.');
    await send(['dc', 'wazuh'], { n: 2 });
    await pause(900);
    await send(['wazuh', 'dc'], { n: 1 });
    tag('blocked', 49, 20);
    light('dc', false);
    say('<b>6.4 s</b> The attacker is blocked.');
    await send(['kali', [42, 20]], { n: 4, gap: 220, bad: true });
    say('That took <b>1.8 seconds</b> from the second alert, with nobody at the keyboard.');
  },

  'can-bus': async ({ say, send, light }) => {
    const top = [22, 50], far = [78, 50];
    say('Normal traffic is about <b>5 frames a second</b>.');
    send(['distance', top, 'bridge', 'pc'], { n: 4, gap: 520, ms: 1300 });
    await pause(260);
    await send(['motion', far, top, 'bridge', 'pc'], { n: 4, gap: 520, ms: 1300 });
    say('The bridge injects a flood of random frames.');
    light('bridge');
    send(['bridge', top, 'distance'], { n: 45, gap: 45, ms: 700, bad: true });
    send(['bridge', 'pc'], { n: 45, gap: 45, ms: 500, bad: true });
    await send(['bridge', top, far, 'motion'], { n: 45, gap: 45, ms: 1000, bad: true });
    light('bridge', false);
    light('pc');
    say('<b>112 frames a second.</b> The script flags anything from 100 up as a flood.');
  },

  'iot-on-aws': async ({ say, send, light, tag }) => {
    say('A real device sends its readings.');
    await send(['device', 'core', 'detector'], { n: 4, gap: 320, ms: 1100 });
    say('An attacker connects with a stolen certificate.');
    await send(['attacker', 'core'], { n: 1, ms: 1000, bad: true });
    tag('accepted', 78, 45);
    say('The certificate is real, so the login check lets it in.');
    await pause(1500);
    await send(['core', 'detector'], { n: 1, ms: 700, bad: true });
    light('detector');
    say('The detector sees a reading that is <b>physically impossible</b>.');
    await pause(1700);
    say('Alert raised in <b>under a tenth of a second</b>.');
  },

  'sdn-substation': async ({ say, send, light, tag }) => {
    say('Genuine messages pass through the switch.');
    await send(['relay', 'switch', 'subscriber'], { n: 3, gap: 380, ms: 1100 });
    say('A trusted device starts to send forged trips.');
    await send(['hijacked', 'switch', 'subscriber'], { n: 3, gap: 260, ms: 1000, bad: true });
    light('controller');
    say('The controller tells the switch to cut it off.');
    await send(['controller', 'switch'], { n: 1, ms: 700 });
    tag('cut off', 34, 69);
    await send(['hijacked', [31, 73]], { n: 8, gap: 150, ms: 400, bad: true });
    say('<b>2 to 3 forged messages</b> got through. In the weakest mode it was 14,761.');
  },
};

for (const scene of document.querySelectorAll('.scene')) {
  const stage = scene.querySelector('.stage');
  const button = scene.querySelector('.run');
  const line = scene.querySelector('.say');
  const idle = line.innerHTML;
  const node = (name) => stage.querySelector(`[data-node="${name}"]`);
  let run = 0;

  const clear = () => {
    stage.querySelectorAll('.dot, .tag').forEach((el) => el.remove());
    stage.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
  };

  button.addEventListener('click', async () => {
    const me = ++run;
    // A replay ends early if it is restarted or its window is closed
    const live = () => me === run && stage.offsetParent;
    const guard = (fn) => (...args) => {
      if (!live()) throw 'stopped';
      return fn(...args);
    };
    const place = (stop) => {
      if (Array.isArray(stop)) return stop;
      const { style } = node(stop);
      return [+style.getPropertyValue('--x'), +style.getPropertyValue('--y')];
    };
    const send = async (stops, { n = 1, gap = 200, ms = 700, bad = false } = {}) => {
      if (calm.matches) return pause(700);
      const at = stops.map(place);
      const far = [0];
      for (let i = 1; i < at.length; i++) far.push(far[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
      const frames = at.map(([x, y], i) => ({ left: x + '%', top: y + '%', offset: far[i] / far.at(-1) }));
      const flying = [];
      for (let i = 0; i < n && live(); i++) {
        const dot = document.createElement('i');
        dot.className = bad ? 'dot bad' : 'dot';
        stage.append(dot);
        flying.push(dot.animate(frames, { duration: ms * SLOW, fill: 'both' }).finished.then(() => dot.remove(), () => {}));
        await pause(gap);
      }
      await Promise.all(flying);
    };

    clear();
    button.lastChild.textContent = 'Restart';
    try {
      await scenes[scene.closest('.win').id]({
        say: guard((html) => (line.innerHTML = html)),
        light: guard((name, on = true) => node(name).classList.toggle('lit', on)),
        tag: guard((text, x, y) => {
          const el = document.createElement('span');
          el.className = 'tag';
          el.textContent = text;
          el.style.cssText = `--x:${x};--y:${y}`;
          stage.append(el);
        }),
        send: guard(send),
      });
      if (live()) button.lastChild.textContent = 'Run it again';
    } catch (e) {
      if (e !== 'stopped') throw e;
      if (me !== run) return;
      clear();
      line.innerHTML = idle;
      button.lastChild.textContent = 'Run the attack';
    }
  });
}

// Start lights: five come on one by one, then all go out after a random wait
const race = document.querySelector('.race');
const lamps = [...race.querySelectorAll('.lamps i')];
const go = race.querySelector('button');
const result = race.querySelector('.result');
let state = 'idle', timer, out = 0, ended = 0;

const lamp = (n) => lamps.forEach((l, i) => l.classList.toggle('on', i < n));
function startRace() {
  state = 'lights';
  go.textContent = 'Go!';
  result.textContent = 'Wait for the lights to go out.';
  let n = 0;
  const next = () => {
    lamp(++n);
    timer = setTimeout(n < 5 ? next : lightsOut, n < 5 ? 800 : 700 + Math.random() * 2300);
  };
  lamp(0);
  timer = setTimeout(next, 500);
}
function lightsOut() {
  lamp(0);
  state = 'out';
  // Counted from the moment the change is painted
  requestAnimationFrame(() => (out = performance.now()));
  out = performance.now();
}
function react() {
  clearTimeout(timer);
  const ms = performance.now() - out;
  result.innerHTML = state === 'out' ? `Your reaction time: <b>${(ms / 1000).toFixed(3)} s</b>` : '<b>Jump start.</b> The lights were still on.';
  lamp(0);
  state = 'idle';
  ended = performance.now();
  go.textContent = 'Try again';
}
go.addEventListener('pointerdown', () => { if (state !== 'idle') react(); });
go.addEventListener('click', (e) => {
  if (state !== 'idle') { if (e.detail === 0) react(); }
  // The click that follows the reaction itself must not start a new race
  else if (performance.now() - ended > 500) startRace();
});
