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
let vioDead = [];

// ===== Minotaur sprite =====
// q: lean, cr crouch, ma morningstar angle (radians, 0 = forward, + = down), hd head lowered (charge), lg stride,
//    air tucked legs, kn kneel, arm2 free arm reach.
const MN2_C = { sk: "#6b5550", skd: "#46363a", skl: "#8a7268", cl: "#5a4a44", cld: "#3b302c", hn: "#b9a690", hnd: "#7d6c5c",
  sh: "#4a2e22", mh: "#6e4f45", sp: "#cbb8a4", ey: "#e8d8c0", eyr: "#ff5a3a" };
const MNT_P = {
  idle: [{ ma: 1.15, wg: 0 }, { ma: 1.2, cr: 0.4, wg: 1 }],
  walk: [{ ma: 1.1, lg: -1 }, { ma: 1.15, lg: 0 }, { ma: 1.1, lg: 1 }, { ma: 1.15, lg: 0 }],
  low: [{ ma: 1.9, hd: 1, lean: 6, cr: 1.5, lg: -0.5 }],
  run: [{ ma: 2.0, hd: 1, lean: 8, cr: 1, lg: -1.2 }, { ma: 2.0, hd: 1, lean: 8, cr: 1, lg: 1.2 }],
  raise: [{ ma: -2.2, lean: -3, cr: 0.4, arm2: 1 }],
  smash: [{ ma: 0.62, lean: 7, cr: 2.5, arm2: 1 }],
  crouch: [{ ma: 1.6, cr: 4, lean: 3 }],
  air: [{ ma: -1.6, air: 1, lean: 1, arm2: 1 }],
  swing: [{ ma: -0.9, lean: -2, arm2: 1 }, { ma: 0.15, lean: 6, cr: 1, arm2: 1 }],
  hurt: [{ ma: 1.4, lean: -4, cr: 0.8 }],
  kneel: [{ ma: 1.3, kn: 1, lean: 4 }],
  roar: [{ ma: 1.2, lean: -5, hd: -1, arm2: 1 }]
};

function mntMace(c, hx, hy, a, k = 1) {
  const L = 22, ex = hx + Math.cos(a) * L, ey = hy + Math.sin(a) * L;
  ln(c, hx - Math.cos(a) * 3, hy - Math.sin(a) * 3, ex, ey, 2.2, MN2_C.sh);
  for (const t of [0.35, 0.6]) rc(c, MN2_C.sp, hx + Math.cos(a) * L * t - 0.8, hy + Math.sin(a) * L * t - 0.8, 1.6, 1.6);
  for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4 + a; ln(c, ex, ey, ex + Math.cos(b) * 8 * k, ey + Math.sin(b) * 8 * k, 1.2, MN2_C.sp); }
  c.fillStyle = MN2_C.mh; c.beginPath(); c.arc(ex, ey, 5 * k, 0, 7); c.fill();
  rc(c, MN2_C.ey, ex - 2.4, ey - 1.6, 1.4, 1.4); rc(c, MN2_C.ey, ex + 0.8, ey - 1.6, 1.4, 1.4); rc(c, "#2a1a16", ex - 1, ey + 1, 2, 1.2); // a skull in the head
}

