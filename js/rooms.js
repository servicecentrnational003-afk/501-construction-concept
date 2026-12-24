// The inside of the house: rooms side by side with the cut walls between them. Scrolling, dragging or swiping moves them from right to left.
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const box = $('rooms'), track = $('track'), ride = $('ride'), nav = $('rooms-nav');
const list = [...track.querySelectorAll('.room')], cap = list.map((r) => r.querySelector('.cap')), pic = list.map((r) => r.querySelector('img')), bars = [...box.querySelectorAll('.bar')];
let W = 1, H = 1, rw = 1, ww = 1, x0 = 0, xmax = 0, now = -1;
export let ENTER = 1;                                  // px of scroll the flight through the window takes
export const x = () => clamp(x0 + scrollY - ENTER, x0, xmax);

export function size(w, h) {
  W = w; H = h; rw = Math.round(H * 16 / 9); ww = Math.round(H * 0.26); ENTER = Math.round(H * 1.15);
  box.style.setProperty('--rw', `${rw}px`); box.style.setProperty('--ww', `${ww}px`);
  x0 = Math.max(0, (rw - W) / 2); xmax = list.length * rw + (list.length - 1) * ww - W - x0;   // starts on the middle of the first room, ends on the round window
  ride.style.height = `${H + ENTER + xmax - x0}px`;
}
const left = (i) => i * (rw + ww);

// t: 0 outside, 1 inside; z: where the round window is on the screen now, {x, y, r, bar}
export function draw(t, z) {
  box.style.visibility = t > 0 ? 'visible' : 'hidden';
  if (t <= 0) { mark(-1); return; }
  const at = x(), mid = at + W / 2;
  if (t < 1) {
    const a = (2.9 * z.r) / H, k = Math.pow(Math.pow(a, -3) + 1, -1 / 3), full = Math.min(1, k / 0.999), near = Math.pow(full, 1.5);
    const cx = z.x + (W / 2 - z.x) * near, cy = z.y + (H / 2 - z.y) * near;
    track.style.transform = `translate(${cx - mid * k}px,${cy - (H / 2) * k}px) scale(${k})`;
    box.style.clipPath = `circle(${z.r}px at ${z.x}px ${z.y}px)`; box.style.opacity = Math.min(1, t * 5);
    bars[0].style.cssText = `left:${z.x - z.bar / 2}px;top:${z.y - z.r}px;width:${z.bar}px;height:${z.r * 2}px`;
    bars[1].style.cssText = `top:${z.y - z.bar / 2}px;left:${z.x - z.r}px;height:${z.bar}px;width:${z.r * 2}px`;
  } else {
    track.style.transform = `translate3d(${-at}px,0,0)`; box.style.clipPath = 'none'; box.style.opacity = 1;
    for (const b of bars) b.style.cssText = 'display:none';
  }
  list.forEach((r, i) => {                             // the walls are nearer than the rooms: each picture lags a little behind its walls
    const off = (left(i) + rw / 2 - mid) / (rw + W);
    if (Math.abs(off) > 0.75) return;
    pic[i].style.transform = `translate3d(${off * -0.09 * rw}px,0,0)`;
    cap[i].style.transform = `translate3d(${clamp(at - left(i), 0, Math.max(0, rw - Math.min(W, cap[i].offsetWidth)))}px,0,0)`;
  });
  mark(t > 0.8 ? clamp(Math.floor((mid + ww / 2) / (rw + ww)), 0, list.length - 1) : -1);
}
function mark(i) {
  if (i === now) return;
  now = i; document.body.toggleAttribute('data-inside', i >= 0);
  [...nav.children].forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const goto = (i) => scrollTo({ top: ENTER + clamp(left(i) + (rw - W) / 2, x0, xmax) - x0, behavior: calm ? 'instant' : 'smooth' });

list.forEach((r, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = r.dataset.name; b.addEventListener('click', () => goto(i)); nav.append(b);
});
$('enter').addEventListener('click', () => goto(0));
addEventListener('keydown', (ev) => {
  if (now < 0 || !/^Arrow(Left|Right)$/.test(ev.code)) return;
  ev.preventDefault(); goto(clamp(now + (ev.code === 'ArrowRight' ? 1 : -1), 0, list.length - 1));
});
// drag and swipe, with a little glide after letting go
let px = null, speed = 0, stamp = 0;
box.addEventListener('pointerdown', (ev) => { if (ev.button || now < 0) return; px = ev.clientX; speed = 0; stamp = ev.timeStamp; box.setPointerCapture(ev.pointerId); });
box.addEventListener('pointermove', (ev) => {
  if (px === null) return;
  const d = px - ev.clientX, dt = Math.max(1, ev.timeStamp - stamp); px = ev.clientX; stamp = ev.timeStamp;
  if (!d) return;
  speed = clamp(speed * 0.6 + (d / dt) * 0.4, -2.4, 2.4); scrollTo({ top: Math.max(ENTER, scrollY + d), behavior: 'instant' });
});
const drop = (ev) => {
  if (px === null) return;
  px = null; if (calm || ev.timeStamp - stamp > 80) return;
  let last = performance.now(); const glide = (n) => {
    if (px !== null || Math.abs(speed) < 0.03) return;
    const dt = Math.min(40, n - last); last = n; scrollTo({ top: Math.max(ENTER, scrollY + speed * dt), behavior: 'instant' }); speed *= Math.exp(-dt / 320); requestAnimationFrame(glide);
  }; requestAnimationFrame(glide);
};
box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', () => { px = null; });
addEventListener('wheel', () => { speed = 0; }, { passive: true });
box.addEventListener('wheel', (ev) => {                // sideways on a trackpad
  if (now < 0 || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
  ev.preventDefault(); scrollTo({ top: Math.max(ENTER, scrollY + ev.deltaX), behavior: 'instant' });
}, { passive: false });
