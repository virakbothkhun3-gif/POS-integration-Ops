export type ClickSoundVariant =
  | 'soft'
  | 'button'
  | 'primary'
  | 'toggle'
  | 'destructive'
  | 'enable'
  | 'disable';

const SOUND_STORAGE_KEY = 'pos_ops_sound_enabled';
const CLICK_COOLDOWN_MS = 28;
const SAMPLE_RATE = 44100;
const POOL_SIZE = 4;

let soundEnabled = true;
let lastPlayedAt = 0;
let audioCtx: AudioContext | null = null;

const wavDataUriCache = new Map<ClickSoundVariant, string>();
const audioPoolCache = new Map<ClickSoundVariant, { elements: HTMLAudioElement[]; index: number }>();

function readStoredSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // Ignore storage access restrictions
  }
  return true;
}

soundEnabled = readStoredSoundPreference();

export function getClickSoundEnabled(): boolean {
  return soundEnabled;
}

export function setClickSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage access restrictions
    }
  }
}

/**
 * Encodes normalized mono float samples (-1..1) into a base64 WAV data URI.
 * Using pre-generated PCM WAV data URIs with HTMLAudioElement guarantees
 * reliable, clearly audible playback across Chrome, Safari, iOS, and iframes.
 */
function encodeWavDataUri(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:audio/wav;base64,${btoa(binary)}`;
}

// Deterministic pseudo-random generator for clean, repeatable tactile click transients
function createNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function generateVariantSamples(variant: ClickSoundVariant): Float32Array {
  const durationSec =
    variant === 'enable'
      ? 0.14
      : variant === 'primary'
        ? 0.115
        : variant === 'disable'
          ? 0.105
          : variant === 'destructive'
            ? 0.085
            : variant === 'button'
              ? 0.075
              : variant === 'toggle'
                ? 0.07
                : 0.06;

  const length = Math.floor(SAMPLE_RATE * durationSec);
  const out = new Float32Array(length);
  const rand = createNoise(variant.length * 9973 + 42);

  let phase1 = 0;
  let phase2 = 0;
  let prevNoise = 0;

  for (let i = 0; i < length; i++) {
    const t = i / SAMPLE_RATE;
    const progress = i / length;

    // Smooth 1.5ms attack to avoid harsh speaker DC pops while keeping crisp snap
    const attack = Math.min(1, t / 0.0015);
    // Gentle tail fade in the final 4ms
    const tailFade = Math.min(1, (durationSec - t) / 0.004);

    // High-passed micro transient for mechanical key/switch crispness
    const rawNoise = rand();
    const hpNoise = rawNoise - prevNoise * 0.72;
    prevNoise = rawNoise;

    let sample = 0;

    switch (variant) {
      case 'primary': {
        // Tactile click + crisp two-tone confirmation pop
        const freq1 = 980 * Math.pow(0.48, Math.min(1, t / 0.055));
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        const env1 = Math.exp(-t * 48) * 0.65;
        const clickEnv = Math.exp(-t * 240) * 0.42;

        let chime = 0;
        if (t >= 0.028) {
          const t2 = t - 0.028;
          const freq2 = 1046.5 + 140 * Math.min(1, t2 / 0.05); // C6 subtle lift
          phase2 += (2 * Math.PI * freq2) / SAMPLE_RATE;
          const env2 = Math.min(1, t2 / 0.003) * Math.exp(-t2 * 34) * 0.42;
          chime = Math.sin(phase2) * env2;
        }
        sample = (Math.sin(phase1) * env1 + hpNoise * clickEnv + chime) * 0.85;
        break;
      }

      case 'toggle': {
        // Crisp mechanical switch snap
        const freq1 = 1520 * Math.pow(0.45, Math.min(1, t / 0.045));
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        const body = Math.sin(phase1) * Math.exp(-t * 62) * 0.62;
        const snap = hpNoise * Math.exp(-t * 280) * 0.46;
        sample = (body + snap) * 0.82;
        break;
      }

      case 'destructive': {
        // Warm damped lower thud-click for close/clear/delete
        const freq1 = 520 * Math.pow(0.38, Math.min(1, t / 0.075));
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        const body = Math.sin(phase1) * Math.exp(-t * 40) * 0.68;
        const click = hpNoise * Math.exp(-t * 220) * 0.25;
        sample = (body + click) * 0.8;
        break;
      }

      case 'enable': {
        // Clear two-note ascending chime when turning sound on
        if (t < 0.055) {
          phase1 += (2 * Math.PI * 660) / SAMPLE_RATE;
          const env1 = Math.exp(-t * 36) * 0.55;
          sample = Math.sin(phase1) * env1;
        } else {
          const t2 = t - 0.055;
          phase2 += (2 * Math.PI * 990) / SAMPLE_RATE;
          const env2 = Math.min(1, t2 / 0.003) * Math.exp(-t2 * 28) * 0.65;
          sample = Math.sin(phase2) * env2;
        }
        sample *= 0.88;
        break;
      }

      case 'disable': {
        // Soft descending confirmation tone when muting
        const freq1 = 640 * Math.pow(0.55, progress);
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        sample = Math.sin(phase1) * Math.exp(-t * 30) * 0.58;
        break;
      }

      case 'button': {
        // Crisp, satisfying tactile button click
        const freq1 = 1220 * Math.pow(0.38, Math.min(1, t / 0.055));
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        const body = Math.sin(phase1) * Math.exp(-t * 54) * 0.66;
        const overtone = Math.sin(phase1 * 2.02) * Math.exp(-t * 95) * 0.18;
        const transient = hpNoise * Math.exp(-t * 250) * 0.42;
        sample = (body + overtone + transient) * 0.85;
        break;
      }

      case 'soft':
      default: {
        // Clean, clearly audible soft tactile tap anywhere on screen
        const freq1 = 880 * Math.pow(0.42, Math.min(1, t / 0.048));
        phase1 += (2 * Math.PI * freq1) / SAMPLE_RATE;
        const body = Math.sin(phase1) * Math.exp(-t * 60) * 0.52;
        const transient = hpNoise * Math.exp(-t * 290) * 0.28;
        sample = (body + transient) * 0.8;
        break;
      }
    }

    out[i] = sample * attack * Math.max(0, tailFade);
  }

  return out;
}

function getWavDataUri(variant: ClickSoundVariant): string {
  let uri = wavDataUriCache.get(variant);
  if (!uri) {
    uri = encodeWavDataUri(generateVariantSamples(variant), SAMPLE_RATE);
    wavDataUriCache.set(variant, uri);
  }
  return uri;
}

function getAudioPool(variant: ClickSoundVariant): { elements: HTMLAudioElement[]; index: number } | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;

  let pool = audioPoolCache.get(variant);
  if (!pool) {
    const src = getWavDataUri(variant);
    const elements: HTMLAudioElement[] = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const el = new Audio(src);
      el.preload = 'auto';
      el.volume = 0.85;
      elements.push(el);
    }
    pool = { elements, index: 0 };
    audioPoolCache.set(variant, pool);
  }
  return pool;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;

  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextCtor) return null;

  try {
    audioCtx = new AudioContextCtor();
    return audioCtx;
  } catch {
    return null;
  }
}

function playWebAudioFallback(variant: ClickSoundVariant): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const samples = generateVariantSamples(variant);
    const buffer = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
    buffer.getChannelData(0).set(samples);

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.value = 0.85;

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export function playClickSound(
  variant: ClickSoundVariant = 'button',
  force = false
): void {
  if (!force && !soundEnabled) return;

  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!force && nowMs - lastPlayedAt < CLICK_COOLDOWN_MS) return;
  lastPlayedAt = nowMs;

  const pool = getAudioPool(variant);
  if (pool && pool.elements.length > 0) {
    const audio = pool.elements[pool.index];
    pool.index = (pool.index + 1) % pool.elements.length;

    try {
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          playWebAudioFallback(variant);
        });
      }
      return;
    } catch {
      // Fall through to Web Audio fallback
    }
  }

  playWebAudioFallback(variant);
}

function classifyClickTarget(target: EventTarget | null): ClickSoundVariant | null {
  if (!(target instanceof Element)) return 'soft';

  const explicit = target.closest<HTMLElement>('[data-sound]');
  if (explicit) {
    const mode = explicit.dataset.sound;
    if (mode === 'none') return null;
    if (
      mode === 'soft' ||
      mode === 'button' ||
      mode === 'primary' ||
      mode === 'toggle' ||
      mode === 'destructive'
    ) {
      return mode;
    }
  }

  const interactive = target.closest<HTMLElement>(
    'button, a[href], input, select, textarea, label, summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="option"], tr.cursor-pointer, .cursor-pointer, .neu-btn, .neu-btn-primary, .neu-btn-active'
  );

  if (!interactive) return 'soft';

  if (
    interactive.matches(':disabled') ||
    interactive.getAttribute('aria-disabled') === 'true'
  ) {
    return null;
  }

  if (
    interactive.classList.contains('neu-btn-primary') ||
    (interactive instanceof HTMLButtonElement && interactive.type === 'submit')
  ) {
    return 'primary';
  }

  if (
    interactive.hasAttribute('aria-pressed') ||
    interactive.getAttribute('role') === 'switch' ||
    (interactive instanceof HTMLInputElement &&
      (interactive.type === 'checkbox' || interactive.type === 'radio'))
  ) {
    return 'toggle';
  }

  const labelHint = `${interactive.getAttribute('aria-label') ?? ''} ${interactive.textContent ?? ''}`
    .toLowerCase()
    .trim();
  if (
    /\b(delete|remove|clear|close|dismiss|cancel|sign out|unpin)\b/.test(labelHint)
  ) {
    return 'destructive';
  }

  return 'button';
}

export function installGlobalClickSound(): () => void {
  if (typeof window === 'undefined') return () => {};

  // Pre-build common WAV pools lazily after mount so first click is instant
  getAudioPool('button');
  getAudioPool('soft');
  getAudioPool('primary');
  getAudioPool('toggle');

  const handleClick = (event: MouseEvent) => {
    if (!soundEnabled) return;
    const variant = classifyClickTarget(event.target);
    if (!variant) return;
    playClickSound(variant);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!soundEnabled) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest('button, a[href], input, select, textarea')) return;
    const customInteractive = target.closest('[role="button"], [role="tab"], [role="switch"]');
    if (customInteractive) {
      const variant = classifyClickTarget(customInteractive);
      if (variant) playClickSound(variant);
    }
  };

  window.addEventListener('click', handleClick, { capture: true });
  window.addEventListener('keydown', handleKeyDown, { capture: true });

  return () => {
    window.removeEventListener('click', handleClick, { capture: true });
    window.removeEventListener('keydown', handleKeyDown, { capture: true });
  };
}
