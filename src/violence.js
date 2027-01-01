// ===== Circle VII, Violence: the Minotaur (trial 5) and Nessus (trial 10), after Aaron's designs =====
// Minotaur (e.mnt): a gaunt, towering bull-man in a torn loincloth with a skull-studded morningstar. Large boss.
//   gore    lowers his horns and charges across the arena. Dodge only (roll through it or jump over).
//   smash   brings the morningstar down. Parry it and nothing follows; otherwise spikes erupt under Dante twice
//           (each slightly delayed, dodge only).
//   leap    jumps and lands hard. A grounded Dante near the landing is thrown into the air and the Minotaur follows
//           with a heavy morningstar swing. Jumping at the landing, or staying out of range, avoids both.
//   Below half health every attack is faster. Death: he drops to his knees and collapses on his face.
// Nessus (e.nes): a skeletal centaur with long hair and a thorn bow. Large boss.
//   volley  3 arrows, 3 times. Faster on harder difficulties. Parry (reflects) or dodge.
//   rain    4 arrows into the sky, 5 times, then 20 arrows fall around Dante. Dodge or guard only: no parry.
//   kick    lunges past Dante, ends behind him and kicks back with his hind legs. Parry or dodge.
//   slam    raises the bow and slams it down: the ground shakes and a hit stuns.
//   In Circle VII at half health, Filippo Argenti drops from above, cuts off his human torso and takes over
//   (Phase III); Nessus collapses with the torso apart from the horse body.

const VI_K = 1.45;                       // draw scale of both (64-unit sprites): about 1.6x Dante
const NES_CUT = 64;                      // frames of Argenti's entrance before he takes over
const NES_ARROW_V = { easy: 3.4, normal: 4.2, hard: 5.0, extreme: 5.8 };
const NES_BLOW = 38;                     // the frame of it on which his slash lands
let vioDead = [];

// ===== Minotaur sprite =====
// Authored facing right in the 64 px box every figure uses (feet on y = 62, centre x = 30), with room round it for the morningstar.
// q: lean, cr crouch, hd head (1 lowered to gore, -1 thrown back), arm = [upper, fore] angles of the arm that holds the morningstar,
//    ma the angle of its haft, claw = [upper, fore] of the other arm, f1 / f2 = [x, y] of the far and near hoof, tw tail sway.
const MN2_C = { sk: "#6e5651", skd: "#40302f", skl: "#977b73", skk: "#251a1c", cl: "#7a605a", cld: "#4a3836", hr: "#3a2a2a", hrl: "#5c4744", hn: "#b29c90", hnd: "#6e5a54",
  face: "#9a8078", sh: "#5a2e2c", iron: "#7a5a54", mh: "#5c2c2c", sp: "#cfb4aa", bl: "#6a1418", ey: "#f0e0d0", eyr: "#ff4a2a" };
const MNT_P = (() => {
  const F = o => ({ lean: 0, cr: 0, hd: 0, arm: [1.45, 1.0], ma: 0.85, claw: [1.75, 1.45], f1: [23, 62], f2: [39, 62], tw: 0, ...o });
  const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t;
  const tween = (keys, n) => Array.from({ length: n }, (_, i) => {   // n frames eased through a list of key poses
    const u = n < 2 ? 0 : i / (n - 1) * (keys.length - 1), s = Math.min(keys.length - 2, Math.floor(u)), v = u - s, e = v * v * (3 - 2 * v), q = {};
    for (const k in keys[s]) q[k] = lerp(keys[s][k], keys[s + 1][k], e);
    return q;
  });
  const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * 6.283));
  const stand = F({}), low = F({ lean: 8, cr: 4, hd: 1, arm: [2.0, 2.2], ma: 2.75, claw: [1.0, 0.7], f1: [18, 62], f2: [40, 62] });
  const windup = F({ lean: -5, cr: 2, hd: -0.3, arm: [-2.0, -1.9], ma: -2.55, claw: [0.3, -0.5], f1: [21, 62], f2: [40, 62], tw: -2 });
  const over = F({ lean: -2, cr: 0, arm: [-1.55, -1.35], ma: -1.75, claw: [-1.2, -1.5], f1: [21, 62], f2: [40, 62] });
  const impact = F({ lean: 9, cr: 6, hd: 0.5, arm: [0.75, 0.55], ma: 0.62, claw: [2.2, 2.0], f1: [17, 62], f2: [42, 62], tw: 3 });
  const rebound = F({ lean: 8, cr: 5, hd: 0.4, arm: [0.62, 0.35], ma: 0.45, claw: [2.1, 1.9], f1: [17, 62], f2: [42, 62], tw: 1 });
  const crouch = F({ lean: 5, cr: 9, hd: 0.4, arm: [1.7, 1.5], ma: 1.2, claw: [2.2, 1.8], f1: [20, 62], f2: [40, 62] });
  const tuck = F({ lean: 1, cr: 0, arm: [0.4, -0.6], ma: -1.1, claw: [0.2, -0.9], f1: [22, 53], f2: [37, 49], tw: 4 });
  const peak = F({ lean: -5, arm: [-1.7, -1.45], ma: -2.2, claw: [-1.3, -1.7], f1: [21, 52], f2: [36, 50], tw: 3 });
  const air = F({ lean: 7, cr: 2, hd: 0.4, arm: [-0.1, 0.1], ma: 0.15, claw: [2.4, 2.4], f1: [22, 58], f2: [40, 57], tw: -3 });
  const back = F({ lean: -4, cr: 3, arm: [2.3, 2.6], ma: 2.9, claw: [0.8, 0.2], f1: [20, 62], f2: [39, 62] });
  const upswing = F({ lean: 7, cr: 1, arm: [-0.15, -0.5], ma: -0.45, claw: [2.3, 2.2], f1: [19, 62], f2: [41, 62], tw: 3 });
  return {
    idle: cycle(4, a => F({ cr: (1 - Math.cos(a)) * 0.45, lean: Math.sin(a) * 0.4, ma: 0.85 + Math.sin(a) * 0.04, tw: Math.sin(a) * 1.5 })),
    walk: cycle(8, a => F({ lean: 2, cr: Math.abs(Math.sin(a)) * 1.2, arm: [1.45 + Math.sin(a) * 0.1, 1.0], claw: [1.75 - Math.sin(a) * 0.3, 1.45],
      f1: [27 + Math.cos(a) * 8, 62 - Math.max(0, -Math.sin(a)) * 5], f2: [34 - Math.cos(a) * 8, 62 - Math.max(0, Math.sin(a)) * 5], tw: Math.sin(a) * 2 })),
    lower: tween([stand, F({ lean: 4, cr: 2, hd: 0.5, arm: [1.7, 1.6], ma: 1.9, claw: [1.5, 1.2] }), low], 7),
    paw: tween([low, { ...low, f2: [45, 57], cr: 3 }, { ...low, f2: [32, 62], cr: 4.6, lean: 9, tw: 3 }, low], 12),
    low: [low],
    run: cycle(10, a => F({ lean: 10 + Math.sin(a * 2) * 1, cr: 3 - Math.abs(Math.sin(a)) * 2.6, hd: 1, arm: [2.15, 2.5], ma: 2.85 + Math.sin(a) * 0.12, claw: [1.6 - Math.sin(a) * 1.0, 1.0 - Math.sin(a) * 0.9],
      f1: [28 + Math.cos(a) * 15, 62 - Math.max(0, -Math.sin(a)) * 12], f2: [32 - Math.cos(a) * 15, 62 - Math.max(0, Math.sin(a)) * 12], tw: -4 + Math.sin(a) * 2 })),
    skid: tween([F({ lean: -6, cr: 4, hd: 0.4, arm: [0.9, 0.5], ma: 0.5, claw: [0.4, -0.2], f1: [30, 62], f2: [46, 62], tw: 5 }), F({ lean: -4, cr: 5, arm: [1.1, 0.7], ma: 0.7, claw: [0.8, 0.4], f1: [28, 62], f2: [45, 62], tw: 3 }), stand], 9),
    windup: tween([stand, F({ lean: -2, cr: 1, arm: [2.6, 3.6], ma: 3.5 - 6.283 * 0, claw: [1.2, 0.6] }), F({ lean: -4, cr: 1.5, arm: [-2.6, -2.5], ma: -3.0, claw: [0.6, -0.1] }), windup], 12).map((q, i) => q),
    swing: tween([windup, over, F({ lean: 4, cr: 2, arm: [-0.5, -0.4], ma: -0.55, claw: [1.4, 0.8], f1: [19, 62], f2: [41, 62] }), impact], 6),
    impact: tween([impact, rebound, impact], 5),
    recover: tween([impact, F({ lean: 5, cr: 4, arm: [1.0, 0.8], ma: 0.7 }), stand], 9),
    crouch: tween([stand, crouch], 7),
    rise: tween([crouch, tuck, peak], 9),
    peak: [peak],
    fall: tween([peak, over, air, { ...impact, f1: [19, 61], f2: [41, 61] }], 7),
    slam: tween([impact, rebound, impact], 5),
    drawback: tween([impact, stand, back], 8),
    upswing: tween([back, F({ lean: 3, cr: 3, arm: [1.0, 0.7], ma: 0.8, claw: [1.6, 1.3], f1: [19, 62], f2: [41, 62] }), upswing], 6),
    follow: tween([upswing, F({ lean: 4, arm: [-0.7, -1.2], ma: -1.5 }), stand], 9),
    hurt: [F({ lean: -5, cr: 2, hd: -0.6, arm: [1.9, 1.6], ma: 1.6, claw: [2.6, 2.9] })],
    kneel: tween([F({ lean: 2, cr: 8, arm: [1.6, 1.3], ma: 1.1 }), F({ lean: 5, cr: 13, hd: 0.6, arm: [1.55, 1.4], ma: 0.9, claw: [1.6, 1.5], f1: [18, 62], f2: [32, 62] }), F({ lean: 7, cr: 15, hd: 1, arm: [1.5, 1.3], ma: 0.5, claw: [1.5, 1.4], f1: [17, 62], f2: [30, 62] })], 4),
    roar: [F({ lean: -5, cr: 1, hd: -1, arm: [1.2, 0.4], ma: 0.35, claw: [2.7, 3.6], f1: [20, 62], f2: [41, 62] })]
  };
})();

