/**
 * The figures, painted onto canvases by code in the manner of a miniature: flat grounds of
 * pigment, one gold line round every shape, and ornament last. Each is painted twice, once
 * in full and once as line only, which is what remains when the guesswork is hidden.
 */

export type Mode = 'paint' | 'line';
type Spot = [x: number, y: number];
/** A point on a limb and half the limb's width there. */
type Joint = [x: number, y: number, r: number];

const GOLD = '#f4c261';
const LINE = '#ffdc97';
const BARE = '#0b0c18';

class Brush {
  constructor(
    readonly pen: CanvasRenderingContext2D,
    readonly mode: Mode,
  ) {
    pen.lineJoin = 'round';
    pen.lineCap = 'round';
  }

  private gradient(colors: string[], from: Spot, to: Spot) {
    const g = this.pen.createLinearGradient(...from, ...to);
    colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c));
    return g;
  }

  /** Lay a ground and ring it with gold. */
  shape(path: Path2D, fill: string | [string[], Spot, Spot], width = 4, edge = GOLD) {
    const pen = this.pen;
    pen.fillStyle =
      this.mode === 'line' ? BARE : typeof fill === 'string' ? fill : this.gradient(...fill);
    pen.fill(path);
    if (!width) return;
    pen.strokeStyle = this.mode === 'line' ? LINE : edge;
    pen.lineWidth = this.mode === 'line' ? Math.max(3.5, width * 0.9) : width;
    pen.stroke(path);
  }

  /** A line that belongs to the figure: an eyelid, a fold. */
  draw(d: string | Path2D, width = 3, color = GOLD) {
    const pen = this.pen;
    pen.strokeStyle = this.mode === 'line' ? LINE : color;
    pen.lineWidth = this.mode === 'line' ? Math.max(2.5, width) : width;
    pen.stroke(typeof d === 'string' ? new Path2D(d) : d);
  }

  /** Ornament is ours throughout, so it is left out of the line version. */
  adorn(paint: (pen: CanvasRenderingContext2D) => void) {
    if (this.mode === 'line') return;
    this.pen.save();
    paint(this.pen);
    this.pen.restore();
  }

  dot(x: number, y: number, r: number, color: string, ring = 0) {
    this.adorn((pen) => {
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
      pen.fillStyle = color;
      pen.fill();
      if (ring) {
        pen.strokeStyle = GOLD;
        pen.lineWidth = ring;
        pen.stroke();
      }
    });
  }

  /** A string of pearls along a smooth line. */
  pearls(points: Spot[], r: number, gap: number, color = '#fdf3dc') {
    for (const [x, y] of along(points, gap)) this.dot(x, y, r, color);
  }
}

/** Points on a smooth curve through `p`, by Catmull-Rom. */
function smooth<T extends number[]>(p: T[], steps = 14): T[] {
  const out: T[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [
      p[Math.max(0, i - 1)]!,
      p[i]!,
      p[i + 1]!,
      p[Math.min(p.length - 1, i + 2)]!,
    ];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(
        b.map(
          (_, k) =>
            0.5 *
            (2 * b[k]! +
              (c[k]! - a[k]!) * t +
              (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * t * t +
              (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * t * t * t),
        ) as T,
      );
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}

function along(points: Spot[], gap: number): Spot[] {
  const line = smooth(points, 24);
  const out: Spot[] = [];
  let carried = gap;
  for (let i = 1; i < line.length; i++) {
    carried += Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]);
    if (carried >= gap) {
      out.push(line[i]!);
      carried = 0;
    }
  }
  return out;
}

/** The outline of a rounded limb that swells and narrows along its joints. */
function limb(joints: Joint[]) {
  const line = smooth(joints);
  const sides: Spot[][] = [[], []];
  line.forEach(([x, y, r], i) => {
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(line.length - 1, i + 1)]!;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / length;
    const ny = (b[0] - a[0]) / length;
    sides[0]!.push([x + nx * r, y + ny * r]);
    sides[1]!.push([x - nx * r, y - ny * r]);
  });
  const path = new Path2D();
  path.moveTo(...sides[0]![0]!);
  for (const p of sides[0]!) path.lineTo(...p);
  const end = line.at(-1)!;
  const before = line.at(-2)!;
  const turn = Math.atan2(end[1] - before[1], end[0] - before[0]);
  path.arc(end[0], end[1], end[2]!, turn + Math.PI / 2, turn - Math.PI / 2, true);
  for (const p of sides[1]!.reverse()) path.lineTo(...p);
  const start = line[0]!;
  const after = line[1]!;
  const back = Math.atan2(after[1] - start[1], after[0] - start[0]);
  path.arc(start[0], start[1], start[2]!, back - Math.PI / 2, back + Math.PI / 2, true);
  path.closePath();
  return path;
}

