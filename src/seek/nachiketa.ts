/** Original silhouettes for the eight scenes of Three nights at Death’s door. */
import type { Frame } from './scenes';

type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
type Scene = (g: Brush, t: number, progress: number, breath: number) => void;

const ink = '#100d22';
const night = '#090819';
const gold = '#ffc875';
const ivory = '#fff2bf';
const blue = '#c9e8ff';
const tau = Math.PI * 2;

// Only fixed outlines go in this cache. Parse them once, on first use in a browser.
const outlines = new Map<string, Path2D>();

function shape(g: Brush, d: string, fill: Paint | null, edge?: Paint, width = 2) {
  let path = outlines.get(d);
  if (!path) {
    path = new Path2D(d);
    outlines.set(d, path);
  }
  if (fill) {
    g.fillStyle = fill;
    g.fill(path);
  }
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = width;
    g.stroke(path);
  }
}

function disc(g: Brush, x: number, y: number, r: number, color: Paint, line = 0) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  if (line) {
    g.lineWidth = line;
    g.strokeStyle = color;
    g.stroke();
  } else {
    g.fillStyle = color;
    g.fill();
  }
}

function wash(g: Brush, top: number, bottom: number, ...colors: string[]) {
  const gradient = g.createLinearGradient(0, top, 0, bottom);
  colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
  return gradient;
}

function halo(g: Brush, x: number, y: number, w: number, h: number, color: string) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  g.fillStyle = light;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function star(g: Brush, x: number, y: number, r: number) {
  g.save();
  g.translate(x, y);
  g.scale(r / 20, r / 20);
  shape(g, 'M0 -20 Q2 -2 14 0 Q2 2 0 20 Q-2 2 -14 0 Q-2 -2 0 -20', ivory);
  g.restore();
}

// Pale foothills, then a second, nearer ridge. Let their edges die into the sky.
function dusk(g: Brush, cool = false) {
  halo(g, 0, 28, 790, 394, cool ? '#446aaa' : '#983958');
  halo(g, 0, 77, 575, 234, cool ? '#bce7ff' : '#ffae5d');
  shape(
    g,
    'M-690 138 L-506 67 -444 73 -372 45 -363 50 -289 22 -264 39 -247 37 -156 69 -80 62 12 86 165 27 195 37 254 8 329 62 411 42 478 76 536 69 678 161 Z',
    cool ? '#342e57ac' : '#581e3b99',
  );
  shape(
    g,
    'M-760 175 Q-532 25 -297 114 Q-223 96 -152 124 Q-20 142 154 86 Q227 66 302 82 Q431 105 534 69 L774 171 L774 244 H-760Z',
    wash(g, 86, 220, '#1d132f', '#090718', '#05040b00'),
  );
  halo(g, 0, 169, 590, 52, '#060511');
}

function water(g: Brush, x: number, top: number, t: number, color: string) {
  g.save();
  for (let i = 0; i < 38; i++) {
    const z = i / 38;
    const spread = 26 + 124 * z;
    const offset = Math.sin(i * 14) * spread * 0.6 + Math.sin(i + t * 0.6) * 5;
    const width = (0.32 + Math.cos(i * 8) * 0.24) * spread;
    g.globalAlpha = 0.8 * (1 - z);
    g.fillStyle = color;
    g.fillRect(x + offset - width / 2, top + i * 3, width, 1.6);
  }
  g.restore();
}

// Nachiketa looks to the left. The same profile returns at a much larger scale.
function profile(g: Brush) {
  shape(
    g,
    'M-11 0 Q-8 -14 -12 -15 Q-22 -13 -21 -20 L-23 -22 -21 -26 -27 -28 -21 -37 C-24 -57 -4 -68 14 -56 C27 -48 25 -31 14 -24 L11 -17 15 -2',
    ink,
    gold,
    1.6,
  );
  shape(
    g,
    'M-21 -39 C-19 -47 -3 -42 0 -30 Q4 -37 8 -32 Q11 -24 6 -21 Q17 -17 23 -30 Q24 -25 22 -22 C38 -33 28 -55 18 -59 Q-2 -73 -20 -53 Q-28 -44 -26 -39 Z',
    night,
  );
  shape(g, 'M-25 -45 Q-12 -70 12 -61 M-22 -36 Q-15 -39 -10 -35', null, gold, 1.2);
  shape(g, 'M-21 -33 L-13 -32 -19 -31 M-22 -22 L-17 -22 -22 -21', ivory);
  disc(g, 5, -24, 2.4, gold);
  shape(g, 'M-10 -15 L-1 -17 -9 -11', '#ab5d45');
}

