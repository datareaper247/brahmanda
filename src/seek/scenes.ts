/** Everything you see, drawn on one 2D canvas so it runs on an ordinary phone. */

export interface Frame {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** Centre of the picture, and the unit most things are sized by. */
  x: number;
  y: number;
  m: number;
  /** Seconds, frozen in calm mode. */
  t: number;
  /** 0 to 1, rising while pressed. */
  breath: number;
  /** 0 to 1 through the current step. */
  k: number;
  taps: number;
  light: string;
}

type Painter = (f: Frame) => void;

/** A repeatable scatter, so a picture stays put from frame to frame. */
const noise = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function glow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  c: string,
  a: number,
) {
  if (r <= 0 || a <= 0) return;
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, `rgba(${c},${a})`);
  q.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = q;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function figure({ g, m }: Frame, x: number, ground: number, size = 1) {
  const s = m * 0.05 * size;
  g.fillStyle = '#05030a';
  g.beginPath();
  g.arc(x, ground - s * 1.9, s * 0.45, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(x - s, ground);
  g.quadraticCurveTo(x, ground - s * 3, x + s, ground);
  g.fill();
}

function door(f: Frame) {
  const { g, x, y, m, k, t, light } = f;
  const w = m * 0.24;
  const h = m * 0.48;
  const y0 = y - h / 2;
  glow(g, x, y, m * 0.55, light, 0.16 + 0.04 * Math.sin(t));
  // Three nights pass as three moons.
  for (let i = 0; i < 3; i++)
    glow(g, x + (i - 1) * m * 0.2, y0 - m * 0.08, m * 0.035, '220,225,255', k * 3 > i ? 0.9 : 0.15);
  const q = g.createLinearGradient(0, y0, 0, y0 + h);
  q.addColorStop(0, `rgb(${light})`);
  q.addColorStop(1, '#3a1208');
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(x - w / 2, y0 + h);
  g.lineTo(x - w / 2, y0 + w / 2);
  g.arc(x, y0 + w / 2, w / 2, Math.PI, 0);
  g.lineTo(x + w / 2, y0 + h);
  g.fill();
  figure(f, x, y0 + h, 1.4);
}

function chariot({ g, x, y, m, t, breath, k }: Frame) {
  const s = m * 0.14;
  const wild = 1 - k;
  const base = y + s * 0.3;
  for (let i = 0; i < 5; i++) {
    const hx = x + (i - 2) * s * 0.62 + Math.sin(t * 3 + i * 2) * wild * (1 - breath) * 16;
    const hy = y - s * 1.35 + Math.cos(t * 2.3 + i) * wild * (1 - breath) * 16;
    g.strokeStyle = `rgba(255,213,138,${0.3 + 0.5 * breath})`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, base - s * 0.3);
    g.quadraticCurveTo(x + (i - 2) * s * 0.2, y - s * 0.5, hx, hy);
    g.stroke();
    glow(g, hx, hy, 20 + breath * 14, '255,170,90', 0.9);
  }
  g.strokeStyle = '#ffd58a';
  g.lineWidth = 2;
  for (const dx of [-s, s]) {
    g.beginPath();
    g.arc(x + dx, base + s * 0.5, s * 0.55, 0, Math.PI * 2);
    g.stroke();
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2 + t * (0.3 + breath);
      g.beginPath();
      g.moveTo(x + dx, base + s * 0.5);
      g.lineTo(x + dx + Math.cos(a) * s * 0.55, base + s * 0.5 + Math.sin(a) * s * 0.55);
      g.stroke();
    }
  }
  g.beginPath();
  g.moveTo(x - s, base + s * 0.5);
  g.lineTo(x + s, base + s * 0.5);
  g.moveTo(x - s * 0.6, base + s * 0.5);
  g.lineTo(x - s * 0.4, base - s * 0.3);
  g.lineTo(x + s * 0.4, base - s * 0.3);
  g.lineTo(x + s * 0.6, base + s * 0.5);
  g.stroke();
  glow(g, x, base, s * (0.5 + breath * 0.7), '255,250,230', 0.85);
}

