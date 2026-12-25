/**
 * The miniatures in the middle of each clock, painted on a canvas. Each story has two
 * sides, and each side has a picture for before and after. Coordinates run from -1 to 1
 * with y pointing down. All of it is our choice.
 */
import { seeded } from '../../stage/random';

type Pen = CanvasRenderingContext2D;
type Painting = (p: Pen) => void;

const GOLD = '#e8b552';
const TAU = Math.PI * 2;

function shape(p: Pen, fill: string | CanvasGradient, draw: () => void, line = 0.008, ink = GOLD) {
  p.beginPath();
  draw();
  p.fillStyle = fill;
  p.fill();
  if (line) {
    p.lineWidth = line;
    p.strokeStyle = ink;
    p.stroke();
  }
}

const circle = (p: Pen, x: number, y: number, r: number, fill: string, line = 0) =>
  shape(p, fill, () => p.arc(x, y, r, 0, TAU), line);

const poly = (p: Pen, fill: string, points: [number, number][], line = 0.008) =>
  shape(
    p,
    fill,
    () => {
      points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
    },
    line,
  );

function stroke(p: Pen, ink: string, width: number, draw: () => void) {
  p.beginPath();
  draw();
  p.lineWidth = width;
  p.strokeStyle = ink;
  p.lineCap = 'round';
  p.stroke();
}

function glow(p: Pen, x: number, y: number, r: number, color: string) {
  const g = p.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  p.fillStyle = g;
  p.fillRect(x - r, y - r, r * 2, r * 2);
}

function sky(p: Pen, top: string, low: string, to = 0.5) {
  const g = p.createLinearGradient(0, -1, 0, to);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  p.fillStyle = g;
  p.fillRect(-1, -1, 2, 2);
}

function stars(p: Pen, count: number, seed: number, bottom = 0.1) {
  const random = seeded(seed);
  for (let i = 0; i < count; i++)
    circle(
      p,
      random() * 2 - 1,
      random() * (1 + bottom) - 1,
      0.004 + random() ** 3 * 0.012,
      'rgba(255,240,205,0.85)',
    );
}

/** A range of soft hills whose crest wanders around `y`. */
function hills(p: Pen, y: number, height: number, fill: string, seed: number, line = 0.008) {
  const random = seeded(seed);
  p.beginPath();
  p.moveTo(-1, 1);
  p.lineTo(-1, y);
  let x = -1;
  while (x < 1) {
    const w = 0.3 + random() * 0.35;
    const h = height * (0.4 + random() * 0.6);
    p.quadraticCurveTo(x + w / 2, y - h, x + w, y + (random() - 0.5) * height * 0.4);
    x += w;
  }
  p.lineTo(x, 1);
  p.closePath();
  p.fillStyle = fill;
  p.fill();
  if (line) {
    p.lineWidth = line;
    p.strokeStyle = GOLD;
    p.stroke();
  }
}

/** Rows of scalloped waves, the way water is drawn in miniatures. */
function water(p: Pen, top: number, deep: string, crest: string, size = 0.13, amp = 0.55) {
  p.fillStyle = deep;
  p.fillRect(-1, top, 2, 1 - top);
  for (let row = 0, y = top + size * 0.4; y < 1.1; row++, y += size * 0.62) {
    for (let x = -1.1 + (row % 2) * (size / 2); x < 1.1; x += size) {
      stroke(p, crest, 0.008, () =>
        p.arc(x, y, size / 2, Math.PI * (1 + 0.5 - amp / 2), Math.PI * (1.5 + amp / 2)),
      );
    }
  }
}

function tree(p: Pen, x: number, y: number, s: number, leaf = '#1d6a4a', lit = '#3f9a5c') {
  stroke(p, '#6b3a22', s * 0.12, () => {
    p.moveTo(x, y);
    p.quadraticCurveTo(x - s * 0.08, y - s * 0.4, x + s * 0.04, y - s * 0.7);
  });
  const random = seeded(Math.round(x * 97 + y * 31 + 500));
  for (let i = 0; i < 26; i++) {
    const a = random() * TAU;
    const r = Math.sqrt(random()) * s * 0.42;
    circle(
      p,
      x + Math.cos(a) * r * 1.15,
      y - s * 0.86 + Math.sin(a) * r * 0.75,
      s * 0.13,
      i % 3 ? leaf : lit,
    );
  }
}

function palm(p: Pen, x: number, y: number, s: number) {
  stroke(p, '#7a4a28', s * 0.07, () => {
    p.moveTo(x, y);
    p.quadraticCurveTo(x + s * 0.14, y - s * 0.55, x + s * 0.06, y - s);
  });
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.02 + (i / 6) * 0.96);
    stroke(p, i % 2 ? '#2f8a58' : '#1d6a4a', s * 0.06, () => {
      p.moveTo(x + s * 0.06, y - s);
      p.quadraticCurveTo(
        x + s * 0.06 + Math.cos(a) * s * 0.28,
        y - s + Math.sin(a) * s * 0.34,
        x + s * 0.06 + Math.cos(a) * s * 0.45,
        y - s + Math.sin(a) * s * 0.16 + s * 0.14,
      );
    });
  }
}

