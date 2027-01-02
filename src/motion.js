// ===== Motion: the camera and the cloth =====

// ---------- the camera ----------
// It looks ahead in the direction Dante runs, keeps a guardian in the frame, rises when he climbs, and closes in for a moment on a perfect
// parry or a final blow. "Steady camera" in the settings keeps it on Dante alone.
let camLead = 0, camRest = 0, zoom = 1, zoomK = 1, zoomT = 0, zoomX = 0, zoomY = 0;
function zoomIn(x, y, k, t) { if (SET.cam === 0) return; zoomK = k; zoomT = t; zoomX = x; zoomY = y - lift(x); }
function camReset() { camLead = 0; camRest = 0; camY = 0; zoom = 1; zoomT = 0; }
function stepCamera() {
  const calm = SET.cam === 0, held = p.hs > 0 || p.grab || p.hp <= 0;
  const lead = calm || held ? 0 : Math.abs(p.vx) > 1.2 ? Math.sign(p.vx) * Math.min(74, 30 + p.rn) : p.f * 16;
  camLead += (lead - camLead) * 0.04;
  let tx = p.x + camLead;
  if (boss && !calm) { const b = en.find(e => e.boss && !e.dead && !e.hid); if (b) tx = p.x + Math.max(-90, Math.min(90, (b.x - p.x) * 0.36)); }
  cam += (Math.max(0, Math.min(LW - W, tx - W / 2)) - cam) * 0.11;
  // it follows a climb once Dante has landed, and a jump only when he would leave the frame
  const up = G - p.y + lift(p.x), room = 92;
  if (p.y >= G || p.onL) camRest = Math.max(0, up - room);
  const ty = Math.max(0, Math.min(WTOP - 6, Math.max(camRest, up - room - 58)));
  camY += (ty - camY) * (p.y >= G || p.onL ? 0.075 : 0.12);
  if (camY < 0.05 && ty === 0) camY = 0;
  if (zoomT > 0) zoomT--;
  zoom += ((zoomT > 0 ? zoomK : 1) - zoom) * (zoomT > 0 ? 0.24 : 0.09);
  if (zoomT <= 0 && zoom < 1.002) zoom = 1;
}
function camApply() {   // before the scene is drawn
  if (zoom === 1) return;
  const x = Math.max(W / 2 / zoom, Math.min(W - W / 2 / zoom, zoomX - cam)), y = Math.max(H / 2 / zoom, Math.min(H - H / 2 / zoom, zoomY + camY));
  X.translate(W / 2, H / 2); X.scale(zoom, zoom); X.translate(-x, -y);
}

// ---------- cloth ----------
// The ribbon of Dante's sash is a real strip of cloth: it is pinned at the knot, has weight, trails behind him and flies in the wind of the circle.
// While he stands it drifts out before him, away from the sword.
const CLOTH = [{ n: 12, l: 2.3, w: 1.35, dy: 0 }, { n: 8, l: 2, w: 1.05, dy: 0.8 }];
let clothTilt = 0;   // how far the picture he is drawn in is turned (he falls: dFallen), so that the ribbon still hangs toward the ground
function clothRun(q, nx, ny, ticks) {
  const n = q.n;
  if (!q.a || Math.abs(q.a[0].x - nx) > 70 || Math.abs(q.a[0].y - ny) > 70) q.a = Array.from({ length: n }, (_, i) => { const x = nx - p.f * i * q.l * 0.7, y = ny + i * q.l * 0.6; return { x, y, ox: x, oy: y }; });
  const a = q.a, x0 = a[0].x, y0 = a[0].y;
  for (let t = 1; t <= ticks; t++) {
    a[0].x = x0 + (nx - x0) * t / ticks; a[0].y = y0 + (ny - y0) * t / ticks;
    const sp = Math.abs(a[0].x - x0) + Math.abs(a[0].y - y0);
    for (let i = 1; i < n; i++) {
      const v = a[i], dx = (v.x - v.ox) * 0.91, dy = (v.y - v.oy) * 0.91; v.ox = v.x; v.oy = v.y;
      v.x += dx - p.f * 0.06 + (Math.abs(p.vx) < 0.4 && p.y >= pFloor() && !(p.atk > 0) && !clothTilt ? p.f * (0.17 + 0.07 * Math.sin(tm * 0.045 + q.dy)) : 0) + gust * 0.42 + Math.sin(tm * 0.19 + i * 0.8 + q.dy) * (0.05 + sp * 0.02);
      v.y += dy + 0.12 - (Math.abs(p.vx) < 0.4 && p.y >= pFloor() ? 0.03 + 0.07 * Math.sin(tm * 0.07 - i * 0.7 + q.dy * 2) : 0) + Math.cos(tm * 0.16 + i + q.dy * 3) * (0.06 + sp * 0.04) - Math.abs(gust) * 0.09 - Math.min(0.2, Math.abs(p.vx) * 0.045);
      if (clothTilt) { v.x += Math.sin(clothTilt) * 0.2; v.y -= 0.12 * (1 - Math.cos(clothTilt)); const d = Math.sin(clothTilt) * (v.x - p.x) + Math.cos(clothTilt) * (v.y - p.y) - 2; if (d > 0) { v.x -= Math.sin(clothTilt) * d; v.y -= Math.cos(clothTilt) * d; } }
      else if (v.y > G - 0.6 && !pitAt(v.x)) v.y = G - 0.6;
    }
    for (let k = 0; k < 5; k++) for (let i = 1; i < n; i++) {   // the cloth does not stretch
      const u = a[i - 1], v = a[i], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, m = (d - q.l) / d;
      if (i === 1) { v.x -= dx * m; v.y -= dy * m; } else { u.x += dx * m * 0.5; u.y += dy * m * 0.5; v.x -= dx * m * 0.5; v.y -= dy * m * 0.5; }
    }
  }
}
function clothDraw(q, cols) {
  const a = q.a, n = q.n, top = [], bot = [];
  for (let i = 0; i < n; i++) {
    const u = a[Math.max(0, i - 1)], v = a[Math.min(n - 1, i + 1)], dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || 1, k = i / (n - 1), w = q.w * (1 - k * 0.7) * (i ? 1 : 0.6);
    const s = dx < 0 ? -1 : 1; top.push([a[i].x + dy / d * w * s, a[i].y - dx / d * w * s]); bot.push([a[i].x - dy / d * w * s, a[i].y + dx / d * w * s]);
  }
  const path = pts => { X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) X.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); X.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
  X.lineJoin = X.lineCap = "round";
  X.beginPath(); path(top); X.lineTo(a[n - 1].x, a[n - 1].y); for (let i = n - 1; i >= 0; i--) X.lineTo(bot[i][0], bot[i][1]); X.closePath();
  X.strokeStyle = "#16040a"; X.lineWidth = 1.5; X.stroke(); X.fillStyle = cols[1]; X.fill();
  X.strokeStyle = cols[2]; X.lineWidth = 0.9; X.beginPath(); path(top); X.stroke();
  X.strokeStyle = cols[0]; X.lineWidth = 0.7; X.beginPath(); path(bot); X.stroke();
}
function drawScarf(nx, ny, cols) {
  X.save();
  for (const q of CLOTH) { clothRun(q, nx, ny + q.dy, Math.min(4, drawTicks)); clothDraw(q, cols); }
  X.restore();
}
