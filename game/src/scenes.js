window.Twins = window.Twins || {};
(() => {
const { scatter, hash01 } = window.Twins;
// The five hand-drawn-by-code scenes.
//
// Each painter draws one 600x540 panel. It receives `on(id)`, which answers
// whether a planted difference is active for this panel (always false on
// the left, always true on the right). Decoration that looks random is
// scattered from a fixed seed, re-created for every panel, so the twins
// match speck for speck except at the planted spots.
//
// Style: flat painterly shapes, warm rim light, dense detail worth studying.
// No images, no fonts beyond system serif/sans, nothing loaded.


// ---------------------------------------------------------------- helpers

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

function rect(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}

function rr(ctx, x, y, w, h, r, colour) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = colour;
  ctx.fill();
}

function circ(ctx, x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

function ell(ctx, x, y, rx, ry, colour, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
}

function poly(ctx, points, colour) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function line(ctx, x0, y0, x1, y1, colour, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function curve(ctx, x0, y0, cx, cy, x1, y1, colour, width = 2) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'center', weight = 'bold', family = 'Georgia, serif') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function glow(ctx, x, y, r, colour, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function stars(ctx, seed, count, maxY, colour = '#ffffff') {
  const rnd = scatter(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd.range(4, 596);
    const y = rnd.range(4, maxY);
    const r = rnd.range(0.7, 2.1);
    ctx.save();
    ctx.globalAlpha = rnd.range(0.35, 0.95);
    circ(ctx, x, y, r, colour);
    ctx.restore();
  }
}

// A paper lantern: ribbed oval, cap and tassel, optional warm halo.
function lantern(ctx, x, y, s, colour, lit = true) {
  if (lit) glow(ctx, x, y, s * 2.5, colour, 0.32);
  ell(ctx, x, y, s * 0.78, s, colour);
  ctx.save();
  ctx.strokeStyle = 'rgba(90,30,20,0.35)';
  ctx.lineWidth = 1.4;
  for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(s * 0.78 * Math.cos(k * Math.PI * 0.8)) + 1, s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  rect(ctx, x - s * 0.34, y - s - 4, s * 0.68, 6, '#5a3220');
  rect(ctx, x - s * 0.34, y + s - 2, s * 0.68, 6, '#5a3220');
  line(ctx, x, y + s + 4, x, y + s + 16, '#c93b4a', 2.5);
  circ(ctx, x, y + s + 19, 3.5, '#ffb53a');
  if (lit) ell(ctx, x - s * 0.26, y - s * 0.3, s * 0.2, s * 0.34, 'rgba(255,255,240,0.55)');
}

// Striped or dotted market awning with a scalloped valance.
function awning(ctx, x, y, w, h, c1, c2, pattern = 'stripes') {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + 14, y);
  ctx.lineTo(x + w - 14, y);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  rect(ctx, x, y, w, h, c1);
  if (pattern === 'stripes') {
    const sw = w / 9;
    for (let i = 0; i < 9; i += 2) rect(ctx, x + i * sw, y, sw, h, c2);
  } else {
    const rnd = scatter(77);
    for (let i = 0; i < 46; i++) circ(ctx, x + rnd.range(6, w - 6), y + rnd.range(5, h - 5), rnd.range(3.5, 6), c2);
  }
  rect(ctx, x, y + h - 9, w, 9, 'rgba(0,0,0,0.18)');
  ctx.restore();
  const scallops = Math.floor(w / 26);
  for (let i = 0; i < scallops; i++) {
    const sx = x + 13 + i * 26;
    ctx.beginPath();
    ctx.arc(sx, y + h, 13, 0, Math.PI);
    ctx.fillStyle = i % 2 ? c1 : c2;
    ctx.fill();
  }
  line(ctx, x + 14, y, x + w - 14, y, 'rgba(255,255,255,0.35)', 2);
}

// Wooden crate with slats and a soft shadow.
function crate(ctx, x, y, w, h, tone = '#9a6636') {
  ell(ctx, x + w / 2, y + h + 4, w / 2, 7, 'rgba(0,0,0,0.25)');
  rect(ctx, x, y, w, h, tone);
  rect(ctx, x, y, w, 7, 'rgba(255,220,170,0.35)');
  for (let i = 1; i < 3; i++) line(ctx, x + 3, y + (h / 3) * i, x + w - 3, y + (h / 3) * i, 'rgba(60,32,12,0.45)', 2);
  line(ctx, x + 4, y + 3, x + w - 4, y + h - 3, 'rgba(60,32,12,0.3)', 3);
  line(ctx, x + w - 4, y + 3, x + 4, y + h - 3, 'rgba(60,32,12,0.3)', 3);
  ctx.strokeStyle = 'rgba(50,26,10,0.6)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
}

// A pile of round fruit in a crate or basket.
function fruitPile(ctx, x, y, w, colour, leaf = '#3f7d3a') {
  const rows = [5, 4, 3];
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const fx = x - w / 2 + (w / (n + 1)) * (i + 1) + (row % 2) * 4;
      const fy = y - row * 15;
      circ(ctx, fx, fy, 11, colour);
      circ(ctx, fx - 3.5, fy - 3.5, 3.4, 'rgba(255,255,255,0.5)');
      line(ctx, fx, fy - 10, fx + 2, fy - 15, '#5a3a1a', 2);
      ell(ctx, fx + 7, fy - 13, 6, 3, leaf, -0.5);
    }
  });
}

// Jars of preserves / spices on a shelf.
function jars(ctx, x, y, count, palette, seed = 5) {
  const rnd = scatter(seed);
  for (let i = 0; i < count; i++) {
    const jx = x + i * 30;
    const jh = rnd.range(30, 44);
    rr(ctx, jx, y - jh, 24, jh, 5, palette[i % palette.length]);
    rect(ctx, jx + 3, y - jh - 6, 18, 7, '#6b4423');
    rect(ctx, jx + 4, y - jh + 6, 5, jh - 14, 'rgba(255,255,255,0.4)');
    rr(ctx, jx + 5, y - jh + jh * 0.42, 14, 11, 2, 'rgba(255,246,220,0.9)');
  }
}

// A simple hooded shopper silhouette with a basket, for crowd life.
function shopper(ctx, x, y, s, cloak, skin = '#e8b48c') {
  ell(ctx, x, y + 3, 20 * s, 5 * s, 'rgba(0,0,0,0.3)');
  poly(ctx, [[x - 17 * s, y], [x - 11 * s, y - 58 * s], [x + 11 * s, y - 58 * s], [x + 17 * s, y]], cloak);
  circ(ctx, x, y - 66 * s, 12 * s, skin);
  ctx.beginPath();
  ctx.arc(x, y - 68 * s, 14 * s, Math.PI * 0.95, Math.PI * 2.05);
  ctx.lineTo(x + 13 * s, y - 52 * s);
  ctx.lineTo(x - 13 * s, y - 52 * s);
  ctx.closePath();
  ctx.fillStyle = cloak;
  ctx.fill();
  // Basket on one arm.
  poly(ctx, [[x + 13 * s, y - 34 * s], [x + 31 * s, y - 34 * s], [x + 27 * s, y - 14 * s], [x + 16 * s, y - 14 * s]], '#a9743c');
  circ(ctx, x + 19 * s, y - 36 * s, 5 * s, '#e64545');
  circ(ctx, x + 27 * s, y - 36 * s, 5 * s, '#ffb53a');
}

function cobbles(ctx, seed, y0, tones) {
  const rnd = scatter(seed);
  for (let row = 0; row < 5; row++) {
    const y = y0 + row * 21 + rnd.range(-2, 2);
    for (let x = -10; x < 610; x += rnd.range(34, 52)) {
      ell(ctx, x + rnd.range(0, 8), y, rnd.range(15, 24), 8.5, tones[Math.floor(rnd.next() * tones.length)]);
      ell(ctx, x + 4, y - 2.5, 9, 3, 'rgba(255,255,255,0.10)');
    }
  }
}

// Bunting: a sagging string with triangular flags.
function bunting(ctx, x0, y0, x1, y1, sag, colours, striped = true) {
  curve(ctx, x0, y0, (x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1, 'rgba(20,12,30,0.7)', 2);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
    const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
    poly(ctx, [[bx - 11, by], [bx + 11, by], [bx, by + 24]], colours[i % colours.length]);
    if (striped) poly(ctx, [[bx - 4, by + 1], [bx + 4, by + 1], [bx, by + 15]], 'rgba(255,255,255,0.75)');
  }
}

// ---------------------------------------------------------------- scene 1
// Lantern Market at Dusk — 7 differences.

