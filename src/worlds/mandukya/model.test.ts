import { describe, expect, it } from 'vitest';
import { blendForms, forms, profile, quarters, weightsFor } from './model';
import type { Form, Weights } from './model';

const blank = (): Form => ({ length: 0, bend: 0, lift: 0, flow: 0 });

describe('the four quarters', () => {
  it('spell Om, and leave the fourth without a letter or a name', () => {
    expect(quarters.map((q) => q.letter)).toEqual(['A', 'U', 'M', null]);
    expect(quarters[3]).toMatchObject({ self: null, knows: null });
  });

  it('match each state with its own verse on Om, in order', () => {
    expect(quarters.map((q) => q.verses)).toEqual([
      [3, 9],
      [4, 10],
      [5, 11],
      [7, 12],
    ]);
  });

  it('move the way each one knows', () => {
    for (const q of quarters) {
      const { flow } = forms[q.id];
      if (q.knows === 'outward') expect(flow).toBeGreaterThan(0);
      else if (q.knows === 'inward') expect(flow).toBeLessThan(0);
      else expect(flow).toBe(0);
    }
  });
});

describe('the sheet', () => {
  it('closes completely in deep sleep and lies flat in the fourth', () => {
    expect(profile(forms.sleep, 1)[0]).toBeCloseTo(0);
    expect(profile(forms.fourth, 1)).toEqual([forms.fourth.length, forms.fourth.lift]);
  });

  it('keeps its length however it is bent', () => {
    for (const form of Object.values(forms)) {
      let length = 0;
      let [r, y] = profile(form, 0);
      for (let i = 1; i <= 2000; i++) {
        const [r2, y2] = profile(form, i / 2000);
        length += Math.hypot(r2 - r, y2 - y);
        [r, y] = [r2, y2];
      }
      expect(length).toBeCloseTo(form.length, 3);
    }
  });

  it('is exactly one form when that form has all the weight', () => {
    for (const q of quarters) expect(blendForms(weightsFor(q.id), blank())).toEqual(forms[q.id]);
  });

  it('stays between two forms on the way from one to the other', () => {
    const half: Weights = [0.5, 0.5, 0, 0];
    const mid = blendForms(half, blank());
    expect(mid.bend).toBeCloseTo((forms.waking.bend + forms.dreaming.bend) / 2);
  });
});
