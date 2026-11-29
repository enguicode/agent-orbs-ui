// Live poly-orb figures. All canvases of one agent share one entity, so a figure keeps its exact pose when it changes place.
import { generateEntityFromSeed, drawLivingEntity, stepEntity } from '../poly-orb.js';
import { PHASES } from './store.js';

const entities = new Map(), live = new Map();
const still = matchMedia('(prefers-reduced-motion: reduce)');
const seen = new IntersectionObserver(list => { for (const e of list) { const o = live.get(e.target); if (o) { o.inView = e.isIntersecting; o.dirty = true; } } }, { rootMargin: '40px' });
const sized = new ResizeObserver(list => { for (const e of list) { const o = live.get(e.target); if (o) fit(o); } });

function fit(o) {
  const size = o.c.offsetWidth, dpr = Math.min(2, devicePixelRatio || 1);
  if (!size || (size === o.size && dpr === o.dpr)) return;
  Object.assign(o, { size, dpr, dirty: true });
  o.c.width = o.c.height = Math.round(size * dpr);
  o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/** A live figure. Set its size in CSS (it is square). */
export function orb(id, phase, cls = '') {
  const c = document.createElement('canvas');
  c.className = `orb ${cls}`; c.setAttribute('aria-hidden', 'true');
  live.set(c, { c, ctx: c.getContext('2d'), dirty: true, born: performance.now() });
  setOrb(c, id, phase);
  seen.observe(c); sized.observe(c);
  return c;
}
export function setOrb(c, id, phase) {
  const o = live.get(c), mood = PHASES[phase].mood;
  if (!o || (o.id === id && o.mood === mood)) return;
  if (!entities.has(id)) entities.set(id, generateEntityFromSeed(id, mood));
  Object.assign(o, { id, mood, dirty: true }); c.dataset.agent = id;
}
/** Main colour of an agent's figure. */
export const tint = id => entities.get(id)?.primary || '#9fb8ff';
export function pokeOrb(id) { const e = entities.get(id); if (e) e.poke = 1; }

let last = performance.now(), frame = 0;
function tick(now) {
  requestAnimationFrame(tick); // the browser stops calling this in a hidden tab
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now; frame++;
  if (!still.matches) for (const e of entities.values()) stepEntity(e, dt, t);
  const audit = frame % 12 === 0;
  let i = 0;
  for (const o of live.values()) {
    if (!o.c.isConnected) {
      // detached canvases may come back when a list is reordered, so wait before dropping them
      if (now - o.born > 4000) { o.gone ??= now; if (now - o.gone > 4000) { seen.unobserve(o.c); sized.unobserve(o.c); live.delete(o.c); } }
      continue;
    }
    o.gone = undefined;
    if (audit || o.shown === undefined) { const shown = o.c.checkVisibility({ visibilityProperty: true, opacityProperty: false }); if (shown !== o.shown) { o.shown = shown; o.dirty = true; } }
    if (!o.inView || !o.shown || !o.size) continue;
    // small figures draw every other frame; with reduced motion, only when something changes
    const small = o.size < 110;
    if (!o.dirty && (still.matches || (small && (i++ + frame) % 2))) continue;
    const ent = entities.get(o.id);
    ent.status = o.mood;
    drawLivingEntity(o.ctx, ent, o.size, o.size, still.matches ? 1 : t, o.c.dataset.mini ? o.c.dataset.mini === '1' : small);
    o.dirty = false;
  }
}
requestAnimationFrame(tick);
