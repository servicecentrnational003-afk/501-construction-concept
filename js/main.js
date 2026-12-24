import { Frames } from './frames.js';
import { LAYERS, PRICE } from './crew.js';
import * as rooms from './rooms.js';
import { PHOTO, HOUSE, STACK, CUT, BANDS, DEEP, EDGE, TURNS } from './place.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage'), cv = $('view'), ctx = cv.getContext('2d'), mark = $('mark'), roof = $('roof'), hold = $('hold');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, part = (v, a, b) => clamp((v - a) / (b - a));

const tier = () => { const n = navigator.connection || {}; return innerWidth * (devicePixelRatio || 1) < 1100 || n.saveData || /2g|3g/.test(n.effectiveType) ? 'l' : 'h'; };
const TURN = 95, film = new Frames(`img/turn/${tier()}`, TURN);

let W = 1, H = 1, q = 1, tall = false, ready = false, dim = 0, lead = 0, deep = 0;
let e = 0, held = false, open = false, shut = null, turn = 0, aim = 0, shake = 0, pick = -1, t0 = 0, step = 'logo';
const go = (s) => { step = s; document.body.dataset.step = s; };

/* Where the photo sits. Wide screens: it covers. Upright phones: the house fills the width, sky and snow run on past the photo. */
function view() {
  const v = stand();
  if (deep <= 0) return v;
  // the flight through the lower right pane of the round window
  const z = HOUSE.zero, u = smooth(deep), r0 = z.r * v.s, r1 = Math.hypot(W, H) * 1.36, s = v.s * Math.pow(r1 / r0, Math.pow(deep, 1.35));
  const fx = z.x + z.r * 0.42 * u, fy = z.y + z.r * 0.42 * u;
  return { s, x: mix(v.x + fx * v.s, W / 2, u) - fx * s, y: mix(v.y + fy * v.s, H / 2, u) - fy * s };
}
function stand() {
  const k = smooth(e);
  if (!tall) {
    const s = mix(Math.max(W / PHOTO.w, H / PHOTO.h), H / PHOTO.h, k);    // the camera steps back so the whole stack fits
    return { s, x: (W - PHOTO.w * s) / 2, y: (H - PHOTO.h * s) * 0.7 };
  }
  const s = mix(Math.min((W * 0.94) / HOUSE.w, (H * 0.62) / 1200), Math.min((W * 0.62) / 1480, (H - 240) / 2190), k);
  return { s, x: mix(W * 0.5, W * 0.33, k) - HOUSE.cx * s, y: mix(H * 0.61 - HOUSE.cy * s, 12 - 40 * s, k) };
}