function boy(g: Brush, x: number, y: number, size: number, asking = false) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  shape(g, 'M-19 -44 L-16 -9 -32 -3 -32 0 -3 0 2 -42 M8 -46 L14 -9 3 -2 3 0 29 0 23 -50', ink);
  shape(
    g,
    'M-28 -37 Q-8 -87 -23 -111 Q-28 -143 -7 -145 L15 -145 Q33 -141 26 -108 Q19 -95 36 -41 Q11 -30 -28 -37Z',
    ink,
    gold,
  );
  shape(g, 'M-21 -90 Q6 -81 25 -96 L31 -79 Q9 -65 -21 -81Z', '#d46941');
  shape(g, 'M-21 -81 Q-1 -69 27 -86 M1 -74 L-12 -45 M-26 -45 Q7 -39 31 -48', null, gold);
  shape(g, 'M-20 -140 Q1 -128 25 -100 L25 -115 Q9 -142 -6 -144Z', '#ffa55b');
  if (asking) {
    shape(
      g,
      'M-3 -124 L-32 -101 -61 -113 -69 -124 -69 -112 -83 -117 Q-80 -108 -66 -104 L-34 -83 Q-29 -80 6 -108',
      ink,
      gold,
    );
  } else {
    shape(g, 'M-10 -118 L-12 -75 Q-10 -60 -4 -62 L4 -70 5 -118', ink, '#e98950');
    shape(g, 'M-14 -81 L3 -78', null, gold, 3);
  }
  g.translate(0, -141);
  g.rotate(0.18);
  profile(g);
  g.restore();
}

function flame(g: Brush, x: number, y: number, size: number, t: number) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  halo(g, 0, -66, 210, 210, '#ff762bba');
  const tongue = 'M0 0 C-87 -13 -13 -98 5 -184 C-2 -113 98 -21 0 0Z';
  for (let i = 0; i < 3; i++) {
    g.rotate(Math.sin(2.6 * t + i) * 0.048);
    shape(g, tongue, wash(g, -184, 0, i ? gold : '#ff7138', i ? '#fffde3' : '#ffbb46'));
    g.scale(0.68, 0.72);
  }
  g.restore();
}

function tree(g: Brush) {
  // One branch leans over the boy to balance the weight of the cow.
  shape(
    g,
    'M270 164 Q347 142 336 63 Q321 -36 257 -71 Q192 -82 150 -129 Q231 -81 256 -93 Q223 -125 226 -175 Q249 -114 306 -83 L345 -36 Q356 -123 427 -178 Q375 -95 371 -52 Q396 -83 472 -77 Q390 -57 368 12 Q342 119 429 155Z',
    night,
  );
  shape(
    g,
    'M334 76 Q332 -31 254 -72 Q201 -80 155 -125 M258 -90 Q223 -127 226 -172',
    null,
    '#bb7259',
  );
  shape(g, 'M362 93 Q345 38 354 -21 M384 127 Q351 91 366 7', null, '#7b3b4e');
  const clusters = [
    [184, -143],
    [270, -165],
    [363, -138],
    [434, -102],
  ] as const;
  for (const [x, y] of clusters) {
    g.save();
    g.translate(x, y);
    for (let i = 0; i < 10; i++) {
      g.rotate(tau / 10);
      shape(g, 'M0 0 Q-27 -25 0 -65 Q24 -25 0 0', i % 2 ? '#191127' : '#211029');
      shape(g, 'M0 -63 Q-13 -44 -11 -28', null, '#97555a', 1.5);
    }
    g.restore();
  }
}

