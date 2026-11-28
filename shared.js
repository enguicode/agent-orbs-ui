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
/** Turn every <canvas data-orb="<id>" data-mood="…"> into a live poly-orb figure. */
export function mountOrbs(root = document) {
  for (const c of root.querySelectorAll('canvas[data-orb]')) {
    const dpr = devicePixelRatio || 1, r = c.getBoundingClientRect();
    c.width = r.width * dpr; c.height = r.height * dpr;
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    live.push({ ctx, w: r.width, h: r.height, mini: r.width < 120,
      ent: generateEntityFromSeed(c.dataset.orb, c.dataset.mood || 'working') });
  }
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  for (const o of live) { stepEntity(o.ent, dt, t); drawLivingEntity(o.ctx, o.ent, o.w, o.h, t, o.mini); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