function paintMarket(ctx, on) {
  // Dusk sky.
  rect(ctx, 0, 0, 600, 540, grad(ctx, 0, 0, 0, 540, [
    [0, '#2b1b4d'], [0.34, '#6d2b5e'], [0.58, '#c74b5a'], [0.78, '#f08a4b'], [1, '#3a2340'],
  ]));
  stars(ctx, 11, 70, 150);
  // Moon with a halo.
  glow(ctx, 532, 52, 70, '#ffe9b0', 0.4);
  circ(ctx, 532, 52, 24, '#ffedb8');
  circ(ctx, 523, 46, 5, '#f2d894');
  circ(ctx, 540, 60, 4, '#f2d894');

  // Rooftop silhouettes with lit windows and chimneys.
  const roofs = [
    { x: -10, w: 150, top: 150, c: '#38204d' },
    { x: 128, w: 130, top: 128, c: '#2e1a42' },
    { x: 248, w: 150, top: 158, c: '#3d2350' },
    { x: 388, w: 120, top: 122, c: '#2a183e' },
    { x: 498, w: 118, top: 148, c: '#36204a' },
  ];
  roofs.forEach((b, bi) => {
    rect(ctx, b.x, b.top + 26, b.w, 300, b.c);
    poly(ctx, [[b.x - 6, b.top + 28], [b.x + b.w / 2, b.top - 16], [b.x + b.w + 6, b.top + 28]], '#241336');
    rect(ctx, b.x + b.w * 0.68, b.top - 26, 15, 34, '#241336');
    for (let wy = 0; wy < 3; wy++) {
      for (let wx = 0; wx < 3; wx++) {
        const lit = hash01(bi * 31 + wy * 7 + wx * 3) > 0.42;
        rect(ctx, b.x + 16 + wx * (b.w / 3.2), b.top + 48 + wy * 44, 17, 23,
          lit ? '#ffca6a' : 'rgba(20,12,36,0.85)');
        if (lit) rect(ctx, b.x + 16 + wx * (b.w / 3.2), b.top + 48 + wy * 44, 17, 5, 'rgba(255,255,255,0.35)');
      }
    }
  });

  // Two strings of lanterns sagging across the lane.
  const stringLanterns = (yBase, sag, colours, seed, specialIndex = -1, specialColour = null) => {
    curve(ctx, -6, yBase - 26, 300, yBase + sag, 606, yBase - 30, 'rgba(15,8,26,0.8)', 2.5);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const lx = -6 + t * 612;
      const ly = (1 - t) * (1 - t) * (yBase - 26) + 2 * (1 - t) * t * (yBase + sag) + t * t * (yBase - 30);
      line(ctx, lx, ly, lx, ly + 13, 'rgba(15,8,26,0.8)', 2);
      const colour = i === specialIndex && specialColour ? specialColour : colours[i % colours.length];
      lantern(ctx, lx, ly + 13 + 17, 16.5, colour);
    }
    void seed;
  };
  // Difference m-lantern: index 1 sits near (118, 80); teal on the right.
  stringLanterns(52, 58, ['#ff5d47', '#ffb53a', '#ff7ab0', '#ffd166'], 3,
    1, on('m-lantern') ? '#1fb6a6' : null);
  stringLanterns(112, 44, ['#ffd166', '#ff7ab0', '#ff5d47', '#7bd88f'], 4);

  // Pennant on a roof pole (difference m-banner flips it).
  line(ctx, 536, 62, 536, 150, '#1d1030', 4);
  circ(ctx, 536, 60, 5, '#ffb53a');
  const flip = on('m-banner') ? -1 : 1;
  poly(ctx, [[536, 74], [536 + flip * 44, 88], [536, 104]], '#ff4d6d');
  poly(ctx, [[536, 82], [536 + flip * 26, 89], [536, 97]], '#ffd166');

  // Ground: warm cobbled lane.
  rect(ctx, 0, 438, 600, 102, grad(ctx, 0, 438, 0, 540, [[0, '#5b3a52'], [1, '#2e1c38']]));
  cobbles(ctx, 21, 452, ['#6b4660', '#59395a', '#75506a', '#4c3050']);
  ell(ctx, 318, 502, 74, 13, 'rgba(255,150,90,0.20)');
  ell(ctx, 120, 522, 52, 10, 'rgba(255,120,160,0.16)');

  // --- Left stall: fruit and preserves.
  const stall = (x, w, awnC1, awnC2, pattern, wood) => {
    rect(ctx, x + 8, 252, 10, 196, '#4a2c18');
    rect(ctx, x + w - 18, 252, 10, 196, '#4a2c18');
    rect(ctx, x + 14, 258, w - 28, 108, 'rgba(38,18,44,0.88)');
    awning(ctx, x, 176, w, 58, awnC1, awnC2, pattern);
    // Counter with plank front and a cloth runner.
    rect(ctx, x + 4, 366, w - 8, 82, wood);
    for (let i = 0; i < 6; i++) line(ctx, x + 14 + i * ((w - 28) / 5), 372, x + 14 + i * ((w - 28) / 5), 442, 'rgba(40,20,8,0.4)', 2.5);
    rect(ctx, x, 356, w, 16, '#7a4a26');
    rect(ctx, x + 18, 356, w - 36, 16, 'rgba(255,240,210,0.28)');
  };
  stall(28, 240, '#c93b4a', '#fff1d6', on('m-awning') ? 'dots' : 'stripes', '#8a5a30');
  jars(ctx, 52, 356, 4, ['#e64545', '#f28c28', '#8e44ad', '#2ea86a'], 31);
  fruitPile(ctx, 228, 344, 58, '#ffb53a');
  // Hanging garlic strings and dried chillies inside the left stall.
  for (let s = 0; s < 3; s++) {
    const gx = 66 + s * 34;
    line(ctx, gx, 262, gx, 322, 'rgba(240,230,200,0.6)', 1.6);
    for (let i = 0; i < 5; i++) ell(ctx, gx + (i % 2 ? 5 : -5), 274 + i * 11, 6, 8, i % 2 ? '#f4ead2' : '#e2d3ae');
  }
  for (let i = 0; i < 7; i++) {
    const cx = 206 + (i % 3) * 13;
    const cy = 276 + Math.floor(i / 3) * 26;
    poly(ctx, [[cx, cy], [cx + 8, cy + 4], [cx + 2, cy + 22]], '#d92b2b');
  }
  text(ctx, 'FRUIT', 148, 322, 19, '#ffd9a0');
  // Front crates: oranges, then the apples of difference m-fruit.
  crate(ctx, 44, 428, 92, 58);
  fruitPile(ctx, 90, 428, 76, '#f28c28');
  crate(ctx, 158, 436, 96, 54, '#8a5a30');
  fruitPile(ctx, 205, 436, 80, on('m-fruit') ? '#7ac74f' : '#e64545');

  // --- Middle stall: textiles, set a little further back.
  stall(282, 128, '#2a7f8f', '#ffe9c9', 'stripes', '#6f4525');
  const clothCols = ['#ff7ab0', '#ffd166', '#7bd88f', '#57c7e3', '#c39bd3'];
  clothCols.forEach((c, i) => {
    const cx = 296 + i * 22;
    rect(ctx, cx, 272, 17, 78, c);
    rect(ctx, cx, 272, 17, 10, 'rgba(255,255,255,0.35)');
    for (let f = 0; f < 4; f++) line(ctx, cx + 3 + f * 4, 350, cx + 3 + f * 4, 360, c, 2);
  });
  jars(ctx, 306, 356, 3, ['#57c7e3', '#ff7ab0', '#ffd166'], 47);
  // Hanging lamp over the middle stall (difference m-lamp: lit vs out).
  line(ctx, 308, 96, 308, 126, 'rgba(15,8,26,0.85)', 2.5);
  const lampLit = !on('m-lamp');
  if (lampLit) glow(ctx, 308, 152, 74, '#ffca6a', 0.5);
  poly(ctx, [[288, 140], [328, 140], [318, 122], [298, 122]], '#274156');
  circ(ctx, 308, 150, 13, lampLit ? '#ffe6a3' : '#5d6470');
  if (lampLit) circ(ctx, 304, 146, 4.5, '#ffffff');

  // --- Right stall: bakery, with the numbered sign (difference m-sign).
  stall(424, 152, '#e07b39', '#fff1d6', 'stripes', '#7a4a26');
  // Sign board hanging on the awning front.
  rr(ctx, 424, 164, 56, 44, 6, '#fff3d6');
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(424, 164, 56, 44, 6);
  ctx.stroke();
  text(ctx, on('m-sign') ? '9' : '7', 452, 187, 32, '#b23a48');
  // Bread loaves and croissants.
  for (let i = 0; i < 3; i++) {
    ell(ctx, 452 + i * 44, 338, 21, 13, '#d99a4e');
    line(ctx, 442 + i * 44, 330, 450 + i * 44, 338, '#a96f2e', 2.5);
    line(ctx, 454 + i * 44, 330, 462 + i * 44, 338, '#a96f2e', 2.5);
  }
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(446 + i * 34, 306, 13, Math.PI * 0.15, Math.PI * 1.25);
    ctx.strokeStyle = '#e8b06a';
    ctx.lineWidth = 9;
    ctx.stroke();
  }
  jars(ctx, 532, 356, 1, ['#c93b4a'], 9);
  text(ctx, 'BAKERY', 500, 286, 16, '#ffd9a0');
  // Crates at the right, and the cat (difference m-cat) asleep on top.
  crate(ctx, 438, 452, 84, 52);
  crate(ctx, 462, 404, 76, 52, '#8a5a30');
  fruitPile(ctx, 480, 452, 60, '#c39bd3');
  if (!on('m-cat')) {
    const cx = 492;
    const cy = 404;
    ell(ctx, cx, cy - 8, 30, 15, '#3a3f4a');               // curled body
    circ(ctx, cx - 24, cy - 16, 13, '#454b58');            // head
    poly(ctx, [[cx - 34, cy - 24], [cx - 30, cy - 38], [cx - 22, cy - 27]], '#454b58');
    poly(ctx, [[cx - 20, cy - 27], [cx - 13, cy - 38], [cx - 9, cy - 24]], '#454b58');
    poly(ctx, [[cx - 31, cy - 27], [cx - 29, cy - 34], [cx - 25, cy - 28]], '#ff9eb5');
    curve(ctx, cx + 28, cy - 4, cx + 46, cy - 16, cx + 40, cy - 34, '#3a3f4a', 7); // tail
    line(ctx, cx - 29, cy - 15, cx - 21, cy - 15, '#14161c', 2.2);  // closed eye
    circ(ctx, cx - 35, cy - 10, 2.6, '#ff9eb5');           // nose
    text(ctx, 'z', cx - 44, cy - 34, 15, 'rgba(255,240,210,0.85)');
    text(ctx, 'z', cx - 54, cy - 48, 11, 'rgba(255,240,210,0.6)');
  }

  // Shoppers in the lane, baskets in hand.
  shopper(ctx, 332, 512, 1.05, '#5b3a8a');
  shopper(ctx, 398, 522, 0.9, '#2a7f8f');
  shopper(ctx, 84, 528, 0.82, '#8a3a4a');

  // Foreground lantern poles framing the picture.
  for (const px of [14, 586]) {
    rect(ctx, px - 3, 210, 6, 330, '#1d1030');
    lantern(ctx, px, 196, 17, px < 300 ? '#ff5d47' : '#ffb53a');
  }
  // Vignette to seat the scene.
  const v = ctx.createRadialGradient(300, 270, 240, 300, 270, 470);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,4,24,0.34)');
  rect(ctx, 0, 0, 600, 540, v);
}

// ---------------------------------------------------------------- scene 2
// Harbor Dawn — 8 differences.

