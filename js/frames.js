// A film scrubbed by scroll. Files are fetched coarse to fine; only frames near the view stay decoded.
export const tier = () => {
  if (innerWidth / innerHeight < 0.8) return 'p';
  const net = navigator.connection || {};
  return innerWidth * (devicePixelRatio || 1) < 1200 || net.saveData || /2g|3g/.test(net.effectiveType) ? 'l' : 'h';
};
export class Frames {
  constructor(folder, last) { Object.assign(this, { folder, last, blobs: [], pics: new Map(), busy: new Set(), started: false }); }
  async load(few) {
    if (this.started && (few || this.all)) return;
    this.started = true; if (!few) this.all = true;
    const order = [];
    for (const step of few ? [16, 8] : [16, 8, 4, 2, 1]) for (let i = 0; i <= this.last; i += step) if (!order.includes(i)) order.push(i);
    let k = 0;
    const worker = async () => {
      while (k < order.length) {
        const i = order[k++];
        if (this.blobs[i]) continue;
        try {
          const r = await fetch(`${this.folder}/${String(i).padStart(2, '0')}.webp`);
          if (r.ok) this.blobs[i] = await r.blob();
        } catch { /* the nearest frame that did arrive stands in */ }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }
  want(pos, dir) {
    const c = Math.round(pos), wish = [c];
    for (let i = 1; i <= 9; i++) { wish.push(c + i * dir); if (i < 5) wish.push(c - i * dir); }
    if (!this.blobs[c]) for (let i = 1; i < 17; i++) if (this.blobs[c - i]) { wish.unshift(c - i); break; }
    for (const i of wish) if (this.blobs[i] && !this.pics.has(i) && !this.busy.has(i) && this.busy.size < 3) {
      this.busy.add(i);
      createImageBitmap(this.blobs[i]).then((b) => this.pics.set(i, b)).catch(() => { delete this.blobs[i]; }).finally(() => this.busy.delete(i));
    }
    if (this.pics.size > 22) for (const i of [...this.pics.keys()].sort((a, b) => Math.abs(b - c) - Math.abs(a - c)).slice(0, this.pics.size - 22)) { this.pics.get(i).close(); this.pics.delete(i); }
  }
  // the two stills around pos and how far it is between them, so slow scrolling does not step
  pair(pos) {
    const i = Math.floor(pos), a = this.pics.get(i), b = this.pics.get(i + 1);
    if (a && b) return [a, b, pos - i];
    return [this.near(pos), null, 0];
  }
  near(pos) {
    let best = null, d = 1e9;
    for (const [i, pic] of this.pics) { const e = Math.abs(i - pos); if (e < d) { d = e; best = pic; } }
    return best;
  }
}
