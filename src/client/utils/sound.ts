/**
 * Synthesizes retro 8-bit sound effects dynamically using the Web Audio API.
 * This guarantees zero asset load latency, bypasses iframe sandboxing network limits,
 * and prevents Phaser cache missing audio crashes.
 */
export const playSynthSound = (
  type: 'click' | 'launch' | 'explosion' | 'victory' | 'shield_pop' | 'star'
): void => {
  // Try to resume background music if suspended
  resumeAmbientMusic();

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const audioCtx = new AudioContextClass();
    
    // Auto-resume context if suspended (browser autoplay policy)
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    switch (type) {
      case 'click':
        // Short high-pitch chirp
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08); // D6
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
        break;

      case 'launch':
        // Ascending laser pitch sweep
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.22);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
        break;

      case 'explosion':
        // Low frequency noise sweep representing ball crash
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(10, now + 0.6);
        
        // Rapid volume decay to mimic explosion shape
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
        break;

      case 'shield_pop':
        // Quick bubble pop deflection
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.12); // A3
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
        break;

      case 'star':
        // Golden chime double-note
        osc.type = 'sine';
        osc.frequency.setValueAtTime(783.99, now); // G5
        osc.frequency.setValueAtTime(1046.50, now + 0.07); // C6
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.setValueAtTime(0.07, now + 0.07);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.25);
        break;

      case 'victory':
        // Epic retro arcade major chord sweep
        osc.type = 'sine';
        const chord = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        chord.forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        });
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
        break;
    }
  } catch (err) {
    console.warn('Web Audio synthesis failed:', err);
  }
};

let musicCtx: AudioContext | null = null;
let droneOsc: OscillatorNode | null = null;
let droneGain: GainNode | null = null;
let bubbleTimer: any = null;
let lfoTimer: any = null;
let musicVolume = 0.15; // Default volume (higher for clear audible loop)

export const getMusicVolume = (): number => {
  return musicVolume;
};

export const setMusicVolume = (vol: number): void => {
  try {
    musicVolume = vol;
    if (musicCtx && droneGain) {
      droneGain.gain.setValueAtTime(musicVolume, musicCtx.currentTime);
    }
  } catch (err) {
    console.warn('Failed to update music volume:', err);
  }
};

export const startAmbientMusic = (): void => {
  try {
    if (musicCtx) return; // Already running

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    musicCtx = new AudioContextClass();
    
    // Low Warm Space Drone (C2 sine wave)
    droneOsc = musicCtx.createOscillator();
    droneGain = musicCtx.createGain();
    
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(65.41, musicCtx.currentTime); // Low C2
    
    // Very quiet background gain (low volume drone)
    droneGain.gain.setValueAtTime(musicVolume, musicCtx.currentTime);
    
    droneOsc.connect(droneGain);
    droneGain.connect(musicCtx.destination);
    
    droneOsc.start();

    // Schedule LFO pitch modulation to simulate cabin engine ventilation sweeps
    let frequencyDirection = 1;
    lfoTimer = setInterval(() => {
      if (!musicCtx || !droneOsc) return;
      const targetFreq = frequencyDirection > 0 ? 70.0 : 60.0;
      droneOsc.frequency.linearRampToValueAtTime(targetFreq, musicCtx.currentTime + 3.5);
      frequencyDirection *= -1;
    }, 4000);

    // Occasional cosmic radar blip (soft high-pitch chime)
    bubbleTimer = setInterval(() => {
      if (!musicCtx || musicCtx.state === 'suspended') return;
      
      const osc = musicCtx.createOscillator();
      const gain = musicCtx.createGain();
      
      osc.type = 'sine';
      // Pick random harmonic notes for a spacey ambient vibe
      const scale = [523.25, 783.99, 1046.50, 1567.98];
      const freq = scale[Math.floor(Math.random() * scale.length)] || 523.25;
      
      osc.frequency.setValueAtTime(freq, musicCtx.currentTime);
      gain.gain.setValueAtTime(0.005 * (musicVolume / 0.15), musicCtx.currentTime); // Scale with volume
      gain.gain.linearRampToValueAtTime(0.0001, musicCtx.currentTime + 1.5);
      
      osc.connect(gain);
      gain.connect(musicCtx.destination);
      
      osc.start();
      osc.stop(musicCtx.currentTime + 1.6);
    }, 6000);

  } catch (err) {
    console.warn('Ambient music synthesis failed to start:', err);
  }
};

export const resumeAmbientMusic = (): void => {
  try {
    if (musicCtx && musicCtx.state === 'suspended') {
      void musicCtx.resume();
    }
  } catch (err) {
    console.warn('Failed to resume ambient music:', err);
  }
};

export const stopAmbientMusic = (): void => {
  try {
    if (bubbleTimer) {
      clearInterval(bubbleTimer);
      bubbleTimer = null;
    }
    if (lfoTimer) {
      clearInterval(lfoTimer);
      lfoTimer = null;
    }
    if (droneOsc) {
      try {
        droneOsc.stop();
      } catch {
        // ignore
      }
      droneOsc.disconnect();
      droneOsc = null;
    }
    if (droneGain) {
      droneGain.disconnect();
      droneGain = null;
    }
    if (musicCtx) {
      void musicCtx.close();
      musicCtx = null;
    }
  } catch (err) {
    console.warn('Ambient music failed to stop:', err);
  }
};
