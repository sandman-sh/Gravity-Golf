import { Scene } from 'phaser';

export class Preloader extends Scene {
  constructor() {
    super('Preloader');
  }

  init() {
    // Renders the background loaded in the Boot scene
    const bg = this.add.image(this.scale.width / 2, this.scale.height / 2, 'background');
    if (bg.width && bg.height) {
      const scale = Math.max(this.scale.width / bg.width, this.scale.height / bg.height);
      bg.setScale(scale);
    }

    // A simple progress bar container
    this.add.rectangle(this.scale.width / 2, this.scale.height / 2, 468, 32).setStrokeStyle(1, 0xffffff);

    // Progress bar fill
    const bar = this.add.rectangle(this.scale.width / 2 - 230, this.scale.height / 2, 4, 28, 0x00f2fe);

    // Update progress bar
    this.load.on('progress', (progress: number) => {
      bar.width = 4 + 460 * progress;
    });
  }

  preload() {
    // Set base assets path
    this.load.setPath('../assets');

    // Load available files (e.g. logo, fallback background)
    this.load.image('logo', 'logo.png');
  }

  create() {
    // Generate Procedural Textures for polished, self-contained Vector Graphics

    // 1. Star Collectible (Golden 5-pointed star)
    const starG = this.make.graphics({ x: 0, y: 0 });
    starG.fillStyle(0xffd700, 1);
    starG.lineStyle(1.5, 0xffaa00, 1);
    starG.beginPath();
    const cx = 16, cy = 16, spikes = 5, outerRadius = 13, innerRadius = 5.5;
    let rot = (Math.PI / 2) * 3;
    let x = cx, y = cy;
    const step = Math.PI / spikes;
    starG.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      starG.lineTo(x, y);
      rot += step;
      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      starG.lineTo(x, y);
      rot += step;
    }
    starG.lineTo(cx, cy - outerRadius);
    starG.closePath();
    starG.fillPath();
    starG.strokePath();
    starG.generateTexture('star', 32, 32);

    // 2. Swirling Wormhole Exit (Multi-layered portal vortex)
    const whG = this.make.graphics({ x: 0, y: 0 });
    for (let r = 32; r > 0; r -= 3) {
      const alpha = (32 - r) / 32 * 0.45;
      whG.fillStyle(0x00f2fe, alpha);
      whG.fillCircle(32, 32, r);
    }
    whG.fillStyle(0x020212, 1);
    whG.fillCircle(32, 32, 12);
    whG.lineStyle(2, 0xc700ff, 0.9);
    whG.strokeCircle(32, 32, 22);
    whG.generateTexture('wormhole', 64, 64);

    // 3. Hazard Spikes (Red neon hazard triangle)
    const spikeG = this.make.graphics({ x: 0, y: 0 });
    spikeG.fillStyle(0xff2d55, 1); // Neon red
    spikeG.lineStyle(2, 0xff9500, 1); // Neon orange edge
    spikeG.beginPath();
    spikeG.moveTo(16, 4);
    spikeG.lineTo(28, 28);
    spikeG.lineTo(4, 28);
    spikeG.closePath();
    spikeG.fillPath();
    spikeG.strokePath();
    spikeG.generateTexture('spike', 32, 32);

    // 4. Shield Aura (Absorbs planet crashes)
    const shG = this.make.graphics({ x: 0, y: 0 });
    shG.lineStyle(2, 0x00f2fe, 0.85);
    shG.strokeCircle(24, 24, 22);
    shG.generateTexture('shield_aura', 48, 48);

    // 5. Custom Ball Skins (Default, Neon Red, Hyperspace Purple, Blackhole Void)
    const drawBall = (key: string, baseColor: number, glowColor: number) => {
      const bG = this.make.graphics({ x: 0, y: 0 });
      bG.fillStyle(glowColor, 0.4);
      bG.fillCircle(16, 16, 16);
      bG.fillStyle(baseColor, 1);
      bG.fillCircle(16, 16, 11);
      bG.fillStyle(0xffffff, 0.6);
      bG.fillCircle(12, 12, 3); // Glare glare shine
      bG.generateTexture(key, 32, 32);
    };
    drawBall('ball_default', 0xffffff, 0x00f2fe);
    drawBall('ball_neon-red', 0xff2d55, 0xff9500);
    drawBall('ball_hyperspace', 0xc700ff, 0x00f2fe);
    drawBall('ball_blackhole', 0x121225, 0x00f2fe);

    // Add a simple solid white dot for prediction path rendering
    const dotG = this.make.graphics({ x: 0, y: 0 });
    dotG.fillStyle(0xffffff, 1);
    dotG.fillCircle(4, 4, 3);
    dotG.generateTexture('pred_dot', 8, 8);

    // Proceed directly to the main menu
    this.scene.start('MainMenu');
  }
}
