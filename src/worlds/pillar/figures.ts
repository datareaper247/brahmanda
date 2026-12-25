/**
 * The gander, the boar and the ketaki flower, painted with a pen onto canvases in the manner of
 * enamel work: flat grounds, a gold line round everything, small repeated marks. Each part is
 * drawn twice, once painted and once as line alone for the bare view.
 */

/** Drawings are laid out on a square this many units wide. */
const UNITS = 1000;
const GOLD = '#f0bd55';

type Pen = CanvasRenderingContext2D;
export type Draw = (pen: Pen, bare: boolean) => void;

export function sheet(draw: Draw, bare: boolean, pixels: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = pixels;
  const pen = canvas.getContext('2d')!;
  pen.scale(pixels / UNITS, pixels / UNITS);
  pen.lineJoin = pen.lineCap = 'round';
  draw(pen, bare);
  return canvas;
}

const trace = (d: string) => new Path2D(d);

function wash(pen: Pen, x0: number, y0: number, x1: number, y1: number, ...colours: string[]) {
  const g = pen.createLinearGradient(x0, y0, x1, y1);
  colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
  return g;
}

/** Fill a shape and draw its gold line. In the bare view it only hides what is behind it. */
function shape(
  pen: Pen,
  bare: boolean,
  d: string,
  fill: string | CanvasGradient,
  width = 9,
  inner?: (pen: Pen) => void,
) {
  const path = trace(d);
  if (bare) {
    pen.save();
    pen.globalCompositeOperation = 'destination-out';
    pen.fill(path);
    pen.restore();
  } else {
    pen.fillStyle = fill;
    pen.fill(path);
    if (inner) {
      pen.save();
      pen.clip(path);
      inner(pen);
      pen.restore();
    }
  }
  pen.strokeStyle = GOLD;
  pen.lineWidth = bare ? 7 : width;
  pen.stroke(path);
}

function stroke(pen: Pen, d: string, colour: string, width: number) {
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.stroke(trace(d));
}

function dot(pen: Pen, x: number, y: number, r: number, colour: string) {
  pen.fillStyle = colour;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
}

// ---- The gander, facing left. ----

/** A long flight feather from `root` to `tip`, `wide` across. */
function feather(
  pen: Pen,
  bare: boolean,
  [x0, y0]: [number, number],
  [x1, y1]: [number, number],
  wide: number,
  fill: string | CanvasGradient,
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  const nx = (-dy / length) * wide;
  const ny = (dx / length) * wide;
  const at = (t: number, s: number) => `${x0 + dx * t + nx * s} ${y0 + dy * t + ny * s}`;
  shape(
    pen,
    bare,
    `M ${x0} ${y0} C ${at(0.25, 0.8)}, ${at(0.82, 0.75)}, ${x1} ${y1} C ${at(0.86, -0.4)}, ${at(0.3, -0.65)}, ${x0} ${y0} Z`,
    fill,
    6,
  );
  stroke(pen, `M ${at(0.2, 0)} L ${at(0.85, 0.05)}`, bare ? GOLD : 'rgba(150,100,30,0.75)', 3);
}

function wing(far: boolean): Draw {
  return (pen, bare) => {
    pen.save();
    // The far wing is the near one seen from beneath the breast, so that both show in flight.
    if (far) pen.transform(0.84, 0, 0, -0.84, 66, 1010);
    const primary = far ? ['#4a5a8c', '#9aa6c4'] : ['#24508f', '#e9e2cf'];
    const tips: [number, number][] = [
      [612, 70],
      [690, 104],
      [752, 160],
      [802, 228],
      [834, 306],
      [838, 384],
      [812, 450],
    ];
    tips.forEach((tip, i) => {
      const root: [number, number] = [470 + i * 26, 470 + i * 9];
      feather(
        pen,
        bare,
        root,
        tip,
        44,
        wash(pen, tip[0], tip[1], root[0], root[1], primary[0]!, primary[1]!, primary[1]!),
      );
    });
    // The coverts: rows of small scales over the roots.
    const arm =
      'M 420 500 C 418 390, 466 262, 566 186 C 590 172, 612 190, 604 216 C 586 300, 640 420, 700 512 C 620 556, 500 552, 420 500 Z';
    shape(
      pen,
      bare,
      arm,
      wash(pen, 480, 200, 640, 540, far ? '#8d97b5' : '#fbf3df', far ? '#5b6790' : '#d8cfb8'),
      9,
      () => {
        for (let row = 0; row < 7; row++)
          for (let i = 0; i < 8; i++) {
            const x = 420 + i * 46 + (row % 2) * 23;
            const y = 230 + row * 46;
            pen.strokeStyle = far ? 'rgba(240,189,85,0.55)' : row < 4 ? '#2f8f6b' : '#2f5da8';
            pen.lineWidth = 6;
            pen.beginPath();
            pen.arc(x, y, 24, 0.12 * Math.PI, 0.88 * Math.PI);
            pen.stroke();
            dot(pen, x, y + 10, 4, far ? '#c79a4a' : '#b23a22');
          }
      },
    );
    stroke(pen, 'M 432 474 C 444 368, 494 270, 574 208', GOLD, 12);
    pen.restore();
  };
}

