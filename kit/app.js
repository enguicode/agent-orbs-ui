// App shell for designs 31-50: history layers, chat, sheets, new task and the figure's flight.
// Each design passes its own home and its own chat pieces to start().
// 41-60 use `next: true`: every task is a chat, and they also pass `usage`, `stage` and `picker` drawings.
// 61-65 swap `picker` for `choose` (their own gesture), may draw usage anywhere with api.used(), and add `others` inside the chat.
import { createStore, PHASES, MODELS, EFFORTS } from './store.js';
import { art } from './data.js';
import { orb, setOrb, pokeOrb, tint } from './orbs.js';
import { sketch, mix } from './scene.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const EASE = 'cubic-bezier(.22,.9,.3,1)';

/** Build an element. Strings always become text nodes, never HTML. */
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (el.type === 'submit' && name === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return el;
}

/** Keep `box` children in sync with `items`, reusing nodes by key. */
export function keyed(box, items, keyOf, make, update) {
  const old = (box._nodes ??= new Map()), next = new Map();
  let at = box.firstChild;
  for (const it of items) {
    const k = keyOf(it), el = old.get(k) || make(it);
    update?.(el, it); next.set(k, el); old.delete(k);
    if (el === at) at = at.nextSibling; else box.insertBefore(el, at);
  }
  for (const el of old.values()) el.remove();
  box._nodes = next;
}

