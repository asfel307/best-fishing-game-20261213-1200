// Small WebAudio sounds, all synthesized: no audio files, nothing to download.
// Sounds start only after the first key press or click, as browsers require.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainPeak;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(t0);
}

export const Sound = {
  unlock() { ensureContext(); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
  castWhoosh() { noiseBurst(0.35, 900, 0.12); },
  bobberPlop() { tone(420, 140, 0.18, 'sine', 0.22); noiseBurst(0.12, 700, 0.1); },
  nibble() { tone(700, 520, 0.07, 'triangle', 0.08); },
  biteAlert() { tone(880, 880, 0.1, 'square', 0.07); tone(1174, 1174, 0.14, 'square', 0.07, 0.1); },
  hookSet() { noiseBurst(0.2, 1600, 0.16); tone(300, 620, 0.16, 'triangle', 0.14); },
  reelClick() { tone(1500, 1200, 0.03, 'square', 0.035); },
  lineSnap() { tone(900, 120, 0.28, 'sawtooth', 0.14); },
  splash() { noiseBurst(0.45, 1100, 0.2); },
  coin() { tone(988, 988, 0.09, 'square', 0.06); tone(1319, 1319, 0.18, 'square', 0.06, 0.08); },
  buy() { tone(659, 659, 0.09, 'triangle', 0.12); tone(880, 880, 0.09, 'triangle', 0.12, 0.09); tone(1175, 1175, 0.2, 'triangle', 0.12, 0.18); },
  denied() { tone(220, 180, 0.2, 'triangle', 0.12); },
};