function mkMnt(pose, fr) {
  const tab = MNT_P[pose] || MNT_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return spr("MT" + pose + fi, c => {
    const C = MN2_C, cx = 30, cr = q.cr || 0, kn = q.kn || 0, lean = q.lean || 0;
    const hipY = 38 + cr + kn * 9, shY = hipY - 17 + Math.max(0, lean) * 0.4, bx = cx + lean * 0.6;
    // tail
    ln(c, bx - 4, hipY, bx - 10, hipY + 8, 1.2, C.skd); ln(c, bx - 10, hipY + 8, bx - 9, hipY + 16, 1, C.skd); rc(c, C.skd, bx - 11, hipY + 15, 3, 3);
    // legs: digitigrade, long, with hooves
    const s = q.lg || 0;
    const legs = q.air ? [[bx - 2, hipY + 9, bx + 3, hipY + 15], [bx + 3, hipY + 8, bx + 8, hipY + 13]]
      : kn ? [[bx + 6, hipY + 9, bx - 4, 61], [bx + 2, hipY + 10, bx - 8, 61]]
      : [[cx - 2 - s * 3, hipY + 12, cx - 4 - s * 6, 61], [cx + 2 + s * 3, hipY + 12, cx + 4 + s * 6, 61]];
    legs.forEach(([kx, ky, fx, fy], i) => {
      const col = i ? C.sk : C.skd;
      ln(c, bx + (i ? 2 : -2), hipY, kx, ky, 3.4, col); ln(c, kx, ky, fx, fy, 2.4, col);
      rc(c, "#2a1c18", fx - 2, fy - 1.5, 4, 2.5);
    });
    // torso: gaunt, ribs, loincloth
    pg(c, C.sk, bx - 6, shY, bx + 6, shY, bx + 4, shY + 8, bx + 3, hipY, bx - 3, hipY, bx - 4, shY + 8);
    pg(c, C.skd, bx - 6, shY, bx - 3, shY, bx - 2, hipY, bx - 3, hipY, bx - 4, shY + 8);
    for (let i = 0; i < 3; i++) ln(c, bx - 3, shY + 6 + i * 2.6, bx + 3, shY + 5 + i * 2.6, 0.6, C.skd);
    ln(c, bx - 5, shY + 1, bx + 4, hipY - 2, 1.4, C.cl); // shoulder strap
    pg(c, C.cl, bx - 5, hipY - 2, bx + 5, hipY - 2, bx + 6, hipY + 9, bx + 2, hipY + 6, bx, hipY + 12, bx - 2, hipY + 6, bx - 6, hipY + 10);
    pg(c, C.cld, bx - 5, hipY - 2, bx - 2, hipY - 2, bx - 2, hipY + 6, bx - 6, hipY + 10);
    // free (back) arm
    const a2 = q.arm2 ? [bx - 10, shY + 6, bx - 8, shY + 14] : [bx - 8, shY + 9, bx - 7, hipY + 4];
    ln(c, bx - 5, shY + 1, a2[0], a2[1], 2.2, C.skd); ln(c, a2[0], a2[1], a2[2], a2[3], 1.8, C.skd);
    for (let i = -1; i <= 1; i++) ln(c, a2[2], a2[3], a2[2] + i, a2[3] + 3, 0.6, C.skd); // claws
    // head: long face, lowered when charging
    const hd = q.hd || 0, hx = bx + 2 + hd * 5, hy = shY - 5 + hd * 4;
    ln(c, bx + 1, shY, hx - 1, hy + 3, 3, C.sk);
    pg(c, C.sk, hx - 3, hy - 4, hx + 3, hy - 4, hx + 3.5, hy + 4, hx + 1, hy + 7, hx - 2, hy + 4);
    c.fillStyle = "#2e2220"; c.beginPath(); c.ellipse(hx - 1, hy - 3, 4, 2.6, 0, Math.PI, Math.PI * 2); c.fill(); // hair
    rc(c, q.ma < 0 || hd > 0 ? C.eyr : C.ey, hx + 0.6, hy - 1, 1, 1); rc(c, q.ma < 0 || hd > 0 ? C.eyr : C.ey, hx + 2.2, hy - 1, 0.9, 1);
    // horns
    const ht = hd > 0 ? 0.9 : 0;
    for (const side of [-1, 1]) {
      const bxh = hx + side * 2.6, byh = hy - 3.5;
      const mx = bxh + side * 5 + ht * 4, my = byh - 2 + ht * 3, tx = bxh + side * 4 + ht * 9, ty = byh - 8 + ht * 6;
      ln(c, bxh, byh, mx, my, 2, side > 0 ? C.hn : C.hnd); ln(c, mx, my, tx, ty, 1.2, side > 0 ? C.hn : C.hnd);
    }
    // front arm and morningstar
    const a = q.ma ?? 1.1, sx = bx + 5, sy = shY + 1;
    const hx2 = sx + Math.cos(a) * 9 + 2, hy2 = sy + Math.sin(a) * 9 + 2;
    ln(c, sx, sy, (sx + hx2) / 2 + 1, (sy + hy2) / 2 + 1, 2.4, C.sk); ln(c, (sx + hx2) / 2 + 1, (sy + hy2) / 2 + 1, hx2, hy2, 2, C.sk);
    rc(c, "#2a1c18", hx2 - 1, hy2 - 3, 2, 1.5); // wrist band
    mntMace(c, hx2, hy2, a);
    return [32, 34];
  });
}