function mntMace(c, hx, hy, a) {
  const C = MN2_C, L = 21;
  if (hy + Math.sin(a) * L > 55) { const down = Math.asin(Math.max(-1, (55 - hy) / L)); a = Math.cos(a) >= 0 ? down : Math.PI - down; }   // the head rests on the floor, not under it
  const u = Math.cos(a), v = Math.sin(a), ex = hx + u * L, ey = hy + v * L;
  ln(c, hx - u * 4, hy - v * 4, ex, ey, 2.4, C.sh); ln(c, hx - u * 3, hy - v * 3, ex, ey, 0.8, C.iron);
  for (const t of [0.32, 0.6]) { const x = hx + u * L * t, y = hy + v * L * t; ln(c, x - v * 3, y + u * 3, x + v * 3, y - u * 3, 1.3, C.sp); }   // crossbars on the haft
  ln(c, hx + u * 8, hy + v * 8, hx + u * 8 - 0.4, hy + v * 8 + 7, 0.9, C.bl);
  for (let i = 0; i < 9; i++) { const b = i * 0.698 + a + 0.2, r = i % 2 ? 8.6 : 10.6, x = ex + Math.cos(b) * r, y = ey + Math.sin(b) * r; pg(c, C.sp, ex + Math.cos(b - 0.35) * 4.6, ey + Math.sin(b - 0.35) * 4.6, x, y, ex + Math.cos(b + 0.35) * 4.6, ey + Math.sin(b + 0.35) * 4.6); }
  c.fillStyle = C.mh; c.beginPath(); c.arc(ex, ey, 5.8, 0, 7); c.fill();
  for (const [dx, dy] of [[-2.4, -2], [2.4, -1.4], [-0.2, 2.6]]) { c.fillStyle = C.hnd; c.beginPath(); c.arc(ex + dx, ey + dy, 2.2, 0, 7); c.fill(); rc(c, C.skk, ex + dx - 1.2, ey + dy - 0.7, 0.9, 1); rc(c, C.skk, ex + dx + 0.4, ey + dy - 0.7, 0.9, 1); }   // skulls set in the head
  for (const [dx, len] of [[-2.6, 7], [0.8, 10], [3.4, 5]]) ln(c, ex + dx, ey + 4, ex + dx + 0.2, Math.min(62, ey + 4 + len), 0.9, C.bl);
}

const MNT_AX = 34, MNT_AY = 40;
function mkMnt(pose, fr) {
  const tab = MNT_P[pose] || MNT_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi], key = "MT" + pose + fi;
  if (SC[key]) return SC[key];
  const s = mkSprite(key, 64 + MNT_AX * 2, 64 + MNT_AY + 6, MNT_AX, MNT_AY, c => {
    const C = MN2_C, cr = q.cr, lean = q.lean, hipY = Math.min(56, 36 + cr), hx = 30 - lean * 0.25, sx = 30 + lean * 0.75, sy = 19 + cr * 1.05 + Math.max(0, lean) * 0.25;
    const limb = (x0, y0, a, l1, l2) => { const x1 = x0 + Math.cos(a[0]) * l1, y1 = y0 + Math.sin(a[0]) * l1; return [x0, y0, x1, y1, x1 + Math.cos(a[1]) * l2, y1 + Math.sin(a[1]) * l2]; };
    const A = limb(sx + 9, sy + 2.5, q.arm, 10, 10), B = limb(sx - 9, sy + 2.5, q.claw, 10.5, 11);
    // tail, with its ragged tuft
    const tx = hx - 12 - q.tw, ty = hipY + 12;
    ln(c, hx - 4, hipY, hx - 11, hipY + 3, 1.5, C.skd); ln(c, hx - 11, hipY + 3, tx, ty, 1.2, C.skd); ln(c, tx, ty, tx + 2, ty + 5, 1, C.skd);
    for (const d of [-2, 0, 2]) ln(c, tx + 2, ty + 5, tx + 2 + d, ty + 9, 0.7, C.hr);
    // digitigrade legs: thigh, knee forward, hock back, cloven hoof
    const leg1 = (side, fx, fy, col, light) => {
      const x0 = hx + side * 4, kx = (x0 + fx) / 2 + 4.6 + side * 0.6, ky = (hipY + fy) / 2 - 0.5, ax = fx - 3.4, ay = fy - 7.5;
      pg(c, col, x0 - 3.4, hipY - 1, x0 + 3.4, hipY - 1, kx + 2.4, ky, kx - 1.6, ky + 1.6);
      ln(c, kx, ky, ax, ay, 3.2, col); ln(c, ax, ay, fx - 0.4, fy - 3, 2.3, col);
      ln(c, x0 + 0.5, hipY + 1, kx - 0.2, ky - 1, 1, light); ln(c, kx - 1.6, ky + 2, ax - 1.4, ay + 0.4, 1, C.skd);
      for (const [px, py] of [[kx - 2.6, ky + 3], [ax - 1.6, ay + 1]]) ln(c, px, py, px - 1.8, py + 2.6, 0.7, col);   // tufts of hair
      pg(c, C.skk, fx - 2.6, fy - 3.2, fx + 1.8, fy - 3.4, fx + 3.6, fy, fx - 3, fy); ln(c, fx + 0.4, fy - 2.4, fx + 0.6, fy, 0.5, C.hrl);
    };
    leg1(-1, q.f1[0], q.f1[1], C.skd, C.hrl);
    // the long rags hanging behind between the legs
    pg(c, C.cld, hx - 5, hipY, hx + 4, hipY, hx + 3 - q.tw * 0.5, hipY + 17, hx + 1, hipY + 10, hx - 2 - q.tw, Math.min(61, hipY + 22), hx - 3, hipY + 9, hx - 6 - q.tw * 0.6, hipY + 14);
    // far (clawed) arm: shaggy forearm and long fingers
    const arm = (p0, col, light, w) => { ln(c, p0[0], p0[1], p0[2], p0[3], w + 0.8, col); ln(c, p0[2], p0[3], p0[4], p0[5], w, col); ln(c, p0[0], p0[1] - 1, p0[2], p0[3] - 1, 1, light); c.fillStyle = col; c.beginPath(); c.arc(p0[0], p0[1], w * 0.75, 0, 7); c.fill(); };
    arm(B, C.skd, C.hrl, 3.2);
    for (let i = 0; i < 5; i++) { const t = i / 5, x = B[2] + (B[4] - B[2]) * t, y = B[3] + (B[5] - B[3]) * t; ln(c, x, y, x - 2.6, y + 1.4 + (i % 2) * 1.6, 1, i % 2 ? C.cl : C.hr); }
    const ca = q.claw[1];
    for (const d of [-0.5, -0.05, 0.4]) { const x = B[4] + Math.cos(ca + d) * 3.6, y = B[5] + Math.sin(ca + d) * 3.6; ln(c, B[4], B[5], x, y, 0.9, C.skl); ln(c, x, y, x + Math.cos(ca + d + 0.7) * 2.2, y + Math.sin(ca + d + 0.7) * 2.2, 0.6, C.sp); }
    // the mane over his back
    pg(c, C.hr, sx - 4, sy - 8, sx + 3, sy - 7, sx - 1, sy + 3, sx - 9, sy + 9, sx - 8.5, sy + 4, sx - 13, sy + 6, sx - 10, sy - 1, sx - 9, sy - 4);
    for (let i = 0; i < 6; i++) ln(c, sx - 3 - i, sy - 6 + i * 0.8, sx - 8 - i * 0.8, sy + i * 1.7, 0.6, C.hrl);
    // torso: broad chest, narrow waist
    pg(c, C.sk, sx - 10.5, sy + 1, sx - 4, sy - 2.6, sx + 4, sy - 2.6, sx + 10.5, sy + 1, sx + 8, sy + 7.6, hx + 4.4, hipY, hx - 4.4, hipY, sx - 7.4, sy + 8);
    pg(c, C.skd, sx - 10.5, sy + 1, sx - 7.4, sy + 8, hx - 4.4, hipY, hx - 1.6, hipY, sx - 3.6, sy + 8, sx - 6, sy + 2);
    ln(c, sx - 7.5, sy + 6.4, sx - 1, sy + 7.6, 0.9, C.skk); ln(c, sx + 1, sy + 7.6, sx + 7.5, sy + 6.4, 0.9, C.skk); ln(c, sx + 0.2, sy + 1, hx + 0.4, hipY - 2, 0.7, C.skk);
    ln(c, sx - 7, sy + 2, sx - 1.6, sy + 5.4, 1, C.skl); ln(c, sx + 1.8, sy + 5.4, sx + 8, sy + 2, 1, C.skl);
    for (let i = 0; i < 3; i++) ln(c, hx - 2.6, sy + 10 + i * 2.4, hx + 3, sy + 9.6 + i * 2.4, 0.6, C.skd);
    // the torn sash from his shoulder to the other hip, and the loincloth
    pg(c, C.cl, sx + 5, sy - 1.6, sx + 9, sy + 0.6, hx - 1, hipY - 1, hx - 5.4, hipY - 1.4); ln(c, sx + 6, sy - 0.6, hx - 3.6, hipY - 2, 0.7, C.cld);
    pg(c, C.cl, hx - 6, hipY - 2, hx + 6, hipY - 2.6, hx + 5, hipY + 1.6, hx + 2.4, hipY + 6, hx + 2.8 + q.tw * 0.2, hipY + 14, hx + 0.6, hipY + 8, hx - 0.4, hipY + 18, hx - 2, hipY + 7, hx - 6, hipY + 1.4);
    ln(c, hx - 6, hipY - 1, hx + 6, hipY - 1.8, 1.4, C.cld); ln(c, hx - 2, hipY + 1, hx - 0.6, hipY + 13, 0.7, C.cld);
    leg1(1, q.f2[0], q.f2[1], C.sk, C.skl);
    // head: a gaunt, nearly human face in a ragged mane, under wide curling horns
    const hd = q.hd, nx = sx + 0.8 + Math.max(0, hd) * 7 + Math.min(0, hd) * 1.6, ny = sy - 6.4 + Math.max(0, hd) * 5.6 + Math.min(0, hd) * 1.2;
    ln(c, sx + 0.4, sy - 1, nx - 0.6, ny + 3, 4.4, C.skd);
    pg(c, C.hr, nx - 5.6, ny - 3.6, nx - 1, ny - 6.2, nx + 3.6, ny - 5, nx + 4.6, ny - 1, nx + 2.4, ny - 2.4, nx - 2.6, ny + 6.6, nx - 6.4, ny + 8.4, nx - 5, ny + 2);
    pg(c, C.face, nx - 2.4, ny - 3.6, nx + 2.6, ny - 3.8, nx + 3.6, ny - 0.4 + hd, nx + 2.4, ny + 3.6, nx + 0.8, ny + 5.6, nx - 1.4, ny + 3.4);
    pg(c, C.skd, nx - 2.4, ny - 3.6, nx - 1, ny - 3.6, nx - 0.2, ny + 4.4, nx - 1.4, ny + 3.4);
    const eye = hd > 0.45 || q.ma < -1 ? C.eyr : C.ey;
    rc(c, C.skk, nx - 0.8, ny - 1.4, 1.8, 1.7); rc(c, C.skk, nx + 1.7, ny - 1.4, 1.6, 1.7); rc(c, eye, nx - 0.2, ny - 0.9, 0.9, 0.9); rc(c, eye, nx + 2.1, ny - 0.9, 0.9, 0.9);
    ln(c, nx + 1.4, ny - 0.4, nx + 1.9, ny + 2.2, 0.6, C.skd); rc(c, C.skk, nx + 0.4, ny + 3.2, 2, hd < -0.5 ? 2.4 : 0.7);
    for (const side of [-1, 1]) {   // horns: out wide, then hooking up; levelled forward when the head goes down
      const g = Math.max(0, hd), x0 = nx + side * 2.6, y0 = ny - 3.4, x1 = x0 + side * 6.4 + g * 1.5, y1 = y0 + 0.6 + g * 1.4, x2 = x1 + side * 2.4 + g * 2.6, y2 = y1 - 3.4 + g * 1.8, x3 = x2 - side * 0.8 + g * 2, y3 = y2 - 3.6 + g * 3, col = side > 0 ? C.hn : C.hnd;
      ln(c, x0, y0, x1, y1, 2.5, col); ln(c, x1, y1, x2, y2, 1.8, col); ln(c, x2, y2, x3, y3, 1, col); ln(c, x0, y0 - 0.8, x1, y1 - 0.8, 0.6, C.sp);
    }
    // near arm, wrist band, morningstar in its fist
    arm(A, C.sk, C.skl, 3.4);
    ln(c, A[2] + (A[4] - A[2]) * 0.72 - 1.6, A[3] + (A[5] - A[3]) * 0.72, A[2] + (A[4] - A[2]) * 0.72 + 1.6, A[3] + (A[5] - A[3]) * 0.72, 1.6, C.cld);
    mntMace(c, A[4], A[5], q.ma);
    c.fillStyle = C.sk; c.beginPath(); c.arc(A[4], A[5], 2.3, 0, 7); c.fill(); ln(c, A[4] - 1.4, A[5] + 0.6, A[4] + 1.6, A[5] - 0.2, 0.6, C.skk);
    return [32, 34];
  });
  if (!s.anchored) { s.anchored = 1; s.bx -= MNT_AX; s.by -= MNT_AY; }   // so that ds() places him like any 64 px figure
  return s;
}