function dome(p: Pen, x: number, y: number, w: number, fill: string) {
  shape(p, fill, () => {
    p.moveTo(x - w / 2, y);
    p.bezierCurveTo(x - w * 0.7, y - w * 0.55, x - w * 0.1, y - w * 0.55, x, y - w * 0.85);
    p.bezierCurveTo(x + w * 0.1, y - w * 0.55, x + w * 0.7, y - w * 0.55, x + w / 2, y);
    p.closePath();
  });
  stroke(p, GOLD, w * 0.05, () => {
    p.moveTo(x, y - w * 0.85);
    p.lineTo(x, y - w * 1.05);
  });
}

function arch(p: Pen, x: number, y: number, w: number, h: number, fill: string) {
  shape(p, fill, () => {
    p.moveTo(x - w / 2, y);
    p.lineTo(x - w / 2, y - h + w / 2);
    p.quadraticCurveTo(x - w / 2, y - h + w * 0.05, x, y - h);
    p.quadraticCurveTo(x + w / 2, y - h + w * 0.05, x + w / 2, y - h + w / 2);
    p.lineTo(x + w / 2, y);
    p.closePath();
  });
}

function pavilion(p: Pen, x: number, y: number, w: number, h: number, wall: string, roof: string) {
  shape(p, wall, () => p.rect(x - w / 2, y - h, w, h));
  arch(p, x, y, w * 0.36, h * 0.72, '#2a1230');
  shape(p, '#c9402f', () => p.rect(x - w * 0.58, y - h - 0.04, w * 1.16, 0.05));
  dome(p, x, y - h - 0.04, w * 0.62, roof);
}

function hut(p: Pen, x: number, y: number, s: number) {
  shape(p, '#8a4a2a', () => p.rect(x - s * 0.34, y - s * 0.4, s * 0.68, s * 0.4));
  arch(p, x, y, s * 0.22, s * 0.32, '#1c0d14');
  poly(p, '#c98a3a', [
    [x - s * 0.52, y - s * 0.36],
    [x, y - s * 0.88],
    [x + s * 0.52, y - s * 0.36],
  ]);
  for (let i = -4; i <= 4; i++)
    stroke(p, '#7a4a1c', s * 0.015, () => {
      p.moveTo(x, y - s * 0.84);
      p.lineTo(x + i * s * 0.11, y - s * 0.38);
    });
}

/** A seated figure in plain silhouette, with no features. */
function sitter(p: Pen, x: number, y: number, s: number, cloth: string, skin = '#d99a6c') {
  shape(p, cloth, () => p.ellipse(x, y - s * 0.12, s * 0.46, s * 0.16, 0, 0, TAU));
  poly(p, cloth, [
    [x - s * 0.24, y - s * 0.16],
    [x - s * 0.15, y - s * 0.62],
    [x + s * 0.15, y - s * 0.62],
    [x + s * 0.24, y - s * 0.16],
  ]);
  circle(p, x, y - s * 0.78, s * 0.15, skin, 0.006);
  circle(p, x, y - s * 0.92, s * 0.075, '#1b1020');
}

function stander(p: Pen, x: number, y: number, s: number, cloth: string, skin = '#d99a6c') {
  poly(p, cloth, [
    [x - s * 0.2, y],
    [x - s * 0.12, y - s * 0.72],
    [x + s * 0.12, y - s * 0.72],
    [x + s * 0.2, y],
  ]);
  circle(p, x, y - s * 0.85, s * 0.12, skin, 0.006);
  circle(p, x, y - s * 0.95, s * 0.06, '#1b1020');
}

function lotus(p: Pen, x: number, y: number, s: number, inner = '#f7c9bd', outer = '#d65a74') {
  const petal = (a: number, len: number, wide: number, fill: string) => {
    p.save();
    p.translate(x, y);
    p.rotate(a);
    shape(p, fill, () => {
      p.moveTo(0, 0);
      p.quadraticCurveTo(-wide, -len * 0.55, 0, -len);
      p.quadraticCurveTo(wide, -len * 0.55, 0, 0);
    });
    p.restore();
  };
  for (let i = -4; i <= 4; i++) petal(i * 0.34, s * (1 - Math.abs(i) * 0.05), s * 0.24, outer);
  for (let i = -3; i <= 3; i++) petal(i * 0.27, s * 0.74, s * 0.2, inner);
}