function vessel(f: Frame, salt: number, mist: number) {
  const { g, x, y, m, t, light } = f;
  const r = m * 0.24;
  glow(g, x, y, r * 1.9, light, 0.1 + mist * 0.2);
  g.fillStyle = `rgba(${light},${0.14 + mist * 0.12})`;
  g.beginPath();
  g.ellipse(x, y - r * 0.2, r, r * 0.18, 0, 0, Math.PI);
  g.arc(x, y - r * 0.2, r, 0.18, Math.PI - 0.18);
  g.fill();
  g.strokeStyle = 'rgba(200,225,255,.7)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(x, y - r * 0.2, r, r * 0.18, 0, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(x, y - r * 0.2, r, 0, Math.PI);
  g.stroke();
  // Grains leave the lump and drift until they are too fine to see.
  for (let i = 0; i < 160; i++) {
    const a = noise(i) * Math.PI * 2 + t * 0.1;
    const d = Math.sqrt(noise(i, 1)) * r * 0.85 * salt;
    const px = x + Math.cos(a) * d;
    const py = y + r * 0.3 + Math.sin(a) * d * 0.55 + (1 - salt) * noise(i, 2) * 8;
    g.fillStyle = `rgba(255,255,255,${0.9 * (1 - salt * salt)})`;
    g.fillRect(px, py, 2, 2);
  }
}

function house({ g, m }: Frame, x: number, ground: number, lit: boolean) {
  const w = m * 0.12;
  const h = m * 0.11;
  g.fillStyle = '#0f0b17';
  g.beginPath();
  g.moveTo(x - w / 2, ground);
  g.lineTo(x - w / 2, ground - h);
  g.lineTo(x, ground - h * 1.6);
  g.lineTo(x + w / 2, ground - h);
  g.lineTo(x + w / 2, ground);
  g.fill();
  g.strokeStyle = '#2d2440';
  g.stroke();
  if (lit) glow(g, x, ground - h * 0.5, w * 0.7, '255,190,90', 0.9);
  g.fillStyle = lit ? '#ffcf7a' : '#241c33';
  g.fillRect(x - w * 0.12, ground - h * 0.7, w * 0.24, h * 0.7);
}

function town(f: Frame, lit: (i: number) => boolean) {
  const { x, y, m } = f;
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 5; col++) {
      const i = row * 5 + col;
      house(
        f,
        x + (col - 2 + (row % 2) * 0.4 - 0.2) * m * 0.17,
        y - m * 0.08 + row * m * 0.17,
        lit(i),
      );
    }
}

function lives(f: Frame, calm: number, parted: number) {
  const { g, w, y, x, m, t } = f;
  for (let i = 0; i < 260; i++) {
    let px = noise(i) * w;
    const py = y - m * 0.32 + noise(i, 1) * m * 0.66;
    const side = px < x ? -1 : 1;
    if (Math.abs(px - x) < m * 0.12) px += side * parted * m * 0.12;
    const wob = Math.sin(t * (0.6 + noise(i, 2)) + i) * (2 + (1 - calm) * 5);
    glow(g, px + wob, py, 3 + noise(i, 3) * 6, '150,240,180', 0.25 + 0.5 * noise(i, 4));
  }
}

function layers(f: Frame, rise: number) {
  const { g, w, h, x, m, light } = f;
  // Each sky opens into another; the last one never arrives.
  for (let i = 0; i < 14; i++) {
    const z = (i / 14 + rise) % 1;
    const r = m * 0.04 + z * z * Math.max(w, h) * 0.8;
    g.strokeStyle = `rgba(${light},${Math.sin(z * Math.PI) * 0.7})`;
    g.lineWidth = 1 + z * 2;
    g.beginPath();
    g.ellipse(x, f.y, r, r * 0.55, 0, 0, Math.PI * 2);
    g.stroke();
    for (let n = 0; n < 10; n++) {
      const a = noise(n, i) * Math.PI * 2;
      glow(g, x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.55, 2 + z * 8, '255,255,255', z * 0.8);
    }
  }
  glow(g, x, f.y, m * 0.09, '255,250,235', 0.9);
}

