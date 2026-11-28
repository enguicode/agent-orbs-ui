import { agents, mountOrbs, showAgent } from './shared.js';
// Tiny router for the mocks: #home, #home/<agent id> (single-card homes), #chat/<agent id>.
// replaceState keeps the mock out of the browser history, so the catalog's back button still leaves the viewer.
const screens = [...document.querySelectorAll('section[data-screen]')];
const home = screens.find(s => s.dataset.screen === 'home');
const chat = screens.find(s => s.dataset.screen === 'chat');
const ids = agents.map(a => a.id);
let featured = ids[0], shown = {};
function show() {
  const [want, id] = (location.hash.slice(1) || 'home').split('/');
  for (const s of screens) s.hidden = s.dataset.screen !== want;
  if (want === 'home' && home.dataset.cycle !== undefined) {
    featured = id || featured;
    if (shown.home !== featured) {
      showAgent(home, featured); shown.home = featured;
      const i = ids.indexOf(featured);
      for (const el of home.querySelectorAll('.pg')) el.textContent = `${i + 1} de ${ids.length}`;
      home.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    }
  }
  if (want === 'chat') { const a = id || featured; if (shown.chat !== a) { showAgent(chat, a); shown.chat = a; } }
  mountOrbs();
}
function go(hash) { history.replaceState(null, '', location.pathname + location.search + hash); show(); }
function cycle(dir) { go('#home/' + ids[(ids.indexOf(featured) + dir + ids.length) % ids.length]); }
const OPEN = /^(contest|abrir|respond|chat|entrar|gira|canal|◎)/i;
document.addEventListener('click', e => {
  const sec = e.target.closest('section[data-screen]');
  if (!sec) return;
  if (swiped) return; // the click that ends a swipe
  if (e.target.closest('.fx-back')) return go('#home');
  if (e.target.closest('[data-next]')) return cycle(1);
  if (e.target.closest('[data-open]')) return go('#chat/' + featured);
  // the agent is the one orb inside the tapped element (or its nearest ancestor with exactly one)
  let agent;
  for (let el = e.target; el && el !== sec; el = el.parentElement) {
    const orbs = el.matches('canvas[data-orb]') ? [el] : el.querySelectorAll('canvas[data-orb]');
    if (orbs.length === 1) { agent = orbs[0].dataset.orb; break; }
    if (orbs.length > 1) break;
  }
  const label = (e.target.closest('button') || e.target).textContent.trim();
  if (!agent && sec === home && label.length < 25 && OPEN.test(label)) agent = featured;
  if (agent) go('#chat/' + agent);
});
// single-card homes: swipe sideways to pass to the next agent
let x0, swiped = false; // swiped lasts until the next press: touch may send no click after a swipe
document.addEventListener('pointerdown', () => { swiped = false; }, true);
home.addEventListener('pointerdown', e => { x0 = e.clientX; });
home.addEventListener('pointerup', e => {
  if (home.dataset.cycle !== undefined && x0 != null && Math.abs(e.clientX - x0) > 40) { swiped = true; cycle(e.clientX < x0 ? 1 : -1); }
  x0 = null;
});
// chats: drag down to close; the chat follows the finger and goes back if released early
let pull = null;
const still = matchMedia('(prefers-reduced-motion: reduce)');
function settle(from, to) {
  chat.style.transform = '';
  return chat.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }],
    { duration: still.matches ? 0 : 180, easing: 'ease-out' }).finished;
}
chat.addEventListener('pointerdown', e => { if (e.isPrimary) pull = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dy: 0 }; });
chat.addEventListener('pointermove', e => {
  if (e.pointerId !== pull?.id) return;
  const dx = e.clientX - pull.x, dy = e.clientY - pull.y;
  if (!pull.on) {
    if (Math.hypot(dx, dy) < 15) return;
    if (dy < Math.abs(dx)) { pull = null; return; } // sideways or upwards: not a close
    pull.on = true; chat.setPointerCapture(e.pointerId);
  }
  pull.dy = Math.max(0, dy);
  chat.style.transform = `translateY(${pull.dy}px)`;
});
function release(e) {
  if (e.pointerId !== pull?.id) return;
  const { on, dy, t } = pull; pull = null;
  if (!on) return;
  swiped = true;
  const close = e.type === 'pointerup' && (dy > 110 || (dy > 40 && dy / (e.timeStamp - t) > 0.3)); // far enough, or a flick
  if (close) settle(dy, innerHeight).then(() => go('#home')); else settle(dy, 0);
}
chat.addEventListener('pointerup', release);
chat.addEventListener('pointercancel', release);
show();