function gift(g: Brush, t: number) {
  dusk(g);
  halo(g, -41, 13, 420, 293, '#ff9137');
  disc(g, -41, 7, 147, wash(g, -142, 128, '#ffe592', '#f99146', '#c34a3600'));
  disc(g, -41, 7, 157, '#ffc7758a', 1.4);
  tree(g);
  shape(g, 'M-492 180 Q-270 153 -58 163 Q138 168 473 172Z', night);
  // A cow with a low head and visible ribs.
  shape(
    g,
    'M-371 47 Q-349 5 -312 24 L-256 16 Q-220 9 -218 44 L-207 105 -212 123 -220 109 -223 54 -234 94 -221 125 -219 163 -237 163 -237 129 -258 104 -270 156 -288 156 -278 99 Q-309 108 -330 94 L-335 161 -351 161 -347 102 -362 153 -378 153 -363 84 -384 100 -397 105 -419 132 -443 122 -426 78 -453 60 -427 66 Q-458 44 -436 16 Q-436 48 -410 52 Q-388 31 -399 12 Q-373 32 -393 61 L-379 54Z',
    '#211329',
    '#f9ab6a',
    2.4,
  );
  shape(
    g,
    'M-344 38 Q-330 66 -338 80 M-327 35 Q-312 61 -319 82 M-309 34 Q-291 60 -298 80 M-393 63 L-367 82',
    null,
    '#b0674f',
    3,
  );
  disc(g, -412, 84, 3, ivory);
  // His father's open hand points past the fire.
  shape(
    g,
    'M-187 160 L-162 28 Q-184 -35 -150 -63 L-150 -79 Q-179 -108 -151 -129 Q-157 -154 -135 -148 Q-120 -145 -128 -128 Q-107 -122 -109 -99 L-101 -90 -107 -87 Q-112 -62 -128 -57 L-123 -51 -86 -24 -34 -44 -21 -58 -21 -47 -3 -52 -12 -39 -83 -2 -114 -9 -115 31 -87 154 -72 162 -110 162 -133 111 -146 163Z',
    ink,
    '#ffbe6e',
  );
  shape(
    g,
    'M-154 -65 Q-114 -47 -115 11 Q-144 -41 -171 -34Z M-165 16 Q-148 32 -114 21 L-110 39 Q-145 45 -166 27Z',
    '#a34030',
  );
  shape(
    g,
    'M-171 -33 Q-141 -41 -115 11 M-168 27 Q-139 48 -110 37 M-125 50 L-148 136 M-168 147 L-149 52 M-133 -56 Q-103 -15 -73 -22',
    null,
    gold,
    2.2,
  );
  disc(g, -140, -93, 4, gold);
  shape(g, 'M-124 -102 L-111 -106 -114 -100Z', ivory);
  boy(g, 195, 164, 1.1, true);
  shape(g, 'M-43 165 L-38 144 -26 144 -26 125 76 125 76 144 87 144 93 165Z', ink, '#d98544');
  shape(g, 'M-39 143 H86 M-26 128 H76', null, gold, 3);
  flame(g, 25, 124, 0.62, t);
  for (let i = 0; i < 32; i++) {
    const rise = (i * 0.37 + t * (0.1 + (i % 5) * 0.016)) % 1;
    disc(
      g,
      25 + Math.sin(i * 29 + rise * 7) * (18 + rise * 63),
      111 - rise * 269,
      2.7 * (1 - rise),
      ivory,
    );
  }
}

function gate(g: Brush, open: boolean) {
  dusk(g, !open);
  const light = open ? gold : '#abc1ed';
  const stone = wash(g, -148, 180, '#2b2140', '#141027', night);
  // Steps widen towards the visitor.
  for (let i = 0; i < 5; i++) {
    const half = 225 + i * (17 + i * 2);
    const y = 110 + i * (9 + i * 1.6);
    g.fillStyle = stone;
    g.fillRect(-half, y, half * 2, 20);
    g.fillStyle = open ? '#e79d52' : '#656392';
    g.fillRect(-half, y, half * 2, 2);
  }
  g.fillStyle = open ? wash(g, -116, 110, '#cd5738', '#ffb64d', ivory) : night;
  g.fillRect(-132, -116, 264, 226);
  if (!open) {
    halo(g, 0, 3, 104, 139, '#c75b37');
    g.fillStyle = gold;
    g.fillRect(-2, -114, 4, 225);
  }
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    if (!open) {
      shape(g, 'M4 -115 H132 V108 H4Z', '#171028e8', '#be7658');
      shape(g, 'M15 -102 H119 V94 H15Z M20 -97 H114 V89 H20Z', null, '#724461');
      disc(g, 35, 7, 9, gold, 2);
      disc(g, 35, 7, 3, gold);
    }
    shape(
      g,
      'M130 -113 H213 V-88 H196 V74 H211 V90 H222 V110 H120 V91 H129 V75 H139 V-89 H130Z',
      stone,
      '#756180',
    );
    shape(
      g,
      'M143 -92 V73 M155 -78 V60 M172 -78 V60 M190 -78 V60 M130 75 H208 M123 91 H216 M132 -97 H211',
      null,
      '#605074',
      3,
    );
    shape(g, 'M137 -89 H98 Q138 -50 138 -9Z M138 -89 V73 H129 M120 109 H223', ink, light);
    shape(g, 'M131 -89 Q125 -62 100 -61 Q125 -62 130 -38Z', gold);
    g.restore();
  }
  shape(
    g,
    'M-217 -112 L-249 -145 H249 L217 -112Z M-192 -145 L-206 -158 H206 L192 -145Z',
    stone,
    light,
  );
  shape(g, 'M-235 -135 H235 M-222 -120 H222', null, '#866778');
  for (let i = -10; i <= 10; i++) {
    disc(g, i * 21, -127, 3, light);
  }
  halo(g, 0, 108, 267, 41, open ? '#ffe79bcc' : '#e9743b8f');
}