function gull(ctx, x, y, s, colour = '#ffffff') {
  ctx.beginPath();
  ctx.arc(x - 11 * s, y, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
  ctx.arc(x + 11 * s, y, 11 * s, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function barrel(ctx, x, y, w, h, tone = '#8a5a30') {
  ell(ctx, x + w / 2, y + h + 3, w / 2, 6, 'rgba(0,0,0,0.25)');
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x - 4, y + h / 2, x + 4, y + h);
  ctx.lineTo(x + w - 4, y + h);
  ctx.quadraticCurveTo(x + w + 4, y + h / 2, x + w - 4, y);
  ctx.closePath();
  ctx.fillStyle = tone;
  ctx.fill();
  ell(ctx, x + w / 2, y + 2, w / 2 - 3, 6, '#a9743c');
  for (const t of [0.22, 0.55, 0.86]) {
    line(ctx, x - 1, y + h * t, x + w + 1, y + h * t, 'rgba(40,24,12,0.55)', 4);
  }
  line(ctx, x + w * 0.32, y + 4, x + w * 0.3, y + h - 4, 'rgba(60,36,16,0.4)', 2);
  line(ctx, x + w * 0.68, y + 4, x + w * 0.7, y + h - 4, 'rgba(60,36,16,0.4)', 2);
}

function paintHarbor(ctx, on) {
  // Dawn sky and low sun.
  rect(ctx, 0, 0, 600, 540, grad(ctx, 0, 0, 0, 540, [
    [0, '#3a5a8c'], [0.3, '#7fa8c9'], [0.52, '#f2c48d'], [0.66, '#f7a56b'], [1, '#274156'],
  ]));
  glow(ctx, 300, 330, 190, '#ffd9a0', 0.55);
  circ(ctx, 300, 332, 42, '#ffe3ae');
  circ(ctx, 300, 332, 34, '#fff0c8');
  // Layered clouds.
  const cloud = (x, y, s, c) => {
    ell(ctx, x, y, 52 * s, 15 * s, c);
    ell(ctx, x - 34 * s, y + 6 * s, 34 * s, 12 * s, c);
    ell(ctx, x + 36 * s, y + 5 * s, 38 * s, 13 * s, c);
    ell(ctx, x + 4 * s, y - 11 * s, 32 * s, 14 * s, c);
  };
  cloud(120, 66, 1, 'rgba(255,225,200,0.85)');
  cloud(420, 48, 0.8, 'rgba(255,235,215,0.8)');
  cloud(520, 118, 0.65, 'rgba(250,205,180,0.75)');
  cloud(210, 128, 0.6, 'rgba(255,230,205,0.7)');
  // Gulls (difference h-gull removes the leftmost).
  if (!on('h-gull')) gull(ctx, 104, 92, 1.15);
  gull(ctx, 168, 70, 0.9);
  gull(ctx, 236, 104, 0.75);
  gull(ctx, 70, 150, 0.8, 'rgba(255,255,255,0.85)');
  gull(ctx, 356, 84, 0.7, 'rgba(255,255,255,0.8)');

  // Distant headland and tiny far boats.
  poly(ctx, [[0, 322], [90, 288], [190, 306], [260, 330], [0, 344]], '#4a6484');
  poly(ctx, [[600, 318], [520, 292], [452, 312], [430, 334], [600, 340]], '#42597a');
  for (const [bx, by, s] of [[120, 322, 0.5], [392, 318, 0.42]]) {
    poly(ctx, [[bx, by], [bx, by - 30 * s * 2], [bx + 20 * s * 2, by]], 'rgba(255,250,240,0.9)');
    rect(ctx, bx - 8, by, 36 * s * 2, 5, '#33475e');
  }

  // Sea with sun glitter.
  rect(ctx, 0, 336, 600, 128, grad(ctx, 0, 336, 0, 464, [[0, '#e8956d'], [0.25, '#5d8aa8'], [1, '#2e5a7a']]));
  const rndSea = scatter(55);
  for (let i = 0; i < 90; i++) {
    const y = rndSea.range(342, 458);
    const spread = 26 + (y - 336) * 0.9;
    const x = 300 + rndSea.range(-spread, spread);
    line(ctx, x, y, x + rndSea.range(10, 34), y, 'rgba(255,220,160,0.55)', 2.4);
  }
  for (let i = 0; i < 70; i++) {
    const x = rndSea.range(0, 590);
    const y = rndSea.range(344, 456);
    line(ctx, x, y, x + rndSea.range(12, 30), y, 'rgba(220,240,255,0.30)', 2);
  }

  // Lighthouse on its rocks (difference h-lighthouse recolours the band).
  poly(ctx, [[452, 352], [486, 316], [540, 312], [574, 352], [560, 372], [466, 372]], '#3d4a5c');
  poly(ctx, [[486, 316], [512, 300], [540, 312], [524, 330], [496, 330]], '#4d5d72');
  ell(ctx, 500, 360, 40, 8, 'rgba(255,255,255,0.35)');
  const band = on('h-lighthouse') ? '#2a7fd4' : '#d93b3b';
  poly(ctx, [[488, 316], [494, 150], [518, 150], [524, 316]], '#f4ead2');
  poly(ctx, [[491, 262], [493, 206], [519, 206], [521, 262]], band);
  poly(ctx, [[494, 176], [495, 150], [517, 150], [518, 176]], band);
  rect(ctx, 500, 272, 13, 20, '#33475e');
  circ(ctx, 506, 282, 3, '#ffca6a');
  rect(ctx, 486, 138, 40, 12, '#33475e');
  rr(ctx, 494, 106, 24, 34, 4, '#ffe6a3');
  glow(ctx, 506, 123, 62, '#ffe6a3', 0.5);
  poly(ctx, [[490, 108], [506, 84], [522, 108]], '#b23a48');
  circ(ctx, 506, 82, 4, '#33475e');
  // Keeper's cottage beside it.
  rect(ctx, 528, 292, 58, 42, '#e8dcc0');
  poly(ctx, [[522, 294], [557, 268], [592, 294]], '#8a4a3a');
  rect(ctx, 548, 306, 15, 28, '#5a3a26');
  rect(ctx, 534, 302, 12, 13, '#ffca6a');

  // Big fishing boat, left (difference h-sail recolours the mainsail).
  const boat = (x, y, s, sailColour, hull) => {
    line(ctx, x, y - 168 * s, x, y, '#4a3220', 5 * s);
    poly(ctx, [[x + 6 * s, y - 162 * s], [x + 6 * s, y - 18 * s], [x + 86 * s, y - 18 * s]], sailColour);
    poly(ctx, [[x - 6 * s, y - 150 * s], [x - 6 * s, y - 18 * s], [x - 62 * s, y - 18 * s]], '#f7efdc');
    line(ctx, x + 6 * s, y - 120 * s, x + 58 * s, y - 18 * s, 'rgba(120,90,60,0.4)', 2);
    line(ctx, x + 6 * s, y - 80 * s, x + 76 * s, y - 18 * s, 'rgba(120,90,60,0.4)', 2);
    poly(ctx, [[x - 78 * s, y], [x + 96 * s, y], [x + 72 * s, y + 34 * s], [x - 52 * s, y + 34 * s]], hull);
    rect(ctx, x - 78 * s, y - 4 * s, 174 * s, 9 * s, '#f4ead2');
    circ(ctx, x + 34 * s, y + 16 * s, 7 * s, '#ffca6a');
    circ(ctx, x - 6 * s, y + 16 * s, 7 * s, '#ffca6a');
    ell(ctx, x + 8 * s, y + 42 * s, 84 * s, 8 * s, 'rgba(255,255,255,0.28)');
  };
  boat(150, 402, 1.02, on('h-sail') ? '#ff7a5c' : '#fff3d6', '#7a3a3a');

  // Middle boat with the tall mast and flag (difference h-flag flips it).
  boat(330, 428, 0.72, '#eaf4ff', '#2a5a7a');
  line(ctx, 302, 428 - 168 * 0.72, 302, 150, '#4a3220', 4);
  const fdir = on('h-flag') ? -1 : 1;
  poly(ctx, [[302, 150], [302 + fdir * 46, 162], [302, 176]], '#ffb53a');
  poly(ctx, [[302, 157], [302 + fdir * 28, 163], [302, 170]], '#d93b3b');
  // Rigging lines.
  line(ctx, 302, 152, 252, 420, 'rgba(40,30,40,0.45)', 1.6);
  line(ctx, 302, 152, 398, 420, 'rgba(40,30,40,0.45)', 1.6);
  line(ctx, 150, 236, 76, 398, 'rgba(40,30,40,0.4)', 1.6);
  line(ctx, 150, 236, 240, 398, 'rgba(40,30,40,0.4)', 1.6);

  // Boathouse on the right shore (difference h-window lights it).
  rect(ctx, 388, 330, 84, 86, '#6b4a34');
  for (let i = 0; i < 5; i++) line(ctx, 392 + i * 17, 334, 392 + i * 17, 412, 'rgba(40,24,12,0.4)', 2.5);
  poly(ctx, [[378, 334], [430, 296], [482, 334]], '#4a3a5c');
  rect(ctx, 398, 366, 30, 50, '#4a3220');
  line(ctx, 398, 366, 428, 416, 'rgba(240,220,190,0.35)', 3);
  line(ctx, 428, 366, 398, 416, 'rgba(240,220,190,0.35)', 3);
  const winLit = on('h-window');
  if (winLit) glow(ctx, 428, 356, 46, '#ffca6a', 0.55);
  rr(ctx, 414, 340, 28, 32, 3, winLit ? '#ffd98a' : '#2c3e50');
  line(ctx, 428, 340, 428, 372, '#4a3220', 3);
  line(ctx, 414, 356, 442, 356, '#4a3220', 3);
  // Life ring on the boathouse wall.
  circ(ctx, 458, 392, 15, '#f4ead2');
  circ(ctx, 458, 392, 8, '#6b4a34');
  for (const a of [0.4, 1.9, 3.5, 5.1]) {
    ell(ctx, 458 + Math.cos(a) * 12, 392 + Math.sin(a) * 12, 6, 4.5, '#d93b3b', a);
  }

  // Buoy bobbing left (difference h-buoy recolours it).
  ell(ctx, 92, 478, 30, 7, 'rgba(255,255,255,0.35)');
  poly(ctx, [[74, 470], [110, 470], [100, 438], [84, 438]], on('h-buoy') ? '#3ddc97' : '#f28c28');
  rect(ctx, 80, 452, 24, 8, '#f4ead2');
  line(ctx, 92, 438, 92, 424, '#33475e', 4);
  circ(ctx, 92, 420, 6, '#ff4757');
  glow(ctx, 92, 420, 24, '#ff8a8a', 0.4);

  // Dock foreground: planks, posts, rope, crates, barrels, pier sign.
  rect(ctx, 0, 464, 600, 76, grad(ctx, 0, 464, 0, 540, [[0, '#8a6242'], [1, '#5d3f28']]));
  for (let i = 0; i < 9; i++) line(ctx, 0, 472 + i * 8, 600, 472 + i * 8, 'rgba(50,30,14,0.35)', 2);
  for (let i = 0; i < 12; i++) line(ctx, i * 54 + 12, 466, i * 54 + 12, 538, 'rgba(50,30,14,0.28)', 2.5);
  for (const px of [36, 196, 560]) {
    rect(ctx, px, 428, 13, 62, '#4a3220');
    ell(ctx, px + 6, 428, 9, 5, '#6b4a34');
    curve(ctx, px + 6, 446, px + 44, 462, px + 82, 446, '#c9a86a', 3.5);
  }
  crate(ctx, 118, 478, 66, 46);
  crate(ctx, 452, 482, 72, 44, '#7a4a26');
  fruitPile(ctx, 488, 482, 54, '#f2c48d');
  // Nets draped on a rail.
  line(ctx, 478, 448, 566, 448, '#4a3220', 4);
  const rndNet = scatter(88);
  for (let i = 0; i < 26; i++) {
    const nx = 482 + rndNet.range(0, 80);
    curve(ctx, nx, 450, nx + rndNet.range(-8, 8), 472, nx + rndNet.range(-14, 14), 492, 'rgba(220,235,220,0.5)', 1.4);
  }
  // Pier sign (difference h-sign: 3 becomes 8).
  rect(ctx, 250, 448, 9, 62, '#4a3220');
  rr(ctx, 224, 404, 68, 48, 6, '#f4ead2');
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(224, 404, 68, 48, 6);
  ctx.stroke();
  text(ctx, 'PIER', 258, 418, 13, '#7a4a26', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, on('h-sign') ? '8' : '3', 258, 440, 26, '#b23a48');
  // Barrels (difference h-barrel adds one to the stack).
  barrel(ctx, 348, 464, 46, 62);
  if (on('h-barrel')) barrel(ctx, 392 - 23, 448 - 31, 46, 62, '#7a4a26');
  barrel(ctx, 402, 476, 42, 54, '#96683a');
  // Seagull standing on a post, fish crate, coiled rope.
  ell(ctx, 42, 420, 13, 9, '#ffffff');
  circ(ctx, 54, 412, 7, '#ffffff');
  poly(ctx, [[60, 412], [70, 415], [60, 418]], '#f28c28');
  circ(ctx, 56, 411, 1.8, '#1d1430');
  ctx.beginPath();
  ctx.arc(300, 516, 22, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(300, 516, 12, 0, Math.PI * 2);
  ctx.stroke();
  const v = ctx.createRadialGradient(300, 270, 250, 300, 270, 480);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,16,36,0.28)');
  rect(ctx, 0, 0, 600, 540, v);
}

// ---------------------------------------------------------------- scene 3
// The Glasshouse — 9 differences.

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  ctx.fillStyle = colour;
  ctx.fill();
  line(ctx, 2, 0, len - 3, 0, 'rgba(20,60,30,0.35)', 1.6);
  ctx.restore();
}

function leafyPlant(ctx, x, y, s, palette, seed) {
  const rnd = scatter(seed);
  for (let i = 0; i < 13; i++) {
    const angle = -Math.PI / 2 + rnd.range(-1.15, 1.15);
    leaf(ctx, x, y, rnd.range(34, 72) * s, angle, palette[i % palette.length]);
  }
}

function flower(ctx, x, y, r, petal, centre = '#ffd166') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(ctx, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, r * 0.42, petal, a);
  }
  circ(ctx, x, y, r * 0.42, centre);
  circ(ctx, x - r * 0.12, y - r * 0.12, r * 0.14, 'rgba(255,255,255,0.65)');
}

