/* What it can feel. Every sense writes whole numbers into the log, only when they change, so the same past can be lived again. Nothing leaves the device. */
import {tell, SOUND, TILT, DAY} from './core.js';
export const SENSES = {touch: ['Touch', 'Your finger feeds it or cuts it'], sound: ['Sound', 'The microphone stirs it. Nothing is recorded'], tilt: ['Tilt', 'It leans when you tip the phone'], hour: ['Time of day', 'It slows down at night']};
export function createSenses(get) {
  let mic = null, last = {}, tilt = null, wait = 0;
  const say = (k, kind, a, b = 0) => { const v = a + ',' + b; if (last[k] === v) return; last[k] = v; tell(get().L, kind, a, b); };
  const onTilt = e => { tilt = [Math.max(-15, Math.min(15, Math.round((e.gamma || 0) / 3))), Math.max(-15, Math.min(15, Math.round(((e.beta || 0) - 40) / 3)))]; };
  const daylight = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60, v = h < 5 || h > 21 ? 0 : h < 8 ? (h - 5) / 3 : h > 18 ? (21 - h) / 3 : 1; return Math.round(v * 15); };
  const S = {
    async turn(k, on) {
      if (k === 'sound') { if (on) { if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser does not share the microphone here.'); let s; try { s = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { throw new Error('The microphone is blocked. Allow it for this site in your browser settings, then try again.'); } const A = new (window.AudioContext || window.webkitAudioContext)(), n = A.createAnalyser(); n.fftSize = 512; A.createMediaStreamSource(s).connect(n); mic = {s, A, n, b: new Uint8Array(512), v: 0}; } else if (mic) { mic.s.getTracks().forEach(t => t.stop()); mic.A.close(); mic = null; say('sound', SOUND, 0); } }
      if (k === 'tilt') { if (on) { const D = window.DeviceOrientationEvent; if (!D) throw new Error('This device has no tilt sensor.'); if (D.requestPermission && await D.requestPermission() !== 'granted') throw new Error('Tilt is blocked. Allow motion for this site, then try again.'); addEventListener('deviceorientation', onTilt); } else { removeEventListener('deviceorientation', onTilt); tilt = null; say('tilt', TILT, 0, 0); } }
      if (k === 'hour') { delete last.hour; if (on) say('hour', DAY, daylight()); else say('hour', DAY, 15); }
    },
    /* called once a frame, writes at most ten times a second */
    tick(on) { if (++wait % 6) return; if (mic) { mic.n.getByteTimeDomainData(mic.b); let m = 0; for (const v of mic.b) { const a = Math.abs(v - 128); if (a > m) m = a; } mic.v = Math.max(m / 90, mic.v * .7); say('sound', SOUND, Math.min(15, Math.round(mic.v * 15))); } if (tilt) say('tilt', TILT, ...tilt); if (on.hour && wait % 3600 === 0) say('hour', DAY, daylight()); },
    forget() { last = {}; }, stop() { if (mic) S.turn('sound', false); if (tilt) S.turn('tilt', false); },
  }; return S;
}