// ===== Nessus sprite (faces right: human torso at the front, horse body behind) =====
// q: lg leg phase, draw (bow drawn), up (aiming into the sky), rear (body lowered), kick (hind legs thrown back),
//    bow (0 low, 1 raised overhead, 2 slammed down), lean, hurt.
const NS_C = { bd: "#5a4440", bdd: "#3a2a28", bdl: "#7a5e56", rag: "#6e4a44", ragd: "#4a2e2c", bone: "#cdbba4", boned: "#8e7c6a",
  hair: "#2a1c1a", bow: "#7a4a3c", bowl: "#b07a5a", str: "#d8c9a3" };
const NES_P = {
  idle: [{ lg: 0 }, { lg: 0.3, lean: 0.5 }],
  walk: [{ lg: -1 }, { lg: -0.3 }, { lg: 1 }, { lg: 0.3 }],
  gallop: [{ lg: -1.5, lean: 3, rear: 1 }, { lg: 1.5, lean: 3, rear: 1 }],
  draw: [{ draw: 0.4 }, { draw: 1 }],
  up: [{ up: 1, draw: 0.5, lean: -2 }, { up: 1, draw: 1, lean: -3 }],
  kick: [{ rear: 2, lean: 4, kick: 0.4 }, { rear: 3, lean: 5, kick: 1 }],
  slam: [{ bow: 1, lean: -3 }, { bow: 2, lean: 5, rear: 1 }],
  hurt: [{ lean: -4, lg: 0.5 }],
  dead: [{ dead: 1 }]
};

function nesBow(c, x, y, a, draw) {
  // thorny recurve bow centred on (x, y), its length along angle a + 90 degrees
  const px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2), L = 15;
  const tx = x + px * L, ty = y + py * L, bx = x - px * L, by = y - py * L;
  const cx = x + Math.cos(a) * 5, cy = y + Math.sin(a) * 5;
  c.strokeStyle = NS_C.bow; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(cx, cy, bx, by); c.stroke();
  for (let i = -3; i <= 3; i++) { if (!i) continue; const t = i / 3.5, qx = x + px * L * t + Math.cos(a) * 3, qy = y + py * L * t + Math.sin(a) * 3; ln(c, qx, qy, qx + Math.cos(a + 0.9) * 2.5, qy + Math.sin(a + 0.9) * 2.5, 0.8, NS_C.bowl); }
  const sx = x - Math.cos(a) * 9 * draw, sy = y - Math.sin(a) * 9 * draw;
  ln(c, tx, ty, sx, sy, 0.6, NS_C.str); ln(c, bx, by, sx, sy, 0.6, NS_C.str);
  if (draw > 0.2) { ln(c, sx, sy, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 0.8, NS_C.bone); rc(c, "#ff5050", x + Math.cos(a) * 12 - 1, y + Math.sin(a) * 12 - 1, 2, 2); }
  return [sx, sy];
}