const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  return path;
};

const skin = ['#3f74c8', '#2550a0', '#18356f'];
const silk = ['#ffd25e', '#f2a93a', '#b96f1d'];
const red = '#a8243c';

/** A hand at (x, y), pointing along `turn`. */
function hand(b: Brush, x: number, y: number, turn: number, s = 1) {
  const pen = b.pen;
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(s, s);
  b.shape(
    new Path2D(
      'M -4 -17 C 18 -22 34 -18 50 -10 C 60 -5 58 2 46 3 C 60 6 56 15 40 14 C 50 19 40 27 26 22 C 14 27 0 20 -6 16 Z',
    ),
    [skin, [0, -20], [0, 26]],
    3.5,
  );
  b.draw('M 22 -3 C 32 -2 40 0 46 3 M 20 9 C 28 10 34 12 40 14', 2.2);
  b.draw('M 4 -16 C 14 -30 30 -30 36 -24', 3);
  pen.restore();
}

function foot(b: Brush, x: number, y: number, turn: number) {
  const pen = b.pen;
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  b.shape(
    new Path2D(
      'M -16 -20 C 6 -22 30 -40 50 -44 C 66 -46 70 -30 58 -22 C 70 -12 62 6 46 14 C 28 26 -4 24 -18 18 Z',
    ),
    [
      ['#e8798a', '#3f5fb0', '#22458c'],
      [62, -40],
      [-10, 10],
    ],
    3.5,
  );
  b.draw('M 52 -30 C 46 -26 44 -22 44 -18 M 40 -34 L 34 -26', 2);
  pen.restore();
  b.adorn(() => {
    b.pearls(
      [
        [x - 14, y - 18],
        [x - 4, y + 2],
        [x - 14, y + 20],
      ],
      5,
      11,
      GOLD,
    );
  });
}

/** The tall crown, built in tiers from the brow upwards. Drawn about its own foot. */
function crown(b: Brush, x: number, y: number, turn: number, s: number) {
  const pen = b.pen;
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  pen.scale(s, s);
  const gold: [string[], Spot, Spot] = [
    ['#8a5a14', '#ffd97a', '#c98a2b', '#7a4a10'],
    [-60, 0],
    [60, 0],
  ];
  const tiers: [half: number, top: number, height: number][] = [
    [62, 0, 26],
    [50, -26, 30],
    [41, -56, 30],
    [31, -86, 28],
    [21, -114, 22],
  ];
  for (const [half, top, height] of tiers) {
    const path = new Path2D();
    path.moveTo(-half, top);
    path.bezierCurveTo(
      -half * 0.98,
      top - height * 0.5,
      -half * 0.86,
      top - height,
      -half * 0.76,
      top - height,
    );
    path.lineTo(half * 0.76, top - height);
    path.bezierCurveTo(half * 0.86, top - height, half * 0.98, top - height * 0.5, half, top);
    path.quadraticCurveTo(0, top + 9, -half, top);
    b.shape(path, gold, 3);
    b.adorn(() => {
      b.dot(0, top - height * 0.42, height * 0.2, '#c8203a', 2.5);
      b.dot(-half * 0.48, top - height * 0.4, height * 0.12, '#2f8f6b', 2);
      b.dot(half * 0.48, top - height * 0.4, height * 0.12, '#2f8f6b', 2);
      for (let i = -3; i <= 3; i++)
        b.dot((i / 3) * half * 0.86, top - 2 + 6 * (1 - (i / 3) ** 2), 3, '#fdf3dc');
    });
  }
  const bud = new Path2D('M -12 -136 C -22 -150 -6 -158 0 -176 C 6 -158 22 -150 12 -136 Z');
  b.shape(bud, gold, 3);
  b.dot(0, -180, 7, '#c8203a', 2);
  pen.restore();
}

