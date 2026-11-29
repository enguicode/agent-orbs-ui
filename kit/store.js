// State, persistence and simulated agents for designs 31-40.
// Everything that will happen later is stored as a timestamp, so a reload resumes it without losing or repeating messages.
import { seed, scriptOf } from './data.js';

export const PHASES = {
  wait: { label: 'Te espera', glyph: '?', mood: 'waiting', rank: 0 },
  block: { label: 'Bloqueado', glyph: '!', mood: 'blocked', rank: 0 },
  work: { label: 'Trabajando', glyph: '»', mood: 'working', rank: 1 },
  done: { label: 'Terminado', glyph: '✓', mood: 'resting', rank: 2 },
  idle: { label: 'Inactivo', glyph: '–', mood: 'resting', rank: 3 },
};
export const MODELS = ['Fable', 'Opus', 'Sonnet', 'Haiku'];
export const EFFORTS = ['bajo', 'medio', 'alto'];
const STEP_MS = { sending: 600, sent: 600, delivered: 800 };
const NEXT = { sending: 'sent', sent: 'delivered', delivered: 'read' };

const valid = s => s && s.v === 1 && Number.isInteger(s.seq) && Array.isArray(s.agents) && s.usage
  && s.agents.every(a => a && typeof a.id === 'string' && typeof a.name === 'string' && PHASES[a.phase] && Array.isArray(a.msgs) && Array.isArray(a.queue)
    && a.msgs.every(m => m && typeof m.id === 'string' && Number.isFinite(m.at)));

const titleOf = text => {
  const line = text.split('\n')[0].trim();
  return line.length > 48 ? `${line.slice(0, 48).replace(/\s+\S*$/, '')}…` : line;
};