// ===== Nessus: a starved dead centaur (faces right: the man at the front, the horse body behind) =====
// Drawn in the 64 px box (hooves on y = 62). Four layers, so each can move in its own time: tail · legs · body · arms and bow.
const NS_C = { bd: "#5a3e42", bdd: "#33222a", bdl: "#7e5c5c", rag: "#6e3e42", ragd: "#3e232a", ragl: "#94625e", bone: "#bca096", boned: "#7e625e", skull: "#b09490",
  hair: "#2e2026", hairl: "#4c3438", bow: "#62323a", bowl: "#ab8a82", str: "#9a7a74", dk: "#160c10" };
// q: lean, draw (0 slack .. 1 full), up (aiming at the sky), aim (angle of the shot), pitch (body tipped back when he rears, forward when
// he kicks), lift (front legs raised), kick (hind legs thrown back), dead (0 .. 1 collapsed), ph (sway of hair, cloak, tail)
const NES_D = { lean: 0, draw: 0, up: 0, aim: 0.06, pitch: 0, lift: 0, kick: 0, dead: 0, ph: 0, lg: 0 };
const nesQ = o => Object.assign({}, NES_D, o);
const NES_P = {
  idle: [{}, { lean: 0.6, ph: 1.5 }], walk: [{ lg: 0 }, { lg: 0.25 }, { lg: 0.5 }, { lg: 0.75 }], gallop: [{ lg: 0, lean: 2.5 }, { lg: 0.5, lean: 2.5 }],
  draw: [{ draw: 0.4 }, { draw: 1 }], up: [{ up: 1, draw: 0.5, lean: -2 }, { up: 1, draw: 1, lean: -3 }],
  kick: [{ pitch: 0.2, kick: 0.3, lean: 3 }, { pitch: 0.34, kick: 1, lean: 4 }], rear: [{ pitch: -0.34, lift: 0.6 }, { pitch: -0.6, lift: 1, lean: -2 }],
  slam: [{ pitch: -0.6, lift: 1 }, { lean: 3 }], hurt: [{ lean: -4, ph: 2 }],
  dead: [0, 0.2, 0.4, 0.6, 0.8, 1].map(d => ({ dead: d, lean: 3 + d * 3 }))
};
const nesPose = (pose, fr) => { const tab = NES_P[pose] || NES_P.idle, n = tab.length; return nesQ(tab[(((fr | 0) % n) + n) % n]); };
const NES_PIVOT = [18, 40];   // the hind hips: he rears and kicks about them
const nesTurn = (x, y, a) => { const [px, py] = NES_PIVOT, c = Math.cos(a), s = Math.sin(a); return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]; };
// hips and hooves: far hind, far front, near hind, near front
const NES_HIP = [[15, 39], [36, 41], [19, 40], [40, 40]], NES_FOOT = [11, 36, 21, 45];

// one leg, thin and knotted as a root
function nesLeg(c, hip, foot, hind, col, lt) {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1], L = 12.5, d = Math.min(L * 2 - 0.2, Math.hypot(dx, dy) || 1), a = Math.atan2(dy, dx), b = Math.acos(Math.min(1, d / (2 * L))) * (hind ? 1 : -0.55);
  const k = [hip[0] + Math.cos(a + b) * L, hip[1] + Math.sin(a + b) * L], f = [hip[0] + Math.cos(a) * Math.max(d, Math.hypot(dx, dy)), hip[1] + Math.sin(a) * Math.max(d, Math.hypot(dx, dy))];
  const m = [(k[0] + f[0]) / 2 + (hind ? -1.6 : 0.8), (k[1] + f[1]) / 2];
  const pts = [hip, [(hip[0] + k[0]) / 2 + (hind ? 0.8 : -0.6), (hip[1] + k[1]) / 2], k, m, f], w = [4.4, 3, 2.8, 1.8];
  for (let i = 0; i < 4; i++) ln(c, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w[i] + 1.2, NS_C.dk);
  for (let i = 0; i < 4; i++) ln(c, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w[i], col);
  ln(c, pts[1][0] + 0.5, pts[1][1], k[0] + 0.5, k[1], 0.9, lt); ln(c, m[0] + 0.4, m[1], f[0] + 0.2, f[1] - 1.5, 0.7, lt);
  for (const [p0, s] of [[k, -1], [m, 1]]) ln(c, p0[0], p0[1], p0[0] + s * 2.6, p0[1] + 2.4, 0.9, col);   // snags
  for (const [rx, ry] of [[-3.4, 0], [-1, -0.2], [3, 0], [1.4, -2.2]]) ln(c, f[0], f[1] - 2.2, f[0] + rx, f[1] + ry - 0.4, 1.3, col);   // the hoof splays like roots
}
// where the four hooves are for a standing pose
function nesFeet(q) {
  return NES_HIP.map((h, i) => {
    const front = i % 2 === 1, hip = nesTurn(h[0], h[1], q.pitch);
    let foot = [NES_FOOT[i] + Math.cos(q.lg * 6.283 + i * 1.57) * (q.lg ? 6 : 0), 62 - (q.lg ? Math.max(0, Math.sin(q.lg * 6.283 + i * 1.57)) * 4 : 0)];
    if (front && q.lift > 0) { const u = q.lift, t = [hip[0] + 10 + i, hip[1] + 8 + i * 1.5]; foot = [foot[0] + (t[0] - foot[0]) * u, foot[1] + (t[1] - foot[1]) * u]; }
    if (!front && q.kick > 0) { const u = q.kick, t = [hip[0] - 22 - i * 1.5, hip[1] + 1 + i * 2]; foot = [foot[0] + (t[0] - foot[0]) * u, foot[1] + (t[1] - foot[1]) * u - Math.sin(u * Math.PI) * 4]; }
    return { hip, foot };
  });
}

