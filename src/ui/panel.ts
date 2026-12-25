import type { Claim, Control, ControlValue, Evidence, World } from '../worlds/types';
import { el } from './dom';

export const evidenceLabel: Record<Evidence, string> = {
  text: 'In the text',
  derived: 'Worked out from it',
  choice: 'Our choice',
};

let serial = 0;

export function renderControl(
  control: Control,
  value: ControlValue,
  onChange: (value: ControlValue) => void,
): HTMLElement {
  const id = `control-${++serial}`;
  if (control.kind === 'toggle') {
    const input = el('input', { type: 'checkbox', id, checked: Boolean(value) });
    input.addEventListener('change', () => onChange(input.checked));
    return el('label', { className: 'switch' }, input, el('span', {}, control.label));
  }
  if (control.kind === 'range') {
    const show = control.format ?? String;
    const output = el('output', {}, show(Number(value)));
    const input = el('input', {
      type: 'range',
      id,
      min: String(control.min),
      max: String(control.max),
      step: String(control.step),
    });
    input.value = String(value);
    input.setAttribute('aria-valuetext', show(Number(value)));
    input.addEventListener('input', () => {
      const text = show(input.valueAsNumber);
      output.textContent = text;
      input.setAttribute('aria-valuetext', text);
      onChange(input.valueAsNumber);
    });
    return el(
      'div',
      { className: 'control' },
      el('div', { className: 'control-head' }, el('label', { htmlFor: id }, control.label), output),
      input,
    );
  }
  if (control.options.length > 5) {
    const select = el(
      'select',
      { id },
      ...control.options.map((o) => el('option', { value: o.value }, o.label)),
    );
    select.value = String(value);
    select.addEventListener('change', () => onChange(select.value));
    return el('div', { className: 'control' }, el('label', { htmlFor: id }, control.label), select);
  }
  const group = el('div', { className: 'segments' });
  for (const option of control.options) {
    const input = el('input', {
      type: 'radio',
      name: id,
      value: option.value,
      checked: option.value === value,
    });
    input.addEventListener('change', () => onChange(option.value));
    group.append(el('label', {}, input, el('span', {}, option.label)));
  }
  return el('fieldset', { className: 'control' }, el('legend', {}, control.label), group);
}

function claimItem(claim: Claim, world: World) {
  const cited = (claim.sources ?? []).map((id) => world.sources.find((s) => s.id === id)!);
  return el(
    'li',
    {},
    claim.text,
    ...cited.map((s) =>
      el(
        'cite',
        {},
        el('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.work} ${s.locus}`),
      ),
    ),
  );
}

export function renderSources(world: World): HTMLElement[] {
  const groups = (['text', 'derived', 'choice'] as const).flatMap((evidence) => {
    const claims = world.claims.filter((c) => c.evidence === evidence);
    if (!claims.length) return [];
    return el(
      'section',
      { className: `evidence evidence-${evidence}` },
      el('h3', {}, evidenceLabel[evidence]),
      el('ul', {}, ...claims.map((c) => claimItem(c, world))),
    );
  });
  const editions = el(
    'section',
    { className: 'editions' },
    el('h3', {}, 'Editions used'),
    el(
      'ul',
      {},
      ...world.sources.map((s) =>
        el('li', {}, el('strong', {}, `${s.work} ${s.locus}`), `. ${s.edition}.`),
      ),
    ),
  );
  return [...groups, editions];
}
