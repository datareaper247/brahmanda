import { CanvasTexture, SRGBColorSpace } from 'three';
import { cellOf, devas } from './model';
import type { Grid } from './model';

const SERIF = '"Tiro Devanagari Sanskrit", serif';

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!] as const;
}

function texture(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A lotus seen from above: the seat at the middle of the plan. */
function lotus(pen: CanvasRenderingContext2D, x: number, y: number, r: number, petals: number) {
  for (let ring = 0; ring < 3; ring++) {
    const reach = r * (1 - ring * 0.24);
    for (let i = 0; i < petals; i++) {
      const a = ((i + ring * 0.5) / petals) * Math.PI * 2;
      const w = Math.PI / petals;
      const at = (angle: number, d: number) =>
        [x + Math.cos(angle) * d, y + Math.sin(angle) * d] as const;
      pen.beginPath();
      pen.moveTo(...at(a - w, reach * 0.55));
      pen.quadraticCurveTo(...at(a - w * 0.9, reach * 0.95), ...at(a, reach));
      pen.quadraticCurveTo(...at(a + w * 0.9, reach * 0.95), ...at(a + w, reach * 0.55));
      pen.stroke();
    }
  }
}

/** The painted squares of a plan, with the devas of the 81 written in. North is up. */
export function drawPlan(grid: Grid, bare = false, sharp = 1) {
  const size = 2048;
  // A phone holds four of these, so there they are painted at half the size.
  const [c, pen] = canvas(size * sharp);
  pen.scale(sharp, sharp);
  const side = Math.sqrt(grid);
  const cell = size / side;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  // Column 0 is the east, which is on the right.
  const box = (column: number, row: number) => [(side - 1 - column) * cell, row * cell] as const;
  const fill = (column: number, row: number, colour: string) => {
    if (bare) return;
    pen.fillStyle = colour;
    pen.fillRect(...box(column, row), cell, cell);
  };
  const ringOf = (column: number, row: number) =>
    Math.min(column, row, side - 1 - column, side - 1 - row);

  for (let column = 0; column < side; column++)
    for (let row = 0; row < side; row++) {
      const ring = ringOf(column, row);
      const even = (column + row) % 2 === 0;
      const palette =
        ring === 0
          ? ['#3c1222', '#2c0f22']
          : ring < (grid === 81 ? 3 : 3)
            ? ['#132a58', '#10214a']
            : ['#6a4310', '#5a370c'];
      fill(column, row, palette[even ? 0 : 1]!);
      pen.strokeStyle = 'rgba(242,182,50,0.35)';
      pen.lineWidth = 3;
      const [x, y] = box(column, row);
      if (!bare) pen.strokeRect(x + 12, y + 12, cell - 24, cell - 24);
    }

  const gold = '#ffd27a';
  pen.strokeStyle = 'rgba(255,205,110,0.75)';
  pen.lineWidth = 4;
  if (!bare) lotus(pen, size / 2, size / 2, cell * (grid === 81 ? 1.42 : 0.96), 16);

  const write = (text: string, x: number, y: number, px: number, colour: string, max: number) => {
    let s = px;
    pen.font = `${s}px ${SERIF}`;
    s *= Math.min(1, max / pen.measureText(text).width);
    pen.font = `${s}px ${SERIF}`;
    pen.lineWidth = s * 0.16;
    pen.strokeStyle = 'rgba(10,6,14,0.85)';
    pen.strokeText(text, x, y);
    pen.fillStyle = colour;
    pen.fillText(text, x, y);
  };

  if (grid === 81) {
    for (const d of devas) {
      const at = d.squares.map((s) => box(cellOf(s).column, cellOf(s).row));
      const x = at.reduce((sum, [u]) => sum + u, 0) / at.length + cell / 2;
      const y = at.reduce((sum, [, v]) => sum + v, 0) / at.length + cell / 2;
      const big = d.place === 'centre';
      write(
        d.deva,
        x,
        y - (big ? 30 : 20),
        big ? 190 : 74,
        big ? '#fff0c8' : gold,
        cell * (big ? 2.4 : 0.82),
      );
      write(d.name, x, y + (big ? 120 : 52), big ? 82 : 36, '#f1e9da', cell * (big ? 2.4 : 0.84));
    }
  } else {
    // 53.55–56: the same devas are shared out over 64 squares, Brahmā taking the middle four.
    write('ब्रह्मा', size / 2, size / 2 - 30, 180, '#fff0c8', cell * 1.7);
    write('Brahmā', size / 2, size / 2 + 110, 80, '#f1e9da', cell * 1.7);
    pen.strokeStyle = 'rgba(255,205,110,0.55)';
    pen.lineWidth = 5;
    for (const [a, b] of [
      [0, size],
      [size, 0],
    ]) {
      // The two great diagonals, broken where Brahmā's name sits.
      pen.beginPath();
      pen.moveTo(a!, 0);
      pen.lineTo(a! + (b! - a!) * 0.37, size * 0.37);
      pen.moveTo(a! + (b! - a!) * 0.63, size * 0.63);
      pen.lineTo(b!, size);
      pen.stroke();
    }
  }
  return texture(c);
}

type Spot = [x: number, y: number, radius: number];

/** A limb as a chain of rounded, tapering lengths, drawn on both sides of the body. */
function limbs(pen: CanvasRenderingContext2D, joints: Spot[], grow: number) {
  for (const mirror of [1, -1])
    for (let i = 1; i < joints.length; i++) {
      const [ax, ay, ar] = joints[i - 1]!;
      const [bx, by, br] = joints[i]!;
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        pen.beginPath();
        pen.arc((ax + (bx - ax) * t) * mirror, ay + (by - ay) * t, ar + (br - ar) * t + grow, 0, 7);
        pen.fill();
      }
    }
}

