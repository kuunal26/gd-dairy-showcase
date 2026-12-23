/**
 * High-Intensity Siren & Order Alert Engine for GD Dairy
 * Built using Web Audio API (zero external assets required, 100% reliable offline/online)
 * Powers immediate loud siren alerts when:
 * 1. Rider receives an assigned doorstep drop or retail delivery order
 * 2. Warehouse Manager receives an incoming retail packing order
 */

type SirenListener = (isPlaying: boolean) => void;

class SirenAlertEngine {
  private audioCtx: AudioContext | null = null;
  private activeOscillators: OscillatorNode[] = [];
  private activeGainNodes: GainNode[] = [];
  private activeTimeout: any = null;
  private activeInterval: any = null;
  private isPlaying: boolean = false;
  private listeners: Set<SirenListener> = new Set();
  private isUnlocked: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.setupUnlockListeners();
    }
  }

  private setupUnlockListeners() {
    const unlock = () => {
      this.initContext();
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().then(() => {
          this.isUnlocked = true;
        }).catch(() => {});
      } else {
        this.isUnlocked = true;
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('click', unlock, { passive: true, once: true });
    window.addEventListener('touchstart', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
      }
    }
    return this.audioCtx;
  }

  public subscribe(listener: SirenListener): () => void {
    this.listeners.add(listener);
    listener(this.isPlaying);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l(this.isPlaying);
      } catch (e) {
        console.error('Siren listener error', e);
      }
    });
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Triggers high-intensity dispatch siren
   * Alternates frequencies between 750Hz and 1080Hz in an authentic Wee-Woo / Order Alert curve
   * @param durationSeconds Length of siren in seconds (default: 8s, 0 = loop indefinitely until stopped)
   */
  public playSiren(durationSeconds: number = 8) {
    if (typeof window === 'undefined') return;

    // Stop any existing siren first
    this.stopSiren();

    const ctx = this.initContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    this.notify();

    // Trigger haptic vibration on mobile
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([400, 150, 400, 150, 600, 200, 800]);
      } catch (e) {}
    }

    try {
      const now = ctx.currentTime;

      // Master output compressor & gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.7, now);
      masterGain.connect(ctx.destination);
      this.activeGainNodes.push(masterGain);

      // Primary Siren Oscillator (Sawtooth + Sine blend for piercing dispatch tone)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const toneGain1 = ctx.createGain();
      const toneGain2 = ctx.createGain();

      osc1.type = 'sawtooth';
      toneGain1.gain.setValueAtTime(0.4, now);
      osc1.connect(toneGain1);
      toneGain1.connect(masterGain);

      osc2.type = 'sine';
      toneGain2.gain.setValueAtTime(0.6, now);
      osc2.connect(toneGain2);
      toneGain2.connect(masterGain);

      this.activeOscillators.push(osc1, osc2);
      this.activeGainNodes.push(toneGain1, toneGain2);

      // Siren frequency modulation (cycling between 700Hz and 1150Hz every 0.35s)
      const cycleTime = 0.38;
      const totalCycles = durationSeconds > 0 ? Math.ceil(durationSeconds / cycleTime) : 40;

      for (let i = 0; i < totalCycles; i++) {
        const tStart = now + i * cycleTime;
        const tMid = tStart + cycleTime / 2;
        const tEnd = tStart + cycleTime;

        // Rise to high pitch
        osc1.frequency.setValueAtTime(720, tStart);
        osc1.frequency.exponentialRampToValueAtTime(1180, tMid);
        osc1.frequency.exponentialRampToValueAtTime(720, tEnd);

        osc2.frequency.setValueAtTime(720, tStart);
        osc2.frequency.exponentialRampToValueAtTime(1180, tMid);
        osc2.frequency.exponentialRampToValueAtTime(720, tEnd);
      }

      osc1.start(now);
      osc2.start(now);

      if (durationSeconds > 0) {
        const stopTime = now + durationSeconds;
        masterGain.gain.setValueAtTime(0.7, stopTime - 0.2);
        masterGain.gain.linearRampToValueAtTime(0.001, stopTime);

        osc1.stop(stopTime);
        osc2.stop(stopTime);

        this.activeTimeout = setTimeout(() => {
          this.stopSiren();
        }, durationSeconds * 1000);
      }
    } catch (err) {
      console.warn('AudioContext playback warning:', err);
    }
  }

  /**
   * Immediately silences the siren
   */
  public stopSiren() {
    if (this.activeTimeout) {
      clearTimeout(this.activeTimeout);
      this.activeTimeout = null;
    }
    if (this.activeInterval) {
      clearInterval(this.activeInterval);
      this.activeInterval = null;
    }

    this.activeOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch (e) {}
    });
    this.activeOscillators = [];

    this.activeGainNodes.forEach((gain) => {
      try {
        gain.disconnect();
      } catch (e) {}
    });
    this.activeGainNodes = [];

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch (e) {}
    }

    if (this.isPlaying) {
      this.isPlaying = false;
      this.notify();
    }
  }
}

// Global Singleton Instance
export const sirenEngine = new SirenAlertEngine();

/**
 * Helper to trigger order siren
 */
export function playOrderSiren(durationSeconds: number = 8) {
  sirenEngine.playSiren(durationSeconds);
}

/**
 * Helper to stop order siren
 */
export function stopOrderSiren() {
  sirenEngine.stopSiren();
}

/**
 * Subscribe to siren state changes
 */
export function subscribeToSirenState(listener: (isPlaying: boolean) => void) {
  return sirenEngine.subscribe(listener);
}