/** A face turned to us with the eyes closed, or open. About 116 wide. */
function face(b: Brush, open: boolean, tint: string[], mark: boolean) {
  const head = new Path2D(
    'M 0 -66 C 42 -66 56 -34 54 0 C 52 36 28 64 0 72 C -28 64 -52 36 -54 0 C -56 -34 -42 -66 0 -66 Z',
  );
  b.shape(head, [tint, [-20, -60], [30, 70]], 4);
  const ink = '#0d1028';
  b.draw('M -44 -20 C -34 -30 -20 -30 -7 -21 M 44 -20 C 34 -30 20 -30 7 -21', 3.2, ink);
  if (open) {
    for (const s of [-1, 1]) {
      const eye = new Path2D(
        `M ${s * 40} -7 C ${s * 30} -18 ${s * 16} -17 ${s * 8} -6 C ${s * 18} 2 ${s * 30} 2 ${s * 40} -7 Z`,
      );
      b.shape(eye, '#f8eedc', 2.5, ink);
      b.dot(s * 23, -7, 5.5, ink);
    }
  } else {
    // Long lids, lowered.
    for (const s of [-1, 1]) {
      b.draw(`M ${s * 43} -10 C ${s * 32} 2 ${s * 18} 2 ${s * 7} -6`, 4, ink);
      b.draw(`M ${s * 41} -13 C ${s * 30} -19 ${s * 18} -18 ${s * 9} -10`, 2, ink);
    }
  }
  b.draw('M -2 -18 C -3 0 -6 12 -10 22 C -5 27 4 28 9 23', 2.6, ink);
  b.adorn((pen) => {
    pen.fillStyle = '#b8344a';
    pen.fill(new Path2D('M -21 39 C -12 32 -5 34 0 37 C 5 34 12 32 21 39 C 12 52 -12 52 -21 39 Z'));
  });
  b.draw('M -21 39 C -7 43 7 43 21 39', 2.4, ink);
  if (mark) {
    b.adorn((pen) => {
      pen.strokeStyle = '#fdf3dc';
      pen.lineWidth = 5;
      pen.stroke(new Path2D('M -9 -54 L -7 -30 C -4 -20 4 -20 7 -30 L 9 -54'));
      pen.strokeStyle = '#e0452c';
      pen.lineWidth = 4;
      pen.stroke(new Path2D('M 0 -50 L 0 -28'));
    });
  }
}

export const SLEEPER = { width: 1600, height: 820 };
/** Where the lotus stalk leaves the body, on the sleeper's canvas. */
export const NAVEL: Spot = [800, 535];

