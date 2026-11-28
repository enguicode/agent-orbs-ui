// Shared mock data (same shape as GET /api/agents/) and live orb canvases for the A–E view proposals.
import { generateEntityFromSeed, drawLivingEntity, stepEntity } from './poly-orb.js';

export const usage = { five: 38, fiveReset: '21:40', week: 61, weekReset: 'lun 09:00' };
export const agents = [
  { id: 'a3f19c02', name: 'Diseño de portada', mood: 'waiting', at: 'hace 3 min',
    say: '¿Aplico contraste alto en la cabecera o dejo el acabado suave?', model: 'Opus · Alto', unread: true },
  { id: '7b20e4d1', name: 'Publicar versión 2.4', mood: 'blocked', at: 'hace 12 min',
    say: 'Necesito permiso de escritura en /srv/releases/v2.4 para publicar. ¿Te parece?', model: 'Sonnet · Medio', unread: true },
  { id: 'c91d0a77', name: 'Interfaz móvil', mood: 'working', at: 'ahora',
    say: 'Haciendo capturas como móvil de las cinco propuestas', model: 'Opus · Medio' },
  { id: '4e8b2f10', name: 'Optimizar consultas', mood: 'working', at: 'ahora',
    say: 'Revisando 14 consultas lentas (9 de 14)', model: 'Sonnet · Medio' },
  { id: 'e05a6c3b', name: 'Copia diaria', mood: 'resting', at: 'hace 40 min',
    say: 'Hecho: 4,2 GB copiados y comprobados.', model: 'Haiku · Bajo', unread: true },
  { id: '1d77f9e8', name: 'Portal de documentación', mood: 'resting', at: 'ayer',
    say: 'Dejé tres ideas para el portal en la spec.', model: 'Opus · Alto' },
];
export const moodLabel = { waiting: 'Te espera', blocked: 'Bloqueado', working: 'Trabajando', resting: 'En reposo' };

const live = [];
/** Turn every visible <canvas data-orb="<id>" data-mood="…"> into a live poly-orb figure (once per canvas). */
export function mountOrbs(root = document) {
  for (let i = live.length - 1; i >= 0; i--) if (!live[i].c.isConnected) live.splice(i, 1);
  for (const c of root.querySelectorAll('canvas[data-orb]')) {
    const r = c.getBoundingClientRect();
    if (c.dataset.live === c.dataset.orb || !r.width) continue; // hidden screens mount when shown
    const old = live.findIndex(o => o.c === c); if (old >= 0) live.splice(old, 1);
    const dpr = devicePixelRatio || 1;
    c.width = r.width * dpr; c.height = r.height * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.dataset.live = c.dataset.orb;
    live.push({ c, ctx, w: r.width, h: r.height, mini: r.width < 120,
      ent: generateEntityFromSeed(c.dataset.orb, c.dataset.mood || 'working') });
  }
}

/* Per-agent chat. The mocks are drawn with the chat of "Diseño de portada" (a3f19c02);
   the other agents swap those texts by role. */