function butterfly(ctx, x, y, s, wing, spot = '#ffffff') {
  ell(ctx, x - 13 * s, y - 8 * s, 14 * s, 9 * s, wing, -0.55);
  ell(ctx, x + 13 * s, y - 8 * s, 14 * s, 9 * s, wing, 0.55);
  ell(ctx, x - 10 * s, y + 8 * s, 10 * s, 7 * s, wing, 0.5);
  ell(ctx, x + 10 * s, y + 8 * s, 10 * s, 7 * s, wing, -0.5);
  circ(ctx, x - 14 * s, y - 9 * s, 3.4 * s, spot);
  circ(ctx, x + 14 * s, y - 9 * s, 3.4 * s, spot);
  ell(ctx, x, y, 3.6 * s, 13 * s, '#2c2438');
  circ(ctx, x, y - 14 * s, 4.4 * s, '#2c2438');
  curve(ctx, x, y - 16 * s, x - 10 * s, y - 26 * s, x - 15 * s, y - 24 * s, '#2c2438', 1.8);
  curve(ctx, x, y - 16 * s, x + 10 * s, y - 26 * s, x + 15 * s, y - 24 * s, '#2c2438', 1.8);
}

function paintGlasshouse(ctx, on) {
  // Warm humid air behind arched glass.
  rect(ctx, 0, 0, 600, 540, grad(ctx, 0, 0, 0, 540, [
    [0, '#bfe8d8'], [0.4, '#8fd0b2'], [0.75, '#5da87e'], [1, '#38684c'],
  ]));
  glow(ctx, 120, 70, 220, '#fff3b0', 0.55);
  circ(ctx, 104, 62, 30, 'rgba(255,246,200,0.9)');
  // Distant trees seen through the glass.
  const rndFar = scatter(123);
  for (let i = 0; i < 16; i++) {
    const tx = rndFar.range(-20, 620);
    const th = rndFar.range(90, 190);
    circ(ctx, tx, 330 - th, rndFar.range(34, 62), `rgba(46,110,72,${rndFar.range(0.25, 0.5)})`);
    rect(ctx, tx - 4, 330 - th, 8, th, 'rgba(60,80,55,0.35)');
  }
  // Arched panes: ribs and horizontal bars, glass sheen diagonals.
  ctx.save();
  ctx.strokeStyle = 'rgba(240,255,248,0.55)';
  ctx.lineWidth = 5;
  for (let i = 0; i <= 6; i++) {
    const x = i * 100;
    ctx.beginPath();
    ctx.moveTo(x, 540);
    ctx.lineTo(x, 130);
    ctx.quadraticCurveTo(x, 30, 300, 18);
    ctx.stroke();
  }
  for (const y of [96, 176, 264, 356, 448]) line(ctx, 0, y, 600, y, 'rgba(240,255,248,0.4)', 4);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.13;
  poly(ctx, [[60, 540], [240, 0], [330, 0], [170, 540]], '#ffffff');
  poly(ctx, [[380, 540], [520, 40], [575, 40], [450, 540]], '#ffffff');
  ctx.restore();

  // Vine climbing one pane (difference g-pane, right panel only).
  if (on('g-pane')) {
    curve(ctx, 404, 262, 420, 210, 448, 140, '#2f7d46', 4);
    curve(ctx, 424, 216, 452, 200, 470, 168, '#2f7d46', 3);
    const vineLeaves = [[414, 232], [430, 196], [444, 162], [458, 186], [402, 252], [466, 150]];
    vineLeaves.forEach(([lx, ly], i) => leaf(ctx, lx, ly, 30, -0.7 + i * 0.42, i % 2 ? '#3f9e57' : '#57b96e'));
    flower(ctx, 452, 140, 10, '#ff9eb5');
  }

  // Hanging sign (difference g-sign: FERNS becomes HERBS).
  line(ctx, 252, 30, 252, 76, '#4a5a4a', 3);
  line(ctx, 348, 30, 348, 76, '#4a5a4a', 3);
  rr(ctx, 228, 76, 144, 54, 9, '#fdf6df');
  ctx.strokeStyle = '#5a7a52';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(228, 76, 144, 54, 9);
  ctx.stroke();
  leaf(ctx, 244, 112, 24, -0.5, '#3f9e57');
  leaf(ctx, 356, 112, 24, Math.PI + 0.5, '#3f9e57');
  text(ctx, on('g-sign') ? 'HERBS' : 'FERNS', 300, 104, 30, '#2f5d3a');

  // Hanging baskets; the right one vanishes (difference g-hanging).
  const hangingBasket = (x, y, seed) => {
    line(ctx, x, 0, x, y - 26, 'rgba(60,80,60,0.8)', 2.5);
    leafyPlant(ctx, x, y - 8, 0.85, ['#2f7d46', '#57b96e', '#7ac74f'], seed);
    poly(ctx, [[x - 34, y], [x + 34, y], [x + 22, y + 30], [x - 22, y + 30]], '#a85f3a');
    rect(ctx, x - 36, y - 6, 72, 10, '#8a4a2c');
    const rnd = scatter(seed + 9);
    for (let i = 0; i < 7; i++) {
      const vx = x + rnd.range(-30, 30);
      curve(ctx, vx, y + 16, vx + rnd.range(-9, 9), y + 44, vx + rnd.range(-14, 14), y + rnd.range(56, 82), '#3f9e57', 2.6);
      leaf(ctx, vx, y + 48, 17, rnd.range(0, 6.28), '#57b96e');
    }
  };
  hangingBasket(82, 108, 201);
  if (!on('g-hanging')) hangingBasket(518, 104, 202);
  else line(ctx, 518, 0, 518, 66, 'rgba(60,80,60,0.8)', 2.5);

  // Butterflies (g-butterfly missing; g-bee recolours the orchid one).
  if (!on('g-butterfly')) butterfly(ctx, 148, 128, 1.05, '#f28c28');
  butterfly(ctx, 382, 252, 0.95, on('g-bee') ? '#8e5bd6' : '#57c7e3');
  butterfly(ctx, 96, 300, 0.7, '#ff7ab0');
  // Bees with dotted flight trails.
  for (const [bx, by] of [[486, 300], [196, 216]]) {
    ctx.save();
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.arc(bx - 26, by + 16, 30, Math.PI * 0.9, Math.PI * 1.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
    ell(ctx, bx, by, 11, 8, '#ffd166');
    line(ctx, bx - 3, by - 7, bx - 3, by + 7, '#2c2438', 3.4);
    line(ctx, bx + 3, by - 7, bx + 3, by + 7, '#2c2438', 3.4);
    ell(ctx, bx - 2, by - 11, 8, 4.5, 'rgba(255,255,255,0.8)', -0.5);
  }

  // Ground: stone path between planted beds.
  rect(ctx, 0, 428, 600, 112, grad(ctx, 0, 428, 0, 540, [[0, '#4d8a5e'], [1, '#2e5d3e']]));
  poly(ctx, [[248, 540], [286, 428], [330, 428], [386, 540]], '#d8c9a3');
  const rndStone = scatter(301);
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    ell(ctx, 306 + t * 22 + rndStone.range(-24, 24) * (0.4 + t), 438 + t * 96,
      rndStone.range(15, 27) * (0.6 + t * 0.7), 8 + t * 5, i % 2 ? '#c9b78d' : '#e4d6b2');
  }

  // Back bench with potted plants.
  rect(ctx, 36, 368, 528, 14, '#7a5a3a');
  rect(ctx, 52, 382, 12, 54, '#5d422a');
  rect(ctx, 536, 382, 12, 54, '#5d422a');
  const benchPot = (x, s, pot, palette, seed, blooms = null) => {
    leafyPlant(ctx, x, 368 - 34 * s, s, palette, seed);
    if (blooms) {
      const rnd = scatter(seed + 3);
      for (let i = 0; i < 6; i++) flower(ctx, x + rnd.range(-34, 34) * s, 368 - rnd.range(44, 88) * s, 9 * s, blooms);
    }
    poly(ctx, [[x - 26 * s, 368 - 36 * s], [x + 26 * s, 368 - 36 * s], [x + 19 * s, 368], [x - 19 * s, 368]], pot);
    rect(ctx, x - 29 * s, 368 - 44 * s, 58 * s, 11 * s, pot);
    rect(ctx, x - 29 * s, 368 - 44 * s, 58 * s, 4 * s, 'rgba(255,255,255,0.3)');
  };
  benchPot(84, 1, '#b45a32', ['#2f7d46', '#57b96e', '#7ac74f'], 401);
  benchPot(168, 0.85, '#2a7f8f', ['#3f9e57', '#7ac74f', '#a8d86a'], 402, '#ff9eb5');
  benchPot(452, 0.9, '#8e5bd6', ['#2f7d46', '#57b96e', '#3f9e57'], 403, '#ffd166');
  benchPot(532, 1.05, '#c93b4a', ['#57b96e', '#2f7d46', '#7ac74f'], 404);
  // Orchids on tall stems near the recoloured butterfly.
  for (const ox of [356, 392, 424]) {
    curve(ctx, ox, 368, ox + 6, 300, ox - 4, 252, '#3f7d46', 3.5);
    flower(ctx, ox - 4, 246, 13, '#ff9ed2');
    flower(ctx, ox + 12, 272, 10, '#ffc2e2');
    flower(ctx, ox - 14, 292, 9, '#ff9ed2');
  }
  // Seed trays and a trowel on the bench.
  rect(ctx, 212, 344, 74, 24, '#5d422a');
  for (let i = 0; i < 6; i++) {
    leaf(ctx, 222 + i * 12, 346, 15, -1.9 + (i % 3) * 0.5, '#7ac74f');
    leaf(ctx, 222 + i * 12, 346, 15, -1.2 + (i % 3) * 0.5, '#57b96e');
  }
  poly(ctx, [[318, 362], [340, 350], [346, 358], [326, 368]], '#b8c4cc');
  rect(ctx, 300, 360, 22, 7, '#8a5a30');

  // Centre flower bed (difference g-flowers recolours the blooms).
  ell(ctx, 298, 392, 118, 40, '#3d6b45');
  ell(ctx, 298, 384, 108, 36, '#4d8a5e');
  leafyPlant(ctx, 238, 372, 0.9, ['#2f7d46', '#57b96e', '#7ac74f'], 501);
  leafyPlant(ctx, 356, 372, 0.9, ['#57b96e', '#2f7d46', '#7ac74f'], 502);
  const bloomColour = on('g-flowers') ? '#ffb53a' : '#ff6fa5';
  const rndBed = scatter(503);
  for (let i = 0; i < 17; i++) {
    const fx = 298 + rndBed.range(-92, 92);
    const fy = 342 + rndBed.range(-26, 34) - Math.abs(fx - 298) * 0.14;
    flower(ctx, fx, fy, rndBed.range(10, 15), i % 4 === 0 ? '#ffffff' : bloomColour);
  }
  // Stepping stones and a small pond glint at the bed's edge.
  ell(ctx, 178, 430, 44, 13, '#7fd4e8');
  ell(ctx, 168, 426, 24, 6, 'rgba(255,255,255,0.65)');

  // Big terracotta pot, left foreground (difference g-pot adds stripes).
  leafyPlant(ctx, 118, 404, 1.35, ['#2f7d46', '#57b96e', '#7ac74f', '#3f9e57'], 601);
  flower(ctx, 82, 362, 12, '#ff6fa5');
  flower(ctx, 150, 350, 11, '#ffd166');
  poly(ctx, [[76, 408], [160, 408], [146, 492], [90, 492]], '#b45a32');
  rect(ctx, 70, 394, 96, 20, '#c96a3e');
  rect(ctx, 70, 394, 96, 6, 'rgba(255,255,255,0.3)');
  if (on('g-pot')) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(76, 408);
    ctx.lineTo(160, 408);
    ctx.lineTo(146, 492);
    ctx.lineTo(90, 492);
    ctx.closePath();
    ctx.clip();
    for (const sy of [428, 450, 472]) rect(ctx, 70, sy, 96, 9, '#fdf6df');
    ctx.restore();
  }
  ell(ctx, 118, 500, 52, 9, 'rgba(0,0,0,0.22)');

  // Toadstool by the path (difference g-mushroom, right panel only).
  if (on('g-mushroom')) {
    ell(ctx, 214, 502, 26, 6, 'rgba(0,0,0,0.2)');
    poly(ctx, [[204, 500], [208, 472], [220, 472], [224, 500]], '#fdf6df');
    ctx.beginPath();
    ctx.arc(214, 474, 27, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = '#d93b3b';
    ctx.fill();
    circ(ctx, 200, 462, 5, '#ffffff');
    circ(ctx, 220, 454, 6, '#ffffff');
    circ(ctx, 232, 466, 4, '#ffffff');
  }
  // Ferns and grass tufts along the path.
  const rndGrass = scatter(701);
  for (let i = 0; i < 34; i++) {
    const gx = rndGrass.range(8, 592);
    if (gx > 246 && gx < 392) continue;
    const gy = rndGrass.range(452, 532);
    for (let b = 0; b < 4; b++) {
      curve(ctx, gx, gy, gx + (b - 1.5) * 5, gy - 16, gx + (b - 1.5) * 9, gy - rndGrass.range(20, 34),
        b % 2 ? '#57b96e' : '#3f9e57', 2.6);
    }
  }
  flower(ctx, 52, 502, 11, '#ffffff');
  flower(ctx, 548, 512, 12, '#ff9eb5');
  flower(ctx, 420, 500, 10, '#ffd166');

  // Watering can, right foreground (difference g-can grows it).
  const cs = on('g-can') ? 1.38 : 1;
  const cx = 472;
  const cy = 492;
  ell(ctx, cx, cy + 6, 46 * cs, 8, 'rgba(0,0,0,0.22)');
  rr(ctx, cx - 34 * cs, cy - 52 * cs, 68 * cs, 54 * cs, 10 * cs, '#2a9d8f');
  rect(ctx, cx - 34 * cs, cy - 52 * cs, 68 * cs, 10 * cs, 'rgba(255,255,255,0.3)');
  ell(ctx, cx, cy - 52 * cs, 20 * cs, 7 * cs, '#1f7a6e');
  // Spout with a rose head, handle behind.
  poly(ctx, [[cx - 30 * cs, cy - 40 * cs], [cx - 74 * cs, cy - 72 * cs], [cx - 64 * cs, cy - 84 * cs], [cx - 22 * cs, cy - 52 * cs]], '#2a9d8f');
  ell(ctx, cx - 70 * cs, cy - 80 * cs, 13 * cs, 8 * cs, '#1f7a6e', -0.6);
  ctx.beginPath();
  ctx.arc(cx + 36 * cs, cy - 30 * cs, 24 * cs, -1.25, 1.25);
  ctx.strokeStyle = '#1f7a6e';
  ctx.lineWidth = 8 * cs;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - 58 * cs, 26 * cs, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = '#1f7a6e';
  ctx.lineWidth = 7 * cs;
  ctx.stroke();
  flower(ctx, cx + 2, cy - 26 * cs, 11 * cs, '#ffffff', '#ffd166');
  // Water droplets sparkling from the rose.
  const rndDrop = scatter(801);
  for (let i = 0; i < 9; i++) {
    circ(ctx, cx - 78 * cs + rndDrop.range(-12, 6), cy - 66 * cs + rndDrop.range(0, 42), 2.6, 'rgba(180,235,255,0.9)');
  }

  // Potting sacks and a spare pot stack, far right.
  rr(ctx, 540, 452, 48, 58, 12, '#c9a86a');
  text(ctx, 'SOIL', 564, 482, 14, '#6b4a26', 'center', 'bold', 'Verdana, sans-serif');
  poly(ctx, [[516, 512], [548, 512], [542, 540], [522, 540]], '#b45a32');
  poly(ctx, [[520, 488], [544, 488], [540, 514], [524, 514]], '#c96a3e');

  const v = ctx.createRadialGradient(300, 270, 260, 300, 270, 490);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(10,40,24,0.26)');
  rect(ctx, 0, 0, 600, 540, v);
}

