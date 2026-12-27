import { reviewFor } from '../review';
import { el, outside } from './dom';

export function reviewNote(path: string, context?: string, compact = false) {
  const { label, report, log } = reviewFor(path, context);
  const link = outside(report, 'Something wrong?');
  link.className = 'report';
  const verse = /^rigveda\/#\/(\d+)\/(\d+)\/(\d+)$/.exec(path);
  const subject = verse ? `verse ${verse.slice(1).join('.')}` : context;
  if (subject) link.setAttribute('aria-label', `Something wrong? Report ${subject}`);
  const decision = label !== 'Not yet reviewed';
  return el(
    'p',
    { className: 'review-note' },
    decision ? outside(log, label) : label,
    ' · ',
    link,
    !compact && !decision && ' · ',
    !compact && !decision && outside(log, 'Public log'),
    compact ? ' (public on GitHub)' : ' · Reports are public and require a GitHub account.',
  );
}