/** Viṣṇu lying at rest, head to the left, propped on one arm. */
export function paintSleeper(pen: CanvasRenderingContext2D, mode: Mode) {
  const b = new Brush(pen, mode);
  const flesh: [string[], Spot, Spot] = [skin, [500, 300], [700, 720]];
  const arm = (joints: Joint[]) =>
    b.shape(
      limb(joints),
      [skin, [joints[0]![0], joints[0]![1] - 40], [joints[0]![0] + 30, joints[1]![1] + 60]],
      4,
    );
  const band = (x: number, y: number, turn: number, half: number) => {
    b.adorn((p) => {
      p.translate(x, y);
      p.rotate(turn);
      p.fillStyle = '#c98a2b';
      p.fillRect(-9, -half, 18, half * 2);
      p.strokeStyle = GOLD;
      p.lineWidth = 3;
      p.strokeRect(-9, -half, 18, half * 2);
      b.dot(0, 0, 5, '#c8203a');
    });
  };

  // The nimbus behind the head.
  b.adorn((p) => {
    const glow = p.createRadialGradient(400, 265, 40, 400, 265, 195);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(0.7, 'rgba(200,90,50,0.25)');
    glow.addColorStop(1, 'rgba(200,90,50,0)');
    p.fillStyle = glow;
    p.beginPath();
    p.arc(400, 265, 195, 0, Math.PI * 2);
    p.fill();
  });

  // The two arms behind: one lifts the discus, one the conch.
  arm([
    [545, 420, 38],
    [665, 385, 27],
    [738, 292, 18],
  ]);
  band(718, 316, -0.85, 22);
  hand(b, 737, 291, -1.05, 0.9);
  // The discus: six-and-thirty teeth, and spokes.
  const [cx, cy] = [782, 215];
  const wheel = new Path2D();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = i % 2 ? 58 : 70;
    wheel.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  b.shape(
    wheel,
    [
      ['#ffe29a', '#c07a20'],
      [cx - 60, cy - 60],
      [cx + 60, cy + 60],
    ],
    3,
  );
  b.shape(oval(cx, cy, 40, 40), '#7a1734', 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.draw(`M ${cx} ${cy} L ${cx + Math.cos(a) * 40} ${cy + Math.sin(a) * 40}`, 4);
  }
  b.shape(oval(cx, cy, 11, 11), '#ffd97a', 3);

  arm([
    [470, 410, 36],
    [330, 400, 26],
    [255, 318, 17],
  ]);
  band(300, 372, 0.85, 24);
  hand(b, 256, 318, -2.2, 0.9);
  const conch = new Path2D(
    'M 206 292 C 174 268 176 224 208 208 C 212 190 232 182 244 190 C 238 198 240 206 248 212 C 274 232 270 270 244 288 C 236 296 222 300 206 292 Z',
  );
  b.shape(
    conch,
    [
      ['#e9dcc0', '#a8916c'],
      [190, 200],
      [260, 290],
    ],
    3.5,
  );
  b.draw(
    'M 212 210 C 232 214 250 230 250 252 M 198 232 C 214 232 234 244 236 266 C 237 278 228 286 220 286',
    2.5,
  );

  // Far leg, knee a little raised.
  b.shape(
    limb([
      [850, 590, 62],
      [1085, 505, 46],
      [1220, 590, 30],
      [1350, 622, 22],
    ]),
    [
      ['#d9902c', '#8f5416'],
      [900, 450],
      [1200, 640],
    ],
    4,
  );
  foot(b, 1376, 620, 0.25);

  // Chest and waist, leaning back on the arm.
  const trunk = new Path2D(
    'M 436 372 C 472 328 536 336 590 374 C 640 410 674 456 732 478 C 790 498 850 500 902 528 C 940 552 948 610 908 642 C 850 668 752 664 690 648 C 610 632 548 596 500 548 C 458 508 418 420 436 372 Z',
  );
  b.shape(trunk, flesh, 4.5);
  b.draw('M 478 420 C 506 470 556 498 606 488 M 606 488 C 618 462 618 440 606 414', 3, '#8fb4ec');
  b.dot(NAVEL[0], NAVEL[1], 7, '#0d1028', 3);

  // Near leg, in the yellow cloth.
  const thigh = limb([
    [820, 596, 66],
    [1040, 612, 48],
    [1150, 632, 34],
    [1300, 666, 25],
    [1420, 668, 20],
  ]);
  b.shape(thigh, [silk, [900, 540], [1100, 700]], 4.5);
  const hips = new Path2D(
    'M 724 558 C 792 532 872 516 918 540 C 968 566 1010 570 1042 578 C 1012 622 960 660 880 668 C 818 674 752 662 722 644 C 710 614 708 580 724 558 Z',
  );
  b.shape(hips, [silk, [760, 520], [960, 680]], 4.5);
  foot(b, 1448, 664, 0.12);
  // Pleats, border and the ends of the sash.
  b.draw(
    'M 800 552 C 880 590 990 612 1100 622 M 778 588 C 860 628 960 640 1060 638 M 764 622 C 820 648 880 654 940 650',
    2.5,
    '#8f4a10',
  );
  b.shape(
    limb([
      [718, 566, 17],
      [810, 540, 16],
      [900, 534, 17],
    ]),
    red,
    3.5,
  );
  b.shape(
    new Path2D('M 836 552 C 870 604 862 664 824 706 L 872 700 C 898 650 898 600 880 548 Z'),
    [
      ['#c22d47', '#7a1734'],
      [850, 550],
      [850, 710],
    ],
    3.5,
  );
  b.pearls(
    [
      [720, 560],
      [810, 534],
      [902, 528],
    ],
    4.5,
    14,
    GOLD,
  );
  b.adorn(() => {
    for (let x = 960; x < 1350; x += 34) {
      const y = 608 + (x - 960) * 0.12;
      b.dot(x, y - 6, 4, red);
      b.dot(x + 17, y + 20, 3, '#2f8f6b');
    }
  });

  // Neck, then the upper garment's edge across the shoulder.
  b.shape(
    limb([
      [428, 318, 30],
      [478, 380, 38],
    ]),
    flesh,
    3.5,
  );
  b.shape(
    new Path2D(
      'M 430 388 C 470 356 516 354 552 368 C 560 410 600 470 690 520 C 720 540 726 556 724 562 C 640 560 560 500 520 456 C 492 428 446 410 430 388 Z',
    ),
    [
      ['#f7c252', '#c97a22'],
      [430, 360],
      [720, 560],
    ],
    3.5,
  );

  // Necklace, the Kaustubha jewel and the long garland of forest flowers.
  b.pearls(
    [
      [436, 362],
      [470, 412],
      [524, 406],
      [544, 362],
    ],
    5.5,
    13,
  );
  b.dot(496, 436, 17, '#e23b5a', 5);
  b.dot(491, 430, 5, '#ffd9e0');
  const garland: Spot[] = [
    [432, 368],
    [446, 480],
    [520, 580],
    [640, 618],
    [712, 560],
    [668, 470],
    [576, 388],
    [540, 352],
  ];
  b.adorn(() => {
    b.draw(curve(garland), 4, '#2f8f6b');
    const hues = ['#f7ead0', '#f29a8a', '#ffd25e', '#f7ead0', '#e0587a'];
    along(garland, 26).forEach(([x, y], i) => {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i;
        b.dot(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, hues[i % hues.length]!);
      }
      b.dot(x, y, 4.5, '#b9772f');
    });
  });

  // The arm along the body.
  arm([
    [548, 408, 42],
    [636, 532, 30],
    [760, 586, 22],
    [846, 574, 16],
  ]);
  band(596, 474, 0.94, 36);
  band(812, 580, -0.2, 19);
  hand(b, 850, 573, -0.12);

  // The arm that bears the head.
  arm([
    [462, 418, 38],
    [340, 590, 30],
    [310, 500, 22],
    [338, 376, 16],
  ]);
  band(402, 508, -0.95, 34);
  band(324, 432, -1.35, 20);

  // Head, resting on that hand.
  pen.save();
  pen.translate(398, 270);
  pen.rotate(-0.3);
  // Locks falling behind.
  b.shape(
    new Path2D(
      'M -48 -40 C -90 -6 -82 66 -50 96 C -28 104 -20 80 -34 60 L 40 56 C 30 86 46 104 66 90 C 92 56 84 -4 50 -40 Z',
    ),
    '#0d1024',
    3,
  );
  face(b, false, ['#5189da', '#2b58aa', '#1d3f80'], true);
  pen.restore();
  for (const [x, y] of [
    [344, 306],
    [465, 268],
  ] as Spot[]) {
    b.shape(
      oval(x, y, 15, 19, -0.3),
      [
        ['#ffe29a', '#b9772f'],
        [x - 14, y - 18],
        [x + 14, y + 18],
      ],
      3,
    );
    b.dot(x, y, 6, '#2f8f6b', 2);
  }
  crown(b, 379, 209, -0.3, 1);
  hand(b, 332, 372, -1.15, 0.95);
}

