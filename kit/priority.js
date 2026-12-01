// Shared by designs 71-77, the ones that grow from 67: the more a chat needs you, the bigger its figure.
import { h } from './app.js';
import { sketch, clamp, mix, random, rgba, TAU } from './scene.js';
import { drag, AMBER, CYAN } from './evolve.js';

export const calls = a => a.phase === 'wait' || a.phase === 'block', rests = a => a.phase === 'done' || a.phase === 'idle';
export const still = matchMedia('(prefers-reduced-motion: reduce)');
const jitter = (r => Array.from({ length: 200 }, () => r()))(random(71));

/** Rows of one chat, or of two neighbours that both pass `small`. */
export function rowsOf(list, small = rests) {
  const rows = [];
  for (let i = 0; i < list.length;) rows.push(list.slice(i, i += small(list[i]) && list[i + 1] && small(list[i + 1]) ? 2 : 1));
  return rows;
}

/** The height of each row: [least, share of the free room, most] for each kind. The chats that call take most of it. */
export function heights(rows, H, kinds = {}) {
  const K = { pair: [52, 1, 130], call: [54, 4, 190], one: [36, 1, 130], ...kinds };
  const of = r => (r.hero ? K.hero : r.length > 1 ? K.pair : calls(r[0]) ? K.call : K.one);
  const min = rows.reduce((s, r) => s + of(r)[0], 0), long = min > H, parts = rows.reduce((s, r) => s + of(r)[1], 0);
  return { long, hs: rows.map(r => { const [b, g, most] = of(r); return long ? b + (r.hero || calls(r[0]) ? 34 : 12) : Math.min(b + (H - min) * g / parts, most); }) };
}

/** The cells of one row, like those of 67. */
export function cellsOf(r, y, hh, W, right, most = hh + 24) {
  if (r.length > 1) {
    const o = clamp(hh * 0.94, 46, 60);
    return r.map((a, k) => ({ id: a.id, x: k * W / 2, y, w: W / 2, h: hh, o, ox: 1, pl: o + 5, pr: 4, nl: 2, fs: 15, duo: true }));
  }
  const call = calls(r[0]), o = call ? clamp(hh * 1.3, 78, 190) : clamp(hh * 1.4, 54, Math.min(128, most)), pad = o * 0.94;
  return [{ id: r[0].id, x: 0, y, w: W, h: hh, o, right, ox: right ? W - o * 0.95 : -o * 0.05, pl: right ? 14 : pad, pr: right ? pad : 14, nl: hh > 66 ? 2 : 1, fs: call ? 18 : 16 }];
}

/** Back to the order of the list. */
export const inOrder = (all, cells) => { const by = new Map(cells.map(c => [c.id, c])); return all.map(a => by.get(a.id)); };

/** Draw behind the list, in its own coordinates, also when it scrolls. */
export function behind(ctx, w, feed, draw, clip = true) {
  const long = feed.classList.contains('long');
  ctx.save();
  if (long && clip) { ctx.beginPath(); ctx.rect(0, feed.offsetTop, w, feed.clientHeight); ctx.clip(); }
  ctx.translate(0, feed.offsetTop - (long ? feed.scrollTop : 0)); draw(); ctx.restore();
}

/** The light of the chats that need you. */
export function glow(ctx, w, t, all, cells) {
  all.forEach((a, i) => {
    const c = cells[i];
    if (!c || !calls(a)) return;
    const x = c.x + c.ox + c.o / 2, y = c.y + c.h / 2 + (c.oy || 0), R = c.o * (1.5 + Math.sin(t * 1.8) * 0.08), g = ctx.createRadialGradient(x, y, 0, x, y, R), col = a.phase === 'block' ? '#ff6b85' : AMBER;
    g.addColorStop(0, rgba(col, 0.26)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, y - R, w, R * 2);
  });
}