function calf(p: Pen, x: number, y: number, s: number, hide: string, flip = 1) {
  p.save();
  p.translate(x, y);
  p.scale(flip, 1);
  for (const lx of [-0.3, -0.16, 0.16, 0.3])
    stroke(p, hide, s * 0.09, () => {
      p.moveTo(lx * s, -s * 0.34);
      p.lineTo(lx * s * 1.05, 0);
    });
  shape(p, hide, () => p.ellipse(0, -s * 0.42, s * 0.42, s * 0.22, 0, 0, TAU));
  shape(p, hide, () => p.ellipse(s * 0.46, -s * 0.66, s * 0.17, s * 0.12, 0.5, 0, TAU));
  stroke(p, GOLD, s * 0.035, () => {
    p.moveTo(s * 0.4, -s * 0.76);
    p.lineTo(s * 0.34, -s * 0.9);
  });
  circle(p, s * 0.5, -s * 0.68, s * 0.022, '#1b1020');
  p.restore();
}

function feather(p: Pen, x: number, y: number, s: number, lean: number) {
  p.save();
  p.translate(x, y);
  p.rotate(lean);
  stroke(p, GOLD, s * 0.025, () => {
    p.moveTo(0, 0);
    p.quadraticCurveTo(s * 0.06, -s * 0.5, 0, -s * 0.9);
  });
  shape(p, '#1f7a5c', () => p.ellipse(0, -s * 0.82, s * 0.16, s * 0.24, 0, 0, TAU));
  shape(p, '#2e6fb4', () => p.ellipse(0, -s * 0.84, s * 0.1, s * 0.14, 0, 0, TAU), 0.006);
  circle(p, 0, -s * 0.85, s * 0.055, '#111a4a');
  p.restore();
}

function cloud(p: Pen, x: number, y: number, s: number, fill: string) {
  for (const [dx, dy, r] of [
    [-0.7, 0.1, 0.3],
    [-0.3, -0.1, 0.42],
    [0.2, -0.04, 0.38],
    [0.65, 0.12, 0.27],
  ] as const)
    circle(p, x + dx * s, y + dy * s, r * s, fill);
}

function lamp(p: Pen, x: number, y: number, s: number) {
  glow(p, x, y - s, s * 3, 'rgba(255,180,70,0.6)');
  shape(p, '#b9772c', () => p.ellipse(x, y, s, s * 0.42, 0, 0, TAU));
  shape(p, '#ffd27a', () => {
    p.moveTo(x, y - s * 1.9);
    p.quadraticCurveTo(x + s * 0.55, y - s * 0.5, x, y - s * 0.3);
    p.quadraticCurveTo(x - s * 0.55, y - s * 0.5, x, y - s * 1.9);
  });
}

// ── The paintings ──────────────────────────────────────────────

const city =
  (after: boolean): Painting =>
  (p) => {
    sky(p, after ? '#16204f' : '#5a1f42', after ? '#4a6a9a' : '#e89046');
    if (after) stars(p, 40, 5, -0.3);
    circle(p, after ? 0.45 : -0.45, -0.45, 0.14, after ? '#e9e4d2' : '#ffd067');
    hills(p, 0.12, 0.34, after ? '#26365e' : '#7a3148', 3);
    if (after) {
      // A new city by the sea, and everything in it smaller.
      for (const [x, w] of [
        [-0.5, 0.2],
        [-0.22, 0.24],
        [0.1, 0.18],
        [0.36, 0.22],
      ] as const)
        pavilion(p, x, 0.42, w * 0.8, w * 0.85, '#d9c9a4', '#e8b552');
      water(p, 0.42, '#153a63', '#8fc3d6');
      palm(p, -0.72, 0.46, 0.3);
      palm(p, 0.68, 0.46, 0.34);
    } else {
      pavilion(p, -0.36, 0.42, 0.34, 0.4, '#e6cfa6', '#c9402f');
      pavilion(p, 0.04, 0.42, 0.46, 0.55, '#f0dcb4', '#e8b552');
      pavilion(p, 0.46, 0.42, 0.3, 0.34, '#e6cfa6', '#2e6fb4');
      hills(p, 0.48, 0.1, '#1f5a40', 8);
      palm(p, -0.72, 0.62, 0.85);
      palm(p, 0.74, 0.64, 0.95);
      tree(p, -0.3, 0.82, 0.3);
      tree(p, 0.36, 0.84, 0.34);
    }
  };