function door(g: Brush, t: number, k: number) {
  gate(g, false);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 90;
    const y = i === 1 ? -215 : -200;
    disc(g, x, y, 18, '#817497', 1.6);
    if (i <= k * 3) {
      halo(g, x, y, 70 + 3 * Math.cos(t), 63, '#82b8fd99');
      disc(g, x, y, 14, blue);
    }
  }
  boy(g, 69, 149, 0.63);
}

function wishes(g: Brush, t: number) {
  gate(g, true);
  halo(g, 0, 8, 151, 94, '#ca4733');
  for (let i = -1; i <= 1; i++) {
    const x = i * 63;
    const y = (i === 0 ? -54 : -25) + 2 * Math.sin(t + i);
    disc(g, x, y, 18, ivory, 2);
    if (i !== 1) {
      halo(g, x, y, 46, 46, '#ffef83');
      star(g, x, y, 25);
    }
  }
  boy(g, 62, 142, 0.85, true);
}

function question(g: Brush, t: number) {
  halo(g, 75, -16, 459, 283, '#933d52');
  halo(g, 99, -55, 215, 210, '#ffc375');
  halo(g, -171, -76, 222, 189, '#4763a1');
  disc(g, -171, -76, 96, '#9dadd178', 1.5);
  disc(g, -171, -76, 106, '#9dadd153', 1.5);
  halo(g, -171, -76, 66, 104, '#dff4ff');
  star(g, -171, -76, 36 + 2.5 * Math.sin(t));
  g.save();
  g.translate(117, 86);
  g.scale(4.5, 4.5);
  g.rotate(0.35);
  profile(g);
  g.restore();
  shape(
    g,
    'M-80 236 Q-34 91 61 55 Q112 106 174 88 Q279 131 341 236Z',
    wash(g, 88, 236, ink, night, '#09081900'),
  );
  shape(g, 'M25 67 L61 51 Q139 112 173 81 L196 97 Q120 131 25 67', '#a34534');
  shape(g, 'M29 70 Q112 125 192 99 M53 61 Q123 113 175 89', null, gold, 3);
}

function elephant(g: Brush) {
  shape(
    g,
    'M-217 17 Q-209 -97 -110 -100 L37 -103 Q100 -160 168 -93 L191 -64 Q201 -35 199 4 C191 102 241 88 233 34 Q223 15 246 19 C285 114 185 147 170 57 L154 -2 Q142 16 111 19 L103 122 48 122 43 29 Q-32 52 -109 24 L-141 123 -195 123 -177 20 Q-181 -2 -188 -17 Q-203 34 -216 91 L-230 100Z',
    '#301633',
    gold,
    3,
  );
  shape(g, 'M-136 44 L-101 26 -90 111 -126 111 M-5 34 L32 28 16 113 -23 113', '#462044', '#ad5843');
  shape(g, 'M71 -102 C9 -105 14 -14 69 1 Q116 0 97 -77', '#54213f', '#ca7948');
  shape(g, 'M145 -7 Q193 20 227 -16 Q204 39 150 8Z', ivory);
  shape(g, 'M126 -117 Q167 -91 194 -43 L176 -34 147 -74Z', '#c2582e', gold);
  disc(g, 146, -53, 5, ivory);
  // Embroidered cloth and pendants.
  shape(g, 'M-155 -97 Q-67 -113 11 -99 L-3 -18 -68 14 -154 -13Z', '#982f39', gold, 3);
  shape(
    g,
    'M-142 -91 L-141 -23 -67 1 -16 -26 -4 -94 M-132 -85 L-132 -30 -68 -9 -27 -32 -16 -90',
    null,
    gold,
    2,
  );
  disc(g, -76, -57, 26, gold, 2);
  star(g, -76, -57, 23);
  for (let i = -4; i <= 4; i++) {
    disc(g, -72 + i * 18, 19 - Math.abs(i * 6), 4, gold);
  }
  shape(g, 'M-188 104 H-139 M54 103 H101 M116 22 Q156 42 152 67', null, gold, 5);
  disc(g, 150, 73, 9, gold);
}

