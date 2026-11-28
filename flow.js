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
  if (swiped) { swiped = false; return; } // the click that ends a swipe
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
let x0, swiped = false;
home.addEventListener('pointerdown', e => { x0 = e.clientX; });
home.addEventListener('pointerup', e => {
  if (home.dataset.cycle !== undefined && x0 != null && Math.abs(e.clientX - x0) > 40) { swiped = true; setTimeout(() => { swiped = false; }); cycle(e.clientX < x0 ? 1 : -1); }
  x0 = null;
});
show();