const court =
  (stilled: boolean): Painting =>
  (p) => {
    sky(p, '#120f3c', '#7b4a8c', 0.9);
    stars(p, 90, 11, 0.6);
    glow(p, 0, -0.1, 0.9, stilled ? 'rgba(255,214,140,0.85)' : 'rgba(255,190,120,0.55)');
    for (let i = 1; i <= (stilled ? 1 : 5); i++)
      stroke(p, `rgba(255,226,160,${0.5 - i * 0.07})`, 0.012, () =>
        p.arc(0, -0.08, 0.2 + i * 0.13, 0, TAU),
      );
    lotus(p, 0, 0.3, 0.5);
    circle(p, 0, -0.14, 0.09, '#fff1cc');
    // The singers, one on each side.
    for (const side of [-1, 1]) {
      cloud(p, side * 0.62, 0.45, 0.24, '#e8ddf0');
      sitter(p, side * 0.62, 0.43, 0.3, side < 0 ? '#2e8a7a' : '#c4527a');
      stroke(p, '#c98a3a', 0.03, () => {
        p.moveTo(side * 0.72, 0.36);
        p.lineTo(side * 0.45, 0.14);
      });
      circle(p, side * 0.72, 0.36, 0.055, '#c98a3a', 0.008);
    }
    cloud(p, -0.2, 0.86, 0.4, '#b9a8d0');
    cloud(p, 0.4, 0.92, 0.4, '#8f7fb4');
    sitter(p, -0.05, 0.74, 0.3, '#c9402f');
    stander(p, 0.22, 0.74, 0.34, '#2e6fb4');
  };

const meadow =
  (after: boolean): Painting =>
  (p) => {
    sky(p, '#1f5f9a', '#f2d9a0');
    circle(p, 0.1, -0.62, 0.11, '#ffe39a', 0.01);
    hills(p, -0.06, 0.3, '#2c7a5a', 21);
    hills(p, 0.2, 0.18, '#3f9a5c', 22);
    tree(p, -0.55, 0.34, 0.66);
    tree(p, 0.64, 0.22, 0.5);
    water(p, 0.66, '#1c4f84', '#9fd0d8', 0.11);
    for (const [x, y, hide, flip] of [
      [-0.42, 0.34, '#efe6d2', 1],
      [0.38, 0.32, '#9a5a34', -1],
      [0.62, 0.5, '#d8b48a', -1],
    ] as const)
      calf(p, x, y, 0.28, hide, flip);
    // The boys sit in a ring around their friend, marked by his feather and flute.
    const cloths = ['#c9402f', '#2e6fb4', '#e8b552', '#c4527a', '#2e8a7a', '#f0dcb4', '#6b4a9a'];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.35;
      sitter(p, Math.cos(a) * 0.36, 0.52 + Math.sin(a) * 0.14, 0.2, cloths[i]!);
    }
    glow(p, 0, 0.42, 0.28, 'rgba(255,230,150,0.9)');
    sitter(p, 0, 0.57, 0.26, '#f2c33c', '#3f5fb0');
    feather(p, 0.02, 0.33, 0.16, 0.25);
    stroke(p, '#8a4a1c', 0.022, () => {
      p.moveTo(-0.12, 0.42);
      p.lineTo(0.14, 0.39);
    });
    if (after) {
      const random = seeded(40);
      for (let i = 0; i < 46; i++)
        circle(
          p,
          random() * 1.8 - 0.9,
          0.05 + random() * 0.6,
          0.012,
          i % 2 ? '#f7a8a0' : '#fff1cc',
        );
    }
  };

const hidden = (p: Pen) => {
  sky(p, '#140f34', '#4a3a7a', 0.9);
  stars(p, 70, 31, 0.7);
  lotus(p, 0, -0.22, 0.36);
  glow(p, 0, -0.42, 0.35, 'rgba(255,220,150,0.8)');
  cloud(p, 0, 0.5, 0.72, '#cfc4e4');
  calf(p, -0.34, 0.4, 0.3, '#efe6d2');
  calf(p, 0.34, 0.42, 0.3, '#9a5a34', -1);
  for (const [x, c] of [
    [-0.3, '#c9402f'],
    [-0.04, '#2e6fb4'],
    [0.24, '#e8b552'],
  ] as const) {
    shape(p, c, () => p.ellipse(x, 0.57, 0.15, 0.055, 0, 0, TAU));
    circle(p, x - 0.16, 0.55, 0.045, '#d99a6c', 0.006);
  }
};

const palace =
  (later: boolean): Painting =>
  (p) => {
    sky(p, later ? '#3a1a4a' : '#1f4f8a', later ? '#c8684a' : '#f0d49a');
    hills(p, 0.1, 0.3, later ? '#5a2a4a' : '#4a7a7a', 51);
    p.fillStyle = later ? '#3a1d20' : '#7a3a24';
    p.fillRect(-1, 0.45, 2, 0.6);
    pavilion(p, 0, 0.46, 0.64, 0.56, '#f0dcb4', '#e8b552');
    pavilion(p, -0.56, 0.46, 0.28, 0.34, '#e6cfa6', '#c9402f');
    pavilion(p, 0.56, 0.46, 0.28, 0.34, '#e6cfa6', '#c9402f');
    stroke(p, GOLD, 0.014, () => {
      p.moveTo(-0.72, 0.1);
      p.lineTo(-0.72, -0.42);
    });
    poly(p, '#c9402f', [
      [-0.72, -0.42],
      [-0.42, -0.34],
      [-0.72, -0.26],
    ]);
    tree(p, 0.72, 0.62, 0.4);
    stander(p, -0.2, 0.74, 0.34, '#c9402f');
    stander(p, 0.22, 0.74, 0.3, '#2e8a7a');
    stander(p, 0.42, 0.78, 0.28, '#2e6fb4');
  };