function treasure(g: Brush, t: number, k: number) {
  dusk(g, true);
  halo(g, 0, -63, 225, 228, '#a7ccff63');
  star(g, 0, -63, 21);
  g.save();
  const remaining = 1 - k * k;
  g.globalAlpha = remaining;
  halo(g, 0, 17, 537, 307, '#ff8421');
  disc(g, 0, 6, 185, wash(g, -176, 142, ivory, gold, '#f9791600'));
  disc(g, 0, 6, 198, gold, 1.5);
  g.translate(0, 38);
  elephant(g);
  for (let i = 0; i < 31; i++) {
    const x = (i % 2 ? -1 : 1) * (205 + ((137 * i) % 221));
    const fall = (357 * i + t * 9) % 325;
    const y = fall - 208;
    const r = 5 + (i % 5) * 2;
    g.globalAlpha = remaining * Math.min(1, fall / 30, (325 - fall) / 30);
    disc(g, x, y, r, '#dfa241', 2);
    disc(g, x, y, r - 3, gold);
  }
  g.restore();
}

function clear(g: Brush, t: number) {
  dusk(g, true);
  halo(g, -72, -67, 151, 140, '#bfdeff98');
  disc(g, -72, -67, 64, '#d4e5ff55', 1.4);
  star(g, -72, -67, 26 + Math.sin(t) * 2);
  water(g, -72, 97, t, blue);
  shape(g, 'M61 176 L115 154 177 147 225 160 365 136 542 181Z', night);
  boy(g, 174, 153, 1.17);
}

function cart(g: Brush) {
  // Seated passenger with a loose wrap behind the standing driver.
  shape(
    g,
    'M-371 42 Q-363 -7 -353 -76 Q-342 -103 -329 -104 L-329 -120 Q-350 -160 -315 -164 Q-297 -167 -291 -140 L-285 -130 -291 -128 Q-288 -116 -306 -115 L-304 -102 Q-296 -100 -290 -72 L-292 -22 -254 -18 Q-239 -5 -252 56Z',
    ink,
    gold,
    2.4,
  );
  shape(
    g,
    'M-349 -86 Q-329 -85 -298 -53 L-295 -72 -322 -104Z M-355 -10 Q-321 -46 -269 -13 L-299 16Z',
    '#ae4238',
  );
  shape(
    g,
    'M-355 0 Q-317 -42 -271 -12 M-338 -78 L-323 -35 -265 -24 M-325 -102 Q-303 -81 -295 -48',
    null,
    gold,
  );
  disc(g, -315, -130, 3.5, gold);
  shape(g, 'M-304 -141 L-293 -144 -294 -139Z', ivory);

  shape(
    g,
    'M-254 33 L-231 -56 Q-258 -117 -226 -122 L-224 -134 Q-251 -174 -218 -179 Q-194 -185 -190 -157 L-184 -149 -190 -147 Q-187 -134 -203 -131 L-200 -121 Q-188 -114 -179 -103 L-161 -92 -101 -104 -89 -116 -82 -103 -94 -90 -160 -72 -186 -78 -169 -20 -166 27Z',
    ink,
    gold,
    2.4,
  );
  // A windblown sash, edged in gilt.
  shape(
    g,
    'M-234 -123 C-258 -139 -246 -197 -325 -185 Q-268 -213 -250 -174 Q-232 -145 -192 -114 L-175 -58Z',
    '#bc4930',
    gold,
  );
  shape(
    g,
    'M-194 -96 L-158 -72 -108 -84 -98 -98 -88 -84 -99 -70 -162 -52 -207 -74',
    ink,
    gold,
    2.4,
  );
  shape(g, 'M-225 -44 L-180 -48 -173 -27 -232 -23Z', '#bd4933', gold);
  disc(g, -211, -147, 3.5, gold);
  shape(g, 'M-204 -157 L-193 -159 -193 -154Z', ivory);
  shape(g, 'M-123 -101 L-118 -85 M-122 -78 L-118 -63', null, gold, 5);

  shape(
    g,
    'M-405 -39 Q-396 20 -278 6 L-179 1 Q-133 -5 -141 -56 Q-85 -51 -137 82 H-361Z',
    '#642035',
    gold,
    4,
  );
  shape(
    g,
    'M-392 -4 Q-341 29 -249 16 Q-118 26 -132 -33 M-368 56 H-130 M-362 69 H-139',
    null,
    gold,
    2.5,
  );
  for (let i = 0; i < 7; i++) disc(g, -257 + 18 * i, 37, 4.5, gold);
  disc(g, -403, -41, 9, gold);
  disc(g, -140, -55, 7, gold);
  disc(g, -298, 77, 93, night);
  disc(g, -298, 77, 91, gold, 5);
  disc(g, -298, 77, 78, '#d68344', 4);
  g.save();
  g.translate(-298, 77);
  for (let i = 0; i < 16; i++) {
    g.rotate(tau / 16);
    shape(g, 'M-3 -18 L0 -71 3 -18 0 -12Z', gold);
    disc(g, 0, -84, 2, ivory);
  }
  g.restore();
  disc(g, -298, 77, 18, '#b4492e', 6);
  disc(g, -298, 77, 7, ivory);
}

