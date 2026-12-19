import { DURATION_MS, CHAPTERS, evaluateStory } from "./timeline.js";
import { createSceneController } from "./scene.js";

function formatTime(ms) {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function init() {
  const viewportEl = document.getElementById("viewport");
  const canvas = document.getElementById("gl");
  const playBtn = document.getElementById("play");
  const playIcon = document.getElementById("play-icon");
  const playLabel = document.getElementById("play-label");
  const restartBtn = document.getElementById("restart");
  const resetCamBtn = document.getElementById("reset-cam");
  const seekInput = document.getElementById("seek");
  const timeEl = document.getElementById("time");
  const chipsList = document.getElementById("chips");
  const capKey = document.getElementById("cap-key");
  const capText = document.getElementById("cap-text");
  const sceneDesc = document.getElementById("scene-desc");
  const compareBanner = document.getElementById("compare-banner");

  // HUD gauges
  const metricPc = document.getElementById("metric-pc");
  const pcIcon = document.getElementById("pc-icon");
  const pcBadge = document.getElementById("pc-badge");
  const pcBar = document.getElementById("pc-bar");
  const pcVal = document.getElementById("pc-val");

  const metricP = document.getElementById("metric-p");
  const pBadge = document.getElementById("p-badge");
  const pBar = document.getElementById("p-bar");
  const pVal = document.getElementById("p-val");

  const metricRate = document.getElementById("metric-rate");
  const rateIcon = document.getElementById("rate-icon");
  const rateBadge = document.getElementById("rate-badge");
  const rateBar = document.getElementById("rate-bar");
  const rateVal = document.getElementById("rate-val");

  // Optional query params for deterministic inspection (?t=32000&paused=1)
  const params = new URLSearchParams(window.location.search);
  const startParam = Number(params.get("t"));
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let timeMs = Number.isFinite(startParam) && startParam >= 0 ? Math.min(DURATION_MS, startParam) : 0;
  let playing = params.get("paused") === "1" ? false : !reducedMotion;
  let lastFrame = performance.now();
  let lastBeatKey = "";
  let lastChapter = -1;

  // Build chapter chips
  const chipButtons = CHAPTERS.map((ch, idx) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = ch.label;
    btn.addEventListener("click", () => {
      timeMs = ch.startMs;
      playing = true;
      updatePlayButton();
      syncUI(evaluateStory(timeMs));
    });
    li.appendChild(btn);
    chipsList.appendChild(li);
    return btn;
  });

  const sceneCtrl = createSceneController(canvas, viewportEl);
  window.addEventListener("resize", () => sceneCtrl.resize());

  function updatePlayButton() {
    if (timeMs >= DURATION_MS && !playing) {
      playIcon.className = "glyph replay";
      playLabel.textContent = "Replay";
    } else if (playing) {
      playIcon.className = "glyph pause";
      playLabel.textContent = "Pause";
    } else {
      playIcon.className = "glyph play";
      playLabel.textContent = "Play";
    }
  }

  function syncUI(state) {
    // Scrubber & time
    const pct = (state.timeMs / DURATION_MS) * 100;
    seekInput.value = String(Math.round(state.timeMs));
    seekInput.style.setProperty("--pct", `${pct.toFixed(2)}%`);
    timeEl.textContent = `${formatTime(state.timeMs)} / ${formatTime(DURATION_MS)}`;

    // HUD: Production Capability (PC)
    metricPc.dataset.state = state.pcState;
    pcIcon.textContent = state.pcIcon;
    pcBadge.textContent = state.pcBadge;
    pcBar.style.width = `${state.capability}%`;
    pcVal.textContent = `${state.capability}%`;

    // HUD: Golden Eggs (P)
    metricP.dataset.state = state.pState;
    pBadge.textContent = state.pBadge;
    pBar.style.width = `${Math.min(100, (state.eggs / 40) * 100).toFixed(1)}%`;
    pVal.textContent = String(state.eggs);

    // HUD: Extraction Pace
    metricRate.dataset.state = state.rateState;
    rateIcon.textContent = state.rateIcon;
    rateBadge.textContent = state.rateBadge;
    rateBar.style.width = `${Math.min(100, (state.rate / 10) * 100).toFixed(1)}%`;
    rateVal.textContent = `${state.rate}×`;

    // Compare banner in Act 5
    compareBanner.hidden = state.compareMix < 0.35;

    // Captions
    if (state.beat.key !== lastBeatKey) {
      lastBeatKey = state.beat.key;
      capKey.textContent = state.beat.key;
      capText.textContent = state.beat.text;
      sceneDesc.textContent = `${state.beat.key}: ${state.beat.text} Capability ${state.capability}%, Golden Eggs ${state.eggs}, Extraction pace ${state.rate}x.`;
    }

    // Active chapter chip
    if (state.chapterIndex !== lastChapter) {
      lastChapter = state.chapterIndex;
      chipButtons.forEach((btn, i) => {
        if (i === state.chapterIndex) {
          btn.setAttribute("aria-current", "step");
        } else {
          btn.removeAttribute("aria-current");
        }
      });
    }
  }

  playBtn.addEventListener("click", () => {
    if (timeMs >= DURATION_MS) {
      timeMs = 0;
      playing = true;
    } else {
      playing = !playing;
    }
    updatePlayButton();
  });

  restartBtn.addEventListener("click", () => {
    timeMs = 0;
    playing = true;
    sceneCtrl.resetCamera();
    updatePlayButton();
  });

  resetCamBtn.addEventListener("click", () => {
    sceneCtrl.resetCamera();
  });

  seekInput.addEventListener("input", () => {
    timeMs = Number(seekInput.value);
    syncUI(evaluateStory(timeMs));
  });

  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.code === "Space" || e.key === "k" || e.key === "K") {
      e.preventDefault();
      playBtn.click();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      timeMs = Math.min(DURATION_MS, timeMs + 4000);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      timeMs = Math.max(0, timeMs - 4000);
    } else if (e.key === "[") {
      const prev = Math.max(0, lastChapter - 1);
      timeMs = CHAPTERS[prev].startMs;
    } else if (e.key === "]") {
      const next = Math.min(CHAPTERS.length - 1, lastChapter + 1);
      timeMs = CHAPTERS[next].startMs;
    } else if (e.key === "Home") {
      timeMs = 0;
    } else if (e.key === "End") {
      timeMs = DURATION_MS;
      playing = false;
      updatePlayButton();
    } else if (e.key === "r" || e.key === "R") {
      sceneCtrl.resetCamera();
    }
  });

  updatePlayButton();

  function tick(now) {
    const dt = Math.min(80, Math.max(0, now - lastFrame));
    lastFrame = now;

    if (playing) {
      timeMs += dt;
      if (timeMs >= DURATION_MS) {
        timeMs = DURATION_MS;
        playing = false;
        updatePlayButton();
      }
    }

    const state = evaluateStory(timeMs);
    syncUI(state);
    sceneCtrl.render(state);
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