// the ragged tail: long rotten strands from the rump
function nesTail(c, q, stream) {
  const [x0, y0] = nesTurn(11, 36, q.pitch);
  for (let i = 0; i < 6; i++) {
    const len = 20 - i * 1.8 - q.dead * 6, col = [NS_C.ragd, NS_C.bdd, NS_C.rag][i % 3];
    c.strokeStyle = col; c.lineWidth = 2.6 - i * 0.25; c.beginPath(); c.moveTo(x0, y0 - 2 + i * 0.8);
    c.quadraticCurveTo(x0 - 6 - i * 0.7 - stream * 5, y0 + 1 + i * 2, x0 - 5 - i - stream * (10 - i) + Math.sin(q.ph + i * 1.3) * 2.2, Math.min(61, y0 + len * (1 - stream * 0.45))); c.stroke();
    const mx = x0 - 6 - i - stream * 7, my = y0 + 8 + i; ln(c, mx, my, mx - 1.8 + Math.sin(q.ph + i) * 1.4, my + 5, 0.8, col);
  }
}
// the horse body and the man's trunk, head, hair and cloak (no legs, no arms)
const nesTwist = (c, flip) => { if (flip) { c.translate(42, 0); c.scale(-1, 1); c.translate(-42, 0); } };   // mirrored about the withers
// part: nothing = the whole of him, 1 = the horse alone with the open stump, 2 = the man alone, cut at the waist
const NES_SLICE = [41, 29, 0.3];   // where Argenti's blade goes through the waist, and how it slants
function nesBody(c, q, flip, part) {
  const C = NS_C, d = q.dead, sw = k => Math.sin(q.ph + k) * 1.3;
  const rag = (x, y, len, col, k) => pg(c, col, x - 1.8, y, x + 1.8, y, x + sw(k), y + len);
  if (part !== 2) {
  // barrel, sunken, the hip bones standing out
  pg(c, C.bd, 9, 36, 13, 32.6, 19, 33.6, 25, 36.4, 33, 36.6, 39, 32, 45, 34, 45, 41, 40, 45, 32, 43.6, 24, 45, 17, 46, 11, 43);
  pg(c, C.bdd, 9, 36, 13, 40, 22, 42, 32, 41, 42, 43, 40, 45, 32, 43.6, 24, 45, 17, 46, 11, 43);
  ln(c, 12, 34, 19, 34.6, 1.2, C.bdl); ln(c, 14, 35, 20, 40, 0.9, C.ragl); ln(c, 20, 34.6, 26, 40, 0.8, C.ragl); ln(c, 26, 37.4, 34, 37.6, 0.8, C.bdl);
  for (let i = 0; i < 5; i++) { ln(c, 24 + i * 3, 37.4, 25.4 + i * 3, 42.6, 0.8, C.boned); }
  // flayed hide hanging in strips
  for (const [x, y, l, k] of [[11, 40, 10, 0], [15, 43, 12, 1], [19, 42, 8, 2], [23, 43, 9, 3], [28, 42, 11, 4], [33, 42, 8, 5], [37, 43, 12, 6], [42, 41, 9, 7]]) rag(x, y, l, k % 2 ? C.ragd : C.rag, k);
  for (const [x, k] of [[13, 2], [21, 5], [31, 1], [40, 3]]) ln(c, x, 39, x + 2 + sw(k) * 0.4, 46 + (k % 3), 0.8, C.ragl);
  }
  // the man: thin waist, a cage of ribs, rising from the withers
  c.save(); nesTwist(c, flip);
  const bx = 42, by = 35, lean = q.lean + d * 7, sx = bx + lean * 0.7, sy = 19 + d * 7 + Math.max(0, lean - 3) * 0.4;
  const cx = NES_SLICE[0] + lean * 0.25, cy = NES_SLICE[1];
  const half = fn => {   // a cut man: only what lies on this side of the blade's path
    if (!part) { fn(); return; }
    c.save(); c.beginPath(); c.translate(cx, cy); c.rotate(NES_SLICE[2]); c.rect(-30, part === 1 ? 0 : -60, 60, 60); c.rotate(-NES_SLICE[2]); c.translate(-cx, -cy); c.clip(); fn(); c.restore();
  };
  half(() => {
  pg(c, C.bd, bx - 4, by + 2, bx + 3, by, bx + 2 + lean * 0.3, by - 7, sx + 5, sy + 4, sx + 4, sy - 1, sx - 4, sy - 1, sx - 5, sy + 4, bx - 3 + lean * 0.3, by - 7);
  pg(c, C.bdd, bx - 2 + lean * 0.3, by - 7, bx + 1 + lean * 0.3, by - 7, bx + 1, by + 1, bx - 2.6, by + 2);
  for (let i = 0; i < 4; i++) { const y = sy + 3 + i * 2.3, x = sx - i * lean * 0.12; ln(c, x - 3.6 + i * 0.4, y + 0.8, x, y, 0.9, C.bone); ln(c, x, y, x + 3.8 - i * 0.5, y + 0.6, 0.9, C.bone); }
  ln(c, sx + 0.2, sy + 2, bx + lean * 0.25, by - 6, 0.7, C.boned);
  });
  if (part !== 2) for (const [x, y, l, k] of [[bx - 3, by, 11, 1], [bx + 1, by + 1, 9, 4], [bx + 3, by - 1, 7, 2]]) rag(x, y, l, C.rag, k);
  if (part) {   // the wound: the same edge on both halves
    c.save(); c.translate(cx, cy); c.rotate(NES_SLICE[2]);
    c.fillStyle = "#5a0a0e"; c.beginPath(); c.ellipse(0, part === 1 ? 0.2 : -0.4, 4.2, part === 1 ? 1.9 : 1.3, 0, 0, 7); c.fill();
    c.fillStyle = "#b81c1c"; c.beginPath(); c.ellipse(0, part === 1 ? 0 : -0.2, 3, part === 1 ? 1.1 : 0.7, 0, 0, 7); c.fill(); rc(c, C.bone, -0.8, -0.8, 1.6, 1.3);
    c.restore();
    if (part === 1) { c.restore(); return; }
  }
  // long dark hair behind, the skull, then strands across it
  const hx = sx + 0.8 + d * 3, hy = sy - 6.4 + d * 3;
  pg(c, C.hair, hx - 3, hy - 5.6, hx + 2.6, hy - 6, hx + 3, hy - 2, hx - 1, hy + 1, hx - 1.6, hy + 6, hx - 3 + sw(0), hy + 12, hx - 4.4, hy + 7, hx - 7 + sw(2), hy + 14, hx - 6.4, hy + 6, hx - 9 + sw(4) - q.kick * 2, hy + 9, hx - 6, hy);
  c.fillStyle = C.skull; c.beginPath(); c.ellipse(hx + 1, hy, 3, 3.7, 0, 0, 7); c.fill(); pg(c, C.skull, hx - 0.4, hy + 2, hx + 3.4, hy + 2, hx + 2.6, hy + 5.2, hx + 0.8, hy + 5.4);
  rc(c, C.dk, hx - 0.2, hy - 0.8, 1.6, 1.8); rc(c, C.dk, hx + 2.2, hy - 0.8, 1.4, 1.8); rc(c, C.dk, hx + 2, hy + 1.4, 0.7, 0.9); ln(c, hx + 0.8, hy + 3.8, hx + 3, hy + 3.6, 0.7, C.dk);
  rc(c, "#d8604a", hx + 0.5, hy - 0.1, 0.6, 0.6); rc(c, "#d8604a", hx + 2.7, hy - 0.1, 0.6, 0.6);
  pg(c, C.hair, hx - 3.4, hy - 3, hx - 1, hy - 5.6, hx + 2.6, hy - 5.4, hx + 4.4, hy - 2, hx + 3.6, hy + 1, hx + 2.6, hy - 2.6, hx - 0.6, hy - 2.4, hx - 1.2, hy + 3, hx - 2.4 + sw(1), hy + 9, hx - 3.6, hy + 2);
  ln(c, hx - 2.6, hy - 3.6, hx - 4.6 + sw(3), hy + 8, 0.7, C.hairl);
  // the cloak over one shoulder, torn to ribbons
  pg(c, C.rag, sx - 6, sy - 0.6, sx - 1, sy - 2, sx + 1.6, sy + 2, sx - 2, sy + 9, sx - 4, sy + 6.6, sx - 5.4 + sw(2), sy + 17, sx - 7, sy + 9, sx - 10 + sw(5) - q.kick * 3, sy + 15, sx - 8.6, sy + 5);
  pg(c, C.ragd, sx - 6, sy - 0.6, sx - 4.4, sy + 6, sx - 8 + sw(4), sy + 13, sx - 8.6, sy + 5);
  ln(c, sx - 5.4, sy - 0.4, sx + 3, sy + 8, 1.6, C.ragl); ln(c, sx - 4, sy + 3, sx - 6 + sw(1), sy + 13, 0.7, C.ragl);
  c.restore();
}
// his long thin arms, the thorn bow and the barbed arrow on its string
function nesArms(c, q) {
  if (q.dead > 0.5) return;
  const C = NS_C, lean = q.lean, sx = 42 + lean * 0.7, sy = 19 + Math.max(0, lean - 3) * 0.4, a = q.up > 0 ? q.aim * (1 - q.up) - 1.15 * q.up : q.aim;
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, sh = [sx + 2, sy + 2.4], g = [sh[0] + ux * 12, sh[1] + uy * 12 + (1 - q.up) * 3];
  const L = 17, bend = 4 + q.draw * 3, tip = s => [g[0] + nx * s * (L - q.draw * 2.5) - ux * bend, g[1] + ny * s * (L - q.draw * 2.5) - uy * bend];
  const t0 = tip(-1), t1 = tip(1), nock = [g[0] - ux * (bend + q.draw * 9), g[1] - uy * (bend + q.draw * 9)];
  const limb = (p0, p1, p2, col) => { ln(c, p0[0], p0[1], p1[0], p1[1], 3.4, C.dk); ln(c, p1[0], p1[1], p2[0], p2[1], 2.8, C.dk); ln(c, p0[0], p0[1], p1[0], p1[1], 2.4, col); ln(c, p1[0], p1[1], p2[0], p2[1], 1.8, col); };
  limb(sh, [(sh[0] + g[0]) / 2 + nx * 1.6, (sh[1] + g[1]) / 2 + ny * 1.6 + 1], g, C.bdd);   // bow arm
  c.strokeStyle = C.str; c.lineWidth = 0.6; c.beginPath(); c.moveTo(t0[0], t0[1]); c.lineTo(nock[0], nock[1]); c.lineTo(t1[0], t1[1]); c.stroke();
  for (const s of [-1, 1]) {   // each limb of the bow: a twisted thorn branch
    const e = tip(s), m = [g[0] + nx * s * 8 + ux * 2.4, g[1] + ny * s * 8 + uy * 2.4];
    for (const [col, w] of [[C.dk, 3.8], [C.bow, 2.6], [C.bowl, 0.9]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(g[0], g[1]); c.quadraticCurveTo(m[0], m[1], e[0], e[1]); c.stroke(); }
    ln(c, e[0], e[1], e[0] + ux * 3 + nx * s * 1.6, e[1] + uy * 3 + ny * s * 1.6, 1.4, C.bowl);
    for (const t of [0.3, 0.58, 0.82]) { const x = (1 - t) * (1 - t) * g[0] + 2 * t * (1 - t) * m[0] + t * t * e[0], y = (1 - t) * (1 - t) * g[1] + 2 * t * (1 - t) * m[1] + t * t * e[1]; ln(c, x, y, x + ux * 3 - nx * s * 1.4, y + uy * 3 - ny * s * 1.4, 1, C.bowl); }
  }
  if (q.draw > 0.12) {   // the barbed arrow
    const head = [nock[0] + ux * 26, nock[1] + uy * 26];
    ln(c, nock[0], nock[1], head[0], head[1], 1.1, C.bone);
    pg(c, C.bone, head[0] + ux * 4, head[1] + uy * 4, head[0] - ux * 1.5 + nx * 3, head[1] - uy * 1.5 + ny * 3, head[0] + ux * 0.5, head[1] + uy * 0.5, head[0] - ux * 1.5 - nx * 3, head[1] - uy * 1.5 - ny * 3);
    ln(c, nock[0], nock[1], nock[0] - ux * 1 + nx * 2.4, nock[1] - uy * 1 + ny * 2.4, 0.9, C.ragl); ln(c, nock[0], nock[1], nock[0] - ux * 1 - nx * 2.4, nock[1] - uy * 1 - ny * 2.4, 0.9, C.ragl);
  }
  limb([sx - 2.4, sy + 2.4], [sx - 7 + q.draw * 0.6, sy + 9 - q.draw * 4], nock, C.bd);   // the string hand
  for (const s of [-1, 0, 1]) ln(c, nock[0], nock[1], nock[0] + ux * 2.4 + nx * s * 1.2, nock[1] + uy * 2.4 + ny * s * 1.2, 0.8, C.bone);
}
// a collapsed horse: the legs folded under, the barrel on the floor
function nesLegsOf(c, q, feet) {
  return i => {
    const f = feet[i], d = q.dead;
    const foot = d ? [f.foot[0] + (i % 2 ? 9 : -5) * d, f.foot[1]] : f.foot, hip = d ? [f.hip[0], f.hip[1] + 14 * d] : f.hip;
    nesLeg(c, hip, foot, i % 2 === 0, i < 2 ? NS_C.bdd : NS_C.bd, i < 2 ? NS_C.bd : NS_C.bdl);
  };
}
// the whole of him, still: portraits, cutscenes, the death
function nesPaint(c, q) {
  if (q.dead) { c.beginPath(); c.rect(-40, -40, 150, 102.5); c.clip(); }   // nothing of him sinks through the floor
  const feet = nesFeet(q), leg = nesLegsOf(c, q, feet), down = q.dead * 12, turned = f => { c.save(); c.translate(0, down); const [px, py] = NES_PIVOT; c.translate(px, py); c.rotate(q.pitch); c.translate(-px, -py); f(); c.restore(); };
  c.save(); c.translate(0, down); nesTail(c, q, q.kick * 0.5); c.restore();
  leg(0); leg(1); turned(() => nesBody(c, q)); leg(2); leg(3); turned(() => nesArms(c, q));
}
const NES_AX = 30, NES_AY = 24;
function nesSpr(key, paint) {
  if (SC[key]) return SC[key];
  const s = mkSprite(key, 64 + NES_AX * 2, 64 + NES_AY + 8, NES_AX, NES_AY, c => { paint(c); return [32, 34]; });
  if (!s.anchored) { s.anchored = 1; s.bx -= NES_AX; s.by -= NES_AY; }
  return s;
}
function mkNes(pose, fr) {
  const q = nesPose(pose, fr), tab = NES_P[pose] || NES_P.idle, fi = (((fr | 0) % tab.length) + tab.length) % tab.length;
  return nesSpr("NS" + pose + fi, c => nesPaint(c, q));
}
function mkNesTorso() {
  return nesSpr("NStorso", c => {   // what Argenti takes off him, lying as it flies
    c.save(); c.translate(32, 52); c.rotate(-1.45); c.translate(-42, -30);
    const q = nesQ({ lean: 0 });
    c.save(); c.beginPath(); c.rect(22, -10, 44, 46); c.clip(); nesBody(c, q); c.restore();
    c.restore();
    c.fillStyle = "#7a1010"; c.beginPath(); c.ellipse(29, 52, 2, 3.4, 0, 0, 7); c.fill();
  });
}

// ===== Nessus in the fight =====
// How he carries himself at this moment, from the move and step he is in.
const nesSm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
function nesWant(e) {
  const q = nesQ({});
  if (e.stagger > 0 || (e.hurtT > 0 && !e.mv && !e.cutT)) return nesQ({ lean: -4 });
  if (e.cutT) return nesQ({ lean: -3 });
  const M = e.mv && NES_M[e.mv]; if (!M) return q;
  const i = e.mi, dur = M.fr[i] ? Math.max(2, Math.round(M.fr[i] * e.asp)) : 30, u = Math.min(1, e.mt / dur);
  if (e.mv === "volley" || e.mv === "rain") {
    const rel = e.mv === "volley" ? [1, 3, 5] : [1, 3, 5, 7, 9], shot = rel.includes(i), next = rel.includes(i + 1);
    q.up = e.mv === "rain" && i < 10 ? 1 : 0;
    q.draw = shot ? Math.max(0, 0.15 - u * 0.3) : next ? nesSm(u * 1.25) : 0;   // draw, hold, and let fly
    q.lean = (q.up ? -2.5 : 0) + (shot ? -2.5 * (1 - u) : 0);                   // the recoil
  } else if (e.mv === "slam") {
    const up = i === 0 ? nesSm(u) : i === 1 ? 1 : i === 2 ? 1 - u * u : 0;
    q.pitch = -0.62 * up; q.lift = up; q.lean = i === 3 ? 4 * (1 - u) : -2 * up;
  } else if (e.mv === "kick") {
    if (i === 0) q.lean = 4 * nesSm(u);
    else if (i === 1) q.lean = 3;
    else if (i === 2) { q.pitch = 0.3 * nesSm(u); q.kick = 0.18 * nesSm(u); q.lean = 4; }
    else if (i === 3) { q.pitch = 0.34; q.kick = 1; q.lean = 5; }        // hooves already out on the step that hurts
    else { const r = 1 - nesSm(u * 1.6); q.pitch = 0.34 * r; q.kick = r; q.lean = 5 * r; }
  }
  return q;
}
const NES_GAIT = { walk: { S: 9, D: 0.64, H: 4.5, off: [0, 0.25, 0.5, 0.75] }, run: { S: 15, D: 0.42, H: 8, off: [0, 0.55, 0.12, 0.67] } };
// the legs are turned by the ground he covers, so a planted hoof stays where it was put
function nesAnimate(e) {
  const a = e.anim || (e.anim = { at: tm - 1, px: e.x, ph: 0, gait: 0, go: 0, q: nesWant(e) });
  if (a.at === tm) return a;
  a.at = tm;
  const dx = (e.x - a.px) * nesFacing(e); a.px = e.x;
  const v = Math.min(12, Math.abs(dx));
  a.gait += ((v > 3.2 ? 1 : 0) - a.gait) * 0.15; a.go += ((v > 0.15 ? 1 : 0) - a.go) * 0.2;
  const G0 = a.gait > 0.5 ? NES_GAIT.run : NES_GAIT.walk;
  a.ph = (((a.ph + Math.sign(dx) * v / (G0.S / G0.D * VI_K)) % 1) + 1) % 1;
  const w = nesWant(e), struck = (e.mv === "kick" && e.mi === 3) || (e.mv === "slam" && e.mi === 3);
  for (const k of ["lean", "draw", "up", "pitch", "lift", "kick"]) a.q[k] += (w[k] - a.q[k]) * (struck && k !== "lean" ? 1 : k === "draw" && w.draw < 0.2 ? 0.9 : 0.35);
  // his shoulders and bow follow Dante, wherever the legs are going
  const aim = Math.atan2(p.y - 24 - (e.y - 52), Math.max(30, (p.x - e.x) * e.f - 20));
  a.q.aim += (Math.max(-0.7, Math.min(0.6, aim)) - a.q.aim) * 0.2;
  return a;
}
// which way the horse is turned: the way it runs, except when a blow or a scene needs him to face Dante
const nesFacing = e => e.mv === "slam" || e.mv === "kick" || e.stagger > 0 || e.cutT ? e.f : e.bf || e.f;
function nesStand(e) {   // how he stands this very moment: the fight draws it, and the cut takes over from it
  const bf = nesFacing(e), flip = bf !== e.f;
  const a = nesAnimate(e), q = Object.assign({}, a.q, { ph: tm / 9 }), G0 = a.gait > 0.5 ? NES_GAIT.run : NES_GAIT.walk;
  const bob = a.go * Math.abs(Math.sin(a.ph * 6.283)) * (a.gait > 0.5 ? 2.2 : 0.8);
  const feet = nesFeet(q).map((f, i) => {
    const front = i % 2 === 1, free = front ? q.lift : q.kick, ph = (a.ph + G0.off[i]) % 1, st = ph < G0.D, u = st ? ph / G0.D : (ph - G0.D) / (1 - G0.D);
    const gx = (st ? 0.5 - u : -0.5 + nesSm(u)) * G0.S * a.go, gy = st ? 0 : Math.sin(u * Math.PI) * G0.H * a.go;
    const x = f.foot[0] + gx * (1 - free), ground = -(lift(e.x + bf * (x - 32) * VI_K) - lift(e.x)) / VI_K;   // every hoof finds its own ground on a slope
    return { hip: [f.hip[0], f.hip[1] - bob], foot: [x, f.foot[1] + (ground - gy) * (1 - free)] };
  });
  return { bf, flip, a, q, bob, feet };
}
const nesHold = q => { const n = (v, s) => Math.round(v / s) * s; return nesQ({ lean: n(q.lean, 0.5), ph: (tm / 8 | 0) % 8 * 0.785, kick: n(q.kick, 0.5) }); };
function drawNesLive(e, flash) {
  const { bf, flip, a, q, bob, feet } = nesStand(e), Q = nesHold(q);
  const body = nesSpr("NSB" + [Q.lean, Q.ph.toFixed(2), Q.kick, flip ? 1 : 0], c => nesBody(c, Q, flip));
  X.save(); X.translate(e.x | 0, e.y | 0); X.scale(bf * VI_K, VI_K); X.translate(-32, -62); X.lineCap = "round";
  const tipped = f => { X.save(); X.translate(0, -bob); const [px, py] = NES_PIVOT; X.translate(px, py); X.rotate(q.pitch); X.translate(-px, -py); f(); X.restore(); };
  const leg = nesLegsOf(X, q, feet);
  X.save(); X.translate(0, -bob); nesTail(X, q, Math.max(a.gait * a.go, q.kick * 0.5)); X.restore();
  leg(0); leg(1); tipped(() => blit(X, body, 0, 0, flash)); leg(2); leg(3); tipped(() => { nesTwist(X, flip); nesArms(X, q); });
  X.restore();
}
const vioClamp = x => Math.max(50, Math.min(LW - 50, x));
const vioDm = (e, m) => e.dm * m * (e.mnt && e.agg ? 1.05 : 1);   // the Minotaur roused hits 5% harder

function vioStrike(e, reach, mult, o) {
  const dx = p.x - e.x, back = o && o.back;
  if (p.hp <= 0 || (back ? dx * e.f > 16 : dx * e.f < -20) || Math.abs(dx) > reach || Math.abs(p.y - e.y) > (o && o.tall || 56)) return 0;
  const np = o && o.np, parried = !np && p.parry > 0 && p.inv <= 0, hp0 = p.hp;
  hurt(vioDm(e, mult), back ? -e.f : (Math.sign(dx) || e.f), np ? { np: 1, kb: o.kb ?? 1.6, inv: o.inv ?? 30 } : { kb: o && o.kb });
  if (parried) { vioInterrupt(e, vioDm(e, mult)); return -1; }
  return p.hp < hp0 ? 1 : 0;
}

function vioInterrupt(e, d) {
  e.mv = 0; e.cmb = []; e.cn = 0; e.wu = 0; e.rec = 50;
  staggerBoss(e, d);
  say("Parried! " + e.bossName + " staggers!");
}

function vioStun(frames, txt) {
  p.hs = Math.max(p.hs, frames); p.stun = frames;
  p.vx = 0; if (p.y >= G) p.vy = 0;
  p.atk = 0; p.roll = 0; p.plunge = 0; p.parry = 0; p.guard = 0;
  p.inv = Math.max(p.inv, frames + 14);
  sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 5);
  burst(p.x, p.y - 24, 16, "#c9b8a8");
  fx.push({ x: p.x, y: p.y - 58, vx: 0, vy: -0.8, l: 50, c: "#e8dcc6", t: "STUNNED!" });
  say(txt);
}