function horse(g: Brush, rear: boolean, t: number, tension: number) {
  const x = rear ? 211 : 101;
  const y = rear ? -34 : 18;
  const coat = rear ? '#ae5234' : '#28122c';
  const shadow = rear ? '#60293b' : '#180e25';
  const angle = tension * (0.18 * Math.sin(t * 2.2 + (rear ? 1.5 : 0)) - 0.12) + 0.11;
  g.save();
  g.translate(x, y);

  // The farther legs stand behind the barrel. The near foreleg lifts at the shoulder.
  shape(
    g,
    'M-70 9 Q-67 49 -89 67 L-57 122 -67 120 -49 138 -35 129 -74 61 -47 23 M52 6 L57 78 36 126 36 137 62 137 53 127 72 77 86 13',
    shadow,
    '#bb663e',
  );
  shape(
    g,
    'M-107 -10 Q-90 36 -119 59 L-144 130 -126 142 -156 142 -158 129 -139 60 Q-145 30 -129 -18Z',
    coat,
    gold,
  );
  g.save();
  g.translate(99, 22);
  g.rotate(-tension * (0.28 + 0.25 * Math.sin(t * 2.2 + (rear ? 2 : 0))));
  shape(g, 'M-24 -10 L-9 48 7 110 5 121 32 121 18 105 8 52 13 -14Z', coat, gold);
  g.restore();

  shape(
    g,
    'M-109 -34 C-149 -69 -171 -18 -214 -35 Q-183 4 -157 -16 Q-177 6 -200 10 Q-170 24 -146 1 Q-128 -25 -106 -22',
    shadow,
    '#bc6e44',
  );
  shape(g, 'M-118 -26 C-173 -23 -157 23 -217 36 Q-172 35 -157 19', null, gold);
  shape(
    g,
    'M-137 -4 Q-131 -65 -72 -48 Q-9 -32 59 -57 Q111 -76 119 -17 Q141 35 88 47 L55 31 Q-17 64 -74 25 Q-121 43 -137 -4Z',
    coat,
    gold,
    2.6,
  );
  shape(
    g,
    'M-110 -30 Q-82 -49 -29 -22 M-114 9 Q-103 29 -83 16 M-53 20 Q-10 45 26 26',
    null,
    '#dc8f59',
    2,
  );
  shape(g, 'M-57 -44 Q-12 -39 31 -48 L27 -7 -17 10 -54 -6Z', '#a3322b', gold);
  star(g, -15, -20, 17);

  g.save();
  g.translate(72, -21);
  g.rotate(angle);
  shape(
    g,
    'M-39 -25 C-20 -71 7 -149 72 -129 L69 -156 85 -134 99 -151 96 -123 Q113 -117 113 -100 L144 -60 Q147 -45 133 -44 L88 -63 Q76 -60 65 -81 Q47 -63 47 -21 Q55 26 25 52',
    coat,
    gold,
    2.5,
  );
  // Long tapering locks along the crest.
  shape(
    g,
    'M70 -129 Q18 -154 -31 -106 Q-54 -92 -78 -101 Q-59 -79 -34 -85 L-71 -60 Q-28 -56 -6 -85 L-29 -48 Q1 -67 18 -101 Q39 -130 70 -129',
    shadow,
    '#e99d5a',
  );
  shape(
    g,
    'M-24 -93 Q0 -133 39 -131 M-16 -104 Q-26 -97 -52 -94 M65 -81 Q45 -92 49 -101',
    null,
    '#bb6544',
  );
  shape(
    g,
    'M70 -128 L89 -64 M100 -119 L76 -105 M111 -58 L128 -78 M128 -63 L138 -61',
    null,
    gold,
    3,
  );
  disc(g, 100, -97, 3.4, ivory);
  disc(g, 125, -55, 5, gold, 2);
  g.restore();
  shape(g, 'M33 -49 Q65 -17 115 -5 L116 7 Q64 -4 23 -45Z', '#b43829', gold);
  disc(g, 94, 6, 6, gold);
  g.restore();

  // The bridle turns with the head. Draw its rein back to the driver's hand.
  const bitX = x + 72 + 125 * Math.cos(angle) + 55 * Math.sin(angle);
  const bitY = y - 21 + 125 * Math.sin(angle) - 55 * Math.cos(angle);
  g.beginPath();
  g.moveTo(rear ? -88 : -95, rear ? -98 : -80);
  g.quadraticCurveTo(120, bitY + 110 - tension * 85, bitX, bitY);
  g.strokeStyle = ivory;
  g.lineWidth = 2.8;
  g.stroke();
}

