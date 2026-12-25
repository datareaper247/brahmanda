/**
 * Two paintings made by code: one seated person, in gold line over dark enamel, and the
 * round of sky that opens in the heart. Each is painted twice, in full and as line only,
 * which is what remains when the guesswork is hidden.
 */
import { seeded } from '../../stage/random';
import { CANVAS } from './model';

export type Mode = 'paint' | 'line';
type Pen = CanvasRenderingContext2D;

const GOLD = '#f6c768';
const PALE = '#ffe7ae';
const BARE = 'rgba(10,12,28,0.55)';

function enamel(pen: Pen, mode: Mode, d: string, stops: string[], y0: number, y1: number) {
  const path = new Path2D(d);
  if (mode === 'paint') {
    const g = pen.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    pen.fillStyle = g;
  } else pen.fillStyle = BARE;
  pen.fill(path);
  pen.strokeStyle = mode === 'paint' ? GOLD : PALE;
  pen.lineWidth = 6;
  pen.stroke(path);
}

function line(pen: Pen, d: string, width = 3.5, color = GOLD) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke(new Path2D(d));
}

/** The same path, mirrored about the middle of the canvas. */
const flip = (d: string) => {
  let x = true;
  return d.replace(/-?\d+(\.\d+)?|[A-Z]/g, (token) => {
    if (/[A-Z]/.test(token)) {
      x = true;
      return token;
    }
    const value = x ? CANVAS.width - Number(token) : Number(token);
    x = !x;
    return String(value);
  });
};
const both = (draw: (d: string) => void, d: string) => {
  draw(d);
  draw(flip(d));
};

const flesh = ['#b06c43', '#874a2c', '#56291d'];
const cloth = ['#e08a2e', '#b35a1c', '#72300f'];
const lower = ['#bfae8a', '#93784c', '#57421f'];

