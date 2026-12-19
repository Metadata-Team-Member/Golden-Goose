export const DURATION_MS = 92000;

export const CHAPTERS = [
  { id: "steady", label: "1. Steady Stream", startMs: 0, endMs: 20000 },
  { id: "temptation", label: "2. The Temptation", startMs: 20000, endMs: 42000 },
  { id: "collapse", label: "3. The Collapse", startMs: 42000, endMs: 60000 },
  { id: "protect", label: "4. Protect the Goose", startMs: 60000, endMs: 79000 },
  { id: "yield", label: "5. Lasting Yield", startMs: 79000, endMs: 92000 },
];

export const BEATS = [
  {
    startMs: 0,
    endMs: 7000,
    key: "Act 1 · The Steady Stream",
    text: "Imagine a steward caring for a Golden Goose. Clean water, calm shelter, and regular upkeep keep the source thriving.",
  },
  {
    startMs: 7000,
    endMs: 14000,
    key: "Act 1 · One Egg Each Cycle",
    text: "In return, one gleaming golden egg rolls out on a steady rhythm — modest today, dependable tomorrow.",
  },
  {
    startMs: 14000,
    endMs: 20000,
    key: "Act 1 · Two Numbers That Matter",
    text: "Production (P) is the golden eggs. Production Capability (PC) is the goose itself. While the goose stays well, the stream continues.",
  },
  {
    startMs: 20000,
    endMs: 27000,
    key: "Act 2 · The Temptation",
    text: "Then impatience creeps in: why wait for one egg at a time when you could grab them all right now?",
  },
  {
    startMs: 27000,
    endMs: 35000,
    key: "Act 2 · Cranking Extraction to 10×",
    text: "Care and rest are cut to save time. The throttle hits overdrive — like demanding tenfold output from a team overnight.",
  },
  {
    startMs: 35000,
    endMs: 42000,
    key: "Act 2 · A Short Spike Hides the Damage",
    text: "For a brief moment, the vault fills faster. Beneath the rush, however, Production Capability is plunging toward zero.",
  },
  {
    startMs: 42000,
    endMs: 50000,
    key: "Act 3 · The Collapse",
    text: "One final squeeze tries to force out every remaining egg at once. The system snaps — Capability falls to 0%.",
  },
  {
    startMs: 50000,
    endMs: 60000,
    key: "Act 3 · Nothing Left for Tomorrow",
    text: "The chute falls silent. Spending your principal, burning out people, or gouging loyal customers destroys the source that created the value.",
  },
  {
    startMs: 60000,
    endMs: 69000,
    key: "Act 4 · Protect the Goose",
    text: "Now rewind to a wiser choice. Dial extraction back to a sustainable 1× and reinvest in rest, maintenance, and trust.",
  },
  {
    startMs: 69000,
    endMs: 79000,
    key: "Act 4 · Stewardship Compounds",
    text: "With Production Capability protected near 95%, golden eggs keep rolling in — calmly overtaking the short-term spike.",
  },
  {
    startMs: 79000,
    endMs: 92000,
    key: "Act 5 · Short Spike vs Lasting Yield",
    text: "Over-extraction stalls early at 11 eggs and 0% capability. Caring for the Golden Goose compounds past 38 eggs — with the source still thriving.",
  },
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function getChapterIndex(timeMs) {
  const t = clamp(timeMs, 0, DURATION_MS);
  for (let i = CHAPTERS.length - 1; i >= 0; i--) {
    if (t >= CHAPTERS[i].startMs) return i;
  }
  return 0;
}

export function getBeat(timeMs) {
  const t = clamp(timeMs, 0, DURATION_MS);
  for (let i = BEATS.length - 1; i >= 0; i--) {
    if (t >= BEATS[i].startMs) return BEATS[i];
  }
  return BEATS[0];
}

/**
 * Deterministic story evaluator for any millisecond t in [0, DURATION_MS].
 */
export function evaluateStory(timeMs) {
  const t = clamp(timeMs, 0, DURATION_MS);
  const chapterIndex = getChapterIndex(t);
  const beat = getBeat(t);

  let capability = 95;     // 0..100 (PC)
  let eggs = 0;            // Integer golden eggs in vault (P)
  let rate = 1.0;          // 0..10 (Extraction pace)
  let careLevel = 1.0;     // 0..1 (Water, plants, maintenance)
  let pressDrop = 0.0;     // 0..1 (Overhead squeeze press)
  let collapseMix = 0.0;   // 0..1 (Cold collapsed lighting)
  let overdriveMix = 0.0;  // 0..1 (Tense amber overdrive lighting)
  let compareMix = 0.0;    // 0..1 (Act 5 side-by-side diorama)
  let eggTravel = -1;      // 0..1 progress of currently rolling egg (-1 if none)
  let layPulse = 0.0;      // 0..1 gentle goose hop/wing rustle when laying
  let gooseMood = "happy"; // happy | stressed | collapsed | thriving

  if (t < 20000) {
    // Act 1: Steady stream — 1 egg every 3.2s, starting with 1 egg already in the vault
    const u = t / 20000;
    capability = 94 + Math.sin(t * 0.0014) * 2;
    rate = 1.0;
    careLevel = 1.0;
    const cycleMs = 3200;
    const completed = Math.floor(t / cycleMs);
    const phase = (t % cycleMs) / cycleMs;
    eggs = 1 + completed; // reaches 7 eggs by 20s
    if (phase < 0.65) {
      eggTravel = phase / 0.65;
    }
    layPulse = Math.max(0, 1 - phase * 5);
    gooseMood = "happy";
  } else if (t < 42000) {
    // Act 2: Temptation & overdrive
    const u = (t - 20000) / 22000;
    const ramp = smoothstep(0.08, 0.72, u);
    rate = lerp(1.0, 10.0, ramp);
    careLevel = lerp(1.0, 0.08, smoothstep(0.15, 0.65, u));
    overdriveMix = smoothstep(0.12, 0.55, u);
    pressDrop = smoothstep(0.32, 0.92, u) * 0.62;
    capability = lerp(95, 14, smoothstep(0.18, 0.98, u));

    // Short spike of 4 rapid eggs (from 7 up to 11), then slows as goose falters
    const burstProgress = smoothstep(0.15, 0.78, u) * 4;
    eggs = 7 + Math.floor(burstProgress);
    const frac = burstProgress - Math.floor(burstProgress);
    if (u > 0.15 && u < 0.82) {
      eggTravel = frac;
      layPulse = Math.max(0, 1 - frac * 3.5);
    }
    gooseMood = u < 0.25 ? "happy" : "stressed";
  } else if (t < 60000) {
    // Act 3: Collapse
    const u = (t - 42000) / 18000;
    const slam = smoothstep(0.0, 0.24, u);
    const retract = smoothstep(0.45, 0.82, u);
    pressDrop = lerp(0.62, 1.0, slam) * (1 - retract * 0.35);
    capability = lerp(14, 0, smoothstep(0.0, 0.28, u));
    rate = u < 0.28 ? lerp(10.0, 0.0, smoothstep(0.12, 0.28, u)) : 0.0;
    careLevel = 0.0;
    overdriveMix = lerp(1.0, 0.0, smoothstep(0.0, 0.35, u));
    collapseMix = smoothstep(0.05, 0.38, u);
    eggs = 11; // Stuck forever at 11
    eggTravel = -1;
    gooseMood = "collapsed";
  } else if (t < 79000) {
    // Act 4: Protect the Goose — rewind & sustainable compounding
    const u = (t - 60000) / 19000;
    const recover = smoothstep(0.0, 0.35, u);
    pressDrop = lerp(0.65, 0.0, smoothstep(0.0, 0.25, u));
    collapseMix = lerp(1.0, 0.0, recover);
    careLevel = recover;
    rate = lerp(0.0, 1.0, smoothstep(0.12, 0.35, u));
    capability = lerp(0, 96, smoothstep(0.04, 0.42, u));

    // Steady compounding stream climbing from 12 up to 34 eggs
    if (u > 0.22) {
      const streamT = (t - 64180) / 680;
      const count = Math.max(0, Math.floor(streamT));
      eggs = Math.min(34, 12 + count);
      const phase = streamT - Math.floor(streamT);
      if (eggs < 34) {
        eggTravel = phase;
        layPulse = Math.max(0, 1 - phase * 4);
      }
    } else {
      eggs = Math.round(lerp(11, 12, u / 0.22));
    }
    gooseMood = u < 0.2 ? "collapsed" : "thriving";
  } else {
    // Act 5: Side-by-side comparison — Short Spike (11, 0%) vs Steward & Compound (38+, 96%)
    const u = (t - 79000) / 13000;
    compareMix = smoothstep(0.0, 0.28, u);
    capability = 96;
    rate = 1.0;
    careLevel = 1.0;
    pressDrop = 0.0;
    collapseMix = 0.0;
    overdriveMix = 0.0;
    eggs = Math.min(40, 34 + Math.floor(u * 6.5));
    const phase = (u * 3.5) % 1;
    eggTravel = phase < 0.7 ? phase / 0.7 : -1;
    gooseMood = "thriving";
  }

  // Accessible status descriptors (never colour-only)
  let pcState = "healthy";
  let pcBadge = "Thriving";
  let pcIcon = "★";
  if (capability <= 5) {
    pcState = "danger";
    pcBadge = "Stalled";
    pcIcon = "✕";
  } else if (capability < 60) {
    pcState = "warn";
    pcBadge = "Strained";
    pcIcon = "▲";
  }

  let pState = "steady";
  let pBadge = "Steady";
  if (chapterIndex === 1 && rate > 3.5) {
    pState = "warn";
    pBadge = "Short Spike";
  } else if (chapterIndex === 2) {
    pState = "danger";
    pBadge = "Stopped";
  } else if (chapterIndex >= 3) {
    pState = "thriving";
    pBadge = "Compounding";
  }

  let rateState = "steady";
  let rateBadge = "Sustainable";
  let rateIcon = "●";
  if (rate === 0) {
    rateState = "danger";
    rateBadge = "Halted";
    rateIcon = "■";
  } else if (rate >= 7) {
    rateState = "danger";
    rateBadge = "Overdrive!";
    rateIcon = "▲";
  } else if (rate > 2.2) {
    rateState = "warn";
    rateBadge = "Pushing Hard";
    rateIcon = "▲";
  }

  return {
    timeMs: t,
    chapterIndex,
    beat,
    capability: Math.round(capability),
    eggs,
    rate: Number(rate.toFixed(1)),
    careLevel,
    pressDrop,
    collapseMix,
    overdriveMix,
    compareMix,
    eggTravel,
    layPulse,
    gooseMood,
    pcState,
    pcBadge,
    pcIcon,
    pState,
    pBadge,
    rateState,
    rateBadge,
    rateIcon,
  };
}