function curve(points: Spot[]) {
  const path = new Path2D();
  for (const p of smooth(points)) path.lineTo(...p);
  return path;
}

export const HOODS = { width: 1360, height: 900 };
/** The point on the hoods' canvas where the necks meet the body. */
export const ROOT: Spot = [680, 830];

/** One cobra's head seen from the front, hood spread, standing on (0, 0). */
function cobra(b: Brush, lit: boolean, detail: boolean) {
  const hood = new Path2D(
    'M -20 0 C -30 -50 -92 -96 -86 -160 C -80 -220 -34 -246 0 -246 C 34 -246 80 -220 86 -160 C 92 -96 30 -50 20 0 Z',
  );
  b.shape(
    hood,
    [lit ? ['#2d8f86', '#14575f', '#0c3144'] : ['#1c4a5c', '#0f2638'], [0, -246], [0, 0]],
    lit ? 5 : 3,
  );
  if (!detail) return;
  const belly = new Path2D(
    'M -10 0 C -16 -50 -46 -96 -44 -150 C -42 -186 -20 -200 0 -200 C 20 -200 42 -186 44 -150 C 46 -96 16 -50 10 0 Z',
  );
  b.shape(
    belly,
    [
      ['#f4e2bd', '#c9a56a'],
      [0, -200],
      [0, 0],
    ],
    3,
  );
  for (let i = 0; i < 9; i++) {
    const y = -20 - i * 19;
    const half = 10 + Math.sin(((i + 1) / 11) * Math.PI) * 34;
    b.draw(`M ${-half} ${y} Q 0 ${y + 11} ${half} ${y}`, 2.2, '#8a5a24');
  }
  b.adorn(() => {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) b.dot(s * (62 - i * 9), -186 + i * 27, 7 - i, '#f2b632', 1.5);
  });
  // The head, bowed forward over the hood.
  const head = new Path2D(
    'M 0 -262 C 26 -262 40 -238 38 -214 C 36 -190 18 -168 0 -166 C -18 -168 -36 -190 -38 -214 C -40 -238 -26 -262 0 -262 Z',
  );
  b.shape(
    head,
    [
      ['#3aa597', '#155a66'],
      [0, -262],
      [0, -166],
    ],
    4,
  );
  for (const s of [-1, 1]) {
    b.shape(oval(s * 17, -212, 10, 7, s * 0.5), '#ffcf4a', 2.5);
    b.dot(s * 17, -212, 3.5, '#170b10');
  }
  b.draw('M -12 -180 Q 0 -174 12 -180', 2.5);
  b.draw('M 0 -168 L 0 -146 M 0 -146 L -8 -132 M 0 -146 L 8 -132', 3.5, '#e0452c');
  b.dot(0, -246, 11, '#e23b5a', 3);
  b.dot(-3, -249, 3.5, '#ffe4e8');
}