const snow = (p: Pen) => {
  sky(p, '#101a3a', '#8a92a8');
  stars(p, 25, 61, -0.5);
  poly(p, '#59648a', [
    [-1, 0.3],
    [-0.5, -0.45],
    [-0.15, 0.05],
    [0.2, -0.6],
    [0.8, 0.1],
    [1, -0.05],
    [1, 1],
    [-1, 1],
  ]);
  poly(
    p,
    '#e8ecf4',
    [
      [-0.66, -0.21],
      [-0.5, -0.45],
      [-0.34, -0.22],
      [-0.44, -0.24],
      [-0.52, -0.17],
    ],
    0,
  );
  poly(
    p,
    '#e8ecf4',
    [
      [0.0, -0.3],
      [0.2, -0.6],
      [0.42, -0.35],
      [0.28, -0.38],
      [0.17, -0.27],
    ],
    0,
  );
  hills(p, 0.45, 0.14, '#4a3f48', 62);
  // People, beasts and trees, all grown small.
  for (const x of [-0.62, -0.46, 0.34, 0.52, 0.68]) tree(p, x, 0.64, 0.14, '#4a6a4a', '#6a8a5a');
  calf(p, 0.2, 0.72, 0.13, '#b89878');
  stander(p, 0.02, 0.73, 0.12, '#9a5a4a');
  stander(p, -0.1, 0.75, 0.11, '#5a6a8a');
  stander(p, -0.4, 0.82, 0.62, '#c9402f');
};

const watch = (p: Pen) => {
  sky(p, '#1a1650', '#c96a58', 0.9);
  stars(p, 60, 71, 0.1);
  for (const [x, y, s] of [
    [-0.55, -0.35, 0.28],
    [0.55, -0.5, 0.22],
    [0.5, 0.1, 0.26],
  ] as const)
    cloud(p, x, y, s, 'rgba(240,220,230,0.75)');
  cloud(p, 0, 0.66, 0.8, '#d8c0d4');
  cloud(p, -0.3, 0.9, 0.55, '#b89ac0');
  cloud(p, 0.4, 0.92, 0.55, '#9a80b0');
  glow(p, 0, 0, 0.55, 'rgba(255,200,110,0.6)');
  stander(p, 0, 0.55, 0.86, '#c9402f');
  stroke(p, GOLD, 0.026, () => p.arc(0.18, 0.02, 0.42, -1.15, 1.15));
  stroke(p, '#f4ead2', 0.007, () => {
    p.moveTo(0.35, -0.36);
    p.lineTo(0.35, 0.4);
  });
};

const cave = (p: Pen) => {
  sky(p, '#0c1030', '#2a2a55');
  stars(p, 40, 72, -0.2);
  hills(p, -0.15, 0.55, '#3a2c44', 73);
  shape(
    p,
    '#0d0712',
    () => {
      p.moveTo(-0.78, 0.62);
      p.bezierCurveTo(-0.8, -0.5, 0.8, -0.5, 0.78, 0.62);
      p.closePath();
    },
    0.016,
  );
  shape(p, '#6a4a38', () => p.rect(-0.66, 0.42, 1.32, 0.12));
  // Asleep, on his side.
  shape(p, '#c9402f', () => p.ellipse(0.08, 0.34, 0.42, 0.11, 0, 0, TAU));
  circle(p, -0.4, 0.31, 0.09, '#d99a6c', 0.006);
  lamp(p, 0.56, 0.38, 0.05);
  hills(p, 0.74, 0.12, '#241a30', 74);
};

const hermitage: Painting = (p) => {
  sky(p, '#2a2a66', '#f09a58');
  circle(p, -0.5, -0.12, 0.13, '#ffd27a');
  hills(p, 0.1, 0.22, '#4a3458', 81);
  hills(p, 0.3, 0.1, '#2a5a44', 82);
  tree(p, 0.55, 0.45, 0.8);
  hut(p, -0.34, 0.45, 0.6);
  water(p, 0.66, '#20406a', '#e8a878', 0.11);
  shape(p, '#8a3a24', () => p.rect(0.08, 0.5, 0.2, 0.08));
  lamp(p, 0.18, 0.5, 0.07);
  sitter(p, -0.08, 0.62, 0.3, '#e8a24a');
};

