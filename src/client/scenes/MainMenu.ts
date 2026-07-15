import { Scene } from 'phaser';
import type { InitResponse } from '../../shared/api';
import { playSynthSound, startAmbientMusic, resumeAmbientMusic, getMusicVolume, setMusicVolume } from '../utils/sound';

export class MainMenu extends Scene {
  background: Phaser.GameObjects.Image | null = null;
  titleText: Phaser.GameObjects.Text | null = null;
  subtitleText: Phaser.GameObjects.Text | null = null;
  
  // Dashboard Elements
  userText: Phaser.GameObjects.Text | null = null;
  starsText: Phaser.GameObjects.Text | null = null;
  clearedText: Phaser.GameObjects.Text | null = null;
  dashboardBg: Phaser.GameObjects.Rectangle | null = null;

  // Buttons
  buttons: Phaser.GameObjects.Container[] = [];
  starEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor() {
    super('MainMenu');
  }

  init(): void {
    this.background = null;
    this.titleText = null;
    this.subtitleText = null;
    this.userText = null;
    this.starsText = null;
    this.clearedText = null;
    this.dashboardBg = null;
    this.buttons = [];
    this.starEmitter = null;
  }

  async create() {
    const { width, height } = this.scale;

    // 1. Camera setup
    this.cameras.main.setBackgroundColor(0x04040f);

    // 2. Cosmic Space Dust Particles (Background animation)
    const particles = this.add.particles(0, 0, 'pred_dot', {
      x: { min: 0, max: width },
      y: { min: 0, max: height },
      speedY: { min: 5, max: 20 },
      speedX: { min: -5, max: 5 },
      scale: { min: 0.2, max: 0.8 },
      alpha: { min: 0.1, max: 0.5 },
      lifespan: 10000,
      frequency: 200,
    });
    particles.setDepth(1);

    // 3. Fetch player data
    let playerData: InitResponse | null = this.registry.get('playerData');
    if (!playerData) {
      try {
        const response = await fetch('/api/init');
        if (response.ok) {
          playerData = (await response.json()) as InitResponse;
          this.registry.set('playerData', playerData);
        }
      } catch (error) {
        console.error('Failed to load menu player stats:', error);
      }
    }

    // 4. Render Layout & Dashboard
    this.refreshLayout(playerData);

    // Start background music drone
    startAmbientMusic();

    // Render Volume Toggle Button at top-left
    const volumes = [0.0, 0.05, 0.15, 0.3];
    const labels = ['🔇 MUTED', '🔈 LOW', '🔉 MED', '🔊 HIGH'];
    
    // Find current volume index
    const currentVol = getMusicVolume();
    let volIndex = volumes.indexOf(currentVol);
    if (volIndex === -1) volIndex = 2; // Default to MED (0.15)
    
    const volText = this.add.text(40, 50, `MUSIC: ${labels[volIndex]}`, {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '10px',
      color: '#ffffff',
      backgroundColor: '#33334b',
      padding: { x: 12, y: 6 }
    })
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      // Toggle to next volume
      volIndex = (volIndex + 1) % volumes.length;
      const nextVol = volumes[volIndex]!;
      setMusicVolume(nextVol);
      volText.setText(`MUSIC: ${labels[volIndex]}`);
      
      // Play a click confirmation sound effect
      playSynthSound('click');
    });

    // Resume background music on any screen interaction (comply with browser policies)
    this.input.on('pointerdown', () => {
      resumeAmbientMusic();
    });

    // 5. Handle resizing
    this.scale.on('resize', () => {
      const pData = this.registry.get('playerData');
      this.refreshLayout(pData);
    });
  }

  private refreshLayout(playerData: InitResponse | null): void {
    const { width, height } = this.scale;
    this.cameras.resize(width, height);

    const scaleFactor = Math.min(width / 1024, height / 768);

    // Logo / Title
    if (!this.titleText) {
      this.titleText = this.add.text(0, 0, 'GRAVITY GOLF', {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '38px',
        color: '#00f2fe',
        stroke: '#000000',
        strokeThickness: 8,
        align: 'center'
      }).setOrigin(0.5).setDepth(10);
      
      this.subtitleText = this.add.text(0, 0, 'ORBITAL SLINGSHOT PUZZLER', {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '18px',
        color: '#00ff66',
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center'
      }).setOrigin(0.5).setDepth(10);
    }
    
    this.titleText.setPosition(width / 2, height * 0.20).setScale(scaleFactor);
    this.subtitleText!.setPosition(width / 2, height * 0.27).setScale(scaleFactor);

    // Render Dashboard
    const stats = playerData?.stats;
    const username = playerData?.username ?? 'Commander Cadet';
    const stars = stats?.totalStars ?? 0;
    const cleared = stats?.levelsCleared ?? 0;

    if (!this.dashboardBg) {
      this.dashboardBg = this.add.rectangle(0, 0, 320, 60, 0xffffff, 0.03)
        .setStrokeStyle(1.5, 0xffffff, 0.08)
        .setOrigin(1, 0)
        .setDepth(10);

      this.userText = this.add.text(0, 0, `🛸 ${username}`, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '15px',
        color: '#ffffff',
        fontStyle: 'bold'
      }).setOrigin(1, 0).setDepth(11);

      this.starsText = this.add.text(0, 0, `⭐ ${stars} Stars`, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '14px',
        color: '#ffd700'
      }).setOrigin(1, 0).setDepth(11);

      this.clearedText = this.add.text(0, 0, `🏆 ${cleared} Cleared`, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '14px',
        color: '#00f2fe'
      }).setOrigin(1, 0).setDepth(11);
    } else {
      this.userText!.setText(`🛸 ${username}`);
      this.starsText!.setText(`⭐ ${stars} Stars`);
      this.clearedText!.setText(`🏆 ${cleared} Cleared`);
    }

    // Position Dashboard
    const margin = 20;
    this.dashboardBg.setPosition(width - margin, margin).setScale(scaleFactor);
    this.userText!.setPosition(width - margin - 15, margin + 8).setScale(scaleFactor);
    this.starsText!.setPosition(width - margin - 170, margin + 30).setScale(scaleFactor);
    this.clearedText!.setPosition(width - margin - 15, margin + 30).setScale(scaleFactor);

    // Recreate / Reposition Menu Buttons
    this.buttons.forEach(btn => btn.destroy());
    this.buttons = [];

    const btnWidth = 360;
    const btnHeight = 55;
    const btnGap = 15;
    const startY = height * 0.35;

    const buttonConfigs = [
      { text: 'SPACE CAMPAIGN', color: 0x00ff66, scene: 'CampaignList', mode: 'campaign' },
      { text: 'DAILY CHALLENGE', color: 0x00f2fe, scene: 'Game', mode: 'daily' },
      { text: 'COMMUNITY LEVELS', color: 0xc700ff, scene: 'LevelList', mode: 'community' },
      { text: 'CUSTOM LEVEL EDITOR', color: 0xff9500, scene: 'Editor', mode: 'editor' },
      { text: 'UPGRADE LAB & SHOP', color: 0xffeb3b, scene: 'Shop', mode: 'shop' }
    ];

    buttonConfigs.forEach((cfg, idx) => {
      const yPos = startY + idx * (btnHeight + btnGap);
      const container = this.add.container(width / 2, yPos).setDepth(12);

      // Glass button backing
      const backing = this.add.rectangle(0, 0, btnWidth, btnHeight, 0xffffff, 0.02)
        .setStrokeStyle(1.5, cfg.color, 0.4)
        .setOrigin(0.5);

      // Glowing left highlight
      const glowBar = this.add.rectangle(-btnWidth / 2 + 3, 0, 6, btnHeight - 4, cfg.color, 0.8).setOrigin(0.5);

      const label = this.add.text(10, 0, cfg.text, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '12px',
        color: '#ffffff'
      }).setOrigin(0.5);

      container.add([backing, glowBar, label]);
      container.setScale(scaleFactor);

      // Setup interaction
      backing.setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          this.tweens.add({
            targets: container,
            scaleX: scaleFactor * 1.05,
            scaleY: scaleFactor * 1.05,
            duration: 150,
            ease: 'Back.easeOut'
          });
          backing.setFillStyle(0xffffff, 0.08);
          backing.setStrokeStyle(2, cfg.color, 0.85);
          label.setStyle({ color: '#ffffff' });
        })
        .on('pointerout', () => {
          this.tweens.add({
            targets: container,
            scaleX: scaleFactor,
            scaleY: scaleFactor,
            duration: 150,
            ease: 'Power2'
          });
          backing.setFillStyle(0xffffff, 0.02);
          backing.setStrokeStyle(1.5, cfg.color, 0.4);
        })
        .on('pointerdown', () => {
          playSynthSound('click');
          
          if (cfg.scene === 'Game') {
            this.scene.start('Game', { mode: 'daily', levelData: playerData?.dailyLevel });
          } else {
            this.scene.start(cfg.scene);
          }
        });

      this.buttons.push(container);
    });
  }
}