export function createStore(designId, count = 14) {
  const key = `orbs-ui:${designId}:${count}`;
  const subs = new Set();
  let raw = null, state = null, leader = !navigator.locks, failNext = false, viewing = null;

  const read = () => { try { return localStorage.getItem(key); } catch { return null; } };
  function load() {
    const text = read();
    if (state && text === raw) return;
    let next = null;
    try { next = text && JSON.parse(text); } catch { /* damaged data: start again below */ }
    if (valid(next)) { state = next; raw = text; } else if (!state || text) { state = seed(count); save(); }
  }
  function save() {
    const write = s => { const text = JSON.stringify(s); localStorage.setItem(key, text); raw = text; };
    try { write(state); } catch {
      // storage is full or blocked: keep every message and drop only the attached picture data
      try { write(JSON.parse(JSON.stringify(state, (k, v) => (k === 'src' ? undefined : v)))); } catch { raw = read(); }
    }
  }
  const emit = () => { for (const fn of subs) fn(state); };
  /** Apply `fn` over the newest saved state (another frame may have changed it), then save and notify. */
  function mutate(fn) { load(); const out = fn(state); save(); emit(); return out; }
  const get = id => state.agents.find(a => a.id === id);
  const newId = s => `m${s.seq++}-${Math.random().toString(36).slice(2, 7)}`;

  load();
  addEventListener('storage', e => { if (e.key === key || e.key === null) { load(); emit(); } });
  // the catalog opens the same design in two frames: only one of them moves the simulation forward
  navigator.locks?.request(key, () => { leader = true; return new Promise(() => {}); }).catch(() => { leader = true; });

  function push(s, a, msg) {
    a.msgs.push({ id: newId(s), at: Date.now(), ...msg });
    if (msg.from === 'agent') { a.at = Date.now(); a.say = msg.text; if (viewing?.(a.id) !== true) a.unread++; }
  }
  function deliver(a, m) {
    m.st = 'sending'; m.at = Date.now(); m.due = Date.now() + STEP_MS.sending;
    if (m.fail) { m.willFail = true; delete m.fail; }
    a.msgs.push(m); a.at = m.at;
    a.say = `Tú: ${m.text || 'adjunto'}`;
  }
  function replyText(a, m) {
    const replies = scriptOf(a.id)?.replies || [`Empiezo con «${a.name}»: miro primero qué hay hecho en ${a.project}.`, `He terminado la primera parte de «${a.name}». Lo siguiente es probarla.`, `He revisado «${a.name}» con lo que me has dicho y no he visto fallos.`];
    const got = [m.photos?.length && 'la imagen', m.files?.length && 'el fichero'].filter(Boolean).join(' y ');
    return (got ? `He recibido ${got}. ` : '') + replies[a.replyN++ % replies.length];
  }

  function step(now) {
    let changed = false;
    for (const a of state.agents) {
      for (const m of [...a.msgs]) {
        if (!m.due || m.due > now) continue;
        changed = true;
        if (m.willFail) { m.st = 'failed'; delete m.willFail; delete m.due; continue; }
        m.st = NEXT[m.st];
        if (STEP_MS[m.st]) m.due = now + STEP_MS[m.st];
        else {
          delete m.due;
          // read: answer inside the current turn, or start a new one
          a.phase = 'work'; a.say = 'Escribiendo…';
          a.turn = { end: now + 3500, replies: [...(a.turn?.replies || []), m.id] };
        }
      }
      if (a.turn?.end && a.turn.end <= now) {
        changed = true;
        const ids = a.turn.replies || [];
        const targets = a.msgs.filter(m => ids.includes(m.id));
        a.turn = null; a.phase = 'done'; a.mem = Math.min(96, a.mem + 2);
        state.usage.five = Math.min(99, state.usage.five + 1);
        if (targets.length) for (const m of targets) push(state, a, { from: 'agent', text: replyText(a, m), steps: ['Leyó tu mensaje', `Revisó ${a.project}`] });
        else push(state, a, { from: 'agent', text: `${a.say.replace(/: \d+ de .*/, '')}: terminado.` });
      }
      // the queue waits for the turn and for the previous message, and stays still after a stop
      const inFlight = a.msgs.some(m => m.due);
      if (!a.turn && !inFlight && a.queue.length && !a.held) { deliver(a, a.queue.shift()); changed = true; }
      if (a.turn && !a.turn.end && a.queue.length && !a.held) { a.turn.end = now + 14000; changed = true; }
      const prog = scriptOf(a.id)?.progress;
      if (a.turn && !a.turn.end && prog && a.prog < prog.length - 1 && now > state.bornAt + (a.prog + 1) * 30e3) {
        a.prog++; push(state, a, { from: 'agent', text: prog[a.prog] }); changed = true;
      }
    }
    if (state.usage.fiveReset < now) { state.usage.five = 2; state.usage.fiveReset = now + 5 * 3600e3; changed = true; }
    if (state.usage.weekReset < now) { state.usage.week = 1; state.usage.weekReset = now + 7 * 86400e3; changed = true; }
    return changed;
  }
  setInterval(() => { if (!leader) return; load(); if (step(Date.now())) { save(); emit(); } }, 250);

  return {
    get state() { return state; },
    get,
    on(fn) { subs.add(fn); return () => subs.delete(fn); },
    /** `fn(id)` says whether that chat is on screen, so its new messages count as read. */
    setViewing(fn) { viewing = fn; },
    sorted() {
      return state.agents.filter(a => !a.fresh).sort((a, b) => b.pinned - a.pinned || PHASES[a.phase].rank - PHASES[b.phase].rank || b.at - a.at);
    },
    read: id => { if (get(id)?.unread) mutate(() => { get(id).unread = 0; }); },
    draft: (id, text) => { if (get(id) && get(id).draft !== text) mutate(() => { get(id).draft = text; }); },
    pin: id => mutate(() => { get(id).pinned = !get(id).pinned; }),
    rename: (id, name) => mutate(() => { Object.assign(get(id), { name, named: true }); }),
    set: (id, patch) => mutate(() => { Object.assign(get(id), patch); }),
    armFailure() { failNext = true; },
    send(id, { text = '', photos, files, quote } = {}) {
      return mutate(s => {
        const a = get(id);
        if (a.fresh) {
          // the first message turns the draft chat into a real one
          delete a.fresh;
          if (!a.named) a.name = titleOf(text || photos?.[0]?.alt || files?.[0]?.name || 'Chat nuevo');
          a.phase = 'work'; a.turn = { end: Date.now() + 9000, replies: [] };
          const first = { id: newId(s), from: 'me', text, ...(photos?.length && { photos }), ...(files?.length && { files }), ...(failNext && { fail: true }) };
          failNext = false; a.draft = '';
          deliver(a, first); a.say = 'Leyendo tu mensaje';
          return first.id;
        }
        const m = { id: newId(s), from: 'me', at: Date.now(), text, ...(photos?.length && { photos }), ...(files?.length && { files }), ...(quote && { quote }), ...(failNext && { fail: true }) };
        failNext = false;
        a.draft = '';
        if (a.turn || a.queue.length || a.msgs.some(x => x.due)) { m.st = 'queued'; a.queue.push(m); delete a.held; } else deliver(a, m);
        return m.id;
      });
    },
    sendNow: (id, mid) => mutate(() => {
      const a = get(id), i = a.queue.findIndex(m => m.id === mid);
      if (i >= 0) { const [m] = a.queue.splice(i, 1); if (!a.queue.length) delete a.held; deliver(a, m); }
    }),
    unqueue: (id, mid) => mutate(() => { const a = get(id); a.queue = a.queue.filter(m => m.id !== mid); if (!a.queue.length) delete a.held; }),
    retry: (id, mid) => mutate(() => {
      const a = get(id), m = a.msgs.find(x => x.id === mid);
      if (m?.st !== 'failed') return;
      a.msgs = a.msgs.filter(x => x !== m); deliver(a, m);
    }),
    stop: id => mutate(s => {
      const a = get(id);
      if (!a.turn) return;
      a.turn = null; a.phase = 'idle'; if (a.queue.length) a.held = true;
      push(s, a, { from: 'sys', text: 'Has parado el turno' });
      a.say = 'Parado por ti'; a.at = Date.now();
    }),
    compact: id => mutate(s => {
      const a = get(id);
      push(s, a, { from: 'sys', text: `Memoria compactada: del ${a.mem} % al ${Math.max(1, Math.round(a.mem * 0.2))} %` });
      a.mem = Math.max(1, Math.round(a.mem * 0.2));
    }),
    create({ id, project, name, text, model, effort, photos, files }) {
      mutate(s => {
        const a = { id, name, project, phase: 'work', pinned: false, unread: 0, model, effort, mem: 1, say: '', at: Date.now(), draft: '', replyN: 0, prog: 0, turn: null, queue: [], msgs: [] };
        s.agents.push(a);
        deliver(a, { id: newId(s), from: 'me', text, ...(photos?.length && { photos }), ...(files?.length && { files }) });
        // it starts working at once; the turn ends with the reply to this first message
        a.turn = { end: Date.now() + 9000, replies: [] }; a.say = 'Empezando el encargo';
      });
    },
    /** The unsent new chat, created on demand. It is a normal agent, so every chat option works on it. */
    fresh() {
      const old = state.agents.find(a => a.fresh);
      if (old) return old.id;
      const id = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('');
      mutate(s => s.agents.push({ id, fresh: true, name: 'Chat nuevo', project: 'Sin proyecto', phase: 'idle', pinned: false, unread: 0, model: 'Opus', effort: 'medio', mem: 0, say: '', at: Date.now(), draft: '', replyN: 0, prog: 0, turn: null, queue: [], msgs: [] }));
      return id;
    },
    reset() { state = seed(count); save(); emit(); },
  };
}
