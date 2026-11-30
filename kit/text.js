// Text helpers for designs 61-65: cut a text to the lines that fit, and copy page text into a canvas.

/** Cut `el` (already holding its full text) word by word until `fits()` is true. */
export function trim(el, fits) {
  if (fits()) return;
  const words = el.textContent.split(' ');
  let lo = 1, hi = words.length - 1;
  const put = n => { el.textContent = `${words.slice(0, n).join(' ').replace(/[\s,.;:]+$/, '')}…`; };
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; put(mid); if (fits()) lo = mid; else hi = mid - 1; }
  put(lo);
}

/**
 * Draw every visible text of `nodes` into a canvas the size of `root`, in the same place and font.
 * Returns { image, ver }, ready for shader(); call .paint(nodes) again when the text or its place changes.
 */
export function textMap(root, color = () => '#fff', k = Math.min(2.5, devicePixelRatio || 1)) {
  const image = document.createElement('canvas'), ctx = image.getContext('2d'), map = { image, ver: 0, k };
  image.width = image.height = 1;
  map.paint = nodes => {
    const base = root.getBoundingClientRect(), range = document.createRange();
    const w = Math.max(1, Math.round(base.width * k)), hh = Math.max(1, Math.round(base.height * k));
    if (image.width !== w || image.height !== hh) { image.width = w; image.height = hh; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, hh); ctx.setTransform(k, 0, 0, k, 0, 0);
    for (const el of nodes) {
      const css = getComputedStyle(el), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
      ctx.fillStyle = color(el);
      const up = ctx.measureText('x').fontBoundingBoxAscent, down = ctx.measureText('x').fontBoundingBoxDescent;
      for (let n; (n = walk.nextNode());) {
        for (const word of n.data.matchAll(/\S+/g)) {
          range.setStart(n, word.index); range.setEnd(n, word.index + word[0].length);
          const r = range.getClientRects()[0];
          if (r) ctx.fillText(word[0], r.left - base.left, r.top - base.top + (r.height - up - down) / 2 + up);
        }
      }
    }
    map.ver++;
  };
  return map;
}