// table-driven moves, like the Furies: sq = [pose, frame], fr = frames per step, hit = first harmful step,
// mv = forward speed per step, ev = events when a step starts, tick = called every frame.
function vioBegin(e, name) {
  const M = e.M[name];
  e.mv = name; e.mi = 0; e.mt = 0; e.whiff = 0;
  e.f = Math.sign(p.x - e.x) || 1;
  if (M.hit) SFX.telegraph();
  if (M.ev && M.ev[0]) M.ev[0](e);
}

function vioEnd(e) {
  e.mv = 0; e.wu = 0;
  if (!e.cmb.length) e.rec = Math.round(e.rec0 * (e.rg ? 0.65 : 1) * DIFFS[diff].attackCooldown) + (e.whiff ? 24 : 0);
}

function vioMove(e, dx, ch) {
  const M = e.M[e.mv], i = e.mi, sq = M.sq && M.sq[i];
  if (!sq && !(M.anim && M.anim[i])) { vioEnd(e); return; }
  const dur = M.fr[i] === 0 ? 1e9 : Math.max(2, Math.round(M.fr[i] * e.asp));
  if (i < (M.lock ?? M.hit ?? 0)) e.f = Math.sign(dx) || e.f;
  if (sq) { e.am = sq[0]; e.af = sq[2] ? (e.mt / sq[2] | 0) : sq[1]; } else mntPose(e);
  e.wu = i < (M.hit || 0) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = vioClamp(e.x + e.f * v * ch);
  if (M.tick) M.tick(e, i);
  if (!e.mv) return; // the tick may end the move
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) vioEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); if (e.mv && M.anim) mntPose(e); }   // shown on the tick its blow lands
  }
}
const vioNext = e => { e.mi++; e.mt = 0; const M = e.M[e.mv]; if (e.mi >= M.fr.length) vioEnd(e); else { if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); if (e.mv && M.anim) mntPose(e); } };

function vioPick(e, pool) {
  pool = pool.filter(x => !(x[0] === e.lc && e.lc2 === e.lc));
  let tot = 0; for (const x of pool) tot += x[1];
  let r = R() * tot, pick = pool[0][0];
  for (const x of pool) { r -= x[1]; if (r <= 0) { pick = x[0]; break; } }
  e.lc2 = e.lc; e.lc = pick;
  return [pick];
}