const ganderBody: Draw = (pen, bare) => {
  // Tail.
  const tail: [number, number][] = [
    [938, 500],
    [946, 548],
    [928, 596],
  ];
  tail.forEach((tip) =>
    feather(
      pen,
      bare,
      [720, 552],
      tip,
      38,
      wash(pen, 720, 552, tip[0], tip[1], '#e9e2cf', '#24508f'),
    ),
  );
  // Feet drawn back in flight.
  const foot = '#e0602a';
  stroke(pen, 'M 650 620 C 710 650, 750 650, 792 640', bare ? GOLD : foot, 18);
  shape(
    pen,
    bare,
    'M 782 632 L 858 618 L 834 640 L 868 652 L 830 660 L 848 682 L 784 648 Z',
    foot,
    6,
  );
  // Neck, breast and back in one line.
  const body =
    'M 176 372 C 200 338, 250 340, 274 372 C 304 420, 330 468, 386 486 C 470 462, 610 480, 750 536 C 700 590, 640 642, 534 648 C 430 652, 348 604, 322 540 C 300 488, 270 452, 232 430 C 200 434, 172 420, 166 404 Z';
  shape(pen, bare, body, wash(pen, 300, 390, 520, 660, '#fffaf0', '#f1e7cf', '#b9b4c6'), 11, () => {
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 7; i++) {
        const x = 370 + i * 34 + (row % 2) * 17;
        const y = 540 + row * 34;
        pen.strokeStyle = 'rgba(190,130,40,0.75)';
        pen.lineWidth = 4;
        pen.beginPath();
        pen.arc(x, y, 17, 0.1 * Math.PI, 0.9 * Math.PI);
        pen.stroke();
      }
  });
  // Collar of beads at the foot of the neck.
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = 326 - 54 * t + 30 * Math.sin(t * Math.PI) * 0.3;
    const y = 462 + 46 * t;
    if (!bare) dot(pen, x + 14, y - 4 + 14 * Math.sin(t * Math.PI), 10, i % 2 ? '#b23a22' : GOLD);
  }
  // Beak, eye.
  shape(
    pen,
    bare,
    'M 176 372 C 150 376, 116 392, 82 412 C 112 420, 148 414, 168 408 C 176 396, 180 384, 176 372 Z',
    '#e8702a',
    6,
  );
  stroke(pen, 'M 96 410 C 120 406, 148 400, 170 394', bare ? GOLD : '#7a2a10', 4);
  if (!bare) dot(pen, 214, 378, 15, GOLD);
  dot(pen, 214, 378, 8, bare ? GOLD : '#14101c');
  stroke(pen, 'M 228 374 C 244 370, 258 374, 268 384', GOLD, 5);
};

// ---- The boar, facing right. ----

function leg(pen: Pen, bare: boolean, d: string, hoof: string, band: string, far: boolean) {
  shape(pen, bare, d, far ? '#141331' : '#232052', 8);
  shape(pen, bare, hoof, far ? '#8a6a2c' : '#d9a441', 6);
  stroke(pen, band, GOLD, 14);
}

const foreLegs =
  (far: boolean): Draw =>
  (pen, bare) => {
    pen.save();
    if (far) pen.translate(-74, -16);
    leg(
      pen,
      bare,
      'M 588 560 C 640 620, 660 680, 742 738 L 800 752 L 782 794 L 716 786 C 640 742, 590 690, 530 634 Z',
      'M 782 752 L 846 760 C 858 780, 852 802, 836 812 L 772 794 Z',
      'M 718 726 L 690 768',
      far,
    );
    pen.restore();
  };

