// ==========================================
// 1. EINGEBAUTE ÜBUNGEN & SONGS KONFIGURATION
// ==========================================
// Hinweis: Typ 'synth' erzeugt saubere Piano-Tonleitern direkt im Browser (ohne MP3).
// Typ 'file' spielt eigene MP3/WAV-Dateien aus deinem GitHub-Ordner (z.B. 'songs/beat.mp3').
const builtInTracks = [
  {
    id: "warmup-c",
    title: "C-Dur Tonleiter (Warm-Up)",
    tag: "Übung",
    type: "synth",
    notes: [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00, 349.23, 329.63, 293.66, 261.63]
  },
  {
    id: "warmup-arpeggio",
    title: "Dreiklang Arpeggio (C - E - G - C)",
    tag: "Übung",
    type: "synth",
    notes: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63]
  },
  {
    id: "warmup-high",
    title: "Hohe Lage Training (G4 - G5)",
    tag: "Übung",
    type: "synth",
    notes: [392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99, 739.99, 659.25, 587.33, 523.25, 493.88, 440.00, 392.00]
  }
  // Beispiel für eigene vorinstallierte MP3 im Repo:
  // { id: "song-1", title: "Mein Instrumental", tag: "Song", type: "file", url: "songs/mein-song.mp3" }
];

let tracks = [...builtInTracks];
let currentTrack = tracks[0];
let isLooping = false;

// DOM Elemente
const micToggleBtn = document.getElementById("micToggleBtn");
const noteDisplay = document.getElementById("noteDisplay");
const freqDisplay = document.getElementById("freqDisplay");
const centsText = document.getElementById("centsText");
const tunerIndicator = document.getElementById("tunerIndicator");
const pitchCanvas = document.getElementById("pitchCanvas");
const canvasCtx = pitchCanvas.getContext("2d");

const trackListEl = document.getElementById("trackList");
const audioUpload = document.getElementById("audioUpload");
const audioPlayer = document.getElementById("audioPlayer");
const currentTrackTitle = document.getElementById("currentTrackTitle");
const playPauseBtn = document.getElementById("playPauseBtn");
const loopBtn = document.getElementById("loopBtn");
const seekBar = document.getElementById("seekBar");
const currentTimeEl = document.getElementById("currentTime");
const durationTimeEl = document.getElementById("durationTime");
const speedSlider = document.getElementById("speedSlider");
const speedValue = document.getElementById("speedValue");

// ==========================================
// 2. SONGLISTE & CUSTOM UPLOAD
// ==========================================
function renderTrackList() {
  trackListEl.innerHTML = "";
  tracks.forEach((track) => {
    const li = document.createElement("li");
    li.className = `track-item ${track.id === currentTrack.id ? "active" : ""}`;
    li.innerHTML = `
      <span>${track.title}</span>
      <span class="track-tag">${track.tag}</span>
    `;
    li.onclick = () => selectTrack(track);
    trackListEl.appendChild(li);
  });
}

function selectTrack(track) {
  stopSynth();
  audioPlayer.pause();
  currentTrack = track;
  currentTrackTitle.textContent = track.title;
  playPauseBtn.textContent = "▶ Abspielen";
  seekBar.value = 0;
  currentTimeEl.textContent = "0:00";

  if (track.type === "file") {
    audioPlayer.src = track.url;
    audioPlayer.playbackRate = parseFloat(speedSlider.value);
  } else {
    audioPlayer.removeAttribute("src");
    durationTimeEl.textContent = formatTime(track.notes.length * 0.8);
  }
  renderTrackList();
}

// Custom Song Upload (Handy & PC Speicher)
audioUpload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const objectUrl = URL.createObjectURL(file);
  const cleanName = file.name.replace(/\.[^/.]+$/, "");
  const newTrack = {
    id: "custom-" + Date.now(),
    title: cleanName,
    tag: "Upload",
    type: "file",
    url: objectUrl
  };

  tracks.unshift(newTrack);
  selectTrack(newTrack);
});

// ==========================================
// 3. SYNTHESIZER FÜR EINGEBAUTE TONLEITERN
// ==========================================
let synthInterval = null;
let synthAudioCtx = null;
let synthStep = 0;
let isSynthPlaying = false;