const storm = (p: Pen) => {
  sky(p, '#070a1e', '#2a3a66', 0.3);
  cloud(p, -0.4, -0.62, 0.55, '#232b4e');
  cloud(p, 0.45, -0.5, 0.5, '#1b2242');
  stroke(p, '#e9e4ff', 0.012, () => {
    p.moveTo(0.34, -0.42);
    p.lineTo(0.26, -0.2);
    p.lineTo(0.36, -0.18);
    p.lineTo(0.28, 0.04);
  });
  water(p, 0.04, '#0d2246', '#5a86b4', 0.34, 0.8);
  sitter(p, -0.2, 0.3, 0.2, '#e8a24a');
};

const leaf = (p: Pen) => {
  sky(p, '#0b1033', '#4a5a8a', 0.3);
  stars(p, 80, 91, -0.1);
  water(p, 0.2, '#0f2a55', '#6fa8c8', 0.2, 0.45);
  glow(p, 0, 0.1, 0.8, 'rgba(255,222,140,0.75)');
  shape(
    p,
    '#2f8a52',
    () => {
      p.moveTo(-0.66, 0.22);
      p.bezierCurveTo(-0.45, 0.68, 0.4, 0.68, 0.56, 0.32);
      p.quadraticCurveTo(0.66, 0.22, 0.78, 0.0);
      p.bezierCurveTo(0.45, 0.14, 0.1, -0.02, -0.66, 0.22);
    },
    0.014,
  );
  stroke(p, '#9ad08a', 0.008, () => {
    p.moveTo(-0.62, 0.24);
    p.quadraticCurveTo(0.1, 0.42, 0.74, 0.03);
  });
  for (let i = 0; i < 6; i++)
    stroke(p, '#7ab870', 0.005, () => {
      const x = -0.4 + i * 0.17;
      p.moveTo(x, 0.31 - Math.abs(i - 3) * 0.008);
      p.quadraticCurveTo(x + 0.08, 0.4, x + 0.12, 0.47 - i * 0.012);
    });
  // The child is drawn as a small curled light with a feather.
  glow(p, -0.02, 0.2, 0.3, 'rgba(255,245,200,1)');
  shape(p, '#ffe9b0', () => p.ellipse(0.02, 0.24, 0.17, 0.09, -0.15, 0, TAU));
  circle(p, -0.14, 0.19, 0.075, '#fff4d0', 0.007);
  stroke(p, '#e8b552', 0.035, () => p.arc(0.08, 0.2, 0.11, -1.2, 1.4));
  feather(p, -0.15, 0.13, 0.17, -0.25);
};

const dying = (p: Pen) => {
  sky(p, '#1b1844', '#b06a6a');
  stars(p, 25, 101, -0.4);
  hills(p, 0.1, 0.4, '#35405e', 102);
  hills(p, 0.42, 0.2, '#2a4a3a', 103);
  hut(p, 0, 0.55, 0.85);
  tree(p, -0.6, 0.66, 0.44);
  tree(p, 0.64, 0.6, 0.38);
  lamp(p, -0.12, 0.68, 0.055);
  lamp(p, 0.12, 0.68, 0.055);
};

const thrones =
  (old: boolean): Painting =>
  (p) => {
    sky(p, '#5a1838', '#a03a3a', 1);
    for (const x of [-0.66, 0, 0.66]) {
      arch(p, x, 0.55, 0.6, 1.26, '#f0dcb4');
      arch(p, x, 0.55, 0.48, 1.14, old ? '#2a3a6a' : '#1f6a8a');
    }
    circle(p, 0, -0.34, 0.09, old ? '#e9e4d2' : '#ffd067');
    p.fillStyle = '#7a2034';
    p.fillRect(-1, 0.55, 2, 0.5);
    stroke(p, GOLD, 0.016, () => {
      p.moveTo(-1, 0.55);
      p.lineTo(1, 0.55);
    });
    for (const side of [-1, 1]) {
      shape(p, '#e8b552', () => p.rect(side * 0.24 - 0.2, 0.42, 0.4, 0.22));
      arch(p, side * 0.24, 0.42, 0.34, 0.54, '#c9402f');
      sitter(p, side * 0.24, 0.46, 0.4, side < 0 ? '#2e6fb4' : '#2e8a7a');
      if (old) stroke(p, '#f7a8a0', 0.03, () => p.arc(side * 0.24, 0.2, 0.11, 0.3, Math.PI - 0.3));
    }
    lamp(p, -0.72, 0.68, 0.06);
    lamp(p, 0.72, 0.68, 0.06);
  };

const magician =
  (after: boolean): Painting =>
  (p) => {
    thrones(false)(p);
    // Paint over the pair of thrones with a single seat and the visitor.
    p.fillStyle = '#7a2034';
    p.fillRect(-0.56, 0.55, 1.12, 0.2);
    arch(p, 0, 0.55, 0.48, 1.14, '#1f6a8a');
    shape(p, '#e8b552', () => p.rect(-0.62, 0.4, 0.44, 0.26));
    arch(p, -0.4, 0.4, 0.4, 0.66, '#c9402f');
    sitter(p, -0.4, 0.46, 0.46, '#2e6fb4');
    circle(p, -0.4, 0.02, 0.035, '#e8b552', 0.008);
    stander(p, 0.42, 0.7, 0.6, '#3a2a5a');
    for (let i = -3; i <= 3; i++)
      feather(p, 0.26, 0.44, after ? 0.24 : 0.38, after ? -2.4 + i * 0.1 : -0.55 + i * 0.22);
  };

