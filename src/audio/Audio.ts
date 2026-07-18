type WaveShape = OscillatorType;

export class Audio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;

  public async unlock(): Promise<void> {
    if (this.context === null) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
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
}

