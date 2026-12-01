// Shared by designs 66-77, the ones that grow from the current Orbes app.
import { h } from './app.js';
import { trim } from './text.js';

export const CYAN = '#6fd6e8', AMBER = '#f4b84a';

/**
 * A home where each design says the place of every chat.
 * layout(agents, W, H) returns { cells: [{ x, y, w, h, o, ox, oy, pl, pr, right, nl, fs }], height, long, lines }:
 * `o` is the size of the figure, `ox`/`oy` its place, `pl`/`pr` the room the text leaves, `right` the side it leans to,
 * `lines` the line heights of title and reply when they are not 18 and 17.
 */
export function fitList(feed, api, layout, placed = () => {}) {
  const box = h('.spots'), list = api.list(box, () => {}), render = list.render;
  feed.append(box);
  let agents = [];
  const range = document.createRange();
  function place() {
    const W = feed.clientWidth, H = feed.clientHeight;
    if (!W || !H || !agents.length) return;
    const L = layout(agents, W, H), [title, said] = L.lines || [18, 17];
    feed.classList.toggle('long', !!L.long); box.style.height = `${Math.floor(L.height)}px`;
    L.cells.forEach((c, i) => {
      const it = box.children[i], s = it.style;
      it.classList.toggle('right', !!c.right); it.classList.toggle('duo', !!c.duo); it.dataset.small = '';
      for (const [k, v] of Object.entries({ x: c.x, y: c.y, w: c.w, hh: c.h, o: c.o, ox: c.ox, oy: c.oy || 0, pl: c.pl, pr: c.pr, fs: c.fs || 16 })) s.setProperty(`--${k}`, `${v.toFixed(1)}px`);
      const name = it.querySelector('.name'), reply = it.querySelector('.reply');
      api.fill(it, agents[i]); // the full texts again
      name.style.width = '';
      trim(name, () => name.offsetHeight <= (c.nl || 1) * title + 2);
      // a wrapped title takes the width of its longest line, so its sign stays next to it
      range.selectNodeContents(name); name.style.width = `${Math.ceil(Math.max(...[...range.getClientRects()].map(r => r.width)) + (agents[i].pinned ? 22 : 1))}px`;
      const room = Math.max(1, Math.floor((c.h - Math.max(name.offsetHeight, it.querySelector('.line').offsetHeight * !c.duo)) / said)) * said + 2;
      trim(reply, () => reply.offsetHeight <= room);
    });
    placed(L, agents);
  }
  list.render = all => { agents = all; render(all); place(); };
  new ResizeObserver(place).observe(feed);
  document.fonts.ready.then(place); document.fonts.addEventListener('loadingdone', place);
  return list;
}

/** One drag on a picker. `move(x, y, dx, dy)` starts after 8 px, in the pad's own pixels; a drag never ends in a click. */
export function drag(pad, { start = () => true, move, end = () => {} }) {
  let from = null, moved = false;
  const at = e => { const r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  pad.addEventListener('pointerdown', e => { moved = false; const [x, y] = at(e); from = !e.button && start(x, y, e) ? { x, y, id: e.pointerId } : null; });
  pad.addEventListener('pointermove', e => {
    if (!from || e.pointerId !== from.id) return;
    const [x, y] = at(e);
    if (!moved && Math.hypot(x - from.x, y - from.y) < 8) return;
    if (!moved) { moved = true; pad.setPointerCapture(e.pointerId); }
    move(x, y, x - from.x, y - from.y);
  });
  for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, e => { if (from && moved) end(t === 'pointercancel'); from = null; });
  pad.addEventListener('click', e => { if (moved && e.detail) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);
}

/** The app's way to open a chat: the figure flies and the rest fades in. */
export const fade = () => [{ opacity: 0 }, { opacity: 1 }];
export const nearest = (list, v) => list.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(list[best] - v) ? i : best), 0);