/** Śeṣa's hoods, spread as a canopy. Nine are drawn in front and more behind them. */
export function paintHoods(pen: CanvasRenderingContext2D, mode: Mode) {
  const b = new Brush(pen, mode);
  const fan = (
    count: number,
    spread: number,
    reach: number,
    size: number,
    lit: boolean,
    detail: boolean,
  ) => {
    const order = Array.from({ length: count }, (_, i) => i).sort(
      (p, q) => Math.abs(q - (count - 1) / 2) - Math.abs(p - (count - 1) / 2),
    );
    for (const i of order) {
      const k = (i / (count - 1)) * 2 - 1;
      const a = k * spread;
      const tall = reach * (1 - 0.1 * k * k);
      const x = ROOT[0] + Math.sin(a) * tall;
      const y = ROOT[1] - Math.cos(a) * tall;
      b.shape(
        limb([
          [ROOT[0] + k * 70, ROOT[1], 40 * size],
          [
            ROOT[0] + Math.sin(a * 0.55) * tall * 0.55,
            ROOT[1] - Math.cos(a * 0.55) * tall * 0.55,
            28 * size,
          ],
          [x, y, 22 * size],
        ]),
        [lit ? ['#1d6d70', '#0c3144'] : ['#14384a', '#0b1a2a'], [x, y], ROOT],
        lit ? 4 : 2.5,
      );
      pen.save();
      pen.translate(x, y);
      pen.rotate(a * 0.72);
      pen.scale(size, size);
      cobra(b, lit, detail);
      pen.restore();
    }
  };
  b.adorn(() => fan(16, 1.36, 565, 0.72, false, false));
  fan(9, 1.18, 440, 0.98, true, true);
}

