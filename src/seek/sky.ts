import { realms } from './realms';
import { glow } from './scenes';
import type { Frame } from './scenes';

const turn = Math.PI * 2;

/** The same five lights surround the opening flower and return as the knots of the net. */
export function constellation(f: Frame, net: boolean, visited: Set<string>, active: string) {
  const { g, x, y, m, t } = f;
  const r = m * 0.39;
  const gold = '240,189,115';
  g.save();
  g.translate(x, y);
  const ring = (radius: number, alpha: number) => {
    g.beginPath();
    g.arc(0, 0, radius * r, 0, turn);
    g.strokeStyle = `rgba(${gold},${alpha})`;
    g.stroke();
  };
  glow(g, 0, 0, r * 1.45, '112,94,189', 0.19);
  ring(1.13, 0.26);
  ring(1.09, 0.44);
  ring(1, 0.6);
  ring(0.94, 0.27);
  ring(0.57, 0.38);
  // Fine divisions around the edge, with a longer mark at each jewel.
  for (let i = 0; i < 120; i++) {
    g.rotate(turn / 120);
    g.beginPath();
    g.moveTo(0, -r * 1.09);
    g.lineTo(0, -r * (i % 6 ? 1.06 : 1.01));
    g.strokeStyle = i % 6 ? '#dfab6855' : '#fed897ab';
    g.stroke();
  }

  const jewels = realms.map((realm, i) => {
    const a = (turn * i) / realms.length;
    return { realm, u: Math.sin(a) * r, v: -Math.cos(a) * r };
  });
  for (const [i, a] of jewels.entries()) {
    for (const b of jewels.slice(i + 1)) {
      g.beginPath();
      g.moveTo(a.u, a.v);
      g.quadraticCurveTo(0, 0, b.u, b.v);
      g.strokeStyle = net ? '#ffe4ba99' : '#efbb783b';
      g.stroke();
    }
  }

  // Layer translucent petals around a single point of light.
  for (let layer = 0; layer < 3; layer++) {
    g.save();
    const length = r * (0.83 - layer * 0.22) * (1 + 0.025 * Math.sin(t * 0.75));
    const gradient = g.createLinearGradient(0, 0, 0, -length);
    gradient.addColorStop(0, '#ffb36b88');
    gradient.addColorStop(0.45, '#a3475644');
    gradient.addColorStop(1, '#eab07719');
    g.rotate(layer * 0.2 + t * (layer % 2 ? -0.015 : 0.015));
    g.fillStyle = gradient;
    g.strokeStyle = ['#d9936977', '#ffbf78ad', '#ffe3a7de'][layer]!;
    for (let i = 0; i < 15; i++) {
      g.beginPath();
      g.moveTo(0, 0);
      for (const sign of [-1, 1]) {
        const d = sign * length;
        g.bezierCurveTo(d * 0.4, -length * 0.35, d * 0.1, -length * 0.8, 0, -length);
        g.moveTo(0, 0);
      }
      g.fill();
      g.stroke();
      g.rotate(turn / 15);
    }
    g.restore();
  }
  glow(g, 0, 0, r * 0.42, '255,139,52', 0.8);
  glow(g, 0, 0, r * 0.16, gold, 1);
  ring(0.1, 0.8);
  ring(0.14, 0.45);
  for (const { realm, u, v } of jewels) {
    const lit = active === realm.id;
    const size = r * (lit ? 0.085 : visited.has(realm.id) ? 0.065 : 0.048);
    glow(g, u, v, size * 4.5, realm.light, 0.6);
    glow(g, u, v, size * 2, realm.light, 1);
    g.save();
    g.translate(u, v);
    ring(0.092, lit ? 1 : 0.48);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      g.rotate(turn / 4);
      g.lineTo(0, -size * 1.45);
      g.lineTo(size * 0.27, -size * 0.27);
    }
    g.fillStyle = '#fffbe3';
    g.fill();
    g.restore();
  }
  g.restore();
}