const rider = (p: Pen) => {
  sky(p, '#d8763a', '#f4d694');
  circle(p, 0.45, -0.5, 0.2, '#fff0c0', 0.012);
  hills(p, 0.18, 0.14, '#c08a4a', 111);
  hills(p, 0.5, 0.1, '#a46a38', 112);
  const horse = '#f4ead2';
  for (const [x0, x1, y1] of [
    [-0.26, -0.52, 0.56],
    [-0.18, -0.34, 0.62],
    [0.18, 0.46, 0.5],
    [0.24, 0.4, 0.62],
  ] as const)
    stroke(p, horse, 0.05, () => {
      p.moveTo(x0, 0.28);
      p.lineTo(x1, y1);
    });
  shape(p, horse, () => p.ellipse(0, 0.24, 0.36, 0.16, -0.08, 0, TAU));
  poly(p, horse, [
    [0.2, 0.2],
    [0.42, -0.16],
    [0.62, -0.02],
    [0.56, 0.06],
    [0.45, 0.02],
    [0.34, 0.28],
  ]);
  stroke(p, '#8a4a2a', 0.04, () => {
    p.moveTo(0.4, -0.15);
    p.quadraticCurveTo(0.22, 0.0, 0.18, 0.14);
    p.moveTo(-0.34, 0.2);
    p.quadraticCurveTo(-0.62, 0.14, -0.7, 0.34);
  });
  sitter(p, -0.02, 0.2, 0.36, '#2e6fb4');
};

const drought = (p: Pen) => {
  sky(p, '#6a2a2a', '#e8a050');
  circle(p, 0, -0.45, 0.24, '#ffe0a0', 0.012);
  hills(p, 0.2, 0.1, '#9a5a34', 121);
  hills(p, 0.52, 0.08, '#7a4428', 122);
  hut(p, -0.44, 0.48, 0.5);
  hut(p, 0.5, 0.5, 0.42);
  stroke(p, '#3a1d18', 0.04, () => {
    p.moveTo(0.1, 0.5);
    p.lineTo(0.12, -0.02);
    p.moveTo(0.11, 0.2);
    p.lineTo(-0.1, 0.0);
    p.moveTo(0.12, 0.12);
    p.lineTo(0.3, -0.06);
  });
  stander(p, -0.14, 0.78, 0.4, '#6a5a58');
  stander(p, 0.08, 0.79, 0.34, '#8a5a48');
  stander(p, 0.24, 0.8, 0.22, '#5a4a58');
  stander(p, 0.36, 0.81, 0.18, '#7a4a48');
  for (let i = 0; i < 9; i++)
    stroke(p, '#4a2418', 0.008, () => {
      p.moveTo(-0.8 + i * 0.2, 0.86);
      p.lineTo(-0.72 + i * 0.18, 0.93);
    });
};

const pool =
  (rings: number): Painting =>
  (p) => {
    sky(p, '#1a4a7a', '#f4cf9a', 0.1);
    circle(p, 0.5, -0.45, 0.11, '#ffe39a');
    hills(p, -0.08, 0.3, '#3a6a5a', 131);
    tree(p, -0.66, 0.1, 0.5);
    tree(p, 0.68, 0.08, 0.4);
    water(p, 0.08, '#14466e', '#4f8aa8', 0.2, 0.35);
    for (let i = 1; i <= rings; i++)
      stroke(p, `rgba(220,240,240,${0.85 - i * 0.14})`, 0.012, () =>
        p.ellipse(0, 0.48, 0.14 + i * 0.13, 0.035 + i * 0.033, 0, 0, TAU),
      );
    stander(p, 0, 0.48, 0.56, '#e8a24a');
    lotus(p, -0.56, 0.6, 0.18);
    lotus(p, 0.6, 0.7, 0.15);
  };

const village = (p: Pen) => {
  sky(p, '#2a3a6a', '#c88a6a');
  stars(p, 20, 141, -0.5);
  hills(p, 0.05, 0.34, '#2a4a40', 142);
  hills(p, 0.45, 0.12, '#4a3a2a', 143);
  hut(p, -0.46, 0.45, 0.55);
  hut(p, 0.04, 0.4, 0.42);
  tree(p, 0.56, 0.54, 0.7);
  stander(p, -0.14, 0.76, 0.34, '#5a4a6a');
  stander(p, 0.1, 0.76, 0.3, '#9a5a48');
  stander(p, 0.28, 0.77, 0.2, '#4a5a7a');
};