// ===== Minotaur =====
// anim: per step, [pose set, from what share of the step, ticks per drawing for a looping set]
const MNT_MACE = 70, MNT_DIRECT = 26;   // how far ahead of him the morningstar strikes the floor · half the width of its bite
const MNT_M = {
  // lowers his head, paws the ground, runs him down, skids to a halt
  gore: { anim: [[["lower", 0], ["paw", 0.36], ["paw", 0.68]], [["run", 0, 3]], [["skid", 0]]], fr: [40, 0, 22], hit: 1, lock: 1,
    ev: { 1: e => { e.gx = e.x; e.goreHit = 0; SFX.roar(); burst(e.x - e.f * 20, G - 4, 12, "#6b5a55"); } },
    tick: (e, i) => {
      const quick = e.agg ? 1.08 : 1;
      if (i === 0 && e.am === "paw" && e.af === 6) burst(e.x - e.f * 14, G - 2, 4, "#6b5a55");
      if (i === 2) { const v = 7 * Math.max(0, 1 - e.mt / (13 * e.asp)); if (v > 0) { e.x = vioClamp(e.x + e.f * v); burst(e.x + e.f * 20, G - 2, 2, "#8e7c6a"); } }
      if (i !== 1) return;
      const sp = 7.2 * (e.rg ? 1.15 : 1) * quick;
      e.x = vioClamp(e.x + e.f * sp);
      if (e.mt % 4 === 0) burst(e.x - e.f * 18, G - 3, 2, "#6b5a55");
      if (!e.goreHit && Math.abs(p.x - e.x) < 26 && Math.abs(p.y - e.y) < 52 && p.inv <= 0 && p.hp > 0) {
        e.goreHit = 1;
        hurt(vioDm(e, 1.25), e.f, { np: 1, kb: 2.4, inv: 40 });
        sh = Math.max(sh, 8);
        say("The Minotaur gores you!");
      }
      const passed = (p.x - e.x) * e.f < -70, wall = e.x <= 50 || e.x >= LW - 50;
      if (passed || wall || e.mt > 90) { if (wall) { sh = Math.max(sh, 6); SFX.land(); } vioNext(e); }
    } },
  // heaves it up behind him, brings it down with his whole weight, and drags it back
  smash: { anim: [[["windup", 0], ["swing", 0.82]], [["impact", 0]], [["impact", 0]], [["recover", 0]]], fr: [34, 8, 36, 18], hit: 1,
    ev: { 1: e => {
      SFX.hit(true, false); sh = Math.max(sh, 9); hitstop = Math.max(hitstop, 3);
      burst(e.x + e.f * MNT_MACE, G - 4, 18, MN2_C.sp); burst(e.x + e.f * MNT_MACE, G - 3, 12, "#6b5a55");
      const r = vioStrike(e, 74, 1.1);
      if (r === -1) { say("Parried! No spikes rise."); return; }
      e.sp1 = 1; mntSpike(e, 0);
    } },
    tick: (e, i) => { if (i === 2 && e.mt === 16 && e.sp1 && e.mv === "smash") { e.sp1 = 0; mntSpike(e, 1); } } },
  // crouches, leaps, raises the morningstar at the height of it and comes down behind it
  leap: { anim: [[["crouch", 0]], [["rise", 0], ["peak", 0.45], ["fall", 0.72]], [["slam", 0]], [["drawback", 0], ["upswing", 0.66]], [["follow", 0]], [["follow", 0]]], fr: [24, 0, 10, 14, 10, 26], hit: 1, lock: 1,
    ev: {
      1: e => { e.f = Math.sign(p.x - e.x) || e.f; e.jx0 = e.x; e.jx1 = vioClamp(p.x); e.jt = 0; e.direct = 0; SFX.jump(); burst(e.x, G - 4, 10, "#6b5a55"); },
      2: e => mntLand(e),
      3: e => { if (!e.launched) { e.whiff = e.direct ? 0 : 1; e.mi = 5; e.mt = 0; } },
      4: e => mntFollow(e)
    },
    tick: (e, i) => {
      if ((i === 2 || i === 3) && e.launched) { // Dante hangs in the air until the follow-up swing
        e.lift = (e.lift || 0) + 1;
        p.y = G - 60 * Math.sin(Math.min(1, e.lift / 14) * Math.PI / 2); p.vy = 0; p.hs = Math.max(p.hs, 6); p.roll = 0; p.inv = 0;
      }
      if (i !== 1) return;
      const T = mntAir(e); e.jt++;
      const u = Math.min(1, e.jt / T);
      e.x = e.jx0 + (e.jx1 - e.jx0) * u;
      e.alt = Math.sin(u * Math.PI) * 120;
      e.y = G - e.alt;
      if (u >= 1) { e.alt = 0; e.y = G; vioNext(e); }
    } }
};
const mntAir = e => e.agg ? 41 : 44;

// the drawing for this moment of a move
function mntPose(e) {
  const M = e.M[e.mv], i = e.mi; if (!M || !M.anim || !M.anim[i]) return;
  let parts = M.anim[i];
  if (e.mv === "leap" && i === 5 && (e.whiff || e.direct)) parts = [["recover", 0]];   // straight from the landing: nothing was swung
  const dur = M.fr[i] === 0 ? mntAir(e) : Math.max(2, Math.round(M.fr[i] * e.asp));
  const u = Math.min(1, (M.fr[i] === 0 && e.mv === "leap" ? e.jt || 0 : e.mt) / Math.max(1, dur - 1));
  let n = 0; while (parts[n + 1] && u >= parts[n + 1][1]) n++;
  const [set, from, loop] = parts[n], to = parts[n + 1] ? parts[n + 1][1] : 1, len = MNT_P[set].length;
  e.am = set; e.af = loop ? (e.mt / loop | 0) % len : Math.max(0, Math.min(len - 1, ((u - from) / Math.max(0.01, to - from) * len) | 0));
  if (e.mv === "leap" && i === 4) e.af = Math.min(e.af, 3);
}

function mntSpike(e, k) {
  // ground spikes under Dante, slightly delayed. Dodge only.
  const x = Math.max(20, Math.min(LW - 20, p.x));
  pj.push({ x, y: G - 26, vx: 0, vy: 0, dm: vioDm(e, 0.7), l: 16, rw: 10, dl: 26, col: 1, np: 1, pk: "mspike", hm: 1 });
  burst(x, G - 2, 4, "#5a3a30");
  if (k) SFX.telegraph();
}

function mntLand(e) {
  SFX.land(); SFX.roar(); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 4);
  burst(e.x, G - 4, 26, "#6b5a55");
  e.launched = 0; e.direct = 0;
  const bx = e.x + e.f * MNT_MACE;
  burst(bx, G - 4, 16, MN2_C.sp);
  if (Math.abs(p.x - bx) <= MNT_DIRECT && p.y >= G - 30 && p.inv <= 0 && p.hp > 0) {   // the morningstar itself: all its weight, and nothing after
    e.direct = 1; p.parry = 0;
    hurt(vioDm(e, 1.7), Math.sign(p.x - e.x) || e.f, { np: 1, kb: 3, inv: 50 }); p.vy = -2;
    burst(p.x, p.y - 22, 16, "#c22"); hitstop = Math.max(hitstop, 8);
    say("The morningstar crushes you!");
    return;
  }
  const near = Math.abs(p.x - e.x) < 92, grounded = p.y >= G - 3;
  if (near && grounded && p.inv <= 0 && p.hp > 0) {
    hurt(vioDm(e, 0.35), Math.sign(p.x - e.x) || e.f, { np: 1, kb: 0, inv: 0 });
    p.inv = 0; p.vx = 0; p.hs = 30; p.atk = 0; p.roll = 0;
    e.launched = 1; e.lift = 0;
    say("The impact throws you into the air!");
  }
}

function mntFollow(e) {
  SFX.swing("greatsword"); sh = Math.max(sh, 8);
  if (!e.launched) return;
  const dx = p.x - e.x;
  if (Math.abs(dx) < 96 && p.hp > 0) {
    p.inv = 0; p.parry = 0;
    hurt(vioDm(e, 1.7), Math.sign(dx) || e.f, { np: 1, kb: 3, inv: 50 }); p.vy = -2;
    burst(p.x, p.y - 22, 16, "#c22"); hitstop = Math.max(hitstop, 8);
    say("The morningstar smashes you away!");
  }
  e.launched = 0;
}

function mntInit(e) {
  Object.assign(e, { mnt: 1, nes: 0, M: MNT_M, w: 40, h: 88, mv: 0, cmb: [], cn: 0, rec: 70, rec0: 64, am: "idle", af: 0, alt: 0, asp: 1, lc: "" });
  e.bossName = "The Minotaur";
}