// ---------------------------------------------------------------- scene 4
// Night Train Platform — 10 differences.

function paintTrain(ctx, on) {
  // Station night: deep blue air under a great arched roof.
  rect(ctx, 0, 0, 600, 540, grad(ctx, 0, 0, 0, 540, [
    [0, '#141b38'], [0.45, '#26335e'], [0.75, '#3a3a63'], [1, '#1c1c34'],
  ]));
  stars(ctx, 909, 46, 120, '#cfe0ff');
  // Arched roof ribs and glass.
  ctx.save();
  ctx.strokeStyle = 'rgba(150,175,230,0.4)';
  ctx.lineWidth = 6;
  for (let i = 0; i <= 5; i++) {
    const x = i * 120;
    ctx.beginPath();
    ctx.moveTo(x, 250);
    ctx.quadraticCurveTo(x, 40, 300, 8);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150,175,230,0.25)';
  ctx.lineWidth = 4;
  for (const y of [70, 130, 192]) {
    ctx.beginPath();
    ctx.moveTo(0, y + 40);
    ctx.quadraticCurveTo(300, y - 46, 600, y + 40);
    ctx.stroke();
  }
  ctx.restore();
  // Moon through the roof glass.
  glow(ctx, 84, 58, 66, '#dfeaff', 0.4);
  circ(ctx, 84, 58, 21, '#eef3ff');
  circ(ctx, 76, 52, 4.5, '#ccd8f2');

  // Bunting across the left bay (difference t-banner drops the stripes).
  bunting(ctx, 8, 104, 204, 88, 52, ['#ff5d47', '#ffb53a', '#57c7e3', '#ff7ab0'], !on('t-banner'));
  bunting(ctx, 402, 82, 596, 100, 46, ['#57c7e3', '#ff7ab0', '#ffb53a', '#7bd88f'], true);

  // Hanging station clock (difference t-clock jumps an hour).
  line(ctx, 300, 8, 300, 48, '#0e1226', 6);
  glow(ctx, 300, 92, 66, '#ffe9b0', 0.35);
  circ(ctx, 300, 92, 44, '#f7efdc');
  ctx.beginPath();
  ctx.arc(300, 92, 44, 0, Math.PI * 2);
  ctx.strokeStyle = '#2c3550';
  ctx.lineWidth = 7;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    line(ctx, 300 + Math.cos(a) * (big ? 30 : 34), 92 + Math.sin(a) * (big ? 30 : 34),
      300 + Math.cos(a) * 38, 92 + Math.sin(a) * 38, '#2c3550', big ? 4 : 2.2);
  }
  const hourAngle = ((on('t-clock') ? 10 : 9) / 12) * Math.PI * 2 - Math.PI / 2;
  const minAngle = (8 / 60) * Math.PI * 2 - Math.PI / 2;
  line(ctx, 300, 92, 300 + Math.cos(hourAngle) * 21, 92 + Math.sin(hourAngle) * 21, '#1d2438', 6);
  line(ctx, 300, 92, 300 + Math.cos(minAngle) * 31, 92 + Math.sin(minAngle) * 31, '#1d2438', 4);
  circ(ctx, 300, 92, 4.5, '#b23a48');

  // Platform number sign (difference t-platform: 2 becomes 5).
  line(ctx, 474, 40, 474, 82, '#0e1226', 5);
  rr(ctx, 442, 82, 64, 60, 8, '#1f4d8f');
  ctx.strokeStyle = '#f7efdc';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(442, 82, 64, 60, 8);
  ctx.stroke();
  text(ctx, on('t-platform') ? '5' : '2', 474, 113, 40, '#ffffff');

  // Left wall with the travel poster (difference t-poster recolours it).
  rect(ctx, 0, 168, 150, 262, '#2e3352');
  for (let i = 0; i < 7; i++) line(ctx, 0, 196 + i * 36, 150, 196 + i * 36, 'rgba(0,0,0,0.25)', 3);
  const posterSky = on('t-poster') ? '#7b3a6d' : '#1f7a8c';
  rr(ctx, 34, 184, 108, 138, 5, '#f7efdc');
  rect(ctx, 42, 192, 92, 92, posterSky);
  circ(ctx, 104, 220, 17, '#ffd166');
  poly(ctx, [[42, 284], [78, 238], [104, 266], [122, 246], [134, 284]], '#26335e');
  poly(ctx, [[70, 250], [78, 238], [87, 250], [81, 246], [76, 252]], '#ffffff');
  text(ctx, 'VISIT', 88, 300, 17, '#2c3550', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, 'THE ALPS', 88, 316, 13, '#8a4a6d', 'center', 'bold', 'Verdana, sans-serif');
  // Smaller notices pinned beside the poster.
  rr(ctx, 8, 344, 44, 58, 3, '#e8dcc0');
  for (let i = 0; i < 4; i++) rect(ctx, 14, 356 + i * 11, 32, 4, 'rgba(60,60,90,0.6)');
  rr(ctx, 104, 344, 40, 52, 3, '#d8e4f2');
  circ(ctx, 124, 362, 10, '#57c7e3');
  rect(ctx, 110, 380, 28, 4, 'rgba(60,60,90,0.6)');

  // The train: long carriage with warm windows, from x=150 to the edge.
  rect(ctx, 150, 428, 450, 16, '#141830');                    // under-frame
  for (const wx of [196, 268, 420, 520]) {
    circ(ctx, wx, 452, 17, '#0e1226');
    circ(ctx, wx, 452, 7, '#4a5578');
  }
  rr(ctx, 150, 232, 450, 202, 18, grad(ctx, 0, 232, 0, 434, [[0, '#3f7d5a'], [0.5, '#2f6b4a'], [1, '#234f37']]));
  rect(ctx, 150, 232, 450, 26, '#1d4030');                    // roof band
  rr(ctx, 150, 222, 450, 22, 10, '#2c3550');
  rect(ctx, 150, 392, 450, 12, '#ffb53a');                    // gold waist stripe
  text(ctx, 'NIGHT  MAIL  EXPRESS', 392, 372, 17, '#ffe9b0', 'center', 'bold', 'Verdana, sans-serif');
  // Windows with curtains and silhouettes.
  const trainWindow = (x, passenger) => {
    glow(ctx, x + 26, 302, 52, '#ffca6a', 0.28);
    rr(ctx, x, 268, 52, 68, 9, '#ffd98a');
    rect(ctx, x, 268, 13, 68, '#b23a48');
    rect(ctx, x + 39, 268, 13, 68, '#b23a48');
    rect(ctx, x, 268, 52, 9, '#8e2f3c');
    if (passenger) {
      circ(ctx, x + 26, 306, 11, '#5a3a4a');
      poly(ctx, [[x + 12, 336], [x + 16, 318], [x + 36, 318], [x + 40, 336]], '#5a3a4a');
      ell(ctx, x + 26, 294, 15, 6, '#2c2438');                 // hat brim
      rect(ctx, x + 17, 280, 18, 13, '#2c2438');
    }
    ctx.strokeStyle = '#1d4030';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(x, 268, 52, 68, 9);
    ctx.stroke();
  };
  trainWindow(268, true);
  trainWindow(358, on('t-window'));                            // t-window adds a passenger
  trainWindow(448, false);
  trainWindow(528, true);
  // A reading lamp dot and a luggage rack hint in the empty window.
  circ(ctx, 474, 286, 4, '#fff3d6');
  // Carriage door (difference t-door recolours it).
  rr(ctx, 176, 262, 56, 172, 10, on('t-door') ? '#b23a48' : '#2a5d43');
  rr(ctx, 186, 276, 36, 54, 7, '#ffd98a');
  line(ctx, 204, 276, 204, 330, 'rgba(90,50,30,0.5)', 3);
  circ(ctx, 222, 356, 5, '#ffd166');
  rect(ctx, 176, 392, 56, 12, '#ffb53a');
  // Steam curling from under the carriage.
  const rndSteam = scatter(1001);
  for (let i = 0; i < 12; i++) {
    const sx = 180 + rndSteam.range(0, 400);
    ell(ctx, sx, 446 + rndSteam.range(-4, 12), rndSteam.range(18, 40), rndSteam.range(7, 13),
      `rgba(220,230,250,${rndSteam.range(0.14, 0.3)})`);
  }

  // Platform surface with a painted safety line.
  rect(ctx, 0, 462, 600, 78, grad(ctx, 0, 462, 0, 540, [[0, '#4a4a68'], [1, '#2a2a44']]));
  rect(ctx, 0, 470, 600, 7, '#ffd166');
  for (let i = 0; i < 16; i++) rect(ctx, i * 38 + 6, 486, 22, 5, 'rgba(255,255,255,0.14)');
  cobbles(ctx, 1101, 496, ['#3d3d5c', '#333350', '#46466a']);

  // Far platform lamp (difference t-lamp: lit vs out).
  rect(ctx, 518, 210, 8, 252, '#141830');
  curve(ctx, 522, 214, 522, 186, 522, 182, '#141830', 6);
  const lampLit = !on('t-lamp');
  if (lampLit) glow(ctx, 522, 196, 78, '#ffca6a', 0.55);
  poly(ctx, [[502, 190], [542, 190], [532, 172], [512, 172]], '#1f4d8f');
  circ(ctx, 522, 198, 12, lampLit ? '#ffe6a3' : '#565e70');
  if (lampLit) circ(ctx, 518, 194, 4, '#ffffff');
  // Near lamp at the left edge, always lit, for balance.
  rect(ctx, 18, 252, 8, 210, '#141830');
  glow(ctx, 22, 240, 62, '#ffca6a', 0.45);
  poly(ctx, [[4, 234], [40, 234], [31, 218], [13, 218]], '#1f4d8f');
  circ(ctx, 22, 242, 10, '#ffe6a3');

  // Bench with a forgotten hat (difference t-hat recolours it).
  rect(ctx, 372, 452, 128, 11, '#7a4a26');
  rect(ctx, 372, 424, 128, 9, '#8a5a30');
  rect(ctx, 372, 440, 128, 7, '#8a5a30');
  rect(ctx, 382, 463, 10, 34, '#2c2438');
  rect(ctx, 480, 463, 10, 34, '#2c2438');
  ell(ctx, 434, 450, 30, 7, on('t-hat') ? '#ffd166' : '#3a6ea5');
  ctx.beginPath();
  ctx.arc(434, 450, 17, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = on('t-hat') ? '#f2b63a' : '#2f5d8a';
  ctx.fill();
  rect(ctx, 417, 442, 34, 6, on('t-hat') ? '#b23a48' : '#ffd166');
  // Newspaper left on the bench.
  poly(ctx, [[462, 452], [494, 446], [496, 456], [464, 460]], '#e8e4d8');
  line(ctx, 468, 452, 490, 449, 'rgba(60,60,90,0.6)', 2);

  // Luggage pile, left foreground (difference t-suitcase removes the top case).
  crate(ctx, 56, 478, 84, 48, '#6f4525');
  rr(ctx, 66, 438, 72, 44, 8, '#8a4a6d');
  rect(ctx, 66, 456, 72, 7, 'rgba(0,0,0,0.25)');
  line(ctx, 92, 438, 92, 430, '#4a3220', 5);
  line(ctx, 112, 438, 112, 430, '#4a3220', 5);
  line(ctx, 92, 430, 112, 430, '#4a3220', 5);
  if (!on('t-suitcase')) {
    rr(ctx, 108, 408, 76, 72, 9, '#c93b4a');
    for (let i = 0; i < 4; i++) rect(ctx, 118 + i * 17, 408, 8, 72, '#fff1d6');
    rect(ctx, 108, 438, 76, 8, 'rgba(0,0,0,0.22)');
    line(ctx, 134, 408, 134, 398, '#4a3220', 5);
    line(ctx, 158, 408, 158, 398, '#4a3220', 5);
    line(ctx, 134, 398, 158, 398, '#4a3220', 5);
    rr(ctx, 150, 452, 22, 15, 3, '#ffd166');
    text(ctx, 'PARIS', 161, 460, 8, '#7a4a26', 'center', 'bold', 'Verdana, sans-serif');
  }
  // Hatbox and umbrella leaning nearby.
  circ(ctx, 44, 462, 24, '#57c7e3');
  circ(ctx, 44, 462, 24, 'rgba(0,0,0,0)');
  ctx.beginPath();
  ctx.arc(44, 462, 24, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,40,70,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  line(ctx, 210, 520, 196, 442, '#2c2438', 4);
  poly(ctx, [[196, 442], [182, 486], [196, 478], [210, 486]], '#7b5ea7');

  // Pigeons pecking at crumbs (difference t-pigeon removes one).
  const pigeon = (x, y, flipP) => {
    ell(ctx, x, y, 17, 11, '#8a93a8');
    ell(ctx, x - 4 * flipP, y - 3, 10, 7, '#6d7690');
    circ(ctx, x + 15 * flipP, y - 10, 7.5, '#5d6a8a');
    poly(ctx, [[x + 21 * flipP, y - 10], [x + 29 * flipP, y - 7], [x + 21 * flipP, y - 5]], '#f28c28');
    circ(ctx, x + 17 * flipP, y - 12, 1.9, '#141830');
    poly(ctx, [[x - 15 * flipP, y - 2], [x - 30 * flipP, y - 9], [x - 27 * flipP, y + 3]], '#4d5872');
    line(ctx, x - 3, y + 10, x - 3, y + 17, '#d96a6a', 2.4);
    line(ctx, x + 5, y + 10, x + 5, y + 17, '#d96a6a', 2.4);
  };
  if (!on('t-pigeon')) pigeon(262, 478, 1);
  pigeon(316, 492, -1);
  pigeon(352, 474, 1);
  const rndCrumb = scatter(1201);
  for (let i = 0; i < 14; i++) circ(ctx, 240 + rndCrumb.range(0, 130), 496 + rndCrumb.range(0, 18), 2.2, '#e8d9ae');

  // Trolley with parcels at the right.
  rect(ctx, 516, 470, 72, 9, '#4a5578');
  circ(ctx, 528, 492, 11, '#141830');
  circ(ctx, 576, 492, 11, '#141830');
  line(ctx, 588, 470, 596, 428, '#4a5578', 5);
  crate(ctx, 520, 428, 62, 42, '#8a5a30');
  rr(ctx, 532, 398, 44, 32, 4, '#c9a86a');
  line(ctx, 554, 398, 554, 430, 'rgba(90,60,30,0.6)', 3);

  const v = ctx.createRadialGradient(300, 270, 250, 300, 270, 490);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,6,20,0.4)');
  rect(ctx, 0, 0, 600, 540, v);
}