export const ago = (t, now = Date.now()) => {
  const min = Math.floor((now - t) / 60e3);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.floor(min / 60)} h`;
  return min < 2880 ? 'hace 1 día' : `hace ${Math.floor(min / 1440)} días`;
};
const clock = t => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const dayName = t => {
  const d = new Date(t), diff = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return diff === 0 ? 'Hoy' : diff === 1 ? 'Ayer' : d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
};
const sizeLabel = n => (n > 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

export const glyph = () => h('i.glyph', { 'data-f': 'glyph', 'aria-hidden': 'true' });
export const fact = (f, cls = '') => h(`span.${f}${cls && `.${cls}`}`, { 'data-f': f });
export const stateTag = () => h('span.state', {}, glyph(), h('span', { 'data-f': 'state' }));
/** Write the agent's facts into every [data-f] inside `el`. */
export function fill(el, a) {
  el.dataset.phase = a.phase;
  el.classList.toggle('pinned', a.pinned); el.classList.toggle('has-new', a.unread > 0);
  const P = PHASES[a.phase];
  const values = { name: a.name, state: P.label, glyph: P.glyph, say: a.say, at: ago(a.at), new: a.unread, pin: 'Anclado', project: a.project,
    reply: a.msgs.findLast(m => m.from === 'agent')?.text || 'Todavía no ha contestado', mem: `Contexto ${a.mem} %` };
  for (const n of el.querySelectorAll('[data-f]')) {
    const v = String(values[n.dataset.f]);
    if (n.textContent !== v) n.textContent = v;
    if (n.dataset.f === 'new') n.hidden = !a.unread;
  }
}
export const describe = a => `${a.name}. ${PHASES[a.phase].label}. ${a.say}. ${ago(a.at)}${a.unread ? `. ${a.unread} sin leer` : ''}${a.pinned ? '. Anclado' : ''}`;

export function start(D) {
  const params = new URLSearchParams(location.search), n = parseInt(params.get('agents'), 10);
  const store = createStore(D.id, n >= 0 && n <= 30 ? n : 14);
  const embed = params.has('embed');
  // the catalog's phone viewer draws its pill over the right edge: keep buttons clear of it
  if (window !== window.top && !embed) document.documentElement.classList.add('in-viewer');
  const app = document.getElementById('app');
  const home = h('main.home'), chat = h('section.chat', { hidden: true, tabIndex: -1, 'aria-label': 'Conversación' });
  app.append(home, chat);

  let cur = null, newMark = null, missed = 0, anim = 0;
  const layers = []; // what "back" closes, oldest first
  const pending = new Map(); // attachments and quotes not sent yet, per agent

  /* ---------- history: one entry per open layer ---------- */
  const hash = () => (cur ? `#chat/${cur}` : '#home');
  function pushLayer(layer, { record = true } = {}) {
    layers.push(layer);
    if (record && !embed) history.pushState({ depth: layers.length }, '', hash()); else history.replaceState(history.state, '', hash());
  }
  function swapLayer(layer) { layers.pop().close(); layers.push(layer); history.replaceState(history.state, '', hash()); }
  let popping = null, whenPopped = null;
  /** Close the top layer the same way "back" does. */
  function back() {
    if (!layers.length) return Promise.resolve();
    if (popping) return popping;
    if (history.state?.depth !== layers.length) { layers.pop().close(); history.replaceState(history.state, '', hash()); return Promise.resolve(); }
    popping = new Promise(done => { whenPopped = done; });
    history.back();
    return popping;
  }
  addEventListener('popstate', e => {
    const depth = e.state?.depth;
    if (depth === undefined) { route(); return; } // a typed or clicked #link
    while (layers.length > depth) layers.pop().close();
    if (depth > layers.length) {
      const id = location.hash.match(/^#chat\/(.+)/)?.[1];
      if (id && !cur && store.get(id)) { layers.push({ close: hideChat }); showChat(id); }
      if (depth !== layers.length) history.replaceState({ depth: layers.length }, '', hash());
    }
    whenPopped?.(); popping = whenPopped = null;
  });
  // the catalog calls this before changing design, so no inner entries are left behind
  window.kitUnwind = () => new Promise(done => {
    const depth = history.state?.depth;
    if (!depth) { done(); return; }
    addEventListener('popstate', () => setTimeout(done), { once: true });
    history.go(-depth);
  });

  /* ---------- small helpers ---------- */
  function toast(text) {
    document.querySelector('.toast')?.remove();
    const t = h('.toast', { role: 'status' }, text);
    (document.querySelector('dialog[open]') || document.body).append(t);
    setTimeout(() => t.remove(), 1800);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = text;
      (document.querySelector('dialog[open]') || document.body).append(t); t.select();
      const ok = document.execCommand('copy'); t.remove();
      if (!ok) { toast('El navegador no deja copiar'); return; }
    }
    toast('Copiado');
  }
  /** A button that needs a second tap to act. */
  function twoTap(label, confirm, act, cls = 'btn') {
    let armed = 0;
    const b = h(`button.${cls}`, { onclick: () => {
      if (armed) { clearTimeout(armed); armed = 0; b.textContent = label; act(); return; }
      b.textContent = confirm; armed = setTimeout(() => { armed = 0; b.textContent = label; }, 3500);
    } }, label);
    return b;
  }
  /** Tap opens the chat (or runs `tap`); long press or right click shows the actions. */
  function bind(el, id, tap = () => open(id)) {
    let timer = 0, held = false, x = 0, y = 0;
    const cancel = () => clearTimeout(timer);
    el.addEventListener('pointerdown', e => {
      held = false; x = e.clientX; y = e.clientY; cancel();
      if (e.button === 0 && !D.ownHold) timer = setTimeout(() => { held = true; navigator.vibrate?.(12); actions(id); }, 480);
    });
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) cancel(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, cancel);
    el.addEventListener('contextmenu', e => { e.preventDefault(); if (!held && !D.ownHold) { cancel(); held = true; actions(id); } });
    el.addEventListener('click', e => { if (el.href) e.preventDefault(); if (held) { held = false; e.stopImmediatePropagation(); return; } tap(e); });
  }

  /* ---------- layers: sheets, photo, new task ---------- */
  function dialog(cls, build, { swap = false, keep = null } = {}) {
    const d = keep || h(`dialog${cls && `.${cls}`}`);
    if (!keep || !d.isConnected) { if (!d.childNodes.length) build(d); document.body.append(d); }
    d.oncancel = e => { e.preventDefault(); back(); };
    // the release of a long press lands on the new sheet: it must not press a row or close it
    let pressed = null;
    d.onpointerdown = e => { pressed = e.target; };
    if (d.fresh === undefined) d.addEventListener('click', e => { if (d.fresh && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    d.fresh = true;
    d.addEventListener('pointerdown', () => { d.fresh = false; }, { capture: true, once: true });
    d.onclick = e => { if (pressed === d && e.target === d && cls !== 'photo' && cls !== 'new-task') back(); };
    const layer = { close() { d.close(); if (!keep) d.remove(); } };
    d.showModal();
    if (swap && layers.length && !layers.at(-1).isChat) swapLayer(layer); else pushLayer(layer);
    return d;
  }
  const dhead = title => h('.dhead', {}, h('h2', {}, title), h('button.icon', { 'aria-label': 'Cerrar', onclick: back }, '✕'));
  const row = (label, hint, onclick) => h('button.row', { onclick }, h('span', {}, label), hint && h('small', {}, hint));

  function actions(id) {
    const a = store.get(id);
    if (!a) return;
    pokeOrb(id);
    dialog('', d => d.append(dhead(a.name),
      cur !== id && row('Abrir el chat', PHASES[a.phase].label, () => open(id)),
      row(a.pinned ? 'Quitar el anclaje' : 'Anclar arriba', null, () => { store.pin(id); back(); }),
      row('Renombrar', null, () => rename(id)),
      a.turn && twoTap('Parar el turno', 'Toca otra vez para pararlo', () => { store.stop(id); back(); }, 'row.failed')));
  }
  function rename(id) {
    const input = h('input', { maxlength: '80', name: 'name', autocomplete: 'off', enterkeyhint: 'done' });
    input.value = store.get(id).name;
    const save = e => { e.preventDefault(); const v = input.value.trim(); if (v) { store.rename(id, v); back(); } };
    const d = dialog('', el => el.append(dhead('Renombrar'), h('form', { onsubmit: save }, h('label.field', {}, h('span', {}, 'Nombre'), input),
      h('button.btn.main', { onclick: save }, 'Guardar el nombre'))), { swap: true });
    d.querySelector('input').focus(); input.select();
  }
  function choices(name, label, list, value, onpick) {
    return h('fieldset', {}, h('legend', {}, label), h('.opts', {}, list.map(v => {
      const r = h('input', { type: 'radio', name, value: v, onchange: () => onpick(v) }); r.checked = v === value;
      return h('label', {}, r, v[0].toUpperCase() + v.slice(1));
    })));
  }
  function options() {
    const id = cur, a = store.get(id);
    if (D.next) {
      // the same list for a new chat and for an old one
      dialog('', d => d.append(dhead(a.name),
        row('Modelo y esfuerzo', setupText(a), pickerSheet),
        row('Proyecto', a.project, projectSheet),
        row('Cambiar el título', null, () => rename(id)),
        row(a.pinned ? 'Quitar el anclaje' : 'Anclar arriba', null, () => { store.pin(id); back(); }),
        row('Compactar el contexto', `${a.mem} % usado`, () => { back(); if (store.get(id).msgs.length) store.compact(id); else toast('Aún no hay nada que compactar'); }),
        row('Probar un fallo de envío', 'El próximo mensaje fallará', () => { store.armFailure(); back(); toast('El próximo mensaje fallará'); })));
      return;
    }
    dialog('', d => {
      const mem = h('.mem'), memText = h('span');
      const paint = () => { const v = store.get(id).mem; mem.style.setProperty('--v', `${v}%`); memText.textContent = `Memoria usada: ${v} %`; };
      paint();
      d.append(dhead(a.name),
        choices('model', 'Modelo', MODELS, a.model, v => store.set(id, { model: v })),
        choices('effort', 'Esfuerzo', EFFORTS, a.effort, v => store.set(id, { effort: v })),
        memText, mem, h('button.btn', { onclick: () => { store.compact(id); paint(); back(); } }, 'Compactar ahora'),
        h('div', { style: 'height:14px' }),
        row(a.pinned ? 'Quitar el anclaje' : 'Anclar arriba', null, () => { store.pin(id); back(); }),
        row('Renombrar', null, () => rename(id)),
        row('Probar un fallo de envío', 'El próximo mensaje fallará', () => { store.armFailure(); back(); toast('El próximo mensaje fallará'); }));
    });
  }
  function messageSheet(m) {
    const text = [m.text, ...(m.list || []), m.code?.text].filter(Boolean).join('\n');
    dialog('', d => d.append(dhead('Mensaje'),
      row('Citar en tu respuesta', null, () => { hold(cur).quote = { from: m.from, text: m.text || 'Adjunto' }; paintFoot(); back().then(() => input.focus()); }),
      row('Copiar el texto', null, () => { copy(text); back(); })));
  }
  function photo(list, i) {
    const d = dialog('photo', el => {
      el.setAttribute('aria-label', 'Foto');
      el.append(h('button.icon', { 'aria-label': 'Cerrar la foto', onclick: back }, '✕'),
        h('.reel', { tabIndex: 0 }, list.map(p => h('figure', {}, h('img', { src: srcOf(p), alt: p.alt || '' }), h('figcaption', {}, p.alt || '')))));
    });
    const reel = d.querySelector('.reel');
    reel.scrollLeft = i * reel.clientWidth;
  }
  const srcOf = p => p.src || (p.art ? art(p.art, p.seed) : '');

  function usageSheet() {
    const u = store.state.usage, when = t => new Date(t).toLocaleString('es-ES', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    const meter = v => { const m = h('.mem'); m.style.setProperty('--v', `${v}%`); return m; };
    dialog('', d => d.append(dhead('Uso'),
      h('p', {}, `Últimas 5 horas: ${u.five} %. Se reinicia el ${when(u.fiveReset)}.`), meter(u.five),
      h('p', {}, `Esta semana: ${u.week} %. Se reinicia el ${when(u.weekReset)}.`), meter(u.week),
      twoTap('Restablecer demo', 'Toca otra vez para borrar los cambios', () => { pending.clear(); task = null; document.querySelector('dialog.new-task')?.remove(); store.reset(); back(); toast('Demo restablecida'); }, 'row')));
  }
  function usageEl() {
    if (D.next) return gaugesEl();
    const part = () => h('span'), five = part(), week = part();
    const el = h('button.usage', { onclick: usageSheet }, five, week);
    const paint = () => {
      const u = store.state.usage;
      const put = (box, name, v, until) => { const bar = h('i'); bar.style.setProperty('--v', `${v}%`); box.replaceChildren(h('b', {}, `${name} ${v} %`), h('br'), `hasta ${until}`, bar); };
      put(five, '5 horas', u.five, clock(u.fiveReset));
      put(week, 'Semana', u.week, new Date(u.weekReset).toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', ''));
      el.setAttribute('aria-label', `Uso: ${u.five} % en 5 horas, ${u.week} % esta semana. Ver detalles`);
    };
    paint(); store.on(paint);
    return el;
  }

  // 41-50: the design draws both values; the numbers are always text too
  function gaugesEl() {
    const text = cls => h(`span.${cls}`, {}, h('b'), h('small'));
    const five = text('five'), week = text('week'), cv = h('canvas');
    const el = h('button.gauges', { onclick: usageSheet }, cv, five, week);
    const v = { five: 0, week: 0 };
    if (!D.usage) cv.hidden = true;
    else sketch(cv, (ctx, w, hh, t) => {
      const u = store.state.usage, k = still.matches ? 1 : 0.06;
      v.five = mix(v.five, u.five / 100, k); v.week = mix(v.week, u.week / 100, k);
      D.usage.draw(ctx, w, hh, t, v);
    });
    const paint = () => {
      const u = store.state.usage;
      const put = (box, a, b) => { box.firstChild.textContent = a; box.lastChild.textContent = b; };
      const until = new Date(u.weekReset).toLocaleString('es-ES', { weekday: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '');
      if (D.sentence) el.replaceChildren(...D.sentence(u, clock(u.fiveReset), until));
      put(five, `5 horas ${u.five} %`, `hasta ${clock(u.fiveReset)}`);
      put(week, `Semana ${u.week} %`, `hasta ${until}`);
      el.setAttribute('aria-label', `Uso: ${u.five} % en 5 horas, ${u.week} % esta semana. Ver detalles`);
    };
    paint(); store.on(paint);
    return el;
  }

  /* ---------- 41-50: model, effort and project ---------- */
  const setupText = a => `${a.model}, esfuerzo ${a.effort}`;
  /** 61-65: the design builds its own picker. `group(k)` gives the real radio buttons of models ('m') or efforts ('e'). */
  function chooseSheet() {
    const id = cur, a = store.get(id), lists = { m: MODELS, e: EFFORTS }, hooks = [], inputs = { m: [], e: [] };
    const s = { m: Math.max(0, MODELS.indexOf(a.model)), e: Math.max(0, EFFORTS.indexOf(a.effort)) };
    const chosen = h('p.chosen', { 'aria-live': 'polite' });
    function paint() {
      for (const k of ['m', 'e']) inputs[k].forEach((r, i) => { r.checked = i === s[k]; });
      chosen.replaceChildren(h('b', {}, MODELS[s.m]), ' ', h('span', {}, `esfuerzo ${EFFORTS[s.e]}`));
      for (const f of hooks) f(s);
    }
    const ctx = {
      id, s, MODELS, EFFORTS, on: f => hooks.push(f), orb: (cls = 'thumb') => orb(id, a.phase, cls),
      set(next) {
        const m = next.m ?? s.m, e = next.e ?? s.e;
        if (m === s.m && e === s.e) return;
        Object.assign(s, { m, e }); navigator.vibrate?.(8);
        store.set(id, { model: MODELS[m], effort: EFFORTS[e] }); paint();
      },
      group: k => h(`.group.group-${k}`, { role: 'radiogroup', 'aria-label': k === 'm' ? 'Modelo' : 'Esfuerzo' }, lists[k].map((v, i) => {
        const r = inputs[k][i] = h('input', { type: 'radio', name: `choose-${k}`, 'aria-label': v, onchange: () => ctx.set({ [k]: i }) });
        return h('label.opt', { 'data-i': String(i) }, r, h('span', {}, v));
      })),
    };
    const pad = h('.choose');
    D.choose(pad, ctx); paint();
    dialog('setup', d => d.append(dhead('Modelo y esfuerzo'), chosen, pad), { swap: true });
  }
  /** Twelve places, one per model and effort. Drag the figure, tap a place or use the arrow keys. */
  function pickerSheet() {
    if (D.choose) { chooseSheet(); return; }
    const id = cur, a = store.get(id), P = D.picker;
    const sel = { m: Math.max(0, MODELS.indexOf(a.model)), e: Math.max(0, EFFORTS.indexOf(a.effort)) };
    [sel.x, sel.y] = P.pos(sel.m, sel.e);
    const model = h('b'), effort = h('span'), cv = h('canvas'), thumb = orb(id, a.phase, 'thumb');
    const pad = h('.pad', { role: 'radiogroup', 'aria-label': 'Modelo y esfuerzo', style: `aspect-ratio:${P.ratio}` }, cv);
    const place = (el, [x, y]) => { el.style.left = `${x * 100}%`; el.style.top = `${y * 100}%`; return el; };
    const nodes = [];
    MODELS.forEach((M, m) => {
      if (P.model) pad.append(place(h('span.tag.tag-m', { 'data-m': String(m) }, M), P.model(m)));
      EFFORTS.forEach((E, e) => {
        const input = h('input', { type: 'radio', name: 'setup', 'aria-label': `${M}, esfuerzo ${E}`, onchange: () => choose(m, e) });
        nodes.push({ m, e, input, at: P.pos(m, e) });
        pad.append(place(h('label.spot', {}, input), P.pos(m, e)));
      });
    });
    if (P.effort) EFFORTS.forEach((E, e) => pad.append(place(h('span.tag.tag-e', { 'data-e': String(e) }, E), P.effort(e))));
    pad.append(thumb);
    function choose(m, e, quiet) {
      const changed = m !== sel.m || e !== sel.e;
      Object.assign(sel, { m, e });
      const n = nodes.find(x => x.m === m && x.e === e);
      n.input.checked = true; place(thumb, n.at);
      model.textContent = MODELS[m]; effort.textContent = `esfuerzo ${EFFORTS[e]}`;
      for (const t of pad.querySelectorAll('.tag')) t.classList.toggle('on', t.dataset.m === String(m) || t.dataset.e === String(e));
      if (changed && !quiet) { navigator.vibrate?.(8); store.set(id, { model: MODELS[m], effort: EFFORTS[e] }); }
    }
    choose(sel.m, sel.e, true);
    let ptr = null;
    const near = e => {
      const r = pad.getBoundingClientRect();
      const dist = n => Math.hypot(n.at[0] * r.width - (e.clientX - r.left), n.at[1] * r.height - (e.clientY - r.top));
      return nodes.reduce((best, n) => (dist(n) < dist(best) ? n : best));
    };
    const follow = e => { const n = near(e); choose(n.m, n.e); };
    pad.addEventListener('pointerdown', e => { if (e.button) return; ptr = e.pointerId; pad.setPointerCapture(ptr); follow(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === ptr) follow(e); });
    for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, () => { ptr = null; });
    sketch(cv, (ctx, w, hh, t) => {
      const [x, y] = P.pos(sel.m, sel.e), k = still.matches ? 1 : 0.2;
      sel.x = mix(sel.x, x, k); sel.y = mix(sel.y, y, k);
      P.draw(ctx, w, hh, t, { ...sel, px: sel.x * w, py: sel.y * hh });
    });
    dialog('setup', d => d.append(dhead('Modelo y esfuerzo'), h('p.chosen', { 'aria-live': 'polite' }, model, ' ', effort), pad), { swap: true });
  }
  function projectSheet() {
    const id = cur, set = project => { store.set(id, { project }); back(); };
    const other = h('input', { maxlength: '40', name: 'project', autocomplete: 'off', enterkeyhint: 'done' });
    const save = e => { e.preventDefault(); const v = other.value.trim(); if (v) set(v); };
    const names = [...new Set(store.state.agents.map(a => a.project))].sort((x, y) => x.localeCompare(y, 'es'));
    dialog('', d => d.append(dhead('Proyecto'),
      ...names.map(v => row(v, v === store.get(id).project ? 'Elegido' : null, () => set(v))),
      h('form', { onsubmit: save }, h('label.field', {}, h('span', {}, 'Otro proyecto'), other), h('button.btn.main', { onclick: save }, 'Usar este proyecto'))), { swap: true });
  }

  /* ---------- attachments (they never leave the browser) ---------- */
  function attachments(onchange) {
    let items = [];
    const tray = h('.tray');
    const pick = h('input', { type: 'file', multiple: true, hidden: true, onchange: () => {
      for (const f of pick.files) add(f, items);
      pick.value = '';
    } });
    function paint() {
      tray.replaceChildren(...items.map(it => {
        const el = h('.att', {}, it.src ? '' : `${it.name} ${sizeLabel(it.size)}`,
          h('button', { 'aria-label': `Quitar ${it.name}`, onclick: () => { it.removed = true; items.splice(items.indexOf(it), 1); paint(); } }, h('span', {}, '✕')),
          !it.ready && h('progress', { max: 100, value: it.progress, 'aria-label': `Preparando ${it.name}` }));
        if (it.src) el.style.backgroundImage = `url("${it.src}")`;
        return el;
      }));
      onchange();
    }
    async function add(file, list) {
      const it = { name: file.name, size: file.size, progress: 5 };
      list.push(it); paint();
      const timer = setInterval(() => { it.progress = Math.min(90, it.progress + 17); if (list === items) paint(); }, 110);
      if (file.type.startsWith('image/')) {
        try {
          // a small copy is enough for the demo and fits in localStorage
          const bmp = await createImageBitmap(file), k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
          const c = h('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
          c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
          it.src = c.toDataURL('image/jpeg', 0.75);
        } catch { /* not a picture this browser can read: keep it as a file */ }
      }
      await new Promise(r => setTimeout(r, 650));
      clearInterval(timer); it.ready = true;
      if (!it.removed && list === items) paint();
    }
    return {
      tray, pick,
      use(list) { items = list; paint(); },
      ready: () => items.every(i => i.ready), count: () => items.length,
      take() {
        const out = { photos: items.filter(i => i.src).map(i => ({ src: i.src, alt: i.name })), files: items.filter(i => !i.src).map(i => ({ name: i.name, size: sizeLabel(i.size) })) };
        items.length = 0; paint();
        return out;
      },
    };
  }

  /* ---------- new task ---------- */
  let task = null;
  function newTask(e) {
    if (D.next) {
      const r = e?.currentTarget?.getBoundingClientRect?.(), size = r && Math.min(r.width, r.height);
      open(store.fresh(), { from: r && new DOMRect(r.x + (r.width - size) / 2, r.y + (r.height - size) / 2, size, size) });
      return;
    }
    if (!task) {
      const id = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
      const d = h('dialog.new-task'), t = task = { id, d, model: 'Opus', effort: 'medio' };
      const input = (name, label, extra = {}) => { const el = h('input', { name, autocomplete: 'off', maxlength: '80', enterkeyhint: 'next', ...extra }); return [el, h('label.field', {}, h('span', {}, label), el)]; };
      const [project, f1] = input('project', 'Proyecto', { list: 'projects' }), [name, f2] = input('name', 'Asunto');
      const text = h('textarea', { name: 'text' }), err = h('p.err', { role: 'alert' });
      const att = attachments(() => {}); att.use([]);
      const figure = orb(id, 'idle');
      t.figure = figure;
      const submit = () => {
        const miss = [[project, 'el proyecto'], [name, 'el asunto'], [text, 'el encargo']].find(([el]) => !el.value.trim());
        if (miss) { err.textContent = `Falta ${miss[1]}.`; miss[0].focus(); return; }
        if (!att.ready()) { err.textContent = 'Espera a que termine de prepararse el adjunto.'; return; }
        const from = figure.getBoundingClientRect();
        store.create({ id, project: project.value.trim(), name: name.value.trim(), text: text.value.trim(), model: t.model, effort: t.effort, ...att.take() });
        task = null;
        open(id, { from });
        d.remove();
      };
      for (const el of [project, name, text]) el.addEventListener('input', () => { err.textContent = ''; setOrb(figure, id, project.value || name.value || text.value ? 'work' : 'idle'); });
      d.append(dhead('Encargo nuevo'), h('.birth', {}, figure), h('datalist', { id: 'projects' }), f1, f2,
        h('label.field', {}, h('span', {}, 'Qué tiene que hacer'), text),
        att.tray, att.pick, h('button.btn', { onclick: () => att.pick.click() }, 'Adjuntar'),
        choices('new-model', 'Modelo', MODELS, t.model, v => { t.model = v; }), choices('new-effort', 'Esfuerzo', EFFORTS, t.effort, v => { t.effort = v; }),
        err, h('.actions', {}, h('button.btn.main', { onclick: submit }, 'Empezar el encargo')));
      D.birth?.(d.querySelector('.birth'), figure);
    }
    task.d.querySelector('datalist').replaceChildren(...[...new Set(store.state.agents.map(a => a.project))].map(value => h('option', { value })));
    dialog('new-task', () => {}, { keep: task.d }); // kept, so closing by mistake loses nothing
  }

  /* ---------- chat ---------- */
  const fig = orb('f1a70c31', 'idle');
  const who = h('.who', {}, fact('name'), stateTag(), D.next && fact('mem', 'ctx'));
  const head = h('header.head', {}, h('button.icon', { 'aria-label': 'Volver', onclick: back }, '‹'), fig, who, h('button.icon', { 'aria-label': 'Opciones del chat', onclick: options }, '⋯'));
  const log = h('.log', { tabIndex: 0, role: 'log', 'aria-label': 'Mensajes' });
  const jump = h('button.btn.slim.jump', { hidden: true, onclick: () => toEnd(true) }, 'Bajar');
  const logwrap = h('.logwrap', {}, log, jump);
  const workText = h('span.clamp1');
  let stopBtn = twoTap('Parar', '¿Parar? Toca otra vez', () => store.stop(cur), 'btn.slim.warn');
  const workbar = h('.workbar', {}, workText, stopBtn);
  const queue = h('.queue', { 'aria-label': 'Mensajes en cola' }), replying = h('.replying');
  const att = attachments(() => paintSend());
  const input = h('textarea', { rows: '1', placeholder: 'Escribe un mensaje', 'aria-label': 'Mensaje' });
  const send = h('button.icon.send', { 'aria-label': 'Enviar', onclick: submit }, '↑');
  const box = h('.box', {}, h('button.icon', { 'aria-label': 'Adjuntar una foto o un fichero', onclick: () => att.pick.click() }, '+'), input, send);
  const setup = h('button.btn.slim.setup', { onclick: pickerSheet }, h('i.bars', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span.clamp1'));
  const project = h('button.btn.slim.project', { onclick: projectSheet }, h('span.clamp1'));
  const tools = D.next && h('.tools', {}, setup, project);
  const foot = h('footer.foot', {}, workbar, queue, replying, att.tray, att.pick, ...(tools ? [tools] : []), box);
  const others = D.others && h('nav.others', { 'aria-label': 'Los demás chats' });
  chat.append(head, ...(others ? [others] : []), logwrap, foot);
  /** 61-65: the title and last reply of every other chat stay under the figure. */
  function paintOthers() {
    if (!others || !cur) return;
    keyed(others, store.sorted().filter(a => a.id !== cur), a => a.id, a => {
      const el = h('button.other', {}, orb(a.id, a.phase), h('span.otxt', {}, h('span.oname', {}, glyph(), fact('name', 'clamp1')), fact('reply', 'clamp1')));
      bind(el, a.id);
      return el;
    }, (el, a) => { fill(el, a); setOrb(el.firstChild, a.id, a.phase); el.setAttribute('aria-label', `Cambiar a ${describe(a)}`); });
  }
  if (D.next) {
    app.classList.add('next'); head.classList.add('stage');
    const cv = h('canvas.set');
    head.prepend(cv);
    let mem = 0;
    sketch(cv, (ctx, w, hh, t) => {
      const a = store.get(cur);
      if (!a) return;
      mem = mix(mem, a.mem / 100, still.matches ? 1 : 0.06);
      D.stage.draw(ctx, w, hh, t, { mem, phase: a.phase, id: a.id, x: fig.offsetLeft, y: fig.offsetTop, r: fig.offsetWidth / 2 });
    });
  }

  const hold = id => { if (!pending.has(id)) pending.set(id, { items: [], quote: null }); return pending.get(id); };
  const nearEnd = () => log.scrollHeight - log.scrollTop - log.clientHeight < 70;
  let pinnedEnd = true, moved = false;
  for (const t of ['pointerdown', 'wheel', 'keydown']) log.addEventListener(t, () => { moved = true; }, { passive: true });
  function toEnd(smooth) { log.scrollTo({ top: log.scrollHeight, behavior: smooth && !still.matches ? 'smooth' : 'instant' }); }
  log.addEventListener('scroll', () => {
    pinnedEnd = nearEnd();
    if (pinnedEnd) missed = 0;
    paintJump(); D.chat?.scroll?.(log);
  }, { passive: true });
  // the keyboard shrinks the log: stay on the last message if it was visible
  new ResizeObserver(() => { if (pinnedEnd && !chat.hidden) toEnd(); }).observe(log);
  function paintJump() { jump.hidden = pinnedEnd; jump.textContent = missed ? `${missed} ${missed === 1 ? 'nuevo' : 'nuevos'} ↓` : 'Bajar ↓'; }

  function grow() { input.style.height = '44px'; input.style.height = `${Math.min(132, Math.max(44, input.scrollHeight))}px`; }
  function paintSend() { send.disabled = !(input.value.trim() || att.count()) || !att.ready(); }
  let draftTimer = 0, draftFor = null;
  function flushDraft() { clearTimeout(draftTimer); if (draftFor) { const id = draftFor; draftFor = null; store.draft(id, input.value); } }
  input.addEventListener('input', () => { grow(); paintSend(); draftFor = cur; clearTimeout(draftTimer); draftTimer = setTimeout(flushDraft, 300); });
  addEventListener('pagehide', flushDraft);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !coarse.matches) { e.preventDefault(); submit(); }
  });
  function submit() {
    if (send.disabled) return;
    const p = hold(cur);
    clearTimeout(draftTimer); draftFor = null;
    store.send(cur, { text: input.value.trim(), ...att.take(), quote: p.quote });
    p.quote = null; input.value = ''; newMark = null;
    grow(); paintSend(); paintFoot(); paintLog(); toEnd();
    input.focus();
  }

  function quoteEl(q) { return h('p.quote.clamp2', {}, `${q.from === 'me' ? 'Tú' : store.get(cur)?.name}: ${q.text}`); }
  function bubble(m) {
    const ph = m.photos || [];
    return h('.bubble', {}, m.quote && quoteEl(m.quote), m.text && h('p', {}, m.text),
      m.list && h('ul', {}, m.list.map(t => h('li', {}, t))),
      m.code && h('.code', {}, h('header', {}, m.code.lang, h('button', { onclick: () => copy(m.code.text) }, 'Copiar código')), h('pre', { tabIndex: 0 }, m.code.text)),
      ph.length > 0 && h(`.photos${ph.length > 1 ? '.many' : ''}`, {}, ph.map((p, i) => (srcOf(p)
        ? h('button', { 'aria-label': `Ampliar: ${p.alt || 'foto'}`, onclick: () => photo(ph, i) }, h('img', { src: srcOf(p), alt: p.alt || '', draggable: false }))
        : h('p.lost', {}, `${p.alt}: la imagen no cabía en este navegador`)))),
      (m.files || []).map(f => h('.file', {}, h('span', {}, f.name, h('small', {}, f.size)))),
      m.steps && h('details', {}, h('summary', {}, `${m.steps.length} ${m.steps.length === 1 ? 'paso' : 'pasos'}`), h('ol', {}, m.steps.map(s => h('li', {}, s)))));
  }
  const ST = { sending: 'Enviando', sent: 'Enviado ✓', delivered: 'Entregado ✓✓', read: 'Leído ✓✓' };
  function metaKids(m) {
    if (m.st === 'failed') return [h('span.failed', {}, 'No se ha enviado'), h('button.btn.slim.warn', { onclick: () => store.retry(cur, m.id) }, 'Reintentar')];
    return [h('time', {}, clock(m.at)), m.st && h('span', { 'data-st': m.st }, ST[m.st]),
      h('button.more', { 'aria-label': 'Acciones del mensaje', onclick: () => messageSheet(m) }, '⋯')].filter(Boolean);
  }
  function entry(it) {
    if (it.day) return h('.day', {}, it.day);
    if (it.mark) return h('.mark', {}, 'Mensajes nuevos');
    if (it.hello) return h('.hello', {}, h('h2', {}, '¿Qué necesitas?'), h('p', {}, 'El chat empieza con tu primer mensaje, que también le da el título.'));
    const m = it.m;
    if (m.from === 'sys') return h('.msg.sys', { 'data-id': m.id }, m.text);
    return h(`.msg.${m.from}`, { 'data-id': m.id }, bubble(m), h('.meta'));
  }
  function paintLog() {
    const a = store.get(cur);
    if (!a) return;
    const items = a.fresh ? [{ k: 'hello', hello: true }] : [];
    let day = '';
    for (const m of a.msgs) {
      const d = dayName(m.at);
      if (d !== day) { day = d; items.push({ k: `day ${d} ${items.length}`, day: d }); }
      if (m.id === newMark) items.push({ k: 'mark', mark: true });
      items.push({ k: m.id, m });
    }
    keyed(log, items, it => it.k, entry, (el, it) => {
      const meta = it.m && el.querySelector('.meta'), sig = meta && `${it.m.st}|${it.m.at}`;
      if (meta && el._sig !== sig) { el._sig = sig; meta.replaceChildren(...metaKids(it.m)); }
    });
  }
  function paintFoot() {
    const a = store.get(cur), p = hold(cur);
    workbar.hidden = !a.turn; workText.textContent = a.turn ? `» ${a.say}` : '';
    queue.hidden = !a.queue.length;
    keyed(queue, a.queue, m => m.id, m => h('div', {}, h('p.clamp2', {}, `En cola: ${m.text || 'adjunto'}`),
      h('button.btn.slim', { onclick: () => store.sendNow(cur, m.id) }, 'Enviar ya'),
      h('button.icon', { 'aria-label': 'Quitar de la cola', onclick: () => store.unqueue(cur, m.id) }, '✕')));
    replying.hidden = !p.quote;
    if (p.quote) replying.replaceChildren(h('p.clamp1', {}, `Citas: ${p.quote.text}`), h('button.icon', { 'aria-label': 'Quitar la cita', onclick: () => { p.quote = null; paintFoot(); } }, '✕'));
  }
  let shownLast = null;
  function paintChat(first) {
    const a = store.get(cur);
    if (!a) { if (cur) back(); return; } // the demo was reset and this agent no longer exists
    fill(head, a); setOrb(fig, a.id, a.phase);
    if (tools) {
      setup.lastChild.textContent = setupText(a); setup.dataset.effort = a.effort;
      setup.setAttribute('aria-label', `Modelo y esfuerzo: ${a.model}, ${a.effort}`);
      project.lastChild.textContent = a.project; project.setAttribute('aria-label', `Proyecto: ${a.project}`);
    }
    chat.dataset.phase = a.phase;
    paintOthers();
    chat.style.setProperty('--mem', a.mem);
    const stick = first || pinnedEnd, lastAgent = a.msgs.findLast(m => m.from !== 'me')?.id;
    paintFoot(); paintLog();
    if (!first && lastAgent !== shownLast && !stick) missed++;
    shownLast = lastAgent;
    if (stick && !first) toEnd();
    paintJump();
    D.chat?.update?.(a, api);
  }
  /** Fill the chat with `id` and place the scroll at the first unread message, or at the end. */
  function loadChat(id) {
    flushDraft();
    if (stopBtn.textContent !== 'Parar') { const b = twoTap('Parar', '¿Parar? Toca otra vez', () => store.stop(cur), 'btn.slim.warn'); stopBtn.replaceWith(b); stopBtn = b; }
    cur = id; missed = 0; newMark = null;
    const a = store.get(id);
    if (a.unread) newMark = a.msgs.filter(m => m.from === 'agent').at(-a.unread)?.id || null;
    if (others) others.scrollLeft = 0;
    log.replaceChildren(); log._nodes = new Map(); queue.replaceChildren(); queue._nodes = new Map();
    input.value = a.draft; chat.hidden = false;
    att.use(hold(id).items);
    paintChat(true); grow(); paintSend();
    const place = () => {
      const mark = log.querySelector('.mark');
      if (mark) log.scrollTop += mark.getBoundingClientRect().top - log.getBoundingClientRect().top - 12; else toEnd();
      pinnedEnd = nearEnd(); paintJump();
    };
    place(); moved = false;
    // the web font may arrive later and change every height: place it again unless the reader has already moved
    if (document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (cur === id && !moved) place(); });
    store.read(id);
    D.chat?.scroll?.(log);
  }

  /* ---------- opening and closing, with the figure in flight ---------- */
  function fly(id, from, to, hide) {
    if (still.matches || !from?.width || !to?.width) return Promise.resolve();
    const size = Math.max(from.width, to.width), c = orb(id, store.get(id)?.phase || 'idle', 'flight');
    c.style.width = `${size}px`; c.dataset.mini = to.width < 110 ? '1' : '0';
    document.body.append(c);
    hide.forEach(el => el?.classList.add('away'));
    const at = r => `translate(${r.left}px,${r.top}px) scale(${r.width / size})`;
    return c.animate([{ transform: at(from) }, { transform: at(to) }], { duration: 440, easing: EASE, fill: 'both' }).finished.catch(() => {}).then(() => c.remove());
  }
  const DEFAULT_IN = () => [{ transform: 'translateY(100%)' }, { transform: 'none' }];
  let awayId = null;
  function markAway() {
    for (const c of home.querySelectorAll('.orb.away')) c.classList.remove('away');
    if (awayId) homeUI.orb(awayId)?.classList.add('away');
  }
  async function showChat(id, { from, animate = true } = {}) {
    const run = ++anim, homeOrb = homeUI.orb(id);
    const start = from || (homeOrb?.checkVisibility() ? homeOrb.getBoundingClientRect() : null);
    chat.getAnimations().forEach(x => x.cancel());
    home.classList.remove('covered');
    chat.style.transform = ''; cur = id;
    D.chat?.before?.(id);
    loadChat(id);
    if (!D.split) home.inert = true;
    awayId = id; markAway();
    fig.classList.remove('away');
    app.classList.add('in-chat');
    render();
    chat.focus({ preventScroll: true });
    if (animate && !still.matches) {
      const end = fig.getBoundingClientRect();
      chat.animate((D.enter || DEFAULT_IN)(start), { duration: 420, easing: EASE });
      await fly(id, start, end, [fig]);
      if (run === anim || cur) fig.classList.remove('away');
    }
    if (run === anim && !D.split) home.classList.add('covered');
  }
  async function hideChat() {
    const run = ++anim, id = cur;
    flushDraft();
    const start = fig.getBoundingClientRect(), dragged = chat.style.transform;
    input.blur();
    cur = null; home.inert = false; home.classList.remove('covered'); app.classList.remove('in-chat');
    D.chat?.after?.(id);
    render(); homeUI.reveal?.(id);
    const target = homeUI.orb(id);
    target?.parentElement?.closest('button,a')?.focus({ preventScroll: true });
    if (!still.matches) {
      const frames = (D.enter || DEFAULT_IN)(target?.getBoundingClientRect()).reverse();
      if (dragged) frames[0] = { ...frames[0], transform: dragged };
      const out = chat.animate(frames, { duration: 360, easing: EASE, fill: 'forwards' });
      await Promise.all([out.finished.catch(() => {}), fly(id, start, target?.getBoundingClientRect(), [fig, target])]);
      if (run !== anim) return; // opened again meanwhile
      out.cancel();
    }
    if (run !== anim) return;
    chat.hidden = true; chat.style.transform = ''; fig.classList.remove('away');
    awayId = null; markAway();
  }
  function open(id, { from } = {}) {
    if (!store.get(id) || cur === id) { if (layers.length && !layers.at(-1).isChat) back(); return; }
    const top = layers.at(-1);
    if (cur) { if (top.isChat) switchTo(id); else back().then(() => switchTo(id)); return; }
    const layer = { isChat: true, close: hideChat };
    if (top) { top.close(); layers.pop(); layers.push(layer); showChat(id, { from }); history.replaceState(history.state, '', hash()); return; }
    showChat(id, { from });
    pushLayer(layer);
  }
  /** Change the open chat to another agent without adding a "back" step. */
  function switchTo(id) {
    if (!cur || cur === id || !store.get(id)) return;
    const prev = cur, source = D.split && homeUI.orb(id), start = source && source.getBoundingClientRect();
    D.chat?.before?.(id, prev);
    loadChat(id); awayId = id; markAway(); render();
    history.replaceState(history.state, '', hash());
    if (start) fly(id, start, fig.getBoundingClientRect(), [fig]).then(() => fig.classList.remove('away')); else pokeOrb(id);
  }

  /* ---------- closing by dragging down ---------- */
  let drag = null;
  const slide = D.dragFrame || (dy => `translateY(${dy}px)`);
  function dragStart(y) { drag = { y, dy: 0, t: performance.now(), v: 0, ly: y }; D.drag?.start?.(); }
  function dragMove(y) {
    const now = performance.now(), dt = now - drag.t;
    if (dt > 0) drag.v = 0.6 * ((y - drag.ly) / dt) + 0.4 * drag.v;
    drag.t = now; drag.ly = y; drag.dy = y - drag.y;
    if (!D.split) home.classList.remove('covered');
    if (D.drag) D.drag.move(drag.dy); else chat.style.transform = slide(Math.max(0, drag.dy));
  }
  function dragEnd(cancelled) {
    if (!drag) return;
    const { dy, v } = drag; drag = null;
    const fast = performance.now() - 80, close = !cancelled && (D.drag ? D.drag.end(dy, v) : dy > 110 || (dy > 40 && v > 0.3 && fast));
    if (cancelled) D.drag?.end(0, 0);
    if (close) { back(); return; }
    if (D.drag) return;
    const was = chat.style.transform, run = anim;
    chat.style.transform = '';
    if (!was) return;
    const spring = chat.animate([{ transform: was }, { transform: 'none' }], { duration: still.matches ? 0 : 260, easing: EASE });
    spring.finished.catch(() => {}).then(() => { if (run === anim && cur && !drag && !D.split) home.classList.add('covered'); });
  }
  let headPtr = null, headMoved = false;
  head.addEventListener('pointerdown', e => {
    headMoved = false;
    if (e.target.closest('[data-nodrag]') || e.button) return;
    headPtr = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  head.addEventListener('pointermove', e => {
    if (headPtr?.id !== e.pointerId) return;
    if (!drag && Math.abs(e.clientY - headPtr.y) > 8) { headMoved = true; head.setPointerCapture(e.pointerId); dragStart(headPtr.y); }
    if (drag) dragMove(e.clientY);
  });
  head.addEventListener('pointerup', () => { headPtr = null; dragEnd(); });
  head.addEventListener('pointercancel', () => { headPtr = null; dragEnd(true); });
  head.addEventListener('click', e => { if (headMoved) { e.stopPropagation(); e.preventDefault(); headMoved = false; } }, true);

  // in the log the browser scrolls; we only take the gesture when it starts at the very top and goes down
  let touch = null;
  log.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { if (touch?.mode) endTouch(true); touch = null; return; }
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, top: log.scrollTop <= 0, mode: null, pre: !!e.target.closest('pre') };
  }, { passive: true });
  log.addEventListener('touchmove', e => {
    if (!touch || e.touches.length > 1) return;
    const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (!touch.mode) {
      if (Math.hypot(dx, dy) < 8) { if (touch.top && dy > 0 && e.cancelable) e.preventDefault(); return; }
      if (touch.top && dy > Math.abs(dx)) { touch.mode = 'down'; dragStart(t.clientY); }
      else if (D.side && !touch.pre && Math.abs(dx) > Math.abs(dy) * 1.4) touch.mode = 'side';
      else { touch = null; return; }
    }
    if (!e.cancelable) return;
    e.preventDefault();
    if (touch.mode === 'down') dragMove(t.clientY); else { touch.dx = dx; chat.style.transform = D.side.frame(dx); }
  }, { passive: false });
  function endTouch(cancelled) {
    if (touch?.mode === 'down') dragEnd(cancelled);
    if (touch?.mode === 'side') {
      const dx = touch.dx || 0, next = !cancelled && Math.abs(dx) > 80 && D.side.next(cur, dx < 0 ? 1 : -1, api);
      const was = chat.style.transform; chat.style.transform = '';
      if (next) { switchTo(next); chat.animate([{ transform: D.side.frame(-Math.sign(dx) * 260) }, { transform: 'none' }], { duration: 320, easing: EASE }); }
      else chat.animate([{ transform: was }, { transform: 'none' }], { duration: 240, easing: EASE });
    }
    touch = null;
  }
  log.addEventListener('touchend', () => endTouch(false));
  log.addEventListener('touchcancel', () => endTouch(true));
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !document.querySelector('dialog[open]')) back(); });

  /* ---------- home ---------- */
  const api = {
    store, home, chat, head, log, foot, fig, h, orb, setOrb, pokeOrb, keyed, fill, fact, tint, glyph, stateTag, describe, ago, bind, usageEl, used: () => ({ five: store.state.usage.five / 100, week: store.state.usage.week / 100 }), twoTap, toast, PHASES,
    open, actions, newTask, switchTo, back, rename, get current() { return cur; }, get still() { return still.matches; },
    newButton: (label = D.next ? 'Chat nuevo' : 'Encargo nuevo', cls = 'btn.main.add') => h(`button.${cls}`, { onclick: newTask }, label),
  };
  /** 41-50: every agent with its title and last reply always written. `after(el, agent, index)` adds what each design needs. */
  api.list = (box, after, tag = 'button') => {
    const make = a => {
      const el = h(`${tag}.item`, tag === 'a' ? { href: `#chat/${a.id}`, draggable: 'false' } : {}, orb(a.id, a.phase), h('span.txt', {}, fact('name', 'clamp2'),
        h('span.line', {}, stateTag(), fact('new'), fact('at'), fact('pin')), fact('reply', 'clamp3')));
      bind(el, a.id);
      return el;
    };
    return {
      render(list) {
        let i = 0;
        keyed(box, list, a => a.id, make, (el, a) => {
          fill(el, a); setOrb(el.querySelector('.orb'), a.id, a.phase);
          el.setAttribute('aria-label', `${a.name}. ${PHASES[a.phase].label}. ${el.querySelector('.reply').textContent}. ${ago(a.at)}${a.unread ? `. ${a.unread} sin leer` : ''}${a.pinned ? '. Anclado' : ''}`);
          after?.(el, a, i++);
        });
      },
      orb: id => box.querySelector(`.orb[data-agent="${id}"]`),
      reveal(id) { this.orb(id)?.closest('.item').scrollIntoView({ block: 'nearest' }); },
    };
  };
  const homeUI = D.home(home, api);
  const empty = h('.empty', { hidden: true }, h('h2', {}, D.empty.title), h('p', {}, D.empty.text), h('button.btn.main', { onclick: newTask }, D.next ? 'Empezar el primer chat' : 'Crear el primer encargo'));
  home.append(empty);
  D.chat?.build?.(api);
  function render() {
    const list = store.sorted();
    empty.hidden = list.length > 0; home.classList.toggle('is-empty', !list.length);
    homeUI.render(list);
    if (awayId) markAway();
  }
  store.setViewing(id => id === cur && !document.hidden);
  store.on(() => {
    render();
    if (cur) {
      paintChat(false);
      if (!document.hidden && store.get(cur)?.unread) queueMicrotask(() => cur && store.read(cur));
    }
  });
  setInterval(() => { if (!document.hidden) { render(); if (cur) fill(head, store.get(cur)); } }, 30e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && cur) store.read(cur); });
  // browsers that do not resize the page for the keyboard still report it here
  if (window.visualViewport && window === window.top) {
    visualViewport.addEventListener('resize', () => {
      const gap = innerHeight - visualViewport.height;
      document.documentElement.style.setProperty('--vh', gap > 80 && visualViewport.scale < 1.05 ? `${visualViewport.height}px` : '100dvh');
    });
  }
  render();

  function route() {
    const m = location.hash.match(/^#chat(?:\/(.+))?$/);
    const id = m && (m[1] ? store.get(m[1])?.id : store.sorted().sort((a, b) => PHASES[a.phase].rank - PHASES[b.phase].rank)[0]?.id);
    while (layers.length) layers.pop().close();
    const depth = history.state?.depth || 0;
    if (id && depth === 1) { layers.push({ isChat: true, close: hideChat }); showChat(id, { animate: false }); return; }
    history.replaceState({ depth: 0 }, '', '#home');
    if (id) { showChat(id, { animate: false }); pushLayer({ isChat: true, close: hideChat }); }
  }
  // after a reload with a sheet open, go back to the entry of the screen that is shown again
  const want = /^#chat/.test(location.hash) ? 1 : 0, depth = history.state?.depth || 0;
  if (depth > want) history.go(want - depth);
  else route();
  // the go() above ends in popstate: show the chat it lands on
  if (depth > want && want) { layers.push({ isChat: true, close: hideChat }); const id = location.hash.slice(6); if (store.get(id)) showChat(id, { animate: false }); }
  window.kitReady = true;
  window.kitStore = store; // used by tests/kit.py
}
