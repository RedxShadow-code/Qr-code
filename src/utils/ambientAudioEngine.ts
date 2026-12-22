/**
 * Client-Side Ambient Dining Audio Engine & Acoustic Chimes
 * Powered by Web Audio API - 100% free, runs completely offline, zero AI/API key requirements.
 */

export interface DiningSoundMood {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  description: string;
  baseFrequency: number;
}

export const SOUND_MOODS: DiningSoundMood[] = [
  {
    id: 'vedic-flute',
    name: 'Vedic Temple Serenity',
    tagline: 'Bamboo flute & tanpura drone',
    icon: '🪈',
    description: 'Calming frequencies inspired by Raag Bhupali and temple sanctum tanpura (108 Hz).',
    baseFrequency: 108
  },
  {
    id: 'heritage-sitar',
    name: 'Royal Braj Heritage',
    tagline: 'Sitar drone & resonant harmonics',
    icon: '🪕',
    description: 'Devotional string acoustics that honor traditional Vaishnav and Braj dining halls.',
    baseFrequency: 136.1 // Sacred OM frequency
  },
  {
    id: 'garden-cafe',
    name: 'Acoustic Garden Bistro',
    tagline: 'Warm acoustic ambience',
    icon: '🍃',
    description: 'Soft harmonic textures designed for relaxed conversation and peaceful dining.',
    baseFrequency: 174
  },
  {
    id: 'temple-bells',
    name: 'Sacred Temple Bells',
    tagline: 'Singing bowl & brass chimes',
    icon: '🔔',
    description: 'Gentle singing bowls and sacred bell harmonics for an elevated spiritual culinary state.',
    baseFrequency: 432 // Sacred tuning frequency
  }
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isCurrentlyPlaying = false;
  private currentMoodId: string = 'vedic-flute';
  private timerId: number | null = null;
  private droneOscillators: OscillatorNode[] = [];
  private volumeLevel: number = 0.35; // Default 35% comfortable ambient background

  private getAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public getMoods(): DiningSoundMood[] {
    return SOUND_MOODS;
  }

  public isPlaying(): boolean {
    return this.isCurrentlyPlaying;
  }

  public getCurrentMood(): string {
    return this.currentMoodId;
  }

  public getVolume(): number {
    return this.volumeLevel;
  }

  public setVolume(volume: number) {
    this.volumeLevel = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volumeLevel, this.ctx.currentTime);
    }
  }

  /**
   * Starts synthesizing ambient dining soundscape based on chosen mood.
   */
  public start(moodId: string = 'vedic-flute') {
    this.stop();
    const ctx = this.getAudioContext();
    this.currentMoodId = moodId;
    this.isCurrentlyPlaying = true;

    // Master Gain
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volumeLevel, ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    // Warm Lowpass Filter for soft soothing tone
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.Q.setValueAtTime(1.5, ctx.currentTime);
    filter.connect(this.masterGain);

    const mood = SOUND_MOODS.find(m => m.id === moodId) || SOUND_MOODS[0];
    const baseFreq = mood.baseFrequency;

    // 1. Tanpura / Harmonic Drone (Continuous warm foundation)
    const fundamentalFreqs = [baseFreq, baseFreq * 1.5, baseFreq * 2]; // Tonic (Sa), Fifth (Pa), Octave
    this.droneOscillators = [];

    fundamentalFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      // Gentle tremolo modulation
      const tremolo = ctx.createOscillator();
      const tremoloGain = ctx.createGain();
      tremolo.frequency.setValueAtTime(0.2 + idx * 0.1, ctx.currentTime);
      tremoloGain.gain.setValueAtTime(freq * 0.015, ctx.currentTime);
      tremolo.connect(osc.frequency);
      tremolo.start();

      oscGain.gain.setValueAtTime(0.08 / (idx + 1), ctx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      this.droneOscillators.push(osc);
    });

    // 2. Generative Melodic Notes (Bamboo flute / Sitar / Bell pulses)
    // Scale intervals: Pentatonic / Raag Bhupali (Sa: 1, Re: 9/8, Ga: 5/4, Pa: 3/2, Dha: 5/3, Sa': 2)
    const scaleMultipliers = [1, 9/8, 5/4, 3/2, 5/3, 2, 2 * 9/8, 2 * 5/4];

    const playGenerativeNote = () => {
      if (!this.isCurrentlyPlaying || !this.ctx || !this.masterGain) return;

      const randomMultiplier = scaleMultipliers[Math.floor(Math.random() * scaleMultipliers.length)];
      const noteFreq = baseFreq * 2 * randomMultiplier;

      const noteOsc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      noteOsc.type = moodId === 'vedic-flute' ? 'sine' : moodId === 'heritage-sitar' ? 'triangle' : 'sine';
      noteOsc.frequency.setValueAtTime(noteFreq, ctx.currentTime);

      // Envelope: gentle attack, soft sustained decay
      const now = ctx.currentTime;
      const duration = 3.5 + Math.random() * 3.0; // 3.5 to 6.5s slow decay

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.06, now + 1.2); // Slow flute breath attack
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noteOsc.connect(noteGain);
      noteGain.connect(filter);

      noteOsc.start(now);
      noteOsc.stop(now + duration + 0.1);

      // Schedule next note with humanized organic pauses (3 to 6 seconds)
      const nextDelay = 3000 + Math.random() * 3500;
      this.timerId = window.setTimeout(playGenerativeNote, nextDelay);
    };

    // Begin generative notes
    this.timerId = window.setTimeout(playGenerativeNote, 1200);
  }

  /**
   * Stops ambient sound playback smoothly.
   */
  public stop() {
    this.isCurrentlyPlaying = false;
    if (this.timerId) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.droneOscillators.forEach(osc => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this.droneOscillators = [];
  }

  /**
   * Crisp, pleasant acoustic kitchen order chime (Web Audio API).
   */
  public playKitchenOrderChime() {
    try {
      const ctx = this.getAudioContext();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(528, now); // Solfeggio 528Hz love/clarity note
      osc1.frequency.exponentialRampToValueAtTime(660, now + 0.35);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(792, now);
      osc2.frequency.exponentialRampToValueAtTime(990, now + 0.35);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 1.2);
      osc2.stop(now + 1.2);
    } catch {
      // ignore
    }
  }

  /**
   * Pleasant waiter service calling bell.
   */
  public playWaiterCallChime() {
    try {
      const ctx = this.getAudioContext();
      const now = ctx.currentTime;

      [587, 740, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + idx * 0.12;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.18, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.5);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 1.5);
      });
    } catch {
      // ignore
    }
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