export function paintSeated(pen: Pen, mode: Mode) {
  pen.lineCap = 'round';
  pen.lineJoin = 'round';

  if (mode === 'paint') {
    // Light behind the head.
    const glow = pen.createRadialGradient(800, 420, 90, 800, 420, 380);
    glow.addColorStop(0, 'rgba(255,180,90,0.16)');
    glow.addColorStop(0.55, 'rgba(216,110,70,0.06)');
    glow.addColorStop(1, 'rgba(216,110,70,0)');
    pen.fillStyle = glow;
    pen.fillRect(300, 0, 1000, 850);
    for (const [r, a] of [
      [232, 0.34],
      [250, 0.16],
    ] as const) {
      pen.strokeStyle = `rgba(246,199,104,${a})`;
      pen.lineWidth = 3;
      pen.beginPath();
      pen.arc(800, 418, r, 0, Math.PI * 2);
      pen.stroke();
    }
  }

  // The level ground and a grass mat.
  enamel(
    pen,
    mode,
    'M 265 1330 C 265 1290 505 1272 800 1272 C 1095 1272 1335 1290 1335 1330 L 1335 1366 C 1335 1404 1095 1422 800 1422 C 505 1422 265 1404 265 1366 Z',
    ['#5d7a3c', '#35502a', '#1c2c1a'],
    1270,
    1420,
  );
  line(pen, 'M 265 1334 C 320 1374 560 1388 800 1388 C 1040 1388 1280 1374 1335 1334', 3);
  if (mode === 'paint') {
    for (let x = 310; x < 1300; x += 22)
      line(pen, `M ${x} 1384 L ${x + 4} 1406`, 2, 'rgba(246,199,104,0.45)');
  }

  // Shoulders and trunk.
  enamel(
    pen,
    mode,
    'M 752 540 C 750 580 736 600 700 610 C 640 622 590 640 570 690 C 560 760 640 820 660 900 C 672 970 650 1050 640 1120 L 960 1120 C 950 1050 928 970 940 900 C 960 820 1040 760 1030 690 C 1010 640 960 622 900 610 C 864 600 850 580 848 540 Z',
    flesh,
    560,
    1120,
  );
  both((d) => line(pen, d, 3, 'rgba(255,214,170,0.55)'), 'M 640 690 C 690 668 750 668 784 684');
  // Upper cloth, over one shoulder.
  enamel(
    pen,
    mode,
    'M 884 606 C 950 620 1004 642 1022 678 C 960 760 900 900 800 990 C 748 1036 700 1060 652 1070 C 660 1030 668 990 668 950 C 760 900 822 790 884 606 Z',
    cloth,
    600,
    1070,
  );
  line(pen, 'M 902 640 C 862 780 790 900 676 990 M 952 662 C 900 800 830 930 690 1036', 2.5);

  // Neck and its line.
  line(pen, 'M 756 572 C 780 590 820 590 844 572', 3);

  // Crossed legs.
  enamel(
    pen,
    mode,
    'M 640 1080 C 560 1110 440 1150 372 1214 C 330 1256 340 1300 420 1318 C 520 1340 660 1334 800 1334 C 940 1334 1080 1340 1180 1318 C 1260 1300 1270 1256 1228 1214 C 1160 1150 1040 1110 960 1080 C 900 1100 700 1100 640 1080 Z',
    lower,
    1080,
    1335,
  );
  both(
    (d) => line(pen, d, 3, '#8a6426'),
    'M 420 1300 C 520 1220 640 1240 780 1304 M 468 1190 C 540 1180 620 1170 690 1120',
  );
  line(pen, 'M 660 1092 C 720 1124 880 1124 940 1092', 3);
  // Feet showing at the folded ankles.
  both(
    (d) => enamel(pen, mode, d, flesh, 1250, 1320),
    'M 610 1286 C 640 1250 712 1250 772 1282 C 790 1298 776 1318 746 1318 C 700 1322 640 1320 610 1286 Z',
  );
  both((d) => line(pen, d, 2.5), 'M 722 1296 C 736 1300 750 1300 762 1296');

  // Arms, from shoulder to the lap.
  both(
    (d) => enamel(pen, mode, d, flesh, 650, 1190),
    'M 606 652 C 548 672 530 740 514 830 C 500 900 462 960 466 1020 C 470 1080 530 1112 600 1134 C 650 1150 700 1166 730 1170 L 742 1116 C 700 1104 640 1070 578 1030 C 590 970 616 920 632 850 C 650 780 662 710 606 652 Z',
  );
  both(
    (d) => line(pen, d, 4),
    'M 520 820 C 556 836 590 838 628 832 M 516 838 C 552 856 590 858 624 850',
  );

  // Hands resting one in the other.
  enamel(
    pen,
    mode,
    'M 722 1118 C 760 1108 800 1112 830 1120 C 864 1108 894 1118 888 1140 C 898 1166 858 1190 800 1192 C 742 1190 702 1166 712 1140 C 706 1128 712 1122 722 1118 Z',
    flesh,
    1105,
    1192,
  );
  line(pen, 'M 732 1148 C 770 1166 830 1166 868 1148 M 746 1134 C 776 1148 824 1148 854 1134', 2.5);
  line(pen, 'M 776 1124 C 786 1100 814 1100 824 1124', 3);

  // Head.
  enamel(
    pen,
    mode,
    'M 800 292 C 872 292 908 346 906 420 C 904 500 854 566 800 570 C 746 566 696 500 694 420 C 692 346 728 292 800 292 Z',
    flesh,
    290,
    570,
  );
  both(
    (d) => enamel(pen, mode, d, flesh, 400, 490),
    'M 696 410 C 674 400 670 436 680 462 C 686 482 698 488 704 472 Z',
  );
  both((d) => line(pen, d, 3), 'M 688 486 C 680 500 682 512 690 516 C 698 508 698 496 692 486');
  // Hair, tied up.
  enamel(
    pen,
    mode,
    'M 694 420 C 682 324 732 272 800 272 C 868 272 918 324 906 420 C 894 372 866 340 832 330 C 812 324 804 334 800 344 C 796 334 788 324 768 330 C 734 340 706 372 694 420 Z',
    ['#1c1d3a', '#0b0c1c'],
    272,
    420,
  );
  enamel(
    pen,
    mode,
    'M 760 280 C 744 232 766 196 800 196 C 834 196 856 232 840 280 C 816 270 784 270 760 280 Z',
    ['#24254a', '#0e1024'],
    196,
    280,
  );
  line(pen, 'M 756 278 C 782 264 818 264 844 278', 6);
  // Closed eyes, brows, nose, mouth.
  both((d) => line(pen, d, 3.5, PALE), 'M 724 404 C 742 390 764 390 782 402');
  both((d) => line(pen, d, 4, PALE), 'M 732 428 C 746 440 762 440 776 430');
  line(pen, 'M 796 412 C 794 440 788 462 782 474 C 790 484 810 484 818 474', 3, PALE);
  line(pen, 'M 772 510 C 788 502 794 508 800 510 C 806 508 812 502 828 510', 3.5, PALE);
  line(pen, 'M 772 512 C 788 524 812 524 828 512', 3, PALE);
  if (mode === 'paint') {
    // A string of beads.
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const x = 738 + 124 * t;
      const y = 582 + Math.sin(t * Math.PI) * 108;
      pen.fillStyle = '#b5622e';
      pen.strokeStyle = GOLD;
      pen.lineWidth = 2;
      pen.beginPath();
      pen.arc(x, y, 7, 0, Math.PI * 2);
      pen.fill();
      pen.stroke();
    }
  }
}