export const painters: Record<string, Painter> = {
  gift(f) {
    const { g, x, y, m } = f;
    glow(g, x, y + m * 0.1, m * 0.35, '255,120,50', 0.35);
    for (let i = 0; i < 60; i++) {
      const rise = (noise(i) + f.t * (0.08 + noise(i, 1) * 0.1)) % 1;
      glow(
        g,
        x + (noise(i, 2) - 0.5) * m * 0.25 * (1 - rise),
        y + m * 0.15 - rise * m * 0.4,
        4,
        '255,180,80',
        1 - rise,
      );
    }
    figure(f, x - m * 0.22, y + m * 0.2, 2);
    figure(f, x + m * 0.22, y + m * 0.2, 1.3);
  },
  door,
  gold(f) {
    const { g, x, y, m, t, k, breath } = f;
    for (let i = 0; i < 110; i++) {
      const a = i * 2.4 + t * (0.1 + (i % 5) * 0.02);
      const r = m * (0.08 + (i % 17) / 34);
      glow(
        g,
        x + Math.cos(a) * r * 1.3,
        y + Math.sin(a) * r,
        (7 + (i % 4) * 5) * (1 + breath),
        '255,190,60',
        0.55 * (1 - k),
      );
    }
    glow(g, x, y, m * (0.02 + k * 0.1), '210,225,255', 0.9);
  },
  clear({ g, x, y, m, t }) {
    glow(g, x, y, m * 0.22 + Math.sin(t) * 6, '210,225,255', 0.8);
  },
  chariot,
  flame({ g, x, y, m, t, light }) {
    glow(g, x, y, m * 0.45, light, 0.2);
    for (let i = 0; i < 3; i++) {
      const flick = Math.sin(t * (3 + i) + i) * m * 0.008;
      g.fillStyle = `rgba(${i === 2 ? '255,250,230' : light},${0.35 + i * 0.3})`;
      const s = m * (0.12 - i * 0.035);
      g.beginPath();
      g.moveTo(x + flick, y - s * 1.6);
      g.bezierCurveTo(x + s, y - s * 0.3, x + s * 0.7, y + s * 0.6, x, y + s * 0.6);
      g.bezierCurveTo(x - s * 0.7, y + s * 0.6, x - s, y - s * 0.3, x + flick, y - s * 1.6);
      g.fill();
    }
  },
  vessel: (f) => vessel(f, 0, 0),
  salt: (f) => vessel(f, f.k, f.k),
  dissolved: (f) => vessel(f, 1, 0.4 + f.taps * 0.2),
  mirror({ g, x, y, m, breath, t, light }) {
    for (let i = 7; i > 0; i--) {
      g.strokeStyle = `rgba(${light},${0.6 - i * 0.065})`;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(x, y, i * m * 0.035 * (1 + breath * 0.5) + Math.sin(t + i) * 2, 0, Math.PI * 2);
      g.stroke();
    }
    glow(g, x, y, m * (0.05 + breath * 0.08), '255,255,255', 0.95);
  },
  city(f) {
    town(f, (i) => [7, 2, 11, 5, 13].slice(0, f.taps).includes(i));
  },
  lamps(f) {
    town(f, (i) => noise(i, 7) < 0.45 + f.k);
  },
  path: (f) => lives(f, 0, 0),
  step(f) {
    lives(f, 1, 1);
    figure(f, f.x, f.y + f.m * (0.28 - f.k * 0.45), 1.6 - f.k * 0.5);
  },
  bloom(f) {
    lives(f, 1, 0.4);
    glow(f.g, f.x, f.y, f.m * (0.08 + f.k * 0.12), '220,255,230', 0.8);
  },
  skies: (f) => layers(f, f.k * 0.9 + f.t * 0.015),
  endless: (f) => layers(f, f.t * 0.01),
};