const crowned: Painting = (p) => {
  sky(p, '#24408a', '#f0b870');
  hills(p, 0.05, 0.3, '#5a3a5a', 151);
  p.fillStyle = '#7a3a24';
  p.fillRect(-1, 0.46, 2, 0.6);
  pavilion(p, -0.6, 0.47, 0.32, 0.4, '#e6cfa6', '#c9402f');
  pavilion(p, 0.6, 0.47, 0.32, 0.4, '#e6cfa6', '#2e8a7a');
  stroke(p, GOLD, 0.022, () => {
    p.moveTo(0.14, 0.4);
    p.lineTo(0.14, -0.4);
  });
  shape(p, '#f4ead2', () => {
    p.ellipse(0.06, -0.36, 0.4, 0.2, 0, Math.PI, 0);
    p.closePath();
  });
  shape(p, '#e8b552', () => p.rect(-0.24, 0.36, 0.48, 0.26));
  sitter(p, 0, 0.42, 0.56, '#c9402f');
  poly(p, '#e8b552', [
    [-0.07, -0.12],
    [-0.08, -0.22],
    [-0.03, -0.17],
    [0, -0.25],
    [0.03, -0.17],
    [0.08, -0.22],
    [0.07, -0.12],
  ]);
  for (const [x, c] of [
    [-0.66, '#2e6fb4'],
    [-0.46, '#2e8a7a'],
    [0.46, '#c4527a'],
    [0.66, '#6b4a9a'],
  ] as const)
    stander(p, x, 0.8, 0.32, c);
};

/** The mountain at `size`, with the one who strokes it. */
const mountain =
  (size: number, monk: boolean): Painting =>
  (p) => {
    sky(p, '#10143a', '#8a5a7a');
    stars(p, 70, 161, -0.2);
    circle(p, -0.55, -0.55, 0.09, '#e9e4d2');
    const peak = 0.55 - size * 1.3;
    const half = 0.42 + size * 0.32;
    shape(
      p,
      '#6a6a86',
      () => {
        p.moveTo(-half - 0.14, 0.55);
        p.quadraticCurveTo(-half * 0.7, peak + size * 0.1, -0.08, peak);
        p.lineTo(0.12, peak + 0.04 * size);
        p.quadraticCurveTo(half * 0.75, peak + size * 0.2, half + 0.14, 0.55);
        p.closePath();
      },
      0.014,
    );
    for (let i = -3; i <= 3; i++)
      stroke(p, '#44465e', 0.012, () => {
        p.moveTo(0, peak + 0.05);
        p.quadraticCurveTo(i * half * 0.22, (peak + 0.55) / 2, i * half * 0.32, 0.53);
      });
    hills(p, 0.55, 0.06, '#2a4a40', 162);
    if (!monk) return;
    stander(p, -0.66, 0.82, 0.58, '#d8792a');
    shape(
      p,
      '#f4ead2',
      () => {
        p.moveTo(-0.6, 0.42);
        p.bezierCurveTo(-0.45, 0.2, -0.3, 0.55, -0.22, 0.34);
        p.lineTo(-0.2, 0.44);
        p.bezierCurveTo(-0.3, 0.66, -0.45, 0.36, -0.58, 0.5);
        p.closePath();
      },
      0.006,
    );
  };

/** [before, after] for the near clock and the far one. */
export const paintings: Record<
  string,
  { here: [Painting, Painting]; there: [Painting, Painting] }
> = {
  revati: { here: [city(false), city(true)], there: [court(false), court(true)] },
  calves: { here: [meadow(false), meadow(true)], there: [hidden, hidden] },
  mucukunda: { here: [palace(false), snow], there: [watch, cave] },
  markandeya: { here: [hermitage, hermitage], there: [storm, leaf] },
  lila: { here: [dying, dying], there: [thrones(false), thrones(true)] },
  lavana: { here: [magician(false), magician(true)], there: [rider, drought] },
  gadhi: { here: [pool(1), pool(4)], there: [village, crowned] },
  mountain: {
    here: [mountain(0.78, true), mountain(0.45, true)],
    there: [mountain(0.82, false), mountain(0.12, false)],
  },
};

export function paint(painting: Painting, pixels: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const pen = canvas.getContext('2d')!;
  pen.translate(pixels / 2, pixels / 2);
  pen.scale(pixels / 2, pixels / 2);
  pen.lineJoin = 'round';
  painting(pen);
  // Grain, as on hand-made paper.
  const random = seeded(7);
  for (let i = 0; i < 2600; i++) {
    pen.fillStyle = i % 2 ? 'rgba(255,240,210,0.07)' : 'rgba(20,0,20,0.08)';
    pen.fillRect(random() * 2 - 1, random() * 2 - 1, 0.008, 0.008);
  }
  return canvas;
}