/** `n` sparks placed by `at(i)`; the first `k` (0 to 1) of them are lit. */
export function sparks(ctx, n, k, t, color, at, on = 2.3, off = 1.2) {
  for (let i = 0; i < n; i++) {
    const lit = clamp(k * n - i), [x, y, size = 1] = at(i);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff38'; ctx.beginPath(); ctx.arc(x, y, off * size, 0, TAU); ctx.fill();
    if (!lit) continue;
    ctx.globalAlpha = lit * (0.74 + 0.26 * Math.sin(t * 2 + jitter[i % 200] * 20)); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, on * size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
/** The seeds of a sunflower: spark i of n, in a disc that starts at r0 and ends at r1. */
export const seed = (i, n, x, y, r0, r1) => { const r = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * (i + 0.5) / n), a = i * 2.39996; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };

/**
 * A picker where the figure is dragged over 12 places, one for each model and effort.
 * place(w, h, models, efforts) puts the labels and returns { spots: 12 x [x, y, size of the figure], ... }, model by model.
 * draw(ctx, w, h, t, geo, lit) draws them; lit[m * 3 + e] goes from 0 to 1.
 */
export function spotPicker(pad, c, { place, draw, row = true, upTo = true }) {
  const cv = h('canvas'), models = c.group('m'), efforts = c.group('e'), fig = c.orb(), lit = Array.from({ length: 12 }, () => 0);
  if (row) efforts.classList.add('row-e');
  pad.append(cv, fig, models, efforts);
  let geo = null, at = null;
  sketch(cv, (ctx, w, hh, t) => {
    const k = still.matches ? 1 : 0.2;
    geo = place(w, hh, [...models.children], [...efforts.children]); pad.spots = geo.spots;
    for (let i = 0; i < 12; i++) { const m = Math.floor(i / 3), e = i % 3; lit[i] = mix(lit[i], m === c.s.m && (upTo ? e <= c.s.e : e === c.s.e) ? 1 : 0, k); }
    draw(ctx, w, hh, t, geo, lit);
    const goal = geo.spots[c.s.m * 3 + c.s.e];
    at = at ? at.map((v, i) => mix(v, goal[i], k)) : [...goal];
    fig.style.left = `${at[0]}px`; fig.style.top = `${at[1]}px`; fig.style.width = `${at[2]}px`;
  });
  drag(pad, {
    start: () => geo, // also from a label: it may be over the figure, and a tap still chooses it
    move(x, y) {
      let best = 0, d = Infinity;
      geo.spots.forEach(([sx, sy], i) => { const q = Math.hypot(sx - x, sy - y); if (q < d) { d = q; best = i; } });
      const next = { m: Math.floor(best / 3), e: best % 3 };
      if (next.m !== c.s.m || next.e !== c.s.e) { navigator.vibrate?.(6); c.set(next); }
    },
  });
}
export const move = (el, x, y) => { el.style.left = `${x}px`; el.style.top = `${y}px`; };

/** The context of each chat, in sparks round its figure. `out(o)` is how far from a single figure the ring goes. */
export function rings(ctx, t, all, cells, tint, out) {
  all.forEach((a, i) => {
    const c = cells[i];
    if (!c) return;
    const n = c.o > 90 ? 50 : c.o > 60 ? 32 : 20, x = c.x + c.ox + c.o / 2, y = c.y + c.h / 2, r = c.o / 2 + (c.duo ? 0 : out(c.o)), dot = c.o > 90 ? 1 : c.o > 60 ? 0.85 : 0.72;
    sparks(ctx, n, a.mem / 100, t, tint(a.id), q => { const ang = -TAU / 4 + (q + 0.5) / n * TAU; return [x + Math.cos(ang) * r, y + Math.sin(ang) * r, dot]; });
  });
}

/** Context of 73 and 76: the comet goes round the figure; a whole turn is a full context. */
export function comet(ctx, w, hh, t, { mem, x, y }) {
  const R = Math.min(hh / 2, w - x) - 11, head = Math.max(1, Math.round(mem * 100)), at = k => [x + Math.cos(-TAU / 4 + k * TAU) * R, y + Math.sin(-TAU / 4 + k * TAU) * R];
  sparks(ctx, 100, mem, t, CYAN, i => {
    const s = i < head ? i / head : 0.5, a = -TAU / 4 + (i + 0.5) / 100 * TAU, r = R + (i < head ? Math.sin(i * 2.4) * 9 * s * (1 - 0.5 * s) : 0);
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, i < head ? 0.5 + s * 0.8 : 1];
  }, 3, 1.2);
  if (mem < 0.005) return;
  const [hx, hy] = at(mem), g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.35, CYAN); g.addColorStop(1, '#6fd6e800');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 16, 0, TAU); ctx.fill();
}

/** Picker of 73 and 76: a figure for every choice; the bigger, the more effort. */
export const sizes = (pad, c) => spotPicker(pad, c, {
  upTo: false,
  place(w, hh) {
    const free = hh - 100, big = Math.min(w / 8 - 2, free * 0.18), spots = [];
    for (let m = 0; m < 4; m++) [[0.86, 0.42], [0.57, 0.68], [0.2, 1]].forEach(([y, k]) => spots.push([(m + 0.5) * w / 4, free * y + 2, big * 2.2 * k]));
    return { spots };
  },
  draw(ctx, w, hh, t, g, lit) {
    g.spots.forEach(([x, y, size], i) => {
      const r = size / 2.2;
      ctx.fillStyle = '#1f2e34'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = lit[i]; ctx.fillStyle = '#6fd6e83d'; ctx.fill(); ctx.strokeStyle = CYAN; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
      const n = [8, 20, 44][i % 3]; sparks(ctx, n, 0, t, CYAN, q => seed(q, n, x, y, 0, r * 0.82), 1, 1.5);
    });
  },
});

/** Usage of 76 and 77: a hundred sparks for each window, in four rows. */
export function strips(ctx, w, hh, t, v) {
  const step = (w / 2 - 24) / 24.5;
  for (const [x, k, c] of [[14, v.five, CYAN], [w / 2 + 8, v.week, AMBER]]) sparks(ctx, 100, k, t, c, i => [x + Math.floor(i / 4) * step, 27 + (i % 4) * 5.8]);
}
