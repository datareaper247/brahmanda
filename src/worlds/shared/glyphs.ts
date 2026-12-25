import { CanvasTexture, LinearMipmapLinearFilter } from 'three';

const FONT = '"Tiro Devanagari Sanskrit"';

export interface Glyphs {
  texture: CanvasTexture;
  /** Cells along one side of the sheet. */
  columns: number;
  /** Which cell a text was drawn in. */
  cell(text: string): number;
  dispose(): void;
}

/**
 * Draws short texts onto one square sheet, a cell each, once the web font has arrived.
 * Red holds the sharp letter, green a blurred copy that the shaders use for relief.
 */
export async function drawGlyphs(texts: string[], cellPixels: number): Promise<Glyphs> {
  const list = [...new Set(texts)];
  const font = (size: number) => `${size}px ${FONT}, serif`;
  // Without the font the browser still has some Devanagari of its own.
  await document.fonts.load(font(40), list.join('')).catch(() => []);

  const columns = Math.ceil(Math.sqrt(list.length));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = columns * cellPixels;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalCompositeOperation = 'lighter';
  pen.shadowColor = '#0f0';
  pen.shadowBlur = cellPixels * 0.07;

  list.forEach((text, i) => {
    let size = cellPixels * 0.56;
    pen.font = font(size);
    const natural = pen.measureText(text);
    const width = natural.actualBoundingBoxLeft + natural.actualBoundingBoxRight;
    size *= Math.min(1, (cellPixels * 0.76) / width);
    pen.font = font(size);
    const box = pen.measureText(text);
    const x = ((i % columns) + 0.5) * cellPixels;
    const y = (Math.floor(i / columns) + 0.5) * cellPixels;
    pen.fillStyle = '#f00';
    pen.fillText(
      text,
      x + (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2,
      y + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2,
    );
  });

  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return {
    texture,
    columns,
    cell: (text) => {
      const at = list.indexOf(text);
      if (at < 0) throw new Error(`${text} was never drawn`);
      return at;
    },
    dispose: () => texture.dispose(),
  };
}

/** GLSL: the sharp and blurred letter at `p`, which runs -0.5 to 0.5 across the cell. */
export const readGlyph = /* glsl */ `
  uniform sampler2D uGlyphs;
  uniform float uColumns;
  vec2 glyph(float cell, vec2 p) {
    vec2 at = vec2(mod(cell + 0.5, uColumns) - 0.5, floor((cell + 0.5) / uColumns));
    vec2 uv = (at + vec2(0.5 + p.x, 0.5 - p.y)) / uColumns;
    vec2 seen = texture2D(uGlyphs, vec2(uv.x, 1.0 - uv.y)).rg;
    return seen * step(max(abs(p.x), abs(p.y)), 0.49);
  }`;