// ===== Nessus =====
const NES_SLAM_CD = 180, NES_NEAR = 66;   // 3 s between stamps · how close is too close
// He runs the trial: away from Dante to a good spot to shoot from, and on to another after a moment. Cornered against a
// wall he gallops past Dante to the open side. He shoots as he goes, the man twisted round to aim.
const NES_RUN = 4.6, NES_EDGE = 60;
function nesGoal(e) {
  const lo = NES_EDGE, hi = LW - NES_EDGE, room = s => s > 0 ? hi - p.x : p.x - lo;
  let side = Math.sign(e.x - p.x) || 1;
  if (room(side) < 180 || (room(-side) > 260 && R() < 0.25)) side = room(-side) > room(side) || room(side) >= 180 ? -side : side;
  return Math.max(lo, Math.min(hi, p.x + side * Math.min(room(side), 260 + R() * 140)));
}
function nesRun(e) {
  const ad = Math.abs(p.x - e.x);
  e.f = Math.sign(p.x - e.x) || e.f;
  if (e.roam > 0) e.roam--;
  const spoilt = e.goal != null && Math.abs(e.goal - p.x) < 120;   // Dante has gone to where he was heading
  if (spoilt || (e.goal == null && (ad < 210 || ad > 420 || e.roam <= 0))) e.goal = nesGoal(e);
  e.cross = 0;
  if (e.goal != null) {
    const d = e.goal - e.x, v = NES_RUN * (e.rg ? 1.1 : 1) * (e.chill > 0 ? 0.6 : 1);
    e.cross = Math.sign(e.goal - p.x) !== Math.sign(e.x - p.x) ? 1 : 0;
    if (Math.abs(d) <= v) { e.x = e.goal; e.goal = null; e.roam = 40 + (R() * 50 | 0); e.cross = 0; }
    else { e.x += Math.sign(d) * v; e.bf = Math.sign(d); if (tm % 5 === 0) burst(e.x - e.bf * 26, G - 2, 2, "#6b5a55"); }
  }
  if (e.goal == null) e.bf = e.f;
}
const nesClose = e => e.slamCd <= 0 && !e.cross && Math.abs(p.x - e.x) < NES_NEAR && Math.abs(p.y - e.y) < 56;
// Dante too near in the middle of a volley or the rain: the shot on the string is loosed, the rest are not, and he stamps.
function nesCrowded(e) {
  const M = e.M[e.mv]; if (!M.shots) return 0;
  if (!e.quit && nesClose(e)) e.quit = 1;
  if (!e.quit) return 0;
  const fired = M.shots.filter(i => i <= e.mi).length;
  const drawing = M.shots.includes(e.mi + 1), loosed = M.shots.includes(e.mi) && e.mt >= 4;
  if (drawing || (M.shots.includes(e.mi) && !loosed)) return 0;   // let this one fly first
  if (e.mv === "rain" && fired > 0 && fired < 5) nesRain(e, fired * 4);   // the arrows already in the sky still come down
  e.quit = 0; e.cmb = []; e.goal = null; e.bf = 0;
  vioBegin(e, "slam"); return 1;
}
const NES_M = {
  volley: { sq: [["draw", 0], ["draw", 1], ["idle", 0], ["draw", 1], ["idle", 0], ["draw", 1], ["idle", 0]], fr: [24, 8, 14, 8, 14, 8, 20], hit: 1, shots: [1, 3, 5], tick: e => nesRun(e),
    ev: { 1: e => nesShoot(e), 3: e => nesShoot(e), 5: e => nesShoot(e) } },
  rain: { sq: [["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["idle", 0]], fr: [20, 6, 10, 6, 10, 6, 10, 6, 10, 6, 40], hit: 1, shots: [1, 3, 5, 7, 9], tick: e => nesRun(e),
    ev: { 1: e => nesSky(e), 3: e => nesSky(e), 5: e => nesSky(e), 7: e => nesSky(e), 9: e => { nesSky(e); nesRain(e, 20); } } },
  kick: { sq: [["gallop", 0, 4], ["gallop", 0, 4], ["kick", 0], ["kick", 1], ["idle", 0]], fr: [20, 0, 10, 8, 26], hit: 2, lock: 1,
    ev: { 1: e => { e.kx = vioClamp(p.x + e.f * 72); SFX.roar(); }, 3: e => nesKick(e) },
    tick: (e, i) => {
      if (i !== 1) return;
      const d = e.kx - e.x; e.x = vioClamp(e.x + Math.sign(d) * Math.min(Math.abs(d), 8.5));
      if (e.mt % 4 === 0) burst(e.x - e.f * 20, G - 3, 2, "#6b5a55");
      if (Math.abs(d) < 2 || e.mt > 40) vioNext(e); // now behind Dante, facing away: the hind legs are toward him
    } },
  // he rears, holds his hooves over Dante a moment, and stamps: nothing happens until they strike
  slam: { sq: [["rear", 0], ["rear", 1], ["slam", 0], ["slam", 1], ["idle", 0]], fr: [22, 11, 5, 24, 14], hit: 3, lock: 2, ev: { 0: e => { e.slamCd = NES_SLAM_CD; SFX.roar(); }, 3: e => nesSlam(e) } }
};

function nesSpeed() { return NES_ARROW_V[diff] || 4.2; }

function nesShoot(e) {
  SFX.cast("arrow");
  const sx = e.x + e.f * 30, v = nesSpeed() * (e.rg ? 1.12 : 1);
  for (const dy of [-0.35, 0, 0.35]) pj.push({ x: sx, y: e.y - 52, vx: e.f * v, vy: dy + ((p.y - 24) - (e.y - 52)) / 70, dm: vioDm(e, 0.5), l: 220, rw: 7, pk: "narrow", ne: e });
}

function nesSky(e) {
  SFX.cast("arrow");
  for (let i = 0; i < 4; i++) pj.push({ x: e.x + e.f * (18 + i * 3), y: e.y - 60, vx: e.f * (0.4 + i * 0.25), vy: -9, dm: 0, l: 40, rw: 0, pk: "narrow", sky: 1, harmless: 1 });
}

function nesRain(e, count = 20) {
  // arrows fall around Dante, staggered (20 for the full five shots): dodge (roll) or guard. A parry does nothing.
  for (let i = 0; i < count; i++) {
    const x = Math.max(20, Math.min(LW - 20, p.x + (R() - 0.5) * 280));
    pj.push({ x, y: -20 - R() * 30, vx: (R() - 0.5) * 0.4, vy: 6.4, dm: vioDm(e, 0.38), l: 120, rw: 6, dl: 40 + i * 4, np: 1, rn: 1, pk: "narrow", rainA: 1 });
  }
  say("Arrows darken the sky!");
}

function nesKick(e) {
  SFX.hit(true, false); sh = Math.max(sh, 6);
  burst(e.x - e.f * 34, e.y - 18, 10, "#8e7c6a");
  vioStrike(e, 80, 1.15, { back: 1, kb: 2 });
}

function nesSlam(e) {
  SFX.land(); SFX.hit(true, false); sh = Math.max(sh, 12); hitstop = Math.max(hitstop, 4);
  burst(e.x + e.f * 34, G - 4, 20, "#8e7c6a");
  e.ring = 22;
  const r = vioStrike(e, 82, 0.9);
  if (r === 1 && p.hp > 0) vioStun(70, "His hooves stun you!");
}

function nesInit(e) {
  Object.assign(e, { nes: 1, mnt: 0, M: NES_M, w: 46, h: 80, mv: 0, cmb: [], cn: 0, rec: 60, rec0: 58, am: "idle", af: 0, alt: 0, asp: 1, lc: "", cutT: 0, slamCd: 0, back: 0, pace: 0, quit: 0, anim: null, goal: null, roam: 0, cross: 0, bf: 0 });
  e.bossName = "Nessus";
}

// ===== step =====
function stepVio(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  if (e.mnt && !e.agg && e.hp < e.mh * 0.5) { e.agg = 1; say("The Minotaur bellows — he quickens!"); SFX.roar(); }
  e.asp = e.mnt ? (e.agg ? 0.72 / 1.08 : 1) : (e.rg ? 0.85 : 1);   // below half health the Minotaur grows faster, and then about 8% faster again
  if (e.ring > 0) e.ring--;
  if (e.nes && e.slamCd > 0) e.slamCd--;
  if (e.mv) {
    const was = e.mv;
    if (e.nes && nesCrowded(e)) { vioMove(e, dx, ch); return; }
    vioMove(e, dx, ch);
    if (e.nes && (was === "slam" || was === "kick") && !e.mv) { e.goal = nesGoal(e); e.bf = 0; }   // and away he goes
    return;
  }
  e.wu = 0; e.f = Math.sign(dx) || 1;
  e.alt = 0; e.y = G;
  if (e.nes) {
    e.quit = 0;
    if (nesClose(e)) { e.cmb = []; e.goal = null; e.bf = 0; vioBegin(e, "slam"); vioMove(e, dx, ch); return; }
  }
  if (e.nes && e.rec > 0) { e.rec--; nesRun(e); return; }   // between shots he keeps moving
  if (e.rec > 0) {
    e.rec--;
    if (ad > 140) { e.x = vioClamp(e.x + e.f * e.sp * 0.8 * ch); e.am = "walk"; e.af = e.mnt ? (e.bt / 5 | 0) % 8 : (e.bt / 8 | 0) % 4; }
    else if (e.nes && ad < 70) { e.x = vioClamp(e.x - e.f * e.sp * 0.7 * ch); e.am = "walk"; e.af = (e.bt / 8 | 0) % 4; } // an archer keeps his distance
    else { e.am = "idle"; e.af = e.mnt ? (e.bt / 9 | 0) % 4 : (e.bt / 14 | 0) % 2; }
    return;
  }
  if (!e.cmb.length) {
    e.cmb = e.mnt
      ? vioPick(e, ad > 150 ? [["gore", 5], ["leap", 3], ["smash", 1]] : [["smash", 4], ["leap", 3], ["gore", 2]])
      : vioPick(e, ad > 140 ? [["volley", 5], ["rain", 3], ["kick", 2]] : [["kick", 2], ["volley", 5], ["rain", 3]]);   // the stamp is only for one who comes too close
  }
  const nm = e.cmb[0];
  // close in before a melee move
  const gap = nm === "smash" ? 70 : nm === "slam" ? 78 : 0;
  if (gap && ad > gap && ++e.apT < 150) { e.x = vioClamp(e.x + e.f * e.sp * 1.1 * ch); e.am = "walk"; e.af = e.mnt ? (e.bt / 4 | 0) % 8 : (e.bt / 7 | 0) % 4; return; }
  e.apT = 0; e.cmb.shift();
  vioBegin(e, nm);
  vioMove(e, dx, ch);
}

// called every frame of a stagger (cancelBossMove)
function vioCancel(e) {
  if (e.mv) { e.mv = 0; e.cmb = []; e.wu = 0; e.rec = 30; e.sp1 = 0; e.launched = 0; }
  if (e.alt > 0) { e.alt = Math.max(0, e.alt - 6); e.y = G - e.alt; }
}

// ===== Argenti's entrance: he drops from above and cuts Nessus in two =====
// Called by stepE while Nessus is at or below half health in Circle VII. Returns 1 while the scene is running.
function nesCut(e) {
  if (!e.cutT) {
    e.mv = 0; e.cmb = []; e.wu = 0; e.ghost = 1; e.am = "hurt";
    pj = pj.filter(o => !o.ne && !o.rainA && o.pk !== "narrow");
    p.atk = 0;
    say("A shadow falls from above...");
  }
  e.cutT++;
  p.inv = Math.max(p.inv, 20);
  if (e.cutT === NES_BLOW) {   // the blade goes through: from this frame there is no whole Nessus any more, only his two halves
    const z = nesStand(e);
    vioDead.push({ k: "nesCut", x: e.x, f: z.bf, t: 0, q: z.q, bob: z.bob, feet: z.feet, dx: 0, dy: 0, vx: 0, vy: 0, a: 0, rest: 0, parts: [] });
    SFX.hit(true, true); SFX.roar(); sh = 14; hitstop = 10;
    burst(e.x + e.f * 12, e.y - 60, 40, "#c22");
  }
  if (e.cutT >= NES_CUT) {
    e.nes = 0; e.ghost = 0;
    return 0;
  }
  return 1;
}

// ===== Death =====
function vioDeath(e) {
  pj = pj.filter(o => !o.ne && o.pk !== "mspike");
  if (e.mnt) { vioDead.push({ k: "mnt", x: e.x, f: e.f, t: 0, parts: [] }); SFX.roar(); }
  else if (e.nes) { vioDead.push({ k: "nes", x: e.x, f: nesFacing(e), t: 0, parts: [] }); SFX.roar(); }
  hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 8);
}

const NES_SLIDE = 12, NES_KNEEL = 14, NES_FALL = [18, 30, 46, 58], NES_GRIP = [41, 21];   // the slide · how long a leg takes to give · when each gives: near front, far front, near hind, far hind · the middle of the torso
function drawNesCut(z) {   // two halves from the first frame to the last, in the place, the size and the stance he was struck in
  const give = i => { const u = Math.max(0, Math.min(1, (z.t - NES_FALL[[3, 1, 2, 0][i]]) / NES_KNEEL)); return u * u * (1.6 - 0.6 * u); }, d = [0, 1, 2, 3].map(give);
  const front = (d[1] + d[3]) / 2, hind = (d[0] + d[2]) / 2, up = 1 - Math.max(front, hind), gy = G - lift(z.x), q = z.q;
  const Q = nesHold(q), H = nesQ({ lean: Q.lean, ph: z.t < 80 ? Q.ph : 0, kick: Q.kick });
  const down = hind * 12 - z.bob * up, pitch = q.pitch * up + Math.atan2((front - hind) * 12, 22);
  X.save(); X.beginPath(); X.rect(z.x - 160, gy - 200, 320, 201); X.clip();   // nothing of him sinks through the floor
  X.save(); X.translate(z.x | 0, gy); X.scale(z.f * VI_K, VI_K); X.translate(-32, -62); X.lineCap = "round";
  const leg = i => {
    const h = nesTurn(NES_HIP[i][0], NES_HIP[i][1], pitch), f = z.feet[i].foot;
    nesLeg(X, [h[0], h[1] + down + 2 * d[i]], [f[0] + (i % 2 ? 9 : -5) * d[i], f[1]], i % 2 === 0, i < 2 ? NS_C.bdd : NS_C.bd, i < 2 ? NS_C.bd : NS_C.bdl);
  };
  X.save(); X.translate(0, down); nesTail(X, Object.assign({}, q, { ph: z.t < 80 ? tm / 9 : 0, dead: hind }), 0); X.restore();
  leg(0); leg(1);
  X.save(); X.translate(0, down); X.translate(NES_PIVOT[0], NES_PIVOT[1]); X.rotate(pitch); X.translate(-NES_PIVOT[0], -NES_PIVOT[1]); blit(X, nesSpr("NSH" + [H.lean, H.ph.toFixed(2), H.kick], c => nesBody(c, H, false, 1)), 0, 0); X.restore();
  leg(2); leg(3); X.restore();
  const [px, py] = NES_GRIP;   // the man, and the bow with him
  X.save(); X.translate((z.x | 0) + z.f * ((px - 32) * VI_K + z.dx), gy + (py - 62 - z.bob) * VI_K + z.dy); X.scale(z.f * VI_K, VI_K); X.rotate(z.a); X.translate(-px, -py); X.lineCap = "round";
  blit(X, nesSpr("NST" + [H.lean, H.ph.toFixed(2), H.kick], c => nesBody(c, H, false, 2)), 0, 0); nesArms(X, q); X.restore();
  X.restore();
}

function stepVioDead() {
  vioDead = vioDead.filter(z => {
    z.t++;
    if (z.k === "nesCut") {
      // the torso slides off along the cut, tumbles backwards over it and lands before the horse, face up, the bow still in its hands
      if (z.t <= NES_SLIDE) { const u = z.t / NES_SLIDE, k = u * u * 9 * VI_K; z.dx = Math.cos(NES_SLICE[2]) * k; z.dy = Math.sin(NES_SLICE[2]) * k; z.a = -0.22 * u * u; z.vx = 2.2; z.vy = 0.9; }
      else if (z.rest < 2) {
        z.vy += 0.32; z.dx += z.vx; z.dy += z.vy; z.a = Math.max(z.rest ? -1.72 : -1.6, z.a - 0.1);
        const floor = (62 - NES_GRIP[1] - 11) * VI_K;
        if (z.dy >= floor) { z.dy = floor; z.rest++; z.vy = -2; z.vx *= 0.45; SFX.land(); sh = Math.max(sh, 4); burst(z.x + z.f * (z.dx + 14), G - 3, z.rest > 1 ? 4 : 10, "#7a1010"); }
      } else z.a += (-1.57 - z.a) * 0.3;
      z.tx = z.x + z.f * ((NES_GRIP[0] - 32) * VI_K + z.dx); z.ty = G + (NES_GRIP[1] + 11 - 62) * VI_K + z.dy;   // where the torso is, and the ground side of it
      if (NES_FALL.some(n => z.t === n + NES_KNEEL)) { SFX.land(); sh = Math.max(sh, 4); burst(z.x + z.f * (z.t < NES_FALL[2] + NES_KNEEL ? 20 : -20), G - 3, 6, "#5a4a44"); }
      if (z.t < 60 && z.t % 3 === 0) z.parts.push({ x: z.x + z.f * 12, y: G - 48, vx: (R() - 0.5) * 1.2, vy: -1 - R(), l: 30, c: "#a01010" });
    }
    if (z.t === 30 && z.k !== "nesCut") { SFX.land(); sh = Math.max(sh, 8); burst(z.x + z.f * 30, G - 3, 18, "#5a4a44"); }
    for (const q of z.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.15; q.l--; }
    z.parts = z.parts.filter(q => q.l > 0 && q.y < G);
    return z.t < 600;
  });
}

function drawVioDead() {
  for (const z of vioDead) {
    const fade = Math.max(0, 1 - (z.t - 480) / 120);
    X.save(); X.globalAlpha = fade;
    if (z.k === "mnt") {
      // kneels, then topples forward onto his face
      const u = Math.max(0, Math.min(1, (z.t - 14) / 18));
      if (z.t < 14) ds(mkMnt("kneel", Math.min(3, z.t / 4 | 0)), z.x, G, z.f, VI_K);
      else { X.translate(z.x | 0, G); X.rotate(z.f * u * 1.45); X.scale(z.f * VI_K, VI_K); blit(X, mkMnt("kneel", 3), -32, -62); }
    } else if (z.k === "nes") {
      ds(z.t < 8 ? mkNes("hurt", 0) : mkNes("dead", Math.min(5, (z.t - 8) / 5 | 0)), z.x, G, z.f, VI_K);   // he folds down
    } else {
      drawNesCut(z);
      if (z.rest) { X.fillStyle = "#5a0d0d"; X.beginPath(); X.ellipse(z.x + z.f * 20, G - 1, 10 + Math.min(14, z.t / 10), 2, 0, 0, 7); X.fill(); }
    }
    for (const q of z.parts) { X.fillStyle = q.c; X.fillRect(q.x | 0, q.y | 0, 2, 2); }
    X.restore();
  }
}

// ===== Drawing (from render.js dE) =====
function vioDraw(e) {
  if (Math.abs(e.x - cam - W / 2) > W / 2 + 120) return;
  const s = !e.mnt ? null : e.stagger > 0 || (e.hurtT > 0 && !e.mv && !e.cutT) ? mkMnt("hurt", 0) : mkMnt(e.am || "idle", e.af | 0);
  // shadow, and the dust of a charge
  X.save(); X.globalAlpha = 0.35; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, e.w * 0.6 - Math.min(12, (e.alt || 0) / 10), 3, 0, 0, 7); X.fill(); X.restore();
  if (e.mnt && e.agg && s && s.cv) {   // roused: a red rim round him and a heat off his hide
    const red = sTint(s, "mnred", "#ff2410f0"), a = 0.5 + 0.2 * Math.sin(tm / 6);
    X.save(); X.globalAlpha = a; X.translate(e.x | 0, e.y | 0); X.scale(e.f * VI_K, VI_K);
    for (const [dx, dy] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1]]) X.drawImage(red, s.bx - 32 + dx, s.by - 62 + dy, s.w, s.h);
    X.restore(); glow(e.x, e.y - e.h * 0.55, e.w * 1.5, "#ff2a10", 0.28);
    if (tm % 7 === 0) fx.push({ x: e.x + (R() - 0.5) * e.w, y: e.y - R() * e.h * 0.8, vx: 0, vy: -0.6, l: 26, c: "#ff4a2a" });
  }
  if (e.agg && !e.mnt || e.rg) { X.save(); X.globalAlpha = 0.18 + 0.08 * Math.sin(tm / 5); X.fillStyle = e.mnt ? "#ff5a3a" : "#c22"; X.beginPath(); X.arc(e.x, e.y - e.h * 0.5, e.w * 0.9, 0, 7); X.fill(); X.restore(); }
  if (e.mv === "gore" && e.mi === 1) { X.save(); X.globalAlpha = 0.3; ds(s, e.x - e.f * 14, e.y, e.f, VI_K); X.globalAlpha = 0.15; ds(s, e.x - e.f * 28, e.y, e.f, VI_K); X.restore(); }
  if (e.mnt) ds(s, e.x, e.y, e.f, VI_K, e.fl > 0 && !SET.flashRed); else if (!(e.cutT >= NES_BLOW)) drawNesLive(e, e.fl > 0 && !SET.flashRed);
  if (e.ring > 0) { X.save(); X.globalAlpha = e.ring / 22; X.strokeStyle = "#cdbba4"; X.lineWidth = 2; X.beginPath(); X.ellipse(e.x + e.f * 34, G - 2, 90 * (1 - e.ring / 26), 8, 0, 0, 7); X.stroke(); X.restore(); }
  if (e.wu > 0) {
    X.fillStyle = (tm & 2) ? "#ffd86a" : "#ff4040";
    X.fillRect(e.x - 1, e.y - e.h - 15, 2, 5); X.fillRect(e.x - 1, e.y - e.h - 8, 2, 2);
    if (e.mv === "gore") { X.fillStyle = "#ff4040"; X.font = FONT(7); X.textAlign = "center"; X.fillText("DODGE!", e.x, e.y - e.h - 18); }
  }
  // Argenti falling onto Nessus
  if (e.cutT > 0) {
    const t = e.cutT, u = Math.min(1, t / 36), ay = -40 + (e.y - 70 + 40) * u * u;
    ds(argStill(3, "enter", t), e.x - e.f * 4, t < 36 ? ay : e.y - 70 * (1 - Math.min(1, (t - 36) / 10) ** 2), -e.f, 1);   // down through him to the ground
    if (t >= 36 && t < 46) { X.save(); X.globalAlpha = 1 - (t - 36) / 10; X.strokeStyle = "#ff5265"; X.lineWidth = 3; X.beginPath(); X.arc(e.x + e.f * 10, e.y - 58, 26, -0.6, 1.2); X.stroke(); X.restore(); }
  }
}