function chariot(g: Brush, t: number, k: number, breath: number) {
  dusk(g);
  disc(g, 54, -8, 193, wash(g, -201, 140, ivory, '#ffb452', '#ec772000'));
  disc(g, 54, -8, 204, '#ffc37588', 2);
  const tension = (1 - k) * (1 - breath);
  horse(g, true, t, tension);
  cart(g);
  shape(g, 'M-146 61 Q-35 45 145 6', null, '#a74528', 10);
  horse(g, false, t, tension);
}

function lamp(g: Brush, t: number) {
  halo(g, 0, -13, 427, 329, '#782644');
  for (const r of [132, 141, 174]) {
    disc(g, 0, -34, r, '#ffb65249', 1.6);
  }
  halo(g, 0, 68, 274, 85, '#ff892652');
  shape(
    g,
    'M-146 33 Q-60 64 0 42 Q60 64 146 33 Q117 97 23 105 L23 119 74 131 H-74 L-23 119 -23 105 Q-117 97 -146 33Z',
    wash(g, 35, 136, '#c55229', '#401827', ink),
    gold,
    3,
  );
  shape(g, 'M-133 51 Q0 110 133 51 M-94 78 Q0 116 94 78 M-26 113 H26', null, '#ea9251', 3);
  for (let i = -6; i <= 6; i++) disc(g, i * 18, 68 - i * i * 0.48, 3, gold);
  water(g, 0, 136, t, gold);
  flame(g, 0, 45, 1.21, t);
}

// One 1000-unit wide stage. Keep the action within ±250 vertically and let light spill.
function compose(paint: Scene, stillProgress = 0, stillBreath = 0) {
  return ({ g, m, x, y, t, k, breath, calm }: Frame) => {
    g.save();
    g.translate(x, y);
    g.scale(m / 1000, m / 1000);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (calm) paint(g, 0, stillProgress, stillBreath);
    else paint(g, t, k, breath);
    g.restore();
  };
}

export const nachiketa = {
  gift: compose(gift),
  door: compose(door, 1),
  wishes: compose(wishes),
  question: compose(question),
  gold: compose(treasure),
  clear: compose(clear),
  chariot: compose(chariot, 0, 1),
  lamp: compose(lamp),
};