const hindLegs =
  (far: boolean): Draw =>
  (pen, bare) => {
    pen.save();
    if (far) pen.translate(78, -14);
    leg(
      pen,
      bare,
      'M 232 512 C 210 600, 232 650, 190 700 L 130 760 L 168 800 L 232 742 C 300 686, 320 640, 362 596 Z',
      'M 130 760 L 92 800 C 100 824, 122 836, 142 832 L 168 800 Z',
      'M 164 726 L 204 768',
      far,
    );
    pen.restore();
  };

const boarBody: Draw = (pen, bare) => {
  // The bristles of the back.
  const spine: [number, number][] = [];
  for (let i = 0; i <= 17; i++) {
    const t = i / 17;
    const u = 1 - t;
    spine.push([
      u * u * u * 214 + 3 * u * u * t * 300 + 3 * u * t * t * 500 + t * t * t * 668,
      u * u * u * 440 + 3 * u * u * t * 270 + 3 * u * t * t * 214 + t * t * t * 336,
    ]);
  }
  spine.forEach(([x, y], i) => {
    const tall = 38 + 56 * Math.sin((i / 17) * Math.PI * 0.82);
    shape(
      pen,
      bare,
      `M ${x - 26} ${y + 24} Q ${x - 30} ${y - tall * 0.5}, ${x - 58} ${y - tall} Q ${x + 8} ${y - tall * 0.5}, ${x + 24} ${y + 22} Z`,
      i % 2 ? '#c2451f' : '#e19a2e',
      5,
    );
  });
  // Tail.
  stroke(
    pen,
    'M 224 456 C 160 440, 112 470, 120 522 C 124 552, 160 552, 160 526',
    bare ? GOLD : '#232052',
    22,
  );
  stroke(pen, 'M 224 456 C 160 440, 112 470, 120 522 C 124 552, 160 552, 160 526', GOLD, 5);
  const body =
    'M 214 440 C 278 298, 440 252, 560 262 C 630 268, 668 302, 700 352 C 770 390, 846 468, 908 552 C 936 566, 950 600, 934 632 C 918 652, 892 650, 876 636 C 838 660, 776 662, 722 640 C 690 690, 620 712, 560 692 C 476 660, 392 656, 322 668 C 240 650, 188 560, 214 440 Z';
  shape(pen, bare, body, wash(pen, 420, 250, 520, 720, '#3b3f86', '#211d4c', '#100c28'), 12, () => {
    // Curls of hair, the way they are cut on stone boars.
    for (let row = 0; row < 8; row++)
      for (let i = 0; i < 12; i++) {
        const x = 230 + i * 48 + (row % 2) * 24;
        const y = 318 + row * 48;
        if (x > 660 && y < 640) continue;
        pen.strokeStyle = 'rgba(118,146,230,0.5)';
        pen.lineWidth = 4;
        pen.beginPath();
        pen.arc(x, y, 14, Math.PI * 0.9, Math.PI * 2.3);
        pen.stroke();
        dot(pen, x, y, 3.5, 'rgba(240,189,85,0.85)');
      }
  });
  // Haunch and shoulder.
  stroke(pen, 'M 262 632 C 250 520, 310 450, 384 466', GOLD, 6);
  stroke(pen, 'M 548 672 C 478 590, 500 470, 600 420', GOLD, 6);
  // Garland about the neck.
  const collar = 'M 640 318 C 612 430, 628 560, 708 640';
  stroke(pen, collar, bare ? GOLD : '#8e2140', bare ? 6 : 38);
  if (!bare)
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const u = 1 - t;
      const x = u * u * u * 640 + 3 * u * u * t * 612 + 3 * u * t * t * 628 + t * t * t * 708;
      const y = u * u * u * 318 + 3 * u * u * t * 430 + 3 * u * t * t * 560 + t * t * t * 640;
      dot(pen, x, y, i % 2 ? 9 : 13, i % 2 ? '#f6e3c4' : GOLD);
    }
  // Snout, mouth, tusk, eye and ear.
  shape(
    pen,
    bare,
    'M 884 538 C 930 540, 956 596, 934 634 C 916 652, 892 648, 878 632 C 902 610, 902 570, 884 538 Z',
    '#a23c55',
    7,
  );
  dot(pen, 920, 584, 8, bare ? GOLD : '#2a0d1a');
  stroke(pen, 'M 878 636 C 840 626, 786 620, 744 596', GOLD, 7);
  shape(
    pen,
    bare,
    'M 812 634 C 866 634, 894 590, 884 526 C 866 578, 842 604, 796 608 Z',
    '#fbf4df',
    7,
  );
  const eye = 'M 742 470 C 766 446, 800 450, 814 478 C 788 492, 760 490, 742 470 Z';
  shape(pen, bare, eye, '#fbf4df', 6);
  dot(pen, 782, 471, 11, bare ? GOLD : '#14101c');
  stroke(pen, 'M 728 448 C 760 418, 806 424, 830 458', GOLD, 9);
  shape(
    pen,
    bare,
    'M 668 372 C 650 300, 664 244, 712 216 C 732 270, 736 326, 724 384 Z',
    '#232052',
    9,
  );
  shape(
    pen,
    bare,
    'M 686 354 C 678 310, 686 274, 706 254 C 716 290, 716 324, 708 358 Z',
    '#a23c55',
    5,
  );
};