function nesTorso(c, bx, by, q) {
  // human torso from the withers (bx, by) up: ribs, ragged shawl, skull head with long hair
  const lean = q.lean || 0, shX = bx + 1 + lean * 0.5, shY = by - 15;
  pg(c, NS_C.bd, bx - 3, by, bx + 3, by, shX + 4, shY + 2, shX - 4, shY + 2);
  for (let i = 0; i < 4; i++) ln(c, shX - 3, shY + 5 + i * 2.2, shX + 3, shY + 4.5 + i * 2.2, 0.7, NS_C.bone);
  pg(c, NS_C.rag, shX - 5, shY, shX + 5, shY, shX + 4, shY + 8, shX + 2, shY + 12, shX, shY + 7, shX - 3, shY + 13, shX - 5, shY + 6);
  const hx = shX + 1 + lean * 0.3, hy = shY - 6;
  c.fillStyle = NS_C.hair; c.beginPath(); c.ellipse(hx - 1, hy, 4.5, 4.5, 0, 0, 7); c.fill();
  pg(c, NS_C.hair, hx - 5, hy, hx - 2, hy, hx - 3, hy + 14, hx - 6, hy + 11);
  c.fillStyle = NS_C.bone; c.beginPath(); c.ellipse(hx + 1, hy, 3, 3.6, 0, 0, 7); c.fill();
  rc(c, "#1a0e0c", hx + 0.6, hy - 1, 1.2, 1.4); rc(c, "#1a0e0c", hx + 2.4, hy - 1, 1, 1.4); rc(c, "#1a0e0c", hx + 1, hy + 2, 2.2, 0.8);
  rc(c, "#ff5a3a", hx + 0.9, hy - 0.6, 0.6, 0.6);
  return [shX, shY];
}

function mkNes(pose, fr) {
  const tab = NES_P[pose] || NES_P.idle, n = tab.length, fi = ((fr % n) + n) % n, q = tab[fi];
  return spr("NS" + pose + fi, c => {
    const C = NS_C, rear = q.rear || 0, dead = q.dead || 0;
    const by = 40 + rear * 1.5 + dead * 14, bxF = 38, bxB = 12;          // withers at bxF, rump at bxB
    // tail
    pg(c, C.ragd, bxB - 2, by - 3, bxB + 1, by - 1, bxB - 3, by + 16 - dead * 8, bxB - 7, by + 12 - dead * 6);
    // legs (hind pair, front pair), ragged and bony
    const lg = q.lg || 0, k = q.kick || 0;
    if (!dead) {
      const hind = k ? [[bxB - 4 - k * 8, by + 4, bxB - 10 - k * 6, by + 6 + (1 - k) * 12], [bxB - 2 - k * 6, by + 5, bxB - 7 - k * 5, by + 9 + (1 - k) * 12]]
        : [[bxB + 1 - lg * 2, by + 11, bxB - 1 - lg * 4, 61], [bxB + 4 + lg * 2, by + 11, bxB + 3 + lg * 4, 61]];
      const front = rear >= 2 ? [[bxF - 2, by + 10, bxF - 4, 61], [bxF + 1, by + 10, bxF + 1, 61]]
        : [[bxF - 3 + lg * 2, by + 11, bxF - 4 + lg * 4, 61], [bxF + lg * -2, by + 11, bxF + 1 - lg * 4, 61]];
      [...hind, ...front].forEach(([kx, ky, fx, fy], i) => {
        const col = i % 2 ? C.bdl : C.bdd;
        ln(c, i < 2 ? bxB + 1 : bxF - 2, by + 3, kx, ky, 2.6, col); ln(c, kx, ky, fx, fy, 1.6, col);
        ln(c, fx, fy, fx + 1.5, fy - 0.5, 1.4, C.boned);
      });
    } else {
      for (let i = 0; i < 4; i++) { const x = bxB + 4 + i * 7; ln(c, x, by + 2, x + 5, 61, 1.8, C.bdd); ln(c, x + 5, 61, x + 10, 61, 1.4, C.bdd); }
    }
    // horse body: long, starved, with ragged hide hanging down
    pg(c, C.bd, bxB - 3, by - 3, bxB + 6, by - 6, bxF - 4, by - 6, bxF + 3, by - 3, bxF + 3, by + 3, bxF - 6, by + 6, bxB + 6, by + 6, bxB - 3, by + 3);
    for (let i = 0; i < 6; i++) { const x = bxB + 2 + i * 4.6; pg(c, i % 2 ? C.rag : C.ragd, x, by + 2, x + 3, by + 2, x + 2, by + 9 + (i % 3) * 2, x - 0.5, by + 7); }
    for (let i = 0; i < 4; i++) ln(c, bxB + 10 + i * 4, by - 4, bxB + 11 + i * 4, by + 2, 0.6, C.bdd); // ribs
    if (dead) { // the stump where the torso was cut away
      c.fillStyle = "#7a1010"; c.beginPath(); c.ellipse(bxF, by - 4, 3, 2, 0, 0, 7); c.fill(); rc(c, "#c22", bxF - 1, by - 5, 2, 1);
      return [32, 34];
    }
    // human torso, bow and arms
    const [shX, shY] = nesTorso(c, bxF, by - 4, q);
    const draw = q.draw || 0, up = q.up || 0, bowP = q.bow || 0;
    let bowX, bowY, a;
    if (bowP === 1) { bowX = shX - 1; bowY = shY - 12; a = -Math.PI / 2; }
    else if (bowP === 2) { bowX = shX + 13; bowY = by + 12; a = 1.3; }
    else if (up) { bowX = shX + 6; bowY = shY - 10; a = -1.15; }
    else { bowX = shX + 12; bowY = shY + 4; a = 0; }
    ln(c, shX + 2, shY + 1, bowX, bowY, 1.6, C.bdl); // bow arm
    const [sx, sy] = nesBow(c, bowX, bowY, a, bowP ? 0 : Math.max(draw, 0.05));
    ln(c, shX - 2, shY + 1, bowP ? bowX - 1 : sx, bowP ? bowY + 1 : sy, 1.4, C.bdd); // string hand
    return [32, 34];
  });
}

