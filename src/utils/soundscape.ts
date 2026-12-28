/**
 * 纯 Web Audio API 生成式环境配乐与交互音效引擎（零外部音频依赖、离线可用）。
 * 仅在用户主动点击开启配乐后创建/恢复 AudioContext，避免浏览器自动播放拦截报错。
 */

const BIOME_SCALES: Record<number, number[]> = {
  0: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], // 破晓星谷: D 大调五声
  1: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25], // 鎏金林海: A 大调五声
  2: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25], // 丰饶高原: 温暖明亮五声
  3: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // 晴海远阔: C 大调九度开阔音阶
  4: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // 星辉静屿: 澄澈静谧音阶
};

const SHORTFALL_SCALE = [293.66, 349.23, 440.0, 523.25]; // D 小调柔和提醒

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private delaySend: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  private arpeggioTimer: number | null = null;

  private enabled = false;
  private biomeIndex = 0;
  private isShortfall = false;
  private noteCursor = 0;
  private disposed = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): boolean {
    if (this.disposed) return false;
    try {
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return false;
        this.ctx = new AudioCtor();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0;
        this.masterGain.connect(this.ctx.destination);

        // 轻柔空间延迟混响总线
        this.delaySend = this.ctx.createGain();
        this.delaySend.gain.value = 0.36;
        this.delayNode = this.ctx.createDelay(1.0);
        this.delayNode.delayTime.value = 0.38;
        this.delayFeedback = this.ctx.createGain();
        this.delayFeedback.gain.value = 0.28;
        const delayFilter = this.ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 1400;

        this.delaySend.connect(this.delayNode);
        this.delayNode.connect(delayFilter);
        delayFilter.connect(this.delayFeedback);
        this.delayFeedback.connect(this.delayNode);
        delayFilter.connect(this.masterGain);

        // 温暖呼吸感底噪和弦垫（Drone Pad）
        this.padFilter = this.ctx.createBiquadFilter();
        this.padFilter.type = 'lowpass';
        this.padFilter.frequency.value = 460;
        this.padFilter.Q.value = 1.2;

        const padGain = this.ctx.createGain();
        padGain.gain.value = 0.14;
        this.padFilter.connect(padGain);
        padGain.connect(this.masterGain);

        const osc1 = this.ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = 146.83; // D3

        const osc2 = this.ctx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = 220.4; // 微失谐 A3 制造宽广呼吸感

        osc1.connect(this.padFilter);
        osc2.connect(this.padFilter);
        osc1.start();
        osc2.start();
        this.droneOscs = [osc1, osc2];

        // 慢速 LFO 推动滤波频率缓缓起伏
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.08;
        lfoGain.gain.value = 120;
        lfo.connect(lfoGain);
        lfoGain.connect(this.padFilter.frequency);
        lfo.start();
        this.lfoOsc = lfo;
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  public setEnabled(next: boolean): void {
    if (this.disposed) return;
    this.enabled = next;

    try {
      if (next) {
        if (!this.ensureContext() || !this.ctx || !this.masterGain) {
          this.enabled = false;
          return;
        }
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.26, now + 0.8);
        this.updatePadTone();
        this.scheduleNextArpeggio(450);
      } else {
        this.clearTimer();
        if (this.ctx && this.masterGain) {
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(0, now + 0.45);
        }
      }
    } catch {
      // 静默忽略不支持音频或被浏览器策略限制的场景
    }
  }

  public setBiome(biomeIndex: number, isShortfall = false): void {
    const clamped = Math.max(0, Math.min(4, biomeIndex));
    if (clamped === this.biomeIndex && isShortfall === this.isShortfall) return;
    this.biomeIndex = clamped;
    this.isShortfall = isShortfall;
    this.updatePadTone();
  }

  private updatePadTone(): void {
    if (!this.ctx || !this.padFilter || this.droneOscs.length < 2) return;
    try {
      const now = this.ctx.currentTime;
      const rootFreq = this.isShortfall
        ? 146.83 // D3
        : this.biomeIndex >= 3
          ? 130.81 // C3 开阔海岸/星辉
          : this.biomeIndex >= 1
            ? 164.81 // E3 林海高原
            : 146.83; // D3 破晓星谷
      const fifthFreq = this.isShortfall ? rootFreq * 1.1892 : rootFreq * 1.498;
      this.droneOscs[0].frequency.setTargetAtTime(rootFreq, now, 1.2);
      this.droneOscs[1].frequency.setTargetAtTime(fifthFreq + 0.35, now, 1.2);
      this.padFilter.frequency.setTargetAtTime(
        this.isShortfall ? 340 : this.biomeIndex >= 3 ? 520 : 460,
        now,
        0.9
      );
    } catch {
      // ignore
    }
  }

  private clearTimer(): void {
    if (this.arpeggioTimer !== null) {
      window.clearTimeout(this.arpeggioTimer);
      this.arpeggioTimer = null;
    }
  }

  private scheduleNextArpeggio(delayMs?: number): void {
    this.clearTimer();
    if (!this.enabled || this.disposed) return;
    const wait = delayMs ?? 2600 + Math.random() * 1200;
    this.arpeggioTimer = window.setTimeout(() => {
      if (!this.enabled || this.disposed) return;
      const scale = this.isShortfall
        ? SHORTFALL_SCALE
        : BIOME_SCALES[this.biomeIndex] ?? BIOME_SCALES[0];
      const idx = (this.noteCursor + (Math.random() > 0.45 ? 1 : 2)) % scale.length;
      this.noteCursor = idx;
      const freq = scale[idx] * (Math.random() > 0.72 ? 2 : 1);
      this.playBell(freq, this.isShortfall ? 0.08 : 0.11, 2.4, 'sine');
      this.scheduleNextArpeggio();
    }, wait);
  }

  private playBell(
    freq: number,
    volume: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0
  ): void {
    if (!this.ctx || !this.masterGain || !this.delaySend) return;
    try {
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delaySend);

      osc.start(now);
      osc.stop(now + durationSec + 0.08);
    } catch {
      // ignore
    }
  }

  public playSculptChime(step = 0): void {
    if (!this.enabled) return;
    const notes = [587.33, 659.25, 739.99, 880.0];
    const freq = notes[Math.abs(step) % notes.length];
    this.playBell(freq, 0.12, 0.65, 'sine');
  }

  public playJourneyLaunch(): void {
    if (!this.enabled) return;
    const chord = [293.66, 369.99, 440.0, 587.33]; // D4 -> F#4 -> A4 -> D5
    chord.forEach((f, idx) => {
      this.playBell(f, 0.14 - idx * 0.012, 1.8, 'triangle', idx * 0.09);
    });
  }

  public playNodeArrival(biomeIndex: number, isRetireNode: boolean, isShortfall: boolean): void {
    if (!this.enabled) return;
    if (isShortfall) {
      this.playBell(146.83, 0.15, 1.9, 'sine', 0);
      this.playBell(220.0, 0.09, 1.7, 'triangle', 0.08);
      return;
    }
    if (isRetireNode) {
      this.playBell(293.66, 0.13, 2.2, 'sine', 0);
      this.playBell(440.0, 0.12, 2.1, 'triangle', 0.1);
      this.playBell(739.99, 0.14, 2.4, 'sine', 0.22);
      return;
    }
    const base = [523.25, 587.33, 659.25, 739.99, 783.99][Math.max(0, Math.min(4, biomeIndex))];
    this.playBell(base, 0.09, 1.15, 'sine');
  }

  public playLandmarkDiscover(): void {
    if (!this.enabled) return;
    this.playBell(440.0, 0.13, 1.4, 'sine', 0);
    this.playBell(587.33, 0.13, 1.5, 'sine', 0.09);
    this.playBell(739.99, 0.15, 1.9, 'triangle', 0.18);
  }

  public dispose(): void {
    this.disposed = true;
    this.enabled = false;
    this.clearTimer();
    try {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.15);
      }
      this.droneOscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      this.lfoOsc?.stop();
      if (this.ctx) {
        void this.ctx.close().catch(() => {});
      }
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
    this.padFilter = null;
    this.delaySend = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.droneOscs = [];
    this.lfoOsc = null;
  }
}
