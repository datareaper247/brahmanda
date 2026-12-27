import type { Realm } from './realms';

const SA = 138.59; // Same tuning as the atlas tanpura.
type Note = [delay: number, ratioToSa: number, seconds: number];
interface Cue {
  caption: string;
  notes: Note[];
}

const drone: Cue = { caption: 'A low drone.', notes: [] };
// The eight beats of the Nachiketa storyboard, in order.
const nachiketa: Cue[] = [
  {
    caption: 'A low bell, then a higher reply.',
    notes: [
      [0, 1.5, 2],
      [0.95, 2.25, 2.6],
    ],
  },
  {
    caption: 'Three soft knocks, far apart.',
    notes: [
      [0, 1.5, 0.38],
      [2, 1.5, 0.38],
      [4, 1.5, 0.38],
    ],
  },
  {
    caption: 'Two notes rise in quick succession.',
    notes: [
      [0, 2, 1.6],
      [0.42, 3, 2.8],
    ],
  },
  { caption: 'One high note hangs in the air.', notes: [[0, 3.75, 4.6]] },
  {
    caption: 'Bright chimes tumble over one another.',
    notes: [
      [0, 5, 2],
      [0.17, 4, 2],
      [0.44, 4.5, 2],
      [0.6, 3, 2],
      [0.96, 2.25, 3],
    ],
  },
  { caption: 'Only the low drone remains.', notes: [] },
  {
    caption: 'Low pulses in pairs, slowing down.',
    notes: [
      [0, 1.5, 0.4],
      [0.23, 1, 0.45],
      [1, 1.5, 0.45],
      [1.36, 1, 0.5],
      [2.68, 1.5, 0.5],
      [3.18, 1, 0.6],
    ],
  },
  {
    caption: 'Two notes an octave apart fade together.',
    notes: [
      [0, 1.5, 5],
      [0, 3, 5],
    ],
  },
];

function bell(step: number, tap = false): Cue {
  const ratio = [2, 2.25, 2.5, 3, 10 / 3][step % 5]!;
  return {
    caption: tap ? 'A short chime at each tap.' : 'A soft bell over a low drone.',
    notes: [[0, ratio, tap ? 1 : 2.8]],
  };
}

/** A sustained sine for the drone, or a struck one with its own decay. */
function tone(out: GainNode, at: number, hz: number, level: number, seconds?: number) {
  const c = out.context;
  const wave = c.createOscillator();
  const envelope = c.createGain();
  wave.frequency.value = hz;
  wave.connect(envelope).connect(out);
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(level, at + (seconds ? 0.018 : 1.2));
  wave.start(at);
  if (seconds) {
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    wave.stop(at + seconds);
  }
}

function fade(out: GainNode) {
  const now = out.context.currentTime;
  out.gain.setValueAtTime(1, now);
  out.gain.linearRampToValueAtTime(0, now + 0.025);
}

/** One opt-in audio context. The same score supplies captions even in silence. */
export class Sound {
  private context: AudioContext | null = null;
  private mix: GainNode | null = null;
  private bells: GainNode | null = null;
  private cue = drone;

  get on() {
    return this.context !== null;
  }

  get caption() {
    return this.cue.caption;
  }

  async set(on: boolean): Promise<boolean> {
    if (on === this.on) return on;
    if (!on) {
      const c = this.context!;
      this.context = null;
      this.bells = null;
      if (this.mix) {
        fade(this.mix);
        this.mix = null;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      await c.close().catch(() => {});
      return this.on;
    }

    let c: AudioContext | null = null;
    try {
      c = new AudioContext();
      this.context = c;
      // Some browsers leave resume pending indefinitely when playback is blocked.
      await Promise.race([c.resume(), new Promise((resolve) => setTimeout(resolve, 2000))]);
      // The visitor may have switched sound off again while the device woke.
      if (this.context !== c) return this.on;
      if (c.state !== 'running') return this.set(false);
      this.mix = c.createGain();
      this.mix.connect(c.destination);
      tone(this.mix, c.currentTime, SA, 0.026);
      tone(this.mix, c.currentTime, SA * 2, 0.012);
      tone(this.mix, c.currentTime, SA * 2 + 0.29, 0.005);
      this.play(this.cue);
      return true;
    } catch {
      // Missing or blocked audio must leave the story and captions usable.
      return this.context === c ? this.set(false) : this.on;
    }
  }

  scene(realm: Realm['id'] | null, step = 0) {
    if (realm === null) return this.play(drone);
    if (realm === 'death') return this.play(nachiketa[step] ?? drone);
    this.play(bell(step));
  }

  bell(step: number) {
    this.play(bell(step, true));
  }

  private play(cue: Cue) {
    this.cue = cue;
    const c = this.context;
    if (!c || !this.mix) return;
    // Fade the whole previous cue, including knocks that haven't sounded yet.
    if (this.bells) fade(this.bells);
    this.bells = c.createGain();
    this.bells.connect(this.mix);
    const now = c.currentTime;
    for (const [delay, ratio, seconds] of cue.notes) {
      const hz = SA * ratio;
      tone(this.bells, now + delay, hz, 0.045, seconds);
      // A brief, inharmonic overtone gives each strike its edge.
      tone(this.bells, now + delay, hz * 2.67, 0.009, seconds * 0.35);
    }
  }
}
