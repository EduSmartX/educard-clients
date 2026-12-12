import { ToneBadge, type Tone } from '../console/badges';

/** Backend pill styles (ok / warn / bad / off / "") to console tones. */
const PILL_TONES: Record<string, Tone> = {
  ok: 'emerald',
  warn: 'amber',
  bad: 'rose',
  off: 'slate',
};

/** A label coloured by the backend's pill style (ok / warn / bad / off; anything else is blue). */
export function PillBadge({ label, style }: Readonly<{ label: string; style?: string }>) {
  return <ToneBadge tone={PILL_TONES[style ?? ''] ?? 'blue'}>{label}</ToneBadge>;
}