// ---------------------------------------------------------------- scene 5
// Snow Village Fair — 12 differences.

function pine(ctx, x, y, s, tone = '#1f5d43') {
  rect(ctx, x - 5 * s, y - 26 * s, 10 * s, 28 * s, '#5a3a26');
  const tiers = [[64, 0], [50, 44], [36, 84], [22, 118]];
  tiers.forEach(([w, up]) => {
    poly(ctx, [[x - w * s, y - 18 * s - up * s], [x, y - 74 * s - up * s], [x + w * s, y - 18 * s - up * s]], tone);
    poly(ctx, [[x - w * 0.55 * s, y - 42 * s - up * s], [x, y - 74 * s - up * s], [x + w * 0.55 * s, y - 42 * s - up * s]],
      'rgba(255,255,255,0.75)');
  });
}

function paintSnow(ctx, on) {
  // Deep winter evening.
  rect(ctx, 0, 0, 600, 540, grad(ctx, 0, 0, 0, 540, [
    [0, '#16264d'], [0.42, '#2c4470'], [0.72, '#5a6fa0'], [1, '#dfe9f7'],
  ]));
  stars(ctx, 1301, 90, 220);
  glow(ctx, 66, 56, 70, '#dfeaff', 0.45);
  circ(ctx, 66, 56, 23, '#f2f6ff');
  circ(ctx, 58, 50, 5, '#d3def2');
  // Aurora ribbons, very faint.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-20, 70 + i * 26);
    ctx.bezierCurveTo(160, 20 + i * 30, 380, 120 + i * 22, 620, 44 + i * 30);
    ctx.lineTo(620, 84 + i * 30);
    ctx.bezierCurveTo(380, 156 + i * 22, 160, 60 + i * 30, -20, 108 + i * 26);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#7bd88f' : '#57c7e3';
    ctx.fill();
  }
  ctx.restore();
  // Far snowy hills and pine forest.
  poly(ctx, [[0, 330], [120, 272], [260, 312], [400, 268], [600, 322], [600, 400], [0, 400]], '#aebfe0');
  const rndPine = scatter(1401);
  for (let i = 0; i < 22; i++) {
    pine(ctx, rndPine.range(-10, 610), rndPine.range(322, 372), rndPine.range(0.42, 0.8), '#274a63');
  }

  // Ferris wheel silhouette, right of centre (difference s-cabin).
  const fx = 432;
  const fy = 196;
  const fr = 104;
  glow(ctx, fx, fy, 150, '#ffd9a0', 0.18);
  line(ctx, fx - 62, 392, fx, fy, '#1c2c4d', 9);
  line(ctx, fx + 62, 392, fx, fy, '#1c2c4d', 9);
  line(ctx, fx - 44, 340, fx + 44, 340, '#1c2c4d', 6);
  ctx.beginPath();
  ctx.arc(fx, fy, fr, 0, Math.PI * 2);
  ctx.strokeStyle = '#46639c';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fx, fy, fr - 26, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(110,145,205,0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();
  const cabinCols = ['#d93b3b', '#ffb53a', '#57c7e3', '#ff7ab0', '#7bd88f', '#c39bd3', '#f28c28', '#3ddc97'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2 + 0.0;
    const cxp = fx + Math.cos(a) * fr;
    const cyp = fy + Math.sin(a) * fr;
    line(ctx, fx, fy, cxp, cyp, 'rgba(110,145,205,0.9)', 5);
    // Bulbs along each spoke.
    for (let b = 1; b <= 3; b++) {
      circ(ctx, fx + Math.cos(a) * fr * (b / 4), fy + Math.sin(a) * fr * (b / 4), 3.4,
        b % 2 ? '#ffd166' : '#ff9eb5');
    }
    // Cabin hanging below its rim point. Cabin 1 sits near (432, 140) after
    // the hang offset when i=0 gives the top point (432, 92)... so the
    // recoloured cabin is i=1's neighbour; we instead recolour the cabin
    // whose centre lands closest to the difference marker below.
    let col = cabinCols[i];
    const cabX = cxp;
    const cabY = cyp + 20;
    if (on('s-cabin') && Math.hypot(cabX - 432, cabY - 140) < 60) col = '#1fb6a6';
    line(ctx, cxp, cyp, cabX, cabY - 12, '#1c2c4d', 3.5);
    rr(ctx, cabX - 17, cabY - 12, 34, 27, 7, col);
    rect(ctx, cabX - 17, cabY - 12, 34, 8, 'rgba(255,255,255,0.85)');
    rr(ctx, cabX - 10, cabY - 2, 20, 12, 3, '#ffe9b0');
  }
  circ(ctx, fx, fy, 13, '#ffb53a');
  circ(ctx, fx, fy, 7, '#fff0c8');

  // Cottages, left and centre-left.
  const cottage = (x, y, w, h, wall, roof, litWindows, seed) => {
    rect(ctx, x, y, w, h, wall);
    poly(ctx, [[x - 12, y + 4], [x + w / 2, y - h * 0.52], [x + w + 12, y + 4]], roof);
    poly(ctx, [[x - 12, y + 4], [x + w / 2, y - h * 0.52], [x + w + 12, y + 4],
      [x + w - 6, y + 4], [x + w / 2, y - h * 0.52 + 15], [x + 6, y + 4]], 'rgba(255,255,255,0.9)');
    rect(ctx, x + w * 0.66, y - h * 0.52, 16, 40, '#7a4a3a');
    rect(ctx, x + w * 0.66 - 2, y - h * 0.52 - 6, 20, 8, '#ffffff');
    const cols = Math.max(2, Math.floor(w / 44));
    for (let i = 0; i < cols; i++) {
      const wx = x + 14 + i * ((w - 40) / Math.max(1, cols - 1));
      const lit = litWindows.includes(i);
      if (lit) glow(ctx, wx + 11, y + 42, 34, '#ffca6a', 0.45);
      rr(ctx, wx, y + 28, 22, 28, 3, lit ? '#ffd98a' : '#2c3e5e');
      line(ctx, wx + 11, y + 28, wx + 11, y + 56, 'rgba(70,40,30,0.7)', 2.5);
      line(ctx, wx, y + 42, wx + 22, y + 42, 'rgba(70,40,30,0.7)', 2.5);
      rect(ctx, wx - 2, y + 56, 26, 5, '#ffffff');
    }
    rr(ctx, x + w / 2 - 14, y + h - 52, 28, 52, 12, '#5a3a26');
    circ(ctx, x + w / 2 + 7, y + h - 26, 3.4, '#ffd166');
    void seed;
  };
  // Difference s-window lights the left cottage's first window (92, 252).
  cottage(36, 222, 132, 128, '#8a4a5a', '#5d2f42', on('s-window') ? [0, 2] : [2], 1501);
  cottage(150, 252, 116, 108, '#4a6a8a', '#2f4a63', [1], 1502);
  // Chimney smoke (difference s-smoke adds a puff near 182, 146).
  const smoke = (x, y, s, alpha) => {
    ell(ctx, x, y, 17 * s, 12 * s, `rgba(240,246,255,${alpha})`);
    ell(ctx, x + 13 * s, y - 7 * s, 13 * s, 10 * s, `rgba(240,246,255,${alpha})`);
    ell(ctx, x - 12 * s, y - 5 * s, 11 * s, 8 * s, `rgba(240,246,255,${alpha})`);
  };
  smoke(238, 196, 0.8, 0.75);
  smoke(254, 172, 1, 0.6);
  if (on('s-smoke')) smoke(182, 146, 1.15, 0.9);
  smoke(126, 150, 0.85, 0.65);
  smoke(144, 126, 1.05, 0.5);

  // String lights sweeping across the fair (difference s-lights: one dark).
  const lightString = (x0, y0, x1, y1, sag, darkIndex = -1) => {
    curve(ctx, x0, y0, (x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1, 'rgba(16,24,48,0.85)', 2.5);
    const cols = ['#ffd166', '#ff7ab0', '#57c7e3', '#7bd88f', '#ffb53a'];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
      line(ctx, bx, by, bx, by + 8, 'rgba(16,24,48,0.85)', 2);
      if (i === darkIndex) {
        circ(ctx, bx, by + 15, 6.5, '#3a4666');
      } else {
        glow(ctx, bx, by + 15, 22, cols[i % cols.length], 0.4);
        circ(ctx, bx, by + 15, 6.5, cols[i % cols.length]);
        circ(ctx, bx - 2, by + 12, 2.2, '#ffffff');
      }
    }
  };
  // Bulb 5 lands near (298, 100).
  lightString(6, 58, 596, 52, 66, on('s-lights') ? 5 : -1);
  lightString(20, 150, 330, 138, 44);

  // Snowy ground with drifts and a trampled path.
  rect(ctx, 0, 392, 600, 148, grad(ctx, 0, 392, 0, 540, [[0, '#eef4fc'], [1, '#c3d4ee']]));
  ell(ctx, 90, 404, 130, 22, '#f7fbff');
  ell(ctx, 470, 398, 150, 24, '#f7fbff');
  poly(ctx, [[236, 540], [292, 404], [352, 404], [430, 540]], '#d9e5f6');
  const rndPrint = scatter(1601);
  for (let i = 0; i < 22; i++) {
    ell(ctx, 300 + rndPrint.range(-46, 74), 420 + rndPrint.range(0, 108), 7, 3.6, 'rgba(150,175,215,0.55)',
      rndPrint.range(-0.5, 0.5));
  }

  // The great fair tree (difference s-star removes its star).
  pine(ctx, 242, 438, 1.55, '#1f5d43');
  const rndBauble = scatter(1701);
  const baubleCols = ['#d93b3b', '#ffd166', '#57c7e3', '#ff7ab0', '#c39bd3'];
  for (let i = 0; i < 26; i++) {
    const t = rndBauble.next();
    const by = 438 - 30 - t * 210;
    const spread = 88 * (1 - t * 0.78);
    const bx = 242 + rndBauble.range(-spread, spread);
    circ(ctx, bx, by, rndBauble.range(4.5, 7.5), baubleCols[i % baubleCols.length]);
    circ(ctx, bx - 2, by - 2, 1.8, 'rgba(255,255,255,0.8)');
  }
  // Garland spiral.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 3;
  for (let gLine = 0; gLine < 4; gLine++) {
    const gy = 392 - gLine * 48;
    const gw = 84 - gLine * 17;
    ctx.beginPath();
    ctx.moveTo(242 - gw, gy);
    ctx.quadraticCurveTo(242, gy + 26, 242 + gw, gy);
    ctx.stroke();
  }
  ctx.restore();
  if (!on('s-star')) {
    glow(ctx, 242, 222, 40, '#ffd166', 0.55);
    ctx.save();
    ctx.translate(242, 222);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 ? 8 : 19;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.restore();
  }
  // Gifts under the tree (difference s-gift recolours the big one).
  const gift = (x, y, w, h, box, ribbon) => {
    ell(ctx, x + w / 2, y + h + 3, w / 2, 5, 'rgba(120,150,200,0.4)');
    rect(ctx, x, y, w, h, box);
    rect(ctx, x - 3, y - 8, w + 6, 11, box);
    rect(ctx, x + w / 2 - 4, y - 8, 8, h + 8, ribbon);
    ell(ctx, x + w / 2 - 9, y - 14, 10, 6, ribbon, -0.5);
    ell(ctx, x + w / 2 + 9, y - 14, 10, 6, ribbon, 0.5);
  };
  gift(228, 436, 68, 46, on('s-gift') ? '#8e5bd6' : '#2e9e5b', '#ffd166');
  gift(184, 462, 44, 34, '#d93b3b', '#ffffff');
  gift(306, 468, 40, 30, '#2a7fd4', '#ffd166');

  // Cocoa stall, centre (difference s-sign: price 4 becomes 6).
  rect(ctx, 300, 330, 9, 96, '#5a3a26');
  rect(ctx, 372, 330, 9, 96, '#5a3a26');
  awning(ctx, 290, 288, 104, 40, '#2a7f8f', '#fff1d6', 'stripes');
  rect(ctx, 296, 392, 92, 40, '#7a4a26');
  rect(ctx, 292, 384, 100, 12, '#8a5a30');
  // Steaming mugs and a cocoa pot.
  for (let i = 0; i < 3; i++) {
    rr(ctx, 306 + i * 30, 362, 20, 22, 4, ['#d93b3b', '#ffb53a', '#57c7e3'][i]);
    curve(ctx, 316 + i * 30, 358, 310 + i * 30, 346, 318 + i * 30, 336, 'rgba(255,255,255,0.8)', 2.6);
  }
  rr(ctx, 318, 308, 48, 36, 6, '#fdf6df');
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(318, 308, 48, 36, 6);
  ctx.stroke();
  text(ctx, on('s-sign') ? '6' : '4', 342, 327, 24, '#b23a48');
  text(ctx, 'COCOA', 342, 282, 14, '#ffe9b0', 'center', 'bold', 'Verdana, sans-serif');

  // Fair stall, right (difference s-awning swaps its pattern), with wreath.
  rect(ctx, 420, 392, 10, 88, '#5a3a26');
  rect(ctx, 548, 392, 10, 88, '#5a3a26');
  rect(ctx, 426, 398, 128, 76, 'rgba(38,28,58,0.9)');
  awning(ctx, 408, 322, 164, 52, '#c93b4a', '#fff1d6', on('s-awning') ? 'stripes' : 'dots');
  rect(ctx, 414, 452, 152, 34, '#7a4a26');
  rect(ctx, 410, 442, 160, 14, '#8a5a30');
  jars(ctx, 432, 442, 4, ['#d93b3b', '#ffb53a', '#7bd88f', '#ff7ab0'], 1801);
  // Gingerbread hearts hanging in the stall.
  for (let i = 0; i < 3; i++) {
    const hx = 452 + i * 40;
    line(ctx, hx, 386, hx, 402, 'rgba(240,230,200,0.7)', 2);
    ctx.save();
    ctx.translate(hx, 414);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-20, -4, -11, -20, 0, -9);
    ctx.bezierCurveTo(11, -20, 20, -4, 0, 12);
    ctx.fillStyle = '#a85f3a';
    ctx.fill();
    ctx.restore();
    circ(ctx, hx, 410, 3, '#ffffff');
  }
  // Wreath on the stall post (difference s-wreath recolours its bow).
  circ(ctx, 522, 256, 27, '#1f5d43');
  circ(ctx, 522, 256, 15, '#2c4470');
  const rndWreath = scatter(1901);
  for (let i = 0; i < 14; i++) {
    const a = rndWreath.range(0, Math.PI * 2);
    circ(ctx, 522 + Math.cos(a) * 21, 256 + Math.sin(a) * 21, 4, i % 3 ? '#d93b3b' : '#ffd166');
  }
  const bow = on('s-wreath') ? '#ffd166' : '#d93b3b';
  ell(ctx, 512, 282, 11, 7, bow, -0.5);
  ell(ctx, 532, 282, 11, 7, bow, 0.5);
  circ(ctx, 522, 282, 5, bow);
  line(ctx, 522, 222, 522, 196, 'rgba(16,24,48,0.8)', 2.5);

  // Snowman, left foreground (difference s-scarf recolours his scarf).
  ell(ctx, 140, 496, 56, 11, 'rgba(140,170,215,0.5)');
  circ(ctx, 140, 462, 40, '#f7fbff');
  circ(ctx, 140, 402, 29, '#ffffff');
  circ(ctx, 140, 356, 21, '#ffffff');
  ell(ctx, 128, 448, 16, 26, 'rgba(190,210,240,0.5)');
  circ(ctx, 140, 398, 3.6, '#2c3550');
  circ(ctx, 140, 416, 3.6, '#2c3550');
  circ(ctx, 133, 352, 3, '#2c3550');
  circ(ctx, 148, 352, 3, '#2c3550');
  poly(ctx, [[140, 358], [168, 363], [140, 366]], '#f28c28');
  ctx.beginPath();
  ctx.arc(140, 364, 9, Math.PI * 0.15, Math.PI * 0.85);
  ctx.strokeStyle = '#2c3550';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  circ(ctx, 124, 362, 5.5, 'rgba(255,150,170,0.65)');
  circ(ctx, 157, 362, 5.5, 'rgba(255,150,170,0.65)');
  // Top hat.
  rect(ctx, 122, 316, 37, 26, '#2c3550');
  ell(ctx, 140, 343, 30, 7, '#2c3550');
  rect(ctx, 122, 334, 37, 8, '#d93b3b');
  // Scarf with fringe.
  const scarf = on('s-scarf') ? '#2a7fd4' : '#d93b3b';
  ctx.beginPath();
  ctx.arc(140, 380, 22, Math.PI * 0.05, Math.PI * 0.95);
  ctx.strokeStyle = scarf;
  ctx.lineWidth = 13;
  ctx.stroke();
  rect(ctx, 152, 384, 15, 44, scarf);
  for (let i = 0; i < 4; i++) line(ctx, 154 + i * 4, 428, 154 + i * 4, 438, scarf, 2.6);
  // Twig arms, one waving.
  line(ctx, 114, 404, 74, 372, '#5a3a26', 5);
  line(ctx, 84, 380, 70, 362, '#5a3a26', 3.5);
  line(ctx, 166, 404, 204, 384, '#5a3a26', 5);
  line(ctx, 194, 390, 208, 372, '#5a3a26', 3.5);

  // Wooden sled (difference s-sled removes it).
  if (!on('s-sled')) {
    ell(ctx, 518, 502, 58, 8, 'rgba(140,170,215,0.5)');
    curve(ctx, 466, 494, 540, 494, 566, 472, '#8a4a2c', 6);
    curve(ctx, 466, 482, 538, 482, 560, 462, '#a85f3a', 5);
    for (let i = 0; i < 5; i++) rect(ctx, 476 + i * 17, 462, 13, 8, '#c97e4a');
    rect(ctx, 474, 470, 84, 6, '#8a4a2c');
    line(ctx, 486, 470, 486, 486, '#6b3a20', 5);
    line(ctx, 540, 470, 540, 486, '#6b3a20', 5);
    curve(ctx, 562, 466, 540, 446, 516, 452, '#d93b3b', 3.5);
  }

  // Snow rabbit by the path (difference s-rabbit, right panel only).
  if (on('s-rabbit')) {
    ell(ctx, 382, 502, 34, 7, 'rgba(140,170,215,0.5)');
    ell(ctx, 382, 478, 27, 21, '#ffffff');
    circ(ctx, 404, 462, 15, '#ffffff');
    ell(ctx, 398, 430, 6.5, 21, '#ffffff', -0.16);
    ell(ctx, 412, 432, 6.5, 20, '#ffffff', 0.2);
    ell(ctx, 398, 432, 3, 14, '#ff9eb5', -0.16);
    ell(ctx, 412, 434, 3, 13, '#ff9eb5', 0.2);
    circ(ctx, 408, 460, 2.8, '#2c3550');
    circ(ctx, 417, 466, 2.8, '#ff9eb5');
    circ(ctx, 356, 470, 10, '#ffffff');
    ell(ctx, 392, 498, 15, 6, '#eef4fc');
  }

  // Fairgoers in bright coats.
  const fairgoer = (x, y, s, coat, hat) => {
    ell(ctx, x, y + 3, 19 * s, 5 * s, 'rgba(140,170,215,0.55)');
    poly(ctx, [[x - 16 * s, y], [x - 11 * s, y - 54 * s], [x + 11 * s, y - 54 * s], [x + 16 * s, y]], coat);
    circ(ctx, x, y - 63 * s, 11.5 * s, '#e8b48c');
    ctx.beginPath();
    ctx.arc(x, y - 66 * s, 12.5 * s, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = hat;
    ctx.fill();
    circ(ctx, x, y - 80 * s, 5 * s, '#ffffff');
    rect(ctx, x - 13 * s, y - 68 * s, 26 * s, 6 * s, hat);
    line(ctx, x - 10 * s, y - 40 * s, x + 10 * s, y - 40 * s, 'rgba(255,255,255,0.75)', 5 * s);
  };
  fairgoer(66, 526, 0.95, '#d93b3b', '#2a7fd4');
  fairgoer(348, 532, 0.85, '#2a9d8f', '#ffd166');
  fairgoer(596, 520, 0.8, '#8e5bd6', '#ff7ab0');

  // Falling snow, identical in both panels.
  const rndSnow = scatter(2001);
  for (let i = 0; i < 130; i++) {
    ctx.save();
    ctx.globalAlpha = rndSnow.range(0.35, 0.95);
    circ(ctx, rndSnow.range(0, 600), rndSnow.range(0, 540), rndSnow.range(1.2, 3.4), '#ffffff');
    ctx.restore();
  }
  const v = ctx.createRadialGradient(300, 270, 255, 300, 270, 490);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,16,44,0.32)');
  rect(ctx, 0, 0, 600, 540, v);
}

// ---------------------------------------------------------------- registry

const SCENES = [
  {
    name: 'Lantern Market at Dusk',
    short: 'Lantern Market',
    blurb: 'Fruit stalls, paper lanterns and one very sleepy cat.',
    paint: paintMarket,
    accent: '#ffb53a',
  },
  {
    name: 'Harbor Dawn',
    short: 'Harbor Dawn',
    blurb: 'First light, fishing boats and a lighthouse waking up.',
    paint: paintHarbor,
    accent: '#57c7e3',
  },
  {
    name: 'The Glasshouse',
    short: 'The Glasshouse',
    blurb: 'Orchids, butterflies and a watering can with ideas.',
    paint: paintGlasshouse,
    accent: '#7bd88f',
  },
  {
    name: 'Night Train Platform',
    short: 'Night Train',
    blurb: 'Steam, pigeons and the 9:08 to somewhere warm.',
    paint: paintTrain,
    accent: '#c39bd3',
  },
  {
    name: 'Snow Village Fair',
    short: 'Snow Fair',
    blurb: 'A ferris wheel, cocoa, and twelve things out of place.',
    paint: paintSnow,
    accent: '#ff9eb5',
  },
];

Object.assign(window.Twins, { SCENES });
})();
