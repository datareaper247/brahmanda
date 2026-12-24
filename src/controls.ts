import type { Control, ControlValue } from './worlds/types';

/** Read a control's value from the URL, falling back to its default if it's missing or invalid. */
export function fromParam(control: Control, raw: string | undefined): ControlValue {
  if (raw === undefined) return control.initial;
  switch (control.kind) {
    case 'choice':
      return control.options.some((o) => o.value === raw) ? raw : control.initial;
    case 'toggle':
      return raw === '1' ? true : raw === '0' ? false : control.initial;
    case 'range': {
      const n = raw.trim() === '' ? NaN : Number(raw);
      return Number.isFinite(n) ? Math.min(control.max, Math.max(control.min, n)) : control.initial;
    }
  }
}

export function toParam(value: ControlValue): string {
  return typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
}