/* The layers are cut out of one photo and slide on it. How each one leaves its place: [starts at, arrives at] within the hold. */
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const pics = {}, sky = sheet(12, 1), snowy = sheet(12, 1), foot = sheet(12, 32), shade = sheet(1, 1);   // for tall screens: the colours above and below the photo, the way it runs out into the snow, the dusk
const WHEN = { roof: [0, 0.86], wool: [0.05, 0.9], truss: [0.1, 0.94], wall: [0.18, 0.98], frame: [0.3, 1], ground: [0.3, 1], deck: [0.3, 1], slab: [0.12, 0.9], pit: [0.1, 0.8] };
const way = (n) => { const t = part(e, ...WHEN[n]); return shut ? t : t < 1 ? 1 - Math.pow(1 - t, 2.4) * (1 + 0.35 * Math.sin(t * Math.PI)) : 1; };
function parts(v) {
  const put = (n, k, alpha = 1) => {
    if (alpha <= 0.004) return;
    const [x, y, w, h, far] = CUT[n];
    ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(pics[n], (v.x + x * v.s) * q, (v.y + (y + far * (1 - k)) * v.s) * q, w * v.s * q, h * v.s * q); ctx.globalAlpha = 1;
  };
  const slip = (n, k, alpha) => { const [x, y, w, h] = CUT[n]; ctx.globalAlpha = alpha; ctx.drawImage(pics[n], (v.x + x * v.s) * q, (v.y + (y - k) * v.s) * q, w * v.s * q, h * v.s * q); ctx.globalAlpha = 1; };
  const first = (k, a, b) => smooth(part(k, a, b)), P = Object.fromEntries(Object.keys(WHEN).map((n) => [n, way(n)]));
  if (e < 1) slip('glow', 0, 1 - first(e, 0, 0.3));
  if (e > 0) {
    if (P.pit > 0) {                                 // the snow opens from the middle of the back edge
      const [x, y, w, h] = CUT.pit, k = P.pit, cx = v.x + (x + w / 2) * v.s, top = v.y + 2150 * v.s;
      ctx.globalAlpha = first(k, 0, 0.25); ctx.drawImage(pics.pit, (cx - (w / 2) * v.s * mix(0.62, 1, k)) * q, (top + (y - 2150) * v.s * k) * q, w * v.s * mix(0.62, 1, k) * q, h * v.s * k * q); ctx.globalAlpha = 1;
    }
    put('slab', P.slab); put('deck', P.deck, first(P.deck, 0.02, 0.2)); put('frame', P.frame, first(P.frame, 0, 0.1));
    put('truss', P.truss, first(P.truss, 0, 0.12)); put('wool', P.wool, first(P.wool, 0, 0.12));
  }
  if (e < 1) slip('plinth', -98 * P.slab, 1 - first(P.slab, 0.25, 0.7));
  put('ground', P.ground);
  put('wall', P.wall); if (P.wall < 1) slip('shut-wall', 290 * P.wall, 1 - first(P.wall, 0.05, 0.75));
  put('roof', P.roof, first(P.roof, 0, 0.14)); if (P.roof < 1) slip('shut-roof', 810 * P.roof, 1 - first(P.roof, 0.05, 0.3));
}

function picture(now) {
  if (!ready) return false;
  const v = view(), jx = shake ? Math.sin(now * 90) * shake * 5 : 0, jy = shake ? Math.abs(Math.sin(now * 61)) * shake * 8 : 0;
  v.x += jx; v.y += jy;
  const x = v.x * q, y = v.y * q, w = PHOTO.w * v.s * q, h = PHOTO.h * v.s * q;
  const cover = (p) => {
    if (y > 0) ctx.drawImage(sky, x, 0, w, y + 1);
    if (y + h < cv.height) ctx.drawImage(snowy, x, y + h - 1, w, cv.height - y - h + 2);
    ctx.drawImage(p, x, y, w, h);
    if (tall) ctx.drawImage(foot, x, y + h * 0.955, w, h * 0.045 + 1);
    for (const side of [-1, 1]) if (side < 0 ? x > 0 : x + w < cv.width) {   // past the photo the forest goes on, mirrored
      const gap = Math.ceil(side < 0 ? x : cv.width - x - w) + 1, src = Math.min(p.width, (gap / w) * p.width);
      ctx.save(); ctx.translate(side < 0 ? x : x + w, y); ctx.scale(-1, 1);
      ctx.drawImage(p, side < 0 ? 0 : p.width - src, 0, src, p.height, side < 0 ? -1 : -gap, 0, gap + 1, h); ctx.restore();
    }
  };
  const round = e >= 1 || turn > 0 ? part(turn * TURN, 0.2, 5) : 0;   // the walk round it takes over from the still
  if (e > 0.5) film.want(turn * TURN, aim >= turn ? 1 : -1);
  const [a, b, m] = round > 0 ? film.pair(turn * TURN) : [];
  if (!(a && round >= 1)) { cover(pics.land); parts(v); }
  if (a) { ctx.globalAlpha = round; cover(a); ctx.globalAlpha = 1; if (b && m > 0.03) { ctx.globalAlpha = m * round; cover(b); ctx.globalAlpha = 1; } }
  let on = ctx;                                      // tall screens: the dusk is drawn apart, so that it can fade out before the words on the snow
  if (tall) { if (shade.width !== cv.width || shade.height !== cv.height) { shade.width = cv.width; shade.height = cv.height; } on = shade.getContext('2d'); on.globalCompositeOperation = 'source-over'; on.clearRect(0, 0, shade.width, shade.height); }
  {                                                  // dusk behind the words
    const k = mix(tall ? 0 : 0.3, 0.72, part(e, 0.5, 1));
    for (const [from, to] of tall ? [[1, 0.5]] : [[0, 0.42], [1, 0.62]]) { const g = on.createLinearGradient(from * cv.width, 0, to * cv.width, 0); g.addColorStop(0, `rgba(10,28,62,${k})`); g.addColorStop(1, 'rgba(10,28,62,0)'); on.fillStyle = g; on.fillRect(0, 0, cv.width, cv.height); }
  }
  dim += ((pick >= 0 && open ? 1 : 0) - dim) * 0.14;
  if (dim > 0.01 && pick >= 0) {                     // light stays on the chosen layer
    const t0 = BANDS[pick][0], t1 = mix(BANDS[pick][1], DEEP[pick] ?? BANDS[pick][1], smooth(turn * 3)), a0 = y + t0 * v.s * q, a1 = y + t1 * v.s * q, soft = 12 * q, end = cv.height;
    for (const [p0, p1, r0, r1] of [[a0 - soft * 2, a0, 0, a0], [a1 + soft * 2, a1, a1, end]]) {
      const g = on.createLinearGradient(0, p0, 0, p1); g.addColorStop(0, `rgba(8,22,50,${0.62 * dim})`); g.addColorStop(1, 'rgba(8,22,50,0)');
      on.fillStyle = g; on.fillRect(0, r0, cv.width, r1 - r0);
    }
  }
  if (tall) {
    const g = on.createLinearGradient(0, y + h * 0.84, 0, y + h); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000');
    on.globalCompositeOperation = 'destination-out'; on.fillStyle = g; on.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(shade, 0, 0);
  }
  return v;
}

