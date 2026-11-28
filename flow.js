import { mountOrbs } from './shared.js';
const want = location.hash.slice(1) || 'home';
for (const s of document.querySelectorAll('section[data-screen]')) s.hidden = s.dataset.screen !== want;
mountOrbs();