export const CREATOR = { width: 640, height: 760 };
/** The point on Brahmā's canvas that rests on the heart of the lotus. */
export const SEAT: Spot = [320, 690];

/** Brahmā seated, four faces: three are to be seen and the fourth looks away from us. */
export function paintCreator(pen: CanvasRenderingContext2D, mode: Mode) {
  const b = new Brush(pen, mode);
  const tint = ['#f6a46a', '#d9653a', '#a63a26'];
  const flesh: [string[], Spot, Spot] = [tint, [240, 250], [420, 620]];
  const gold: [string[], Spot, Spot] = [
    ['#ffe29a', '#b9772f'],
    [260, 0],
    [380, 0],
  ];

  b.adorn((p) => {
    const glow = p.createRadialGradient(320, 250, 30, 320, 250, 250);
    glow.addColorStop(0, 'rgba(255,200,110,0.38)');
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    p.fillStyle = glow;
    p.fillRect(0, 0, 640, 520);
  });

  // Upper arms: a water pot on one side, beads on the other.
  for (const s of [-1, 1]) {
    const x = (d: number) => 320 + s * d;
    b.shape(
      limb([
        [x(70), 385, 30],
        [x(188), 452, 20],
        [x(214), 356, 13],
      ]),
      flesh,
      4,
    );
  }
  // Pot.
  b.shape(
    new Path2D(
      'M 90 312 C 70 280 92 258 100 252 L 96 232 L 130 232 L 126 252 C 138 260 156 282 136 312 C 124 326 102 326 90 312 Z',
    ),
    gold,
    3.5,
  );
  b.draw('M 98 232 C 98 210 128 210 128 232', 4);
  hand(b, 108, 350, -1.45, 0.8);
  // Beads.
  b.draw('M 530 350 C 500 380 500 436 530 446 C 562 436 562 380 534 350', 2.5);
  b.pearls(
    [
      [530, 350],
      [504, 392],
      [510, 434],
      [532, 446],
      [554, 432],
      [558, 392],
      [534, 350],
    ],
    7,
    17,
    '#8a3a1c',
  );
  hand(b, 530, 354, -1.7, 0.8);

  // Legs crossed, in white cloth.
  const legs = new Path2D(
    'M 150 640 C 138 588 196 566 262 562 L 378 562 C 444 566 502 588 490 640 C 486 676 430 696 320 696 C 210 696 154 676 150 640 Z',
  );
  b.shape(
    legs,
    [
      ['#fff6e2', '#e3c795', '#b89060'],
      [320, 560],
      [320, 700],
    ],
    4.5,
  );
  b.draw(
    'M 166 650 C 240 600 330 632 384 668 M 474 650 C 400 600 310 632 256 668 M 186 614 C 250 590 390 590 454 614',
    3,
  );
  for (const s of [-1, 1]) {
    pen.save();
    pen.translate(320 + s * 54, 660);
    pen.scale(s, 1);
    b.shape(new Path2D('M -10 -12 C 20 -20 56 -14 66 0 C 56 16 16 18 -10 10 Z'), flesh, 3.5);
    pen.restore();
  }

  // Trunk.
  b.shape(
    new Path2D(
      'M 250 352 C 280 332 360 332 390 352 C 414 372 396 430 378 466 C 368 500 380 540 392 566 C 360 586 280 586 248 566 C 260 540 272 500 262 466 C 244 430 226 372 250 352 Z',
    ),
    flesh,
    4,
  );
  b.shape(
    limb([
      [252, 560, 12],
      [320, 572, 12],
      [388, 560, 12],
    ]),
    red,
    3,
  );
  b.draw('M 262 356 C 290 420 356 500 372 560', 6, '#fdf3dc');
  b.pearls(
    [
      [272, 358],
      [320, 420],
      [368, 358],
    ],
    5,
    13,
  );
  b.pearls(
    [
      [262, 372],
      [320, 486],
      [378, 372],
    ],
    6,
    16,
    GOLD,
  );
  b.dot(320, 430, 11, '#2f8f6b', 3);

  // Lower arms, hands at rest in the lap: one holds the Veda.
  for (const s of [-1, 1]) {
    const x = (d: number) => 320 + s * d;
    b.shape(
      limb([
        [x(62), 372, 28],
        [x(112), 486, 20],
        [x(48), 536, 13],
      ]),
      flesh,
      4,
    );
  }
  b.shape(
    new Path2D('M 252 522 L 350 512 L 358 556 L 258 566 Z'),
    [
      ['#f0dcaa', '#bf955a'],
      [252, 512],
      [358, 566],
    ],
    3.5,
  );
  b.draw('M 264 532 L 342 524 M 267 545 L 345 537', 2.2, '#7a4a18');
  hand(b, 372, 540, Math.PI - 0.1, 0.8);
  hand(b, 268, 556, 0.05, 0.8);

  // The three faces we can see, with white beards.
  const head = (x: number, y: number, s: number, squeeze: number) => {
    pen.save();
    pen.translate(x, y);
    pen.scale(s * squeeze, s);
    face(b, true, tint, false);
    b.adorn((p) => {
      p.fillStyle = '#f6efe0';
      const beard = new Path2D(
        'M -40 34 C -30 30 -14 30 0 33 C 14 30 30 30 40 34 C 38 70 18 112 0 130 C -18 112 -38 70 -40 34 Z',
      );
      p.fill(beard);
      p.strokeStyle = GOLD;
      p.lineWidth = 3;
      p.stroke(beard);
      p.strokeStyle = '#b8a890';
      p.lineWidth = 2;
      p.stroke(
        new Path2D('M -22 48 C -20 76 -8 98 0 112 M 22 48 C 20 76 8 98 0 112 M 0 48 L 0 98'),
      );
      p.fillStyle = '#b8344a';
      p.fill(new Path2D('M -14 41 C -4 37 4 37 14 41 C 6 49 -6 49 -14 41 Z'));
    });
    crown(b, 0, -52, 0, 0.82);
    pen.restore();
  };
  head(236, 268, 0.72, 0.74);
  head(404, 268, 0.72, 0.74);
  b.shape(
    limb([
      [320, 300, 24],
      [320, 360, 30],
    ]),
    flesh,
    3,
  );
  head(320, 262, 0.92, 1);
}

export interface Painting {
  paint: HTMLCanvasElement;
  line: HTMLCanvasElement;
}

/** Paint a figure both ways. `scale` shrinks the canvas for small screens. */
export function painting(
  size: { width: number; height: number },
  paint: (pen: CanvasRenderingContext2D, mode: Mode) => void,
  scale: number,
): Painting {
  const make = (mode: Mode) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(size.width * scale);
    canvas.height = Math.round(size.height * scale);
    const pen = canvas.getContext('2d')!;
    pen.scale(scale, scale);
    paint(pen, mode);
    return canvas;
  };
  return { paint: make('paint'), line: make('line') };
}