/** The Vāstu-puruṣa, face down, head to the north-east and feet to the south-west. */
export function drawPurusha() {
  const size = 1024;
  const [c, pen] = canvas(size);
  pen.translate(size / 2, size / 2);
  // Drawn head up, then turned to point to the north-east.
  pen.rotate(Math.PI / 4);
  pen.lineCap = pen.lineJoin = 'round';

  const body = (grow: number, colour: string) => {
    pen.fillStyle = colour;
    // Head, seen from behind: hair and no face.
    pen.beginPath();
    pen.ellipse(0, -452, 62 + grow, 70 + grow, 0, 0, 7);
    pen.fill();
    limbs(
      pen,
      [
        [0, -400, 28],
        [0, -350, 34],
      ],
      grow,
    );
    // Back.
    pen.beginPath();
    pen.moveTo(-118 - grow, -330 - grow);
    pen.quadraticCurveTo(0, -385 - grow, 118 + grow, -330 - grow);
    pen.bezierCurveTo(95 + grow, -180, 40 + grow, -120, 58 + grow, -20);
    pen.bezierCurveTo(70 + grow, 40, 118 + grow, 80, 96 + grow, 130 + grow);
    pen.quadraticCurveTo(0, 190 + grow, -96 - grow, 130 + grow);
    pen.bezierCurveTo(-118 - grow, 80, -70 - grow, 40, -58 - grow, -20);
    pen.bezierCurveTo(-40 - grow, -120, -95 - grow, -180, -118 - grow, -330 - grow);
    pen.fill();
    // Arms bent with hands drawn in; legs bent out with the soles meeting.
    limbs(
      pen,
      [
        [105, -315, 38],
        [285, -200, 26],
        [170, -105, 17],
        [118, -92, 24],
      ],
      grow,
    );
    limbs(
      pen,
      [
        [62, 105, 52],
        [285, 225, 32],
        [120, 355, 22],
        [28, 430, 17],
        [16, 470, 24],
      ],
      grow,
    );
  };
  pen.shadowColor = '#ff7a30';
  pen.shadowBlur = 30;
  body(9, '#ffb45a');
  pen.shadowBlur = 0;
  body(0, '#531d1c');

  // Spine, hair, and the ornaments at neck, arms and waist.
  pen.strokeStyle = 'rgba(255,196,110,0.85)';
  pen.lineWidth = 4;
  pen.beginPath();
  pen.moveTo(0, -330);
  pen.quadraticCurveTo(14, -150, 0, 60);
  pen.stroke();
  for (let i = -3; i <= 3; i++) {
    pen.beginPath();
    pen.moveTo(i * 5, -515);
    pen.quadraticCurveTo(i * 30, -460, i * 12, -392);
    pen.stroke();
  }
  pen.fillStyle = '#ffc873';
  const bead = (x: number, y: number, r: number) => {
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fill();
  };
  for (let i = -6; i <= 6; i++) {
    bead(i * 13, -352 + (36 - i * i) * 0.9, 6);
    bead(i * 13, 62 + (36 - i * i) * 0.7, 7);
  }
  for (const side of [-1, 1])
    for (const [x, y] of [
      [190, -262],
      [180, -112],
      [52, 405],
    ])
      for (let i = -2; i <= 2; i++) bead(side * (x! + i * 9), y! + i * (y! > 0 ? 8 : -13) * 0.6, 6);
  return texture(c);
}