function drawVioProj(o) {
  if (o.pk === "mspike") {
    if (o.dl > 0) { // warning crack in the floor
      X.fillStyle = (tm & 4) ? "#ff6040" : "#7a2a20"; X.fillRect(o.x - 8, G - 2, 16, 2);
      for (let i = -1; i <= 1; i++) X.fillRect(o.x + i * 5, G - 4, 1, 2);
      return;
    }
    const h = Math.min(1, (16 - o.l) / 4) * 34;
    for (let i = -2; i <= 2; i++) { X.fillStyle = i % 2 ? "#8a6a5a" : "#cbb8a4"; X.beginPath(); X.moveTo(o.x + i * 5 - 3, G); X.lineTo(o.x + i * 5, G - h * (1 - Math.abs(i) * 0.2)); X.lineTo(o.x + i * 5 + 3, G); X.fill(); }
    return;
  }
  if (o.dl > 0) { if (o.rainA && o.dl < 30) { X.fillStyle = "#ff505060"; X.fillRect(o.x - 4, G - 1, 8, 1); } return; }
  const a = Math.atan2(o.vy, o.vx);
  X.save(); X.translate(o.x, o.y); X.rotate(a);
  X.strokeStyle = "#d8c9a3"; X.lineWidth = 1.5; X.beginPath(); X.moveTo(-9, 0); X.lineTo(7, 0); X.stroke();
  X.fillStyle = "#ff5050"; X.fillRect(5, -1.5, 3, 3);
  X.fillStyle = "#8e7c6a"; X.fillRect(-10, -2, 3, 1); X.fillRect(-10, 1, 3, 1);
  X.restore();
}
