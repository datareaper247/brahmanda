/**
 * A tanpura drone, synthesised in the browser: four plucked strings (Pa, Sa, Sa, low Sa)
 * built from decaying harmonics whose peaks sweep downward, which gives the buzzing jvari.
 */
const SA = 138.59; // C sharp 3
const strings = [SA * 0.75, SA, SA, SA / 2];

export class Tanpura {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private notes: AudioBuffer[] = [];
  private timer = 0;
  private step = 0;

  get playing() {
    return this.timer !== 0;
  }

  async start() {
    if (this.playing) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = 0;
      this.output.connect(this.context.destination);
      this.notes = strings.map((f) => pluck(this.context!, f));
    }
    await this.context.resume();
    this.output!.gain.setTargetAtTime(0.16, this.context.currentTime, 1.2);
    this.next();
    this.timer = window.setInterval(() => this.next(), 1350);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = 0;
    if (this.context) this.output!.gain.setTargetAtTime(0, this.context.currentTime, 0.4);
  }

  private next() {
    const source = this.context!.createBufferSource();
    source.buffer = this.notes[this.step++ % this.notes.length]!;
    source.connect(this.output!);
    source.start();
  }
}

function pluck(context: AudioContext, frequency: number) {
  const seconds = 7;
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, seconds * rate, rate);
  const data = buffer.getChannelData(0);
  const partials = Math.min(26, Math.floor(6000 / frequency));
  for (let h = 1; h <= partials; h++) {
    const w = (2 * Math.PI * frequency * h * (1 + 0.00004 * h * h)) / rate;
    const bloom = 0.05 + 1.5 / h;
    const decay = 0.42 + h * 0.055;
    const level = 0.5 / Math.pow(h, 0.62);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const swell = 1 - Math.exp(-t / bloom);
      data[i]! += Math.sin(w * i) * level * (0.25 + swell) * Math.exp(-t * decay);
    }
  }
  let peak = 0;
  for (const x of data) peak = Math.max(peak, Math.abs(x));
  const attack = rate * 0.012;
  const release = rate * 0.8;
  for (let i = 0; i < data.length; i++) {
    data[i]! *= (Math.min(1, i / attack) * Math.min(1, (data.length - i) / release)) / peak;
  }
  return buffer;
}