// the cut-off human torso, lying on its side (death piece)
function mkNesTorso() {
  return spr("NStorso", c => {
    c.save(); c.translate(32, 60); c.rotate(-1.45); c.translate(-38, -36);
    nesTorso(c, 38, 36, { lean: 0 });
    c.restore();
    c.fillStyle = "#7a1010"; c.beginPath(); c.ellipse(29, 59, 2, 3, 0, 0, 7); c.fill();
    return [32, 34];
  });
}

// ===== shared AI helpers =====
const vioClamp = x => Math.max(50, Math.min(LW - 50, x));
const vioDm = (e, m) => e.dm * m;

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
  const M = e.M[e.mv], i = e.mi, sq = M.sq[i];
  if (!sq) { vioEnd(e); return; }
  const dur = M.fr[i] === 0 ? 1e9 : Math.max(2, Math.round(M.fr[i] * e.asp));
  if (i < (M.lock ?? M.hit ?? 0)) e.f = Math.sign(dx) || e.f;
  e.am = sq[0]; e.af = sq[2] ? (e.mt / sq[2] | 0) : sq[1];
  e.wu = i < (M.hit || 0) ? 2 : 0;
  const v = M.mv && M.mv[i];
  if (v) e.x = vioClamp(e.x + e.f * v * ch);
  if (M.tick) M.tick(e, i);
  if (!e.mv) return; // the tick may end the move
  if (++e.mt >= dur) {
    if (i + 1 >= M.fr.length) vioEnd(e);
    else { e.mi = i + 1; e.mt = 0; if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); }
  }
}
const vioNext = e => { e.mi++; e.mt = 0; const M = e.M[e.mv]; if (e.mi >= M.fr.length) vioEnd(e); else if (M.ev && M.ev[e.mi]) M.ev[e.mi](e); };

function vioPick(e, pool) {
  pool = pool.filter(x => !(x[0] === e.lc && e.lc2 === e.lc));
  let tot = 0; for (const x of pool) tot += x[1];
  let r = R() * tot, pick = pool[0][0];
  for (const x of pool) { r -= x[1]; if (r <= 0) { pick = x[0]; break; } }
  e.lc2 = e.lc; e.lc = pick;
  return [pick];
}

