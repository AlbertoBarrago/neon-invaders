type WaveShape = OscillatorType;

const MUSIC_PREFERENCE_KEY = "neon-invaders-music-enabled";
const MUSIC_TEMPO = 106;
const STEP_DURATION = 60 / MUSIC_TEMPO / 4;
const BASS_PATTERN: readonly (number | null)[] = [
  55, null, 55, null, 65.41, null, 49, null,
  55, null, 82.41, null, 65.41, null, 49, null,
];
const ARPEGGIO_PATTERN = [220, 261.63, 329.63, 440, 220, 293.66, 349.23, 440] as const;

export class Audio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private nextMusicNoteTime = 0;
  private musicStep = 0;
  private musicEnabled = this.loadMusicPreference();

  public get isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public async unlock(): Promise<void> {
    if (this.context === null) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.musicBus = this.context.createGain();
      this.master.gain.value = 0.16;
      this.musicBus.gain.value = this.musicEnabled ? 0.42 : 0;
      this.musicBus.connect(this.master);
      this.master.connect(this.context.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.context, 0.09);
      this.nextMusicNoteTime = this.context.currentTime + 0.04;
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
      this.nextMusicNoteTime = this.context.currentTime + 0.04;
    }
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    this.saveMusicPreference();
    const context = this.context;
    const musicBus = this.musicBus;
    if (context !== null && musicBus !== null) {
      musicBus.gain.cancelScheduledValues(context.currentTime);
      musicBus.gain.setTargetAtTime(this.musicEnabled ? 0.42 : 0, context.currentTime, 0.04);
      if (this.musicEnabled) {
        this.nextMusicNoteTime = context.currentTime + 0.04;
      }
    }
    return this.musicEnabled;
  }

  public updateMusic(isPlaying: boolean): void {
    const context = this.context;
    if (context === null || !this.musicEnabled || context.state !== "running") {
      return;
    }
    if (this.nextMusicNoteTime < context.currentTime) {
      this.nextMusicNoteTime = context.currentTime + 0.04;
    }
    while (this.nextMusicNoteTime < context.currentTime + 0.14) {
      this.scheduleMusicStep(this.nextMusicNoteTime, isPlaying);
      this.nextMusicNoteTime += STEP_DURATION;
      this.musicStep = (this.musicStep + 1) % 16;
    }
  }

  public shoot(laser = false): void {
    this.tone(laser ? 440 : 720, laser ? 120 : 260, laser ? 0.16 : 0.07, "sawtooth", 0.55);
  }

  public explosion(large = false): void {
    const context = this.context;
    const master = this.master;
    if (context === null || master === null) {
      return;
    }
    const duration = large ? 0.5 : 0.22;
    const frameCount = Math.ceil(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      channel[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(large ? 480 : 800, context.currentTime);
    gain.gain.setValueAtTime(large ? 0.9 : 0.55, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  public powerUp(): void {
    this.arpeggio([330, 440, 660, 880], 0.065, "sine");
  }

  public comboMilestone(): void {
    this.arpeggio([520, 780, 1040], 0.055, "square");
  }

  public playerHit(): void {
    this.tone(180, 55, 0.3, "sawtooth", 0.7);
  }

  private scheduleMusicStep(time: number, isPlaying: boolean): void {
    const bassFrequency = BASS_PATTERN[this.musicStep];
    if (bassFrequency !== null && bassFrequency !== undefined) {
      this.musicTone(bassFrequency, 0.24, "sawtooth", isPlaying ? 0.3 : 0.2, time, 420);
    }

    if (isPlaying || this.musicStep % 2 === 0) {
      const arpIndex = this.musicStep % ARPEGGIO_PATTERN.length;
      const arpFrequency = ARPEGGIO_PATTERN[arpIndex];
      if (arpFrequency !== undefined) {
        const octave = this.musicStep % 4 === 3 ? 2 : 1;
        this.musicTone(arpFrequency * octave, 0.1, "square", isPlaying ? 0.1 : 0.065, time, 1800);
      }
    }

    if (isPlaying && this.musicStep % 4 === 0) {
      this.scheduleKick(time);
    }
    if (isPlaying && this.musicStep % 4 === 2) {
      this.scheduleHiHat(time);
    }
  }

  private musicTone(
    frequency: number,
    duration: number,
    shape: WaveShape,
    volume: number,
    time: number,
    filterFrequency: number,
  ): void {
    const context = this.context;
    const musicBus = this.musicBus;
    if (context === null || musicBus === null) {
      return;
    }
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(frequency, time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFrequency, time);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    oscillator.connect(filter).connect(gain).connect(musicBus);
    oscillator.start(time);
    oscillator.stop(time + duration);
  }

  private scheduleKick(time: number): void {
    const context = this.context;
    const musicBus = this.musicBus;
    if (context === null || musicBus === null) {
      return;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(120, time);
    oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.13);
    gain.gain.setValueAtTime(0.46, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    oscillator.connect(gain).connect(musicBus);
    oscillator.start(time);
    oscillator.stop(time + 0.15);
  }

  private scheduleHiHat(time: number): void {
    const context = this.context;
    const musicBus = this.musicBus;
    if (context === null || musicBus === null || this.noiseBuffer === null) {
      return;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = "highpass";
    filter.frequency.setValueAtTime(5200, time);
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    source.connect(filter).connect(gain).connect(musicBus);
    source.start(time);
    source.stop(time + 0.06);
  }

  private createNoiseBuffer(context: AudioContext, duration: number): AudioBuffer {
    const frameCount = Math.ceil(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      channel[index] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private arpeggio(frequencies: readonly number[], spacing: number, shape: WaveShape): void {
    frequencies.forEach((frequency, index) => {
      this.tone(frequency, frequency * 1.04, 0.1, shape, 0.35, index * spacing);
    });
  }

  private tone(
    startFrequency: number,
    endFrequency: number,
    duration: number,
    shape: WaveShape,
    volume: number,
    delay = 0,
  ): void {
    const context = this.context;
    const master = this.master;
    if (context === null || master === null) {
      return;
    }
    const startTime = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(startFrequency, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  private loadMusicPreference(): boolean {
    try {
      return localStorage.getItem(MUSIC_PREFERENCE_KEY) !== "false";
    } catch {
      return true;
    }
  }

  private saveMusicPreference(): void {
    try {
      localStorage.setItem(MUSIC_PREFERENCE_KEY, this.musicEnabled.toString());
    } catch {
      // The preference remains active for the current session when storage is restricted.
    }
  }
}