/* Snow: a little always, a burst when the house drops shut */
const flakes = Array.from({ length: calm ? 0 : 70 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.9, v: 0.02 + Math.random() * 0.04, p: Math.random() * 7 }));
let burst = [];
function snow(now, dt, v) {
  ctx.fillStyle = '#fff';
  for (const f of flakes) {
    if (!open) f.y = (f.y + f.v * dt) % 1;           // it hangs still while the house is apart
    const x = ((f.x + Math.sin((open ? 0 : now) * 0.4 + f.p) * 0.008) % 1) * cv.width;
    ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(x, f.y * cv.height, f.r * q, 0, 7); ctx.fill();
  }
  burst = burst.filter((b) => (b.t -= dt) > 0);
  for (const b of burst) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; b.vx *= 0.985; ctx.globalAlpha = clamp(b.t) * 0.9; ctx.beginPath(); ctx.arc((v.x + b.x * v.s) * q, (v.y + b.y * v.s) * q, b.r * v.s * q, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
function slam() {
  shake = 1;
  for (let i = 0; i < 260; i++) {
    const onRoof = i % 2, u = Math.random(), [l, p, r] = HOUSE.roof;
    const a = u < 0.5 ? [mix(l[0], p[0], u * 2), mix(l[1], p[1], u * 2)] : [mix(p[0], r[0], u * 2 - 1), mix(p[1], r[1], u * 2 - 1)];
    burst.push(onRoof ? { x: a[0], y: a[1], vx: (a[0] - p[0]) * (0.5 + Math.random()), vy: -60 - Math.random() * 190, r: 1 + Math.random() * 3, t: 0.7 + Math.random() * 0.9 }
      : { x: mix(l[0], r[0], u), y: HOUSE.ground, vx: (u - 0.5) * 900 * (0.4 + Math.random()), vy: -40 - Math.random() * 170, r: 1.5 + Math.random() * 5, t: 0.6 + Math.random() * 0.9 });
  }
  say('The house is back together.');
}

/* The logo: drawn on white, then it glides onto the wall it was made for */
const LOGO = { cx: 640, cy: 400, w: 590, roof: [[349, 362.5], [614.5, 193.5], [931, 331]] };
const strokes = [...mark.querySelectorAll('[pathLength]')], words = $('words'), TIMES = [[0, 0.7], [0.45, 1.15], [0.8, 1.45], [1.2, 1.5], [1.3, 1.6], [1.35, 1.75]];
const wantLogo = !calm && !location.hash;
function logo(t, v) {
  const s0 = Math.min((W * 0.62) / LOGO.w, (H * 0.6) / 420), g = smooth(part(t, 2.6, 3.6));
  const z = HOUSE.zero, s1 = (z.r / 101.5) * v.s;
  const s = s0 * Math.pow(s1 / s0, g), cx = mix(W / 2 + (720.7 - LOGO.cx) * s0, v.x + z.x * v.s, g), cy = mix(H / 2 + (423 - LOGO.cy) * s0, v.y + z.y * v.s, g);
  mark.setAttribute('transform', `translate(${cx} ${cy}) scale(${s}) translate(-720.7 -423)`);
  const on = HOUSE.roof.map(([x, y]) => [720.7 + ((x - z.x) * 101.5) / z.r, 423 + ((y - z.y) * 101.5) / z.r]);
  roof.setAttribute('d', 'M' + LOGO.roof.map((p, i) => `${mix(p[0], on[i][0], g)} ${mix(p[1], on[i][1], g)}`).join('L'));
  strokes.forEach((el, i) => { const p = smooth(part(t, ...TIMES[i])); el.style.strokeDashoffset = 1 - p; el.style.opacity = p > 0 ? 1 : 0; });
  words.style.opacity = smooth(part(t, 1.5, 1.95)) * (1 - smooth(part(t, 2.45, 2.8)));
  mark.style.opacity = 1 - part(t, 3.95, 4.4);
  return { cx, cy, r: 101.5 * s, open: Math.pow(part(t, 2.95, 4.3), 2.2) };
}

const say = (t) => { $('live').textContent = t; };
const label = (t) => { if ($('hold-t').textContent !== t) $('hold-t').textContent = t; };
function choose(i) {
  pick = i;
  [...$('layers').querySelectorAll('button')].forEach((b, n) => b.setAttribute('aria-pressed', n === i));
  $('about').hidden = i < 0;
  if (i < 0) return;
  const l = LAYERS[i];
  $('a-name').textContent = l.name; $('a-say').textContent = l.say; $('a-who').textContent = l.who;
  $('a-weeks').textContent = `${l.weeks} ${l.weeks > 1 ? 'weeks' : 'week'}`;
  $('a-cost').textContent = `${l.share}%, about $${(Math.round((PRICE * l.share) / 100 / 1000) * 1000).toLocaleString('en-CA')}`;
}
LAYERS.forEach((l, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" aria-pressed="false">${l.name}<small>${l.who}</small></button>`;
  const b = li.firstChild;
  b.addEventListener('click', () => choose(i));
  b.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') choose(i); });
  b.addEventListener('focus', () => choose(i));
  $('layers').append(li);
});
function layout() {
  W = stage.clientWidth; H = stage.clientHeight; tall = W / H < 1;
  rooms.size(W, H);
  q = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(W, 900));
  cv.width = Math.round(W * q); cv.height = Math.round(H * q);
  if (open) place(view());
}
/* Every name stands near its layer, never closer than a finger to the next; a line runs from it to the layer. */
let rows = [];
function place(v) {
  const items = [...$('layers').children], gap = tall ? Math.min(42, (2140 * v.s - 30) / items.length) : Math.min(58, (H - 60) / items.length), top = tall ? 30 : 34;
  rows = BANDS.map(([y0, y1]) => v.y + ((y0 + y1) / 2) * v.s);
  for (let i = 0; i < rows.length; i++) rows[i] = Math.max(rows[i], i ? rows[i - 1] + gap : top);
  for (let i = rows.length - 1; i >= 0; i--) rows[i] = Math.min(rows[i], i === rows.length - 1 ? tall ? v.y + 2140 * v.s : H - 34 : rows[i + 1] - gap);
  items.forEach((li, i) => { li.style.top = `${rows[i]}px`; });
  rows.x = $('layers').firstChild.offsetLeft;
}
function leaders(v) {
  if (!open || !rows.length) return;
  lead = Math.min(1, lead + 0.04);
  const n = Math.max(1, TURNS.findIndex((x) => x >= clamp(turn, 0.001))), t = part(turn, TURNS[n - 1], TURNS[n]);
  EDGE.forEach((at, i) => {
    const a = at[n - 1], b = at[n], x0 = v.x + mix(a[0], b[0], t) * v.s, y0 = v.y + mix(a[1], b[1], t) * v.s, x1 = rows.x + 4, on = i === pick;
    const g = smooth(part(lead, i * 0.05, 0.5 + i * 0.05)), bend = Math.max(x0, x1 - 26);
    ctx.strokeStyle = on ? '#ffb866' : 'rgba(255,255,255,.6)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = (on ? 2 : 1.2) * q;
    ctx.beginPath(); ctx.arc(x0 * q, y0 * q, (on ? 4 : 2.6) * q, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x0 * q, y0 * q); ctx.lineTo(mix(x0, bend, g) * q, mix(y0, rows[i], g) * q); if (g > 0.98) ctx.lineTo(x1 * q, rows[i] * q); ctx.stroke();
  });
}

/* Hold: it lifts apart. Let go early and it drops shut; once it is fully apart it stays. */
const press = () => {
  if (step === 'logo' || shut || deep > 0.04) return;
  if (open) { close(); return; }
  if (calm) { e = 1; opened(); return; }
  held = true;
};
const lift = () => { held = false; };
function opened() {
  open = true; held = false; turn = 0; aim = calm ? 0 : 0.55; go('open'); label('Put it back together'); lead = 0; place(view());
  choose(-1);
  say('The house hangs apart in eight layers. Pick a layer to see who builds it.');
}
function close() {
  choose(-1); open = false; held = false; aim = 0; label('Hold to take it apart'); go('closed');
  if (calm) { e = 0; turn = 0; return; }
  shut = { t: performance.now() / 1000, turn, e };
}
hold.addEventListener('pointerdown', (ev) => { if (!ev.button) { try { hold.setPointerCapture(ev.pointerId); } catch { /* synthetic */ } press(); } });
hold.addEventListener('keydown', (ev) => { if (ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); if (!ev.repeat) press(); } });
hold.addEventListener('keyup', lift);
hold.addEventListener('click', (ev) => { if (ev.detail === 0 && !ev.pointerType && !held && !open && !shut) { e = 1; opened(); } }); // assistive tech sends only a click
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, lift);
addEventListener('blur', lift);
hold.addEventListener('contextmenu', (ev) => ev.preventDefault());
let lastX = null;
stage.addEventListener('pointermove', (ev) => {
  if (!open) return;
  if (lastX !== null) { aim = clamp(aim - (ev.clientX - lastX) / (Math.min(W, 1100) * 0.6)); lastX = ev.clientX; }
});
cv.addEventListener('pointerdown', (ev) => { lastX = ev.clientX; if (!open && !shut && step === 'closed' && ev.pointerType === 'mouse' && !ev.button) press(); });
addEventListener('pointerup', () => { lastX = null; });
addEventListener('keydown', (ev) => {
  if (!open) return;
  if (ev.code === 'ArrowRight') aim = clamp(aim + 0.2); else if (ev.code === 'ArrowLeft') aim = clamp(aim - 0.2); else if (ev.code === 'Escape') close();
});