// ===== Minotaur =====
const MNT_M = {
  gore: { sq: [["low", 0], ["run", 0, 5], ["roar", 0]], fr: [40, 0, 22], hit: 1, lock: 1,
    ev: { 1: e => { e.gx = e.x; e.goreHit = 0; SFX.roar(); } },
    tick: (e, i) => {
      if (i !== 1) return;
      const sp = 7.2 * (e.rg ? 1.15 : 1);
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
  smash: { sq: [["raise", 0], ["smash", 0], ["smash", 0], ["idle", 1]], fr: [34, 8, 36, 18], hit: 1,
    ev: { 1: e => {
      SFX.hit(true, false); sh = Math.max(sh, 7);
      burst(e.x + e.f * 40, G - 4, 14, MN2_C.sp);
      const r = vioStrike(e, 74, 1.1);
      if (r === -1) { say("Parried! No spikes rise."); return; }
      e.sp1 = 1; mntSpike(e, 0);
    } },
    tick: (e, i) => { if (i === 2 && e.mt === 16 && e.sp1 && e.mv === "smash") { e.sp1 = 0; mntSpike(e, 1); } } },
  leap: { sq: [["crouch", 0], ["air", 0], ["smash", 0], ["swing", 0], ["swing", 1], ["idle", 1]], fr: [24, 0, 10, 14, 10, 26], hit: 1, lock: 1,
    ev: {
      1: e => { e.jx0 = e.x; e.jx1 = vioClamp(p.x); e.jt = 0; SFX.jump(); burst(e.x, G - 4, 10, "#6b5a55"); },
      2: e => mntLand(e),
      3: e => { if (!e.launched) { e.whiff = 1; e.mi = 5; e.mt = 0; e.am = "roar"; } },
      4: e => mntFollow(e)
    },
    tick: (e, i) => {
      if ((i === 2 || i === 3) && e.launched) { // Dante hangs in the air until the follow-up swing
        e.lift = (e.lift || 0) + 1;
        p.y = G - 60 * Math.sin(Math.min(1, e.lift / 14) * Math.PI / 2); p.vy = 0; p.hs = Math.max(p.hs, 6); p.roll = 0; p.inv = 0;
      }
      if (i !== 1) return;
      const T = 44; e.jt++;
      const u = Math.min(1, e.jt / T);
      e.x = e.jx0 + (e.jx1 - e.jx0) * u;
      e.alt = Math.sin(u * Math.PI) * 120;
      e.y = G - e.alt;
      if (u >= 1) { e.alt = 0; e.y = G; vioNext(e); }
    } }
};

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
  e.launched = 0;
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
const NES_M = {
  volley: { sq: [["draw", 0], ["draw", 1], ["idle", 0], ["draw", 1], ["idle", 0], ["draw", 1], ["idle", 0]], fr: [24, 8, 14, 8, 14, 8, 20], hit: 1,
    ev: { 1: e => nesShoot(e), 3: e => nesShoot(e), 5: e => nesShoot(e) } },
  rain: { sq: [["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["up", 0], ["up", 1], ["idle", 0]], fr: [20, 6, 10, 6, 10, 6, 10, 6, 10, 6, 40], hit: 1,
    ev: { 1: e => nesSky(e), 3: e => nesSky(e), 5: e => nesSky(e), 7: e => nesSky(e), 9: e => { nesSky(e); nesRain(e); } } },
  kick: { sq: [["gallop", 0, 4], ["gallop", 0, 4], ["kick", 0], ["kick", 1], ["idle", 0]], fr: [20, 0, 10, 8, 26], hit: 2, lock: 1,
    ev: { 1: e => { e.kx = vioClamp(p.x + e.f * 72); SFX.roar(); }, 3: e => nesKick(e) },
    tick: (e, i) => {
      if (i !== 1) return;
      const d = e.kx - e.x; e.x = vioClamp(e.x + Math.sign(d) * Math.min(Math.abs(d), 8.5));
      if (e.mt % 4 === 0) burst(e.x - e.f * 20, G - 3, 2, "#6b5a55");
      if (Math.abs(d) < 2 || e.mt > 40) vioNext(e); // now behind Dante, facing away: the hind legs are toward him
    } },
  slam: { sq: [["slam", 0], ["slam", 1], ["slam", 1], ["idle", 0]], fr: [32, 8, 22, 16], hit: 1, ev: { 1: e => nesSlam(e) } }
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

function nesRain(e) {
  // 20 arrows fall around Dante, staggered: dodge (roll) or guard. A parry does nothing.
  for (let i = 0; i < 20; i++) {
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
  if (r === 1 && p.hp > 0) vioStun(70, "The bow slam stuns you!");
}

function nesInit(e) {
  Object.assign(e, { nes: 1, mnt: 0, M: NES_M, w: 46, h: 78, mv: 0, cmb: [], cn: 0, rec: 60, rec0: 58, am: "idle", af: 0, alt: 0, asp: 1, lc: "", cutT: 0 });
  e.bossName = "Nessus";
}

// ===== step =====
function stepVio(e, dx, ad) {
  const ch = e.chill > 0 ? 0.6 : 1;
  e.asp = e.mnt ? (e.hp < e.mh * 0.5 ? 0.72 : 1) : (e.rg ? 0.85 : 1);   // the Minotaur grows faster below half health
  if (e.mnt && !e.agg && e.hp < e.mh * 0.5) { e.agg = 1; say("The Minotaur bellows — he quickens!"); SFX.roar(); }
  if (e.ring > 0) e.ring--;
  if (e.mv) { vioMove(e, dx, ch); return; }
  e.wu = 0; e.f = Math.sign(dx) || 1;
  e.alt = 0; e.y = G;
  if (e.rec > 0) {
    e.rec--;
    if (ad > 140) { e.x = vioClamp(e.x + e.f * e.sp * 0.8 * ch); e.am = "walk"; e.af = (e.bt / 8 | 0) % 4; }
    else if (e.nes && ad < 70) { e.x = vioClamp(e.x - e.f * e.sp * 0.7 * ch); e.am = "walk"; e.af = (e.bt / 8 | 0) % 4; } // an archer keeps his distance
    else { e.am = "idle"; e.af = (e.bt / 14 | 0) % 2; }
    return;
  }
  if (!e.cmb.length) {
    e.cmb = e.mnt
      ? vioPick(e, ad > 150 ? [["gore", 5], ["leap", 3], ["smash", 1]] : [["smash", 4], ["leap", 3], ["gore", 2]])
      : vioPick(e, ad > 140 ? [["volley", 5], ["rain", 3], ["kick", 2]] : [["slam", 4], ["kick", 3], ["volley", 2], ["rain", 1]]);
  }
  const nm = e.cmb[0];
  // close in before a melee move
  const gap = nm === "smash" ? 70 : nm === "slam" ? 78 : 0;
  if (gap && ad > gap && ++e.apT < 150) { e.x = vioClamp(e.x + e.f * e.sp * 1.1 * ch); e.am = "walk"; e.af = (e.bt / 7 | 0) % 4; return; }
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
  if (e.cutT === 38) {
    SFX.hit(true, true); SFX.roar(); sh = 14; hitstop = 10;
    burst(e.x + e.f * 12, e.y - 60, 40, "#c22");
  }
  if (e.cutT >= NES_CUT) {
    vioDead.push({ k: "nesCut", x: e.x, f: e.f, t: 0, tx: e.x + e.f * 10, ty: G - 70, tvx: e.f * 1.6, tvy: -3.2, rot: 0, parts: [] });
    e.nes = 0; e.ghost = 0;
    return 0;
  }
  return 1;
}

// ===== Death =====
function vioDeath(e) {
  pj = pj.filter(o => !o.ne && o.pk !== "mspike");
  if (e.mnt) { vioDead.push({ k: "mnt", x: e.x, f: e.f, t: 0, parts: [] }); SFX.roar(); }
  else if (e.nes) { vioDead.push({ k: "nes", x: e.x, f: e.f, t: 0, parts: [] }); SFX.roar(); }
  hitstop = Math.max(hitstop, 6); sh = Math.max(sh, 8);
}

function stepVioDead() {
  vioDead = vioDead.filter(z => {
    z.t++;
    if (z.k === "nesCut") {
      // the torso flies, tumbles and lands beside the horse body
      if (z.ty < G - 6) { z.tvy += 0.35; z.tx += z.tvx; z.ty += z.tvy; z.rot += 0.18 * z.f; if (z.ty >= G - 6) { z.ty = G - 6; SFX.land(); burst(z.tx, G - 3, 10, "#7a1010"); } }
      if (z.t < 60 && z.t % 3 === 0) z.parts.push({ x: z.x + z.f * 12, y: G - 52, vx: (R() - 0.5) * 1.2, vy: -1 - R(), l: 30, c: "#a01010" });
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
      if (z.t < 14) ds(mkMnt("kneel", 0), z.x, G, z.f, VI_K);
      else { X.translate(z.x | 0, G); X.rotate(z.f * u * 1.45); X.scale(z.f * VI_K, VI_K); X.drawImage(mkMnt("kneel", 0).cv, -32, -62, 64, 64); }
    } else if (z.k === "nes") {
      const u = Math.min(1, z.t / 30);
      ds(mkNes(u < 1 ? "hurt" : "dead", 0), z.x, G + u * 2, z.f, VI_K);
    } else {
      ds(mkNes("dead", 0), z.x, G, z.f, VI_K);
      X.save(); X.translate(z.tx | 0, z.ty | 0); X.rotate(z.rot); X.scale(z.f * VI_K, VI_K); X.drawImage(mkNesTorso().cv, -32, -62, 64, 64); X.restore();
      if (z.ty >= G - 6) { X.fillStyle = "#5a0d0d"; X.beginPath(); X.ellipse(z.x + z.f * 20, G - 1, 10 + Math.min(14, z.t / 10), 2, 0, 0, 7); X.fill(); }
    }
    for (const q of z.parts) { X.fillStyle = q.c; X.fillRect(q.x | 0, q.y | 0, 2, 2); }
    X.restore();
  }
}

// ===== Drawing (from render.js dE) =====
function vioDraw(e) {
  if (Math.abs(e.x - cam - W / 2) > W / 2 + 120) return;
  const s = e.stagger > 0 || (e.hurtT > 0 && !e.mv && !e.cutT) ? (e.mnt ? mkMnt("hurt", 0) : mkNes("hurt", 0))
    : e.mnt ? mkMnt(e.am || "idle", e.af | 0) : mkNes(e.am || "idle", e.af | 0);
  // shadow, and the dust of a charge
  X.save(); X.globalAlpha = 0.35; X.fillStyle = "#000"; X.beginPath(); X.ellipse(e.x, G - 1, e.w * 0.6 - Math.min(12, (e.alt || 0) / 10), 3, 0, 0, 7); X.fill(); X.restore();
  if (e.agg || e.rg) { X.save(); X.globalAlpha = 0.18 + 0.08 * Math.sin(tm / 5); X.fillStyle = e.mnt ? "#ff5a3a" : "#c22"; X.beginPath(); X.arc(e.x, e.y - e.h * 0.5, e.w * 0.9, 0, 7); X.fill(); X.restore(); }
  if (e.mv === "gore" && e.mi === 1) { X.save(); X.globalAlpha = 0.3; ds(s, e.x - e.f * 14, e.y, e.f, VI_K); X.globalAlpha = 0.15; ds(s, e.x - e.f * 28, e.y, e.f, VI_K); X.restore(); }
  ds(s, e.x, e.y, e.f, VI_K, e.fl > 0 && !SET.flashRed);
  if (e.ring > 0) { X.save(); X.globalAlpha = e.ring / 22; X.strokeStyle = "#cdbba4"; X.lineWidth = 2; X.beginPath(); X.ellipse(e.x + e.f * 34, G - 2, 90 * (1 - e.ring / 26), 8, 0, 0, 7); X.stroke(); X.restore(); }
  if (e.wu > 0) {
    X.fillStyle = (tm & 2) ? "#ffd86a" : "#ff4040";
    X.fillRect(e.x - 1, e.y - e.h - 15, 2, 5); X.fillRect(e.x - 1, e.y - e.h - 8, 2, 2);
    if (e.mv === "gore") { X.fillStyle = "#ff4040"; X.font = "7px Cinzel,Georgia,serif"; X.textAlign = "center"; X.fillText("DODGE!", e.x, e.y - e.h - 18); }
  }
  // Argenti falling onto Nessus
  if (e.cutT > 0) {
    const t = e.cutT, u = Math.min(1, t / 36), ay = -40 + (e.y - 70 + 40) * u * u;
    const pose = t < 36 ? "air" : "chop";
    ds(mkArg(3, pose, t < 36 ? 0 : (t < 46 ? 3 : 4)), e.x - e.f * 4, ay + (t >= 36 ? 30 : 0), -e.f, 1);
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