const ME = 'a3f19c02';
export const chats = {
  '7b20e4d1': { full: 'Publicar versión 2.4', short: 'Versión', state: 'bloqueado', verb: 'pide',
    ask: 'Empaqueta y publica la versión 2.4 en el entorno beta.', step: 'Compilé el paquete y validé los 14 artefactos.',
    stepShort: 'Compiló 14 artefactos', find: 'Falta permiso de escritura en /srv/releases/v2.4.', find2: 'El resto está listo.',
    findShort: 'sin permiso → parado', q: '¿Me das permiso para publicar en /srv/releases/v2.4?', qShort: '¿permiso para publicar?',
    chips: ['Dar permiso', 'Esperar'] },
  'c91d0a77': { full: 'Interfaz móvil', short: 'agent-orbs', state: 'trabajando', verb: 'informa',
    ask: 'Haz capturas como móvil de las cinco propuestas.', step: 'Abrí las cinco en un móvil de 412 px.',
    stepShort: 'Abrió 5 propuestas a 412 px', find: 'Llevo tres capturas y reviso la de 412 px.', find2: '',
    findShort: 'capturas 3 de 5', q: 'Trabajando: captura 3 de 5.', qShort: 'captura 3 de 5',
    chips: ['Ver avance', 'Parar'] },
  '4e8b2f10': { full: 'Optimizar consultas', short: 'Consultas', state: 'trabajando', verb: 'informa',
    ask: 'Revisa las consultas más lentas del módulo principal.', step: 'Medí las 14 consultas con más tiempo p95.',
    stepShort: 'Midió 14 consultas', find: 'A 12 les falta un índice; voy por la 9 de 14.', find2: '',
    findShort: 'faltan 12 índices', q: 'Trabajando: consulta 9 de 14.', qShort: 'consulta 9 de 14',
    chips: ['Ver avance', 'Parar'] },
  'e05a6c3b': { full: 'Copia diaria', short: 'Copia', state: 'terminado', verb: 'informa',
    ask: 'Haz la copia incremental diaria y comprueba los checksums.', step: 'Copié 4,2 GB.',
    stepShort: 'Copió 4,2 GB', find: 'Los checksums SHA-256 cuadran, sin errores.', find2: '',
    findShort: 'checksums ✓', q: 'Hecho: copia diaria completada.', qShort: 'copia completada',
    chips: ['Repetir', 'Archivar'] },
  '1d77f9e8': { full: 'Portal de documentación', short: 'Portal', state: 'en reposo', verb: 'informa',
    ask: 'Piensa ideas para el portal de documentación.', step: 'Revisé la estructura actual del portal.',
    stepShort: 'Revisó el portal', find: 'Dejé tres ideas en la spec.', find2: '',
    findShort: 'tres ideas en la spec', q: 'Hecho: tres ideas para el portal.', qShort: 'tres ideas listas',
    chips: ['Ver spec', 'Archivar'] },
};
const caseLike = (src, s) => /^[a-z]+-/.test(s) && src !== src.toUpperCase() ? s : src === src.toUpperCase() && /[A-ZÁÉÍÓÚ]/.test(src) ? s.toUpperCase()
  : /^[A-ZÁÉÍÓÚ¿]/.test(src) && !/^¿[a-z]/.test(src) ? s[0].toUpperCase() + s.slice(1) : s;
export function swapText(s, A) {
  const rules = [
    [/La portada se lee mal con poca luz[^?]*\?/i, A.ask],
    [/Leí portada\.css y ejecuté 12 pruebas\./i, A.step],
    [/(leyó|leí|read) portada\.css.*$/i, A.stepShort],
    [/El fallo viene de que la cabecera pierde contraste con poca luz\./i, A.find],
    [/La cabecera pierde contraste con poca luz\./i, A.find],
    [/Los dos arreglos pasan las pruebas\./i, A.find2],
    [/poca luz → bajo contraste/i, A.findShort],
    [/¿(Aplico|Contraste alto)[^?]*\?/i, A.q],
    [/¿contraste alto[^?]*\?/, A.q.replace(/^./, c => c.toLowerCase())],
    [/\? contraste alto o suave/i, '? ' + A.qShort],
    [/^Contraste alto$/, A.chips[0]], [/^Suave$/, A.chips[1]],
    [/Diseño de portada/i, A.full],
    [/\bportada\b/gi, A.short],
    [/te espera(?!n)( desde hace 3 min)?|te pregunta/gi, A.state],
    [/\bpregunta\b/gi, A.verb],
    [/esperando/gi, A.state],
  ];
  for (const [re, to] of rules) s = s.replace(re, m => caseLike(m.replace(/^[¿?\s]+/, ''), to));
  return s;
}
/** Show agent `id` in a <section>, rebuilt from its original markup (chat screens get a back button). */
export function showAgent(section, id) {
  section._tpl ??= section.innerHTML;
  section.innerHTML = section._tpl;
  const A = chats[id];
  if (A) {
    const w = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.data.trim()) n.data = swapText(n.data, A);
    // swap the two figures, so side rails still show every agent once
    const mood = Object.fromEntries(agents.map(a => [a.id, a.mood]));
    for (const c of section.querySelectorAll('canvas[data-orb]')) {
      const to = c.dataset.orb === ME ? id : c.dataset.orb === id ? ME : null;
      if (to) { c.dataset.orb = to; c.dataset.mood = mood[to]; }
    }
  }
  if (section.dataset.screen !== 'chat') return;
  const back = document.createElement('button');
  back.className = 'fx-back'; back.setAttribute('aria-label', 'Volver'); back.textContent = '‹';
  section.prepend(back);
}

let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  for (const o of live) { stepEntity(o.ent, dt, t); drawLivingEntity(o.ctx, o.ent, o.w, o.h, t, o.mini); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
