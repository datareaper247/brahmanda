import { Tanpura } from '../sound/tanpura';

/** The drone this site already has, and a soft bell between steps. */
export class Sound {
  private drone = new Tanpura();
  private context: AudioContext | null = null;
  on = false;

  async set(on: boolean) {
    this.on = on;
    if (!on) return this.drone.stop();
    this.context ??= new AudioContext();
    await this.context.resume();
    await this.drone.start();
  }

  bell(step: number) {
    const c = this.context;
    if (!this.on || !c) return;
    const o = c.createOscillator();
    const a = c.createGain();
    const now = c.currentTime;
    // Sa, Re, Ga, Pa, Dha above the drone's C sharp.
    o.frequency.value = 277.18 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3][step % 5]!;
    a.gain.setValueAtTime(0.0001, now);
    a.gain.exponentialRampToValueAtTime(0.09, now + 0.04);
    a.gain.exponentialRampToValueAtTime(0.0001, now + 3);
    o.connect(a).connect(c.destination);
    o.start();
    o.stop(now + 3.1);
  }
}