/** The ketaki, or screw pine: long pale blades closed about one another. */
const ketaki: Draw = (pen, bare) => {
  stroke(pen, 'M 500 760 C 504 830, 488 880, 500 940', bare ? GOLD : '#2f8f6b', 34);
  const blade = (lean: number, height: number, wide: number, light: string) => {
    pen.save();
    pen.translate(500, 780);
    pen.rotate(lean);
    shape(
      pen,
      bare,
      `M 0 0 C ${-wide} ${-height * 0.2}, ${-wide * 0.8} ${-height * 0.68}, 6 ${-height} C ${wide * 0.55} ${-height * 0.66}, ${wide} ${-height * 0.22}, 0 0 Z`,
      wash(pen, 0, 0, 0, -height, '#d9a02c', light, '#fdf6d8'),
      9,
    );
    stroke(
      pen,
      `M 0 -30 Q ${-lean * 30} ${-height * 0.55} 5 ${-height * 0.9}`,
      bare ? GOLD : '#b9772f',
      5,
    );
    pen.restore();
  };
  blade(-0.72, 420, 100, '#efd880');
  blade(0.74, 440, 100, '#efd880');
  blade(-0.38, 560, 110, '#f6e59c');
  blade(0.4, 540, 110, '#f6e59c');
  blade(0.02, 700, 104, '#fbefb4');
  blade(-0.16, 420, 90, '#f3dc84');
  blade(0.2, 380, 90, '#f3dc84');
};

/** Words in gold, for what is heard from the pillar. */
export function words(lines: { text: string; size: number; y: number; x?: number }[]): Draw {
  return (pen, bare) => {
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    for (const { text, size, y, x = 500 } of lines) {
      pen.font = `${size}px "Tiro Devanagari Sanskrit", serif`;
      // A dark edge lifts the letters off the blaze behind them.
      pen.strokeStyle = 'rgba(30,6,4,0.92)';
      pen.lineWidth = size * 0.16;
      if (!bare) pen.strokeText(text, x, y);
      pen.fillStyle = bare ? '#fff' : '#fff0c4';
      pen.fillText(text, x, y);
    }
  };
}

export interface Part {
  draw: Draw;
  /** The joint it swings about, in drawing units. */
  pivot: [number, number];
  /** Radians of swing, and how far into the cycle this part runs. */
  swing: number;
  phase: number;
}

/** Back to front. */
export const gander: Part[] = [
  { draw: wing(true), pivot: [486, 590], swing: 0.28, phase: 0 },
  { draw: ganderBody, pivot: [500, 500], swing: 0, phase: 0 },
  { draw: wing(false), pivot: [520, 510], swing: -0.3, phase: 0 },
];

export const boar: Part[] = [
  { draw: foreLegs(true), pivot: [560, 590], swing: 0.22, phase: 2.2 },
  { draw: hindLegs(true), pivot: [300, 550], swing: 0.2, phase: 4.4 },
  { draw: boarBody, pivot: [500, 500], swing: 0, phase: 0 },
  { draw: foreLegs(false), pivot: [560, 590], swing: 0.22, phase: 0 },
  { draw: hindLegs(false), pivot: [300, 550], swing: 0.2, phase: 3.2 },
];

export const flower: Part[] = [{ draw: ketaki, pivot: [500, 500], swing: 0, phase: 0 }];