let last = 0;
function tick() {
  const now = performance.now() / 1000, dt = Math.min(now - last, 0.05); last = now;
  if (shut) {
    const t = now - shut.t, back = 0.32 * (shut.turn > 0.02 ? 1 : 0);
    turn = shut.turn * (1 - smooth(part(t, 0, back || 0.01)));
    const p = part(t, back, back + 0.62 * Math.max(0.35, shut.e));
    e = shut.e * (1 - p * p * p);
    if (p >= 1) { const hard = shut.e > 0.12; e = 0; turn = 0; shut = null; if (hard) slam(); }
  } else if (held && !open) {
    e = Math.min(1, e + dt / 1.7);
    if (step !== 'lift') go('lift');
    if (e >= 1) opened();
  } else if (!open && e > 0) { shut = { t: now, turn: 0, e }; go('closed'); }
  if (open) { const by = (aim - turn) * (1 - Math.exp(-dt * 5)), most = dt * (lastX === null ? 0.42 : 1.6); turn += clamp(by, -most, most); }
  shake = Math.max(0, shake - dt * 2.8);
  const goal = step === 'logo' ? 0 : clamp(scrollY / rooms.ENTER);        // going in: first the house has to be whole
  if (goal > 0.02) { held = false; if (open && !shut) close(); }
  if (e > 0) deep += (0 - deep) * 0.2; else { deep += (goal - deep) * (1 - Math.exp(-dt * 14)); if (Math.abs(goal - deep) < 0.002) deep = goal; }
  if (calm && deep > 0) deep = goal > 0.5 ? 1 : 0;
  document.body.toggleAttribute('data-in', deep > 0.04);
  hold.style.setProperty('--e', e.toFixed(3));

  if (document.hidden) { requestAnimationFrame(tick); return; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (step === 'logo') {
    if (scrollY > 20) t0 = Math.min(t0, now - 4.3);                         // came back to a room: no opening titles
    const v = view();
    if (!ready) { if (now - t0 > 2) t0 = now - 2; }       // the drawn logo waits for the photo
    const l = logo(now - t0, v);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (l.open > 0) {
      const far = Math.hypot(Math.max(l.cx, W - l.cx), Math.max(l.cy, H - l.cy));
      ctx.save(); ctx.beginPath(); ctx.arc(l.cx * q, l.cy * q, mix(0, far, l.open) * q, 0, 7); ctx.clip(); picture(now); ctx.restore();
    }
    if (now - t0 > 4.4) { go('closed'); $('lines').style.display = 'none'; }
  } else if (deep >= 1) rooms.draw(1);
  else { const v = picture(now); if (v) { rooms.draw(deep, { x: v.x + HOUSE.zero.x * v.s, y: v.y + HOUSE.zero.y * v.s, r: (HOUSE.zero.r - 6) * v.s, bar: 9 * v.s }); leaders(v); snow(now, dt, v); } }
  requestAnimationFrame(tick);
}

new ResizeObserver(layout).observe(stage);
layout();
async function grab(url) {                             // a dropped connection should not cost the whole house
  for (let i = 0; ; i++) try { const r = await fetch(url); if (!r.ok) throw r.status; return await r.blob(); } catch (err) { if (i > 2) throw err; await new Promise((r) => setTimeout(r, 400 * 2 ** i)); }
}
Promise.all(['land', ...Object.keys(CUT)].map(async (n) => { pics[n] = await createImageBitmap(await grab(`img/cut/${tier()}/${n}.webp`)); }))
  .then(() => {
    const l = pics.land, dab = (c, y, h) => { const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(l, 0, y, l.width, h, 0, 0, c.width, c.height); return g; };
    dab(sky, 0, 8); dab(snowy, l.height - 24, 24);
    const g = dab(foot, l.height - 24, 24), f = g.createLinearGradient(0, 0, 0, 32); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'copy'; g.drawImage(snowy, 0, 0, 12, 32); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, 12, 32); ready = true; film.load(true); })
  .then(() => { for (const t of ['pointerenter', 'pointerdown', 'focus']) hold.addEventListener(t, () => film.load(), { once: true }); })
  .catch(() => { document.body.classList.add('plain'); go('closed'); label('The house could not load. Refresh to try again.'); hold.disabled = true; });
t0 = last = performance.now() / 1000;
if (!wantLogo) t0 -= 3.8;
requestAnimationFrame(tick);
