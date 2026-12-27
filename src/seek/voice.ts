/** A user-triggered reading of the visible narration, using only an installed voice. */
export function readAloud(text: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'quiet';
  const synth = window.speechSynthesis;
  const idle = 'Read aloud';
  button.textContent = idle;
  button.hidden = !synth || !window.SpeechSynthesisUtterance;
  let current: SpeechSynthesisUtterance | undefined;
  const stop = () => {
    if (!current) return;
    current = undefined;
    synth.cancel();
    button.textContent = idle;
  };
  button.onclick = () => {
    if (current) return stop();
    const voice = synth.getVoices().find((v) => v.localService && /^en(-|$)/i.test(v.lang));
    if (!voice) {
      button.textContent = 'No local English voice · Retry';
      return;
    }
    const line = new SpeechSynthesisUtterance(text);
    current = line;
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 0.91;
    const finish = (event: Event) => {
      if (current !== line) return;
      current = undefined;
      button.textContent = event.type === 'error' ? 'Voice unavailable · Retry' : idle;
    };
    line.onend = finish;
    line.onerror = finish;
    button.textContent = 'Stop reading';
    synth.speak(line);
  };
  return { button, stop };
}