export const SKY = 2048;

/** The round of sky: heaven above, earth below, and what the verse says is held there. */
export function paintSky(pen: Pen, mode: Mode) {
  const random = seeded(813);
  const paint = mode === 'paint';
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pen.save();
  pen.beginPath();
  pen.arc(1024, 1024, 1016, 0, Math.PI * 2);
  pen.clip();

  const ground = pen.createLinearGradient(0, 0, 0, SKY);
  if (paint) {
    ground.addColorStop(0, '#0a0f30');
    ground.addColorStop(0.42, '#1b2f6e');
    ground.addColorStop(0.62, '#6c4a86');
    ground.addColorStop(0.72, '#d98a58');
  } else {
    ground.addColorStop(0, '#080a18');
    ground.addColorStop(1, '#080a18');
  }
  pen.fillStyle = ground;
  pen.fillRect(0, 0, SKY, SKY);

  // Heaven, in bands.
  for (let i = 0; i < 4; i++) {
    pen.strokeStyle = `rgba(246,199,104,${0.42 - i * 0.08})`;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(1024, 1500, 1410 - i * 74, Math.PI * 1.17, Math.PI * 1.83);
    pen.stroke();
  }
  // Painted stars.
  for (let i = 0; i < 520; i++) {
    const x = random() * SKY;
    const y = random() ** 1.5 * 1150;
    const r = 1.2 + random() ** 6 * 7;
    pen.fillStyle = `rgba(255,238,200,${0.3 + random() * 0.6})`;
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
  }
  // A few drawn as eight-pointed flowers.
  for (const [x, y, s] of [
    [1045, 690, 26],
    [870, 520, 17],
    [1230, 560, 15],
    [1140, 340, 12],
    [760, 330, 11],
  ] as const) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k % 2 ? s * 0.55 : s;
      line(pen, `M ${x} ${y} L ${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`, 3, PALE);
    }
  }

  // The sun.
  const [sx, sy] = [545, 672];
  if (paint) {
    const glow = pen.createRadialGradient(sx, sy, 20, sx, sy, 300);
    glow.addColorStop(0, 'rgba(255,214,120,0.75)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    pen.fillStyle = glow;
    pen.fillRect(sx - 300, sy - 300, 600, 600);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 ? 150 : 190;
    line(
      pen,
      `M ${sx + Math.cos(a) * 118} ${sy + Math.sin(a) * 118} L ${sx + Math.cos(a) * r} ${sy + Math.sin(a) * r}`,
      i % 2 ? 5 : 9,
    );
  }
  pen.fillStyle = paint ? '#ffcf5e' : BARE;
  pen.strokeStyle = PALE;
  pen.lineWidth = 7;
  pen.beginPath();
  pen.arc(sx, sy, 104, 0, Math.PI * 2);
  pen.fill();
  pen.stroke();
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(sx, sy, 78, 0, Math.PI * 2);
  pen.stroke();

  // The moon, waxing.
  const moon =
    'M 1520 530 C 1660 560 1665 740 1540 800 C 1480 828 1420 816 1388 790 C 1500 790 1570 710 1562 640 C 1558 590 1545 555 1520 530 Z';
  if (paint) {
    const glow = pen.createRadialGradient(1520, 670, 20, 1520, 670, 250);
    glow.addColorStop(0, 'rgba(190,212,255,0.5)');
    glow.addColorStop(1, 'rgba(190,212,255,0)');
    pen.fillStyle = glow;
    pen.fillRect(1270, 420, 500, 500);
  }
  enamel(pen, mode, moon, ['#f6f8ff', '#b6c4e4'], 530, 820);

  // Air: the wind in curls.
  for (const [x, y, s] of [
    [455, 1105, 1],
    [380, 1230, 0.72],
    [610, 1010, 0.55],
  ] as const) {
    pen.save();
    pen.translate(x, y);
    pen.scale(s, s);
    line(
      pen,
      'M -260 30 C -160 -20 -60 50 40 10 C 130 -26 150 -110 80 -124 C 20 -134 -2 -66 52 -52 C 80 -46 94 -70 80 -82',
      9,
      '#cfe8f2',
    );
    line(pen, 'M -220 84 C -100 50 0 110 110 66 C 170 40 210 50 236 74', 6, '#a9d4e6');
    pen.restore();
  }

  // Lightning.
  const bolt =
    'M 1600 880 L 1500 1070 L 1580 1070 L 1470 1250 L 1550 1244 L 1440 1420 L 1640 1180 L 1560 1186 L 1680 1010 L 1600 1014 L 1676 880 Z';
  if (paint) {
    pen.shadowColor = '#bfe0ff';
    pen.shadowBlur = 40;
  }
  enamel(pen, mode, bolt, ['#ffffff', '#ffe9a8'], 880, 1420);
  pen.shadowBlur = 0;
  // Its cloud.
  enamel(
    pen,
    mode,
    'M 1420 900 C 1400 830 1480 800 1530 830 C 1550 760 1660 760 1690 830 C 1760 810 1830 860 1800 915 C 1700 940 1520 940 1420 900 Z',
    ['#5a6aa8', '#2a3462'],
    780,
    940,
  );

  // Earth: ranges, one behind another, and water.
  const ranges: [string, string[]][] = [
    [
      'M 0 1420 C 140 1330 250 1310 360 1370 C 470 1270 590 1300 690 1390 C 830 1330 900 1360 1000 1420 C 1110 1330 1260 1300 1380 1400 C 1500 1320 1660 1300 1760 1390 C 1880 1330 1970 1350 2048 1400 L 2048 2048 L 0 2048 Z',
      ['#7a5a8a', '#3d2a52'],
    ],
    [
      'M 0 1520 C 190 1450 330 1430 500 1500 C 640 1420 800 1450 900 1520 C 1060 1450 1200 1470 1330 1530 C 1500 1430 1700 1450 1830 1520 C 1920 1480 2000 1480 2048 1500 L 2048 2048 L 0 2048 Z',
      ['#3f7a5c', '#173428'],
    ],
    [
      'M 0 1680 C 300 1600 620 1620 1024 1660 C 1420 1700 1740 1600 2048 1660 L 2048 2048 L 0 2048 Z',
      ['#8a5a2a', '#2c1a10'],
    ],
  ];
  ranges.forEach(([d, colours], i) => enamel(pen, mode, d, colours, 1340 + i * 130, 1900));
  for (let i = 0; i < 5; i++) {
    const y = 1800 + i * 40;
    line(
      pen,
      `M ${480 + i * 30} ${y} C ${700 + i * 20} ${y - 34} ${880} ${y + 30} ${1060} ${y} C ${1250} ${y - 30} ${1380} ${y + 30} ${1580 - i * 30} ${y}`,
      5,
      paint ? '#6fb8cc' : PALE,
    );
  }
  // Trees.
  for (let i = 0; i < 34; i++) {
    const x = 180 + random() * 1700;
    if (Math.abs(x - 1024) < 190) continue;
    const y = 1580 + random() * 110;
    const s = 16 + random() * 22;
    enamel(
      pen,
      mode,
      `M ${x} ${y - s * 2.6} C ${x + s * 1.3} ${y - s * 2} ${x + s} ${y - s * 0.4} ${x} ${y - s * 0.5} C ${x - s} ${y - s * 0.4} ${x - s * 1.3} ${y - s * 2} ${x} ${y - s * 2.6} Z`,
      ['#4f9a62', '#1e4a30'],
      y - s * 2.6,
      y,
    );
    line(pen, `M ${x} ${y - s * 0.5} L ${x} ${y}`, 3);
  }

  // Fire, on a low hearth.
  if (paint) {
    const glow = pen.createRadialGradient(1045, 1430, 10, 1045, 1430, 330);
    glow.addColorStop(0, 'rgba(255,150,60,0.8)');
    glow.addColorStop(1, 'rgba(255,100,40,0)');
    pen.fillStyle = glow;
    pen.fillRect(700, 1090, 700, 700);
  }
  enamel(
    pen,
    mode,
    'M 1045 1200 C 1090 1290 1180 1340 1150 1450 C 1130 1520 1080 1540 1045 1540 C 1010 1540 950 1520 938 1450 C 920 1370 980 1350 990 1290 C 1010 1330 1030 1330 1045 1200 Z',
    ['#ffd25e', '#f08a2c', '#c6321f'],
    1210,
    1540,
  );
  enamel(
    pen,
    mode,
    'M 1045 1340 C 1070 1400 1110 1430 1090 1490 C 1080 1520 1062 1526 1045 1526 C 1025 1526 1000 1510 998 1478 C 996 1430 1035 1420 1045 1340 Z',
    ['#fff4c4', '#ffc24a'],
    1340,
    1526,
  );
  enamel(
    pen,
    mode,
    'M 920 1538 L 1170 1538 L 1140 1600 L 950 1600 Z',
    ['#b9772f', '#5a3414'],
    1538,
    1600,
  );
  pen.restore();

  // The rim.
  for (const [r, w] of [
    [1008, 12],
    [978, 3],
  ] as const) {
    pen.strokeStyle = GOLD;
    pen.lineWidth = w;
    pen.beginPath();
    pen.arc(1024, 1024, r, 0, Math.PI * 2);
    pen.stroke();
  }
}

export interface Painting {
  paint: HTMLCanvasElement;
  line: HTMLCanvasElement;
}

/** Paint both ways. `scale` shrinks the canvas for small screens. */
export function painting(
  width: number,
  height: number,
  paint: (pen: Pen, mode: Mode) => void,
  scale: number,
): Painting {
  const make = (mode: Mode) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const pen = canvas.getContext('2d')!;
    pen.scale(scale, scale);
    paint(pen, mode);
    return canvas;
  };
  return { paint: make('paint'), line: make('line') };
}