function playSynthTrack(track) {
  if (!synthAudioCtx) {
    synthAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (synthAudioCtx.state === "suspended") synthAudioCtx.resume();

  isSynthPlaying = true;
  playPauseBtn.textContent = "⏸ Pause";

  const speed = parseFloat(speedSlider.value);
  const stepDurationMs = 800 / speed;

  const triggerNote = () => {
    if (synthStep >= track.notes.length) {
      if (isLooping) {
        synthStep = 0;
      } else {
        stopSynth();
        return;
      }
    }

    const freq = track.notes[synthStep];
    playTone(freq, stepDurationMs / 1000);

    const progress = ((synthStep + 1) / track.notes.length) * 100;
    seekBar.value = progress;
    currentTimeEl.textContent = formatTime((synthStep + 1) * (stepDurationMs / 1000));
    synthStep++;
  };

  triggerNote();
  synthInterval = setInterval(triggerNote, stepDurationMs);
}

function playTone(freq, duration) {
  const osc = synthAudioCtx.createOscillator();
  const gain = synthAudioCtx.createGain();
  osc.type = "triangle"; // Weicher, angenehmer Klang zum Mitsingen
  osc.frequency.setValueAtTime(freq, synthAudioCtx.currentTime);

  gain.gain.setValueAtTime(0.001, synthAudioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.25, synthAudioCtx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, synthAudioCtx.currentTime + duration * 0.95);

  osc.connect(gain);
  gain.connect(synthAudioCtx.destination);
  osc.start();
  osc.stop(synthAudioCtx.currentTime + duration);
}

function stopSynth() {
  clearInterval(synthInterval);
  synthInterval = null;
  isSynthPlaying = false;
  synthStep = 0;
  playPauseBtn.textContent = "▶ Abspielen";
}

// ==========================================
// 4. PLAYER CONTROLS (PLAY, PAUSE, LOOP, TEMPO)
// ==========================================
playPauseBtn.addEventListener("click", () => {
  if (currentTrack.type === "synth") {
    if (isSynthPlaying) {
      stopSynth();
    } else {
      playSynthTrack(currentTrack);
    }
  } else {
    if (audioPlayer.paused) {
      audioPlayer.play();
      playPauseBtn.textContent = "⏸ Pause";
    } else {
      audioPlayer.pause();
      playPauseBtn.textContent = "▶ Abspielen";
    }
  }
});

loopBtn.addEventListener("click", () => {
  isLooping = !isLooping;
  audioPlayer.loop = isLooping;
  loopBtn.classList.toggle("active", isLooping);
});

speedSlider.addEventListener("input", () => {
  const val = parseFloat(speedSlider.value);
  speedValue.textContent = val.toFixed(2) + "x";
  audioPlayer.playbackRate = val;
});

audioPlayer.addEventListener("timeupdate", () => {
  if (!audioPlayer.duration) return;
  seekBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
  currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
  durationTimeEl.textContent = formatTime(audioPlayer.duration);
});

audioPlayer.addEventListener("ended", () => {
  playPauseBtn.textContent = "▶ Abspielen";
});

seekBar.addEventListener("input", () => {
  if (currentTrack.type === "file" && audioPlayer.duration) {
    audioPlayer.currentTime = (seekBar.value / 100) * audioPlayer.duration;
  }
});

function formatTime(sec) {
  if (isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

// ==========================================
// 5. LIVE PITCH DETECTION (MIKROFON)
// ==========================================
let micAudioCtx = null;
let analyser = null;
let micStream = null;
let isMicRunning = false;
let pitchHistory = [];

const noteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

micToggleBtn.addEventListener("click", async () => {
  if (isMicRunning) {
    stopMic();
  } else {
    await startMic();
  }
});

async function startMic() {
  try {
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false
      }
    });

    micAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = micAudioCtx.createMediaStreamSource(micStream);
    analyser = micAudioCtx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    isMicRunning = true;
    micToggleBtn.textContent = "⏹ Mikrofon stoppen";
    micToggleBtn.classList.add("active");
    centsText.textContent = "Sing eine Note...";

    resizeCanvas();
    updatePitch();
  } catch (err) {
    alert("Mikrofon-Zugriff nicht möglich. Stelle sicher, dass die Seite über HTTPS läuft und Berechtigungen erlaubt sind.");
  }
}

