const noteLength = .32;
const noteSpacing = .24;
const silenceStart = noteLength + noteSpacing;

function createRestAudio() {
  const sampleRate = 16000;
  const samples = Math.ceil((silenceStart + .25) * sampleRate);
  const wav = new ArrayBuffer(44 + samples * 2);
  const header = new DataView(wav);
  const bytes = new Uint8Array(wav);
  const encoder = new TextEncoder();
  bytes.set(encoder.encode('RIFF'), 0);
  bytes.set(encoder.encode('WAVEfmt '), 8);
  bytes.set(encoder.encode('data'), 36);
  header.setUint32(4, wav.byteLength - 8, true);
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  header.setUint32(40, samples * 2, true);
  const note = (frequency, age) => age >= 0 && age < noteLength
    ? Math.sin(2 * Math.PI * frequency * age) * Math.min(age / .02, 1) * (1 - age / noteLength) ** 2 : 0;
  for (let index = 0; index < Math.ceil(silenceStart * sampleRate); index++) {
    const time = index / sampleRate;
    const value = (note(880, time) + note(1175, time - noteSpacing)) * 10000;
    header.setInt16(44 + index * 2, Math.round(value), true);
  }
  return new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
}

export function createRestAlarm(onComplete, onPlaybackChange, createAudio = createRestAudio) {
  let deadline = null;
  let timer;
  let armed = false;
  let pending = false;
  let audio;
  let priming;
  let unlocked = false;
  let attempt;

  function stopPlayback() {
    if (!attempt) return;
    clearTimeout(attempt.timeout);
    attempt = undefined;
    audio.pause();
    onPlaybackChange(false);
  }

  function player() {
    if (!audio) {
      audio = createAudio();
      audio.addEventListener('ended', stopPlayback);
    }
    return audio;
  }

  async function play() {
    if (!pending || attempt) return;
    const current = {};
    try {
      const media = player();
      if (priming) {
        priming = undefined;
        media.pause();
      }
      attempt = current;
      onPlaybackChange(true);
      // A backgrounded Safari tab can leave play() pending until playback is restarted.
      current.timeout = setTimeout(() => {
        if (attempt === current) stopPlayback();
      }, 2000);
      media.currentTime = 0;
      await media.play();
      if (attempt === current) {
        unlocked = true;
        pending = false;
        clearTimeout(current.timeout);
        current.timeout = setTimeout(stopPlayback, 1200);
      }
    } catch {
      if (attempt === current) stopPlayback();
    }
  }

  function check() {
    if (armed) {
      clearTimeout(timer);
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        timer = setTimeout(check, remaining);
        return;
      }
      armed = false;
      pending = true;
      onComplete();
    }
    void play();
  }

  function recover() {
    if (pending) stopPlayback();
    check();
  }

  async function unlock() {
    recover();
    if (unlocked || priming || pending || attempt) return;
    const current = {};
    priming = current;
    try {
      const media = player();
      // Authorize this element during the tap by playing its silent tail.
      media.currentTime = silenceStart;
      await media.play();
      if (priming === current) {
        media.pause();
        unlocked = true;
      }
    } catch { /* The next workout tap can retry. */ }
    finally {
      if (priming === current) priming = undefined;
    }
  }

  function schedule(next) {
    if (deadline === next) return;
    clearTimeout(timer);
    stopPlayback();
    deadline = next;
    pending = false;
    armed = next > Date.now();
    if (armed) check();
  }

  return { schedule, check, recover, unlock, get playing() { return Boolean(attempt); } };
}