function stopMic() {
  isMicRunning = false;
  if (micStream) {
    micStream.getTracks().forEach((t) => t.stop());
  }
  if (micAudioCtx) {
    micAudioCtx.close();
  }
  micToggleBtn.textContent = "🎤 Mikrofon starten";
  micToggleBtn.classList.remove("active");
  noteDisplay.textContent = "--";
  noteDisplay.classList.remove("in-tune");
  freqDisplay.textContent = "0 Hz";
  centsText.textContent = "Mikrofon pausiert";
  tunerIndicator.style.left = "50%";
}

function updatePitch() {
  if (!isMicRunning) return;

  const buffer = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buffer);
  const freq = autoCorrelate(buffer, micAudioCtx.sampleRate);

  if (freq !== -1 && freq > 65 && freq < 1400) {
    const noteNum = 12 * (Math.log(freq / 440) / Math.log(2)) + 69;
    const roundedNote = Math.round(noteNum);
    const noteName = noteStrings[roundedNote % 12];
    const octave = Math.floor(roundedNote / 12) - 1;
    const cents = Math.floor((noteNum - roundedNote) * 100);

    noteDisplay.textContent = `${noteName}${octave}`;
    freqDisplay.textContent = `${Math.round(freq)} Hz`;

    // Position auf Stimm-Balken (-50 bis +50 Cents)
    const clampedCents = Math.max(-50, Math.min(50, cents));
    const percent = 50 + clampedCents;
    tunerIndicator.style.left = `${percent}%`;

    if (Math.abs(cents) <= 10) {
      noteDisplay.classList.add("in-tune");
      tunerIndicator.style.background = "#10b981";
      centsText.textContent = "Perfekt getroffen! 🎯";
    } else {
      noteDisplay.classList.remove("in-tune");
      tunerIndicator.style.background = "#a855f7";
      centsText.textContent = cents > 0 ? `+${cents} Cents (etwas zu hoch)` : `${cents} Cents (etwas zu tief)`;
    }

    pitchHistory.push(noteNum);
  } else {
    pitchHistory.push(null);
  }

  if (pitchHistory.length > 120) pitchHistory.shift();
  drawPitchGraph();

  requestAnimationFrame(updatePitch);
}

// Autokorrelations-Algorithmus für präzise Stimm-Erkennung
function autoCorrelate(buf, sampleRate) {
  let SIZE = buf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) {
    rms += buf[i] * buf[i];
  }
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.015) return -1; // Zu leise / Hintergrundrauschen

  let r1 = 0, r2 = SIZE - 1, thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) { r1 = i; break; }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
  }

  buf = buf.slice(r1, r2);
  SIZE = buf.length;

  let c = new Array(SIZE).fill(0);
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE - i; j++) {
      c[i] = c[i] + buf[j] * buf[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1, maxpos = -1;
  for (let i = d; i < SIZE; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  let T0 = maxpos;
  return sampleRate / T0;
}

// Live Graph zeichnen
function resizeCanvas() {
  pitchCanvas.width = pitchCanvas.clientWidth * window.devicePixelRatio;
  pitchCanvas.height = pitchCanvas.clientHeight * window.devicePixelRatio;
}
window.addEventListener("resize", resizeCanvas);

function drawPitchGraph() {
  const w = pitchCanvas.width;
  const h = pitchCanvas.height;
  canvasCtx.clearRect(0, 0, w, h);

  // Hilfslinien
  canvasCtx.strokeStyle = "#222230";
  canvasCtx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    canvasCtx.beginPath();
    canvasCtx.moveTo(0, y);
    canvasCtx.lineTo(w, y);
    canvasCtx.stroke();
  }

  // Tonhöhen-Linie
  canvasCtx.strokeStyle = "#a855f7";
  canvasCtx.lineWidth = 3 * window.devicePixelRatio;
  canvasCtx.lineCap = "round";
  canvasCtx.beginPath();

  let started = false;
  const stepX = w / 120;

  pitchHistory.forEach((val, idx) => {
    if (val === null) {
      started = false;
      return;
    }
    // MIDI Noten Bereich ~45 (A2) bis 84 (C6) auf Canvas-Höhe mappen
    const normalized = (val - 45) / (84 - 45);
    const y = h - Math.max(0.05, Math.min(0.95, normalized)) * h;
    const x = idx * stepX;

    if (!started) {
      canvasCtx.moveTo(x, y);
      started = true;
    } else {
      canvasCtx.lineTo(x, y);
    }
  });
  canvasCtx.stroke();
}

// Start-Initialisierung
renderTrackList();
selectTrack(tracks[0]);
resizeCanvas();