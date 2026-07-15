import { Scene } from 'phaser';
import type {
  LevelData,
  InitResponse,
  SubmitDailyResponse,
  GetLeaderboardResponse,
} from '../../shared/api';
import { playSynthSound } from '../utils/sound';
import { CAMPAIGN_LEVELS } from '../../shared/campaign';

const G = 0.15; // Gravity constant
const SPEED_MULT = 0.06; // Scale down drag vector to initial speed
const MAX_PULL = 180; // Max pixels of pull-to-aim distance

// Inline distance helper (replaces Phaser.Math.Distance.Between)
function distBetween(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export class Game extends Scene {
  // Gameplay state
  // Gameplay state
  mode: 'daily' | 'community' | 'test' | 'campaign' = 'daily';
  campaignIndex: number = 0;
  levelData: LevelData | null = null;
  username: string = 'cadet';
  predictionLevel: number = 1;
  activeSkin: string = 'default';
  
  // Game Objects
  ball: Phaser.GameObjects.Sprite | null = null;
  shieldAura: Phaser.GameObjects.Sprite | null = null;
  planets: { data: any; sprite: Phaser.GameObjects.Graphics; orbitG: Phaser.GameObjects.Graphics }[] = [];
  hazards: Phaser.GameObjects.Sprite[] = [];
  stars: { data: any; sprite: Phaser.GameObjects.Sprite; collected: boolean }[] = [];
  wormhole: Phaser.GameObjects.Sprite | null = null;
  
  // Aiming variables
  isLaunched = false;
  isFlying = false;
  isDead = false;
  isVictorious = false;
  
  vx = 0;
  vy = 0;
  shots = 0;
  starsCollected = 0;
  shieldCount = 0;
  
  dragStart: Phaser.Math.Vector2 | null = null;
  predDots: Phaser.GameObjects.Sprite[] = [];
  
  // HUD Elements
  hudText: Phaser.GameObjects.Text | null = null;
  
  // Victory Modal Elements
  victoryContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Game');
  }

  init(data: { mode: 'daily' | 'community' | 'test' | 'campaign'; campaignIndex?: number; levelData: LevelData }): void {
    this.mode = data.mode || 'daily';
    this.campaignIndex = data.campaignIndex || 0;
    this.levelData = data.levelData || null;

    // Reset properties
    this.planets = [];
    this.hazards = [];
    this.stars = [];
    this.ball = null;
    this.shieldAura = null;
    this.wormhole = null;
    this.isLaunched = false;
    this.isFlying = false;
    this.isDead = false;
    this.isVictorious = false;
    this.vx = 0;
    this.vy = 0;
    this.shots = 0;
    this.starsCollected = 0;
    this.shieldCount = 0;
    this.dragStart = null;
    this.predDots = [];
    this.hudText = null;
    this.victoryContainer = null;

    // Fetch user upgrades from registry
    const playerData: InitResponse | null = this.registry.get('playerData');
    if (playerData) {
      this.username = playerData.username;
      this.predictionLevel = playerData.stats.upgrades.predictionLevel;
      this.activeSkin = playerData.stats.upgrades.activeSkin;
      this.shieldCount = playerData.stats.upgrades.shieldLevel;
    }
  }

  create() {
    const { width, height } = this.scale;

    // 1. Background setup
    const bg = this.add.image(width / 2, height / 2, 'background').setAlpha(0.2);
    if (bg.width && bg.height) {
      const scale = Math.max(width / bg.width, height / bg.height);
      bg.setScale(scale);
    }

    // Default Level if none provided (Fallback)
    if (!this.levelData) {
      this.levelData = {
        title: "Slingshot Alley",
        creator: "System",
        start: { x: 150, y: height / 2 },
        target: { x: 850, y: height / 2 },
        planets: [{ x: 500, y: height / 2, mass: 10000, radius: 70, color: 0x9c27b0 }],
        hazards: [],
        stars: [{ x: 500, y: height / 2 - 120 }],
        par: 2
      };
    }

    // 2. Render Wormhole Portal
    this.wormhole = this.add.sprite(this.levelData.target.x, this.levelData.target.y, 'wormhole')
      .setDepth(5);
    
    // Portal swirling particle emitter
    this.add.particles(this.levelData.target.x, this.levelData.target.y, 'pred_dot', {
      speed: { min: 10, max: 40 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 0.7, end: 0 },
      lifespan: 1200,
      frequency: 60,
      blendMode: 'ADD',
      tint: 0x00f2fe
    }).setDepth(4);
    
    // Portal rotation effect
    this.tweens.add({
      targets: this.wormhole,
      angle: 360,
      duration: 5000,
      loop: -1
    });

    // 3. Render Planets with ambient gravity fields
    this.levelData.planets.forEach(p => {
      const color = p.color || 0x6a1b9a;
      
      // Draw dynamic planet graphics
      const pSprite = this.add.graphics();
      pSprite.fillStyle(color, 1);
      pSprite.fillCircle(p.x, p.y, p.radius);
      
      // Draw holographic 3D wireframe grid inside the planet
      pSprite.lineStyle(1, 0xffffff, 0.12);
      // Latitude circles
      for (let r = 0.25; r < 1; r += 0.25) {
        pSprite.strokeCircle(p.x, p.y, p.radius * r);
      }
      // Longitude lines
      pSprite.lineBetween(p.x - p.radius, p.y, p.x + p.radius, p.y);
      pSprite.lineBetween(p.x, p.y - p.radius, p.x, p.y + p.radius);
      
      // Shading crescent
      pSprite.fillStyle(0x000000, 0.2);
      pSprite.slice(p.x, p.y, p.radius, Math.PI / 4, Math.PI * 1.25, false);
      pSprite.fillPath();

      // Atmospheric glow border
      pSprite.lineStyle(2.5, 0x00f2fe, 0.35);
      pSprite.strokeCircle(p.x, p.y, p.radius);

      // Gravitational force ring (Dotted vector design)
      const orbitG = this.add.graphics();
      orbitG.lineStyle(1.5, color, 0.3);
      const segments = 36;
      const fieldRadius = p.radius * 2.2;
      for (let i = 0; i < segments; i += 2) {
        const a1 = (i / segments) * Math.PI * 2;
        const a2 = ((i + 1) / segments) * Math.PI * 2;
        orbitG.lineBetween(
          p.x + Math.cos(a1) * fieldRadius,
          p.y + Math.sin(a1) * fieldRadius,
          p.x + Math.cos(a2) * fieldRadius,
          p.y + Math.sin(a2) * fieldRadius
        );
      }
      
      this.planets.push({ data: p, sprite: pSprite, orbitG });
    });

    // 4. Render Spikes/Hazards
    this.levelData.hazards.forEach(h => {
      const hazard = this.add.sprite(h.x, h.y, 'spike').setDepth(4);
      // Give spikes a subtle hover float animation
      this.tweens.add({
        targets: hazard,
        y: h.y + 6,
        duration: 1500 + Math.random() * 500,
        yoyo: true,
        loop: -1,
        ease: 'Sine.easeInOut'
      });
      this.hazards.push(hazard);
    });

    // 5. Render Collectible Stars
    this.levelData.stars.forEach(s => {
      const starSprite = this.add.sprite(s.x, s.y, 'star').setScale(0.9).setDepth(4);
      // Star float pulse
      this.tweens.add({
        targets: starSprite,
        scaleX: 1.1,
        scaleY: 1.1,
        angle: 15,
        duration: 1000 + Math.random() * 500,
        yoyo: true,
        loop: -1,
        ease: 'Sine.easeInOut'
      });
      this.stars.push({ data: s, sprite: starSprite, collected: false });
    });

    // 6. Spawn Spacecraft Ball
    this.ball = this.add.sprite(this.levelData.start.x, this.levelData.start.y, `ball_${this.activeSkin}`)
      .setDepth(10);
    
    // Shield aura if unlocked
    if (this.shieldCount > 0) {
      this.shieldAura = this.add.sprite(this.ball.x, this.ball.y, 'shield_aura')
        .setDepth(11);
    }

    // 7. Setup HUD layout
    this.hudText = this.add.text(20, 20, '', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '22px',
      color: '#00ff66',
      stroke: '#000000',
      strokeThickness: 4,
      shadow: { offsetX: 0, offsetY: 0, color: '#00ff66', blur: 6, fill: true }
    }).setDepth(20);
    this.updateHUD();

    // HUD Exit and Reset buttons
    this.createHUDButtons();

    // 8. Trajectory Aiming Emitters
    // Create pooling array of prediction dot sprites
    const maxPredSteps = this.getPredictionStepsCount();
    for (let i = 0; i < maxPredSteps; i++) {
      const dot = this.add.sprite(0, 0, 'pred_dot').setAlpha(0).setDepth(8);
      this.predDots.push(dot);
    }

    // Drag-to-Aim Mouse listener
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isLaunched || this.isDead || this.isVictorious) return;
      this.dragStart = pointer.position.clone();
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragStart || this.isLaunched) return;
      
      const dx = this.dragStart.x - pointer.x;
      const dy = this.dragStart.y - pointer.y;
      
      // Calculate drag distance
      let pull = Math.sqrt(dx*dx + dy*dy);
      if (pull > MAX_PULL) pull = MAX_PULL;

      // Project trajectory
      this.drawTrajectory(dx, dy, pull);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragStart || this.isLaunched) return;

      const dx = this.dragStart.x - pointer.x;
      const dy = this.dragStart.y - pointer.y;
      const pull = Math.sqrt(dx*dx + dy*dy);

      // Reset aiming graphics
      this.predDots.forEach(d => d.setAlpha(0));
      this.dragStart = null;

      // Ignore tiny drag movements
      if (pull < 15) return;

      // Launch!
      this.launchBall(dx, dy, pull);
    });

    // Handle screen scaling
    this.scale.on('resize', () => {
      this.updateLayout();
    });
    this.updateLayout();
  }

  private createHUDButtons() {
    // 1. Restart Button
    const restBtn = this.add.text(824, 20, '🔄 RETRY', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '11px',
      color: '#00f2fe',
      backgroundColor: '#161633',
      padding: { x: 10, y: 6 }
    })
    .setInteractive({ useHandCursor: true })
    .setDepth(20)
    .on('pointerdown', () => {
      playSynthSound('click');
      this.restartLevel();
    });

    // 2. Menu Button
    const exitBtn = this.add.text(924, 20, '🚪 QUIT', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '11px',
      color: '#ff3333',
      backgroundColor: '#2d1115',
      padding: { x: 10, y: 6 }
    })
    .setInteractive({ useHandCursor: true })
    .setDepth(20)
    .on('pointerdown', () => {
      playSynthSound('click');
      if (this.mode === 'test') {
        this.scene.start('Editor');
      } else {
        this.scene.start('MainMenu');
      }
    });

    this.scale.on('resize', () => {
      restBtn.setPosition(824, 20);
      exitBtn.setPosition(924, 20);
    });
  }

  private launchBall(dx: number, dy: number, pull: number) {
    let cappedPull = Math.min(pull, MAX_PULL);
    
    // Normalize vector
    const angle = Math.atan2(dy, dx);
    this.vx = Math.cos(angle) * cappedPull * SPEED_MULT;
    this.vy = Math.sin(angle) * cappedPull * SPEED_MULT;
    
    this.shots++;
    this.isLaunched = true;
    this.isFlying = true;
    this.updateHUD();

    playSynthSound('launch');
  }

  private getPredictionStepsCount(): number {
    if (this.predictionLevel === 2) return 150;
    if (this.predictionLevel === 3) return 250;
    return 80;
  }

  private drawTrajectory(dx: number, dy: number, pull: number) {
    if (!this.ball || !this.levelData) return;

    let tempX = this.ball.x;
    let tempY = this.ball.y;

    const angle = Math.atan2(dy, dx);
    const cappedPull = Math.min(pull, MAX_PULL);
    let tVx = Math.cos(angle) * cappedPull * SPEED_MULT;
    let tVy = Math.sin(angle) * cappedPull * SPEED_MULT;

    const maxSteps = this.getPredictionStepsCount();
    const dt = 1;

    for (let i = 0; i < maxSteps; i++) {
      // Calculate planet radial gravity forces
      let gravityForceX = 0;
      let gravityForceY = 0;
      let planetCrash = false;

      for (let p of this.levelData.planets) {
        const pdx = p.x - tempX;
        const pdy = p.y - tempY;
        const dist2 = pdx*pdx + pdy*pdy;
        const dist = Math.sqrt(dist2);

        if (dist <= p.radius) {
          planetCrash = true;
          break;
        }

        const force = (G * p.mass) / dist2;
        gravityForceX += force * (pdx / dist);
        gravityForceY += force * (pdy / dist);
      }

      if (planetCrash) {
        // Hide remaining dots
        for (let j = i; j < maxSteps; j++) {
          this.predDots[j]?.setAlpha(0);
        }
        break;
      }

      tVx += gravityForceX * dt;
      tVy += gravityForceY * dt;
      tempX += tVx * dt;
      tempY += tVy * dt;

      // Position projection dot
      const dot = this.predDots[i];
      if (dot) {
        dot.setPosition(tempX, tempY);
        // Fade out path near the end
        const alpha = Math.max(0, 0.7 - (i / maxSteps) * 0.7);
        dot.setAlpha(alpha);
      }
    }
  }

  private updateHUD() {
    const par = this.levelData?.par ?? 2;
    this.hudText?.setText(`SHOTS: ${this.shots}  (PAR: ${par})  ⭐: ${this.starsCollected}`);
  }

  private restartLevel() {
    if (!this.ball || !this.levelData) return;
    
    this.vx = 0;
    this.vy = 0;
    this.ball.setPosition(this.levelData.start.x, this.levelData.start.y);
    this.ball.setAlpha(1);
    this.isLaunched = false;
    this.isFlying = false;
    this.isDead = false;

    // Reset shield if they had one unlocked
    const playerData = this.registry.get('playerData');
    this.shieldCount = playerData?.stats.upgrades.shieldLevel ?? 0;
    if (this.shieldCount > 0 && this.shieldAura) {
      this.shieldAura.setPosition(this.ball.x, this.ball.y).setAlpha(1);
    }

    // Reset stars collected
    this.starsCollected = 0;
    this.stars.forEach(s => {
      s.collected = false;
      s.sprite.setAlpha(1);
    });

    this.updateHUD();
  }

  private crashExplode() {
    if (!this.ball) return;
    this.isDead = true;
    this.isFlying = false;
    this.ball.setAlpha(0);
    if (this.shieldAura) this.shieldAura.setAlpha(0);

    playSynthSound('explosion');

    // Spawn red/orange sparks
    const sparks = this.add.particles(this.ball.x, this.ball.y, 'pred_dot', {
      speed: { min: 50, max: 150 },
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xff3333, 0xff9900, 0xffff00],
      lifespan: 600,
      maxParticles: 20
    });

    // Restart level after a delay
    this.time.delayedCall(1000, () => {
      sparks.destroy();
      this.restartLevel();
    });
  }

  override update() {
    // Rotate gravity field rings
    for (let p of this.planets) {
      if (p.orbitG) {
        p.orbitG.angle += 0.25;
      }
    }

    if (this.isDead || this.isVictorious || !this.ball || !this.levelData) return;

    if (this.isFlying) {
      const dt = 1; // standard frame step

      // Apply Gravity force from planets
      let forceX = 0;
      let forceY = 0;

      for (let p of this.planets) {
        const dx = p.data.x - this.ball.x;
        const dy = p.data.y - this.ball.y;
        const dist2 = dx*dx + dy*dy;
        const dist = Math.sqrt(dist2);

        // Planet Collision Check
        if (dist <= p.data.radius + 12) {
          if (this.shieldCount > 0) {
            // Shield Bounces off!
            this.shieldCount = 0;
            playSynthSound('shield_pop');
            if (this.shieldAura) {
              this.tweens.add({
                targets: this.shieldAura,
                scaleX: 2,
                scaleY: 2,
                alpha: 0,
                duration: 200,
                onComplete: () => this.shieldAura?.setAlpha(0)
              });
            }
            
            // Deflect path with decay
            const bounceAngle = Math.atan2(this.ball.y - p.data.y, this.ball.x - p.data.x);
            const currentSpeed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
            this.vx = Math.cos(bounceAngle) * Math.max(currentSpeed * 0.5, 2);
            this.vy = Math.sin(bounceAngle) * Math.max(currentSpeed * 0.5, 2);
            
            // Push out of planet slightly to avoid double collision
            this.ball.x = p.data.x + Math.cos(bounceAngle) * (p.data.radius + 14);
            this.ball.y = p.data.y + Math.sin(bounceAngle) * (p.data.radius + 14);
            continue;
          } else {
            this.crashExplode();
            return;
          }
        }

        // Standard gravity formula
        const force = (G * p.data.mass) / dist2;
        forceX += force * (dx / dist);
        forceY += force * (dy / dist);
      }

      this.vx += forceX * dt;
      this.vy += forceY * dt;
      this.ball.x += this.vx * dt;
      this.ball.y += this.vy * dt;

      // Update Shield position
      if (this.shieldAura && this.shieldCount > 0) {
        this.shieldAura.setPosition(this.ball.x, this.ball.y);
      }

      // Check Out of Bounds Reset
      const margin = 150;
      if (this.ball.x < -margin || this.ball.x > this.scale.width + margin ||
          this.ball.y < -margin || this.ball.y > this.scale.height + margin) {
        this.restartLevel();
        return;
      }

      // Check Spikes Collision
      for (let hazard of this.hazards) {
        const dist = distBetween(this.ball.x, this.ball.y, hazard.x, hazard.y);
        if (dist < 22) { // 12 (ball) + 10 (spike)
          this.crashExplode();
          return;
        }
      }

      // Check Stars Collision
      for (let star of this.stars) {
        if (!star.collected) {
          const dist = distBetween(this.ball.x, this.ball.y, star.sprite.x, star.sprite.y);
          if (dist < 26) {
            star.collected = true;
            this.starsCollected++;
            this.updateHUD();
            playSynthSound('star');
            
            // Floating count indicator
            this.tweens.add({
              targets: star.sprite,
              y: star.sprite.y - 40,
              alpha: 0,
              scaleX: 1.5,
              scaleY: 1.5,
              duration: 350,
              onComplete: () => star.sprite.setAlpha(0)
            });
          }
        }
      }

      // Check Goal Wormhole Collision
      if (this.wormhole) {
        const dist = distBetween(this.ball.x, this.ball.y, this.wormhole.x, this.wormhole.y);
        if (dist < 24) {
          this.isVictorious = true;
          this.isFlying = false;
          this.vx = 0;
          this.vy = 0;

          // Wormhole vacuum animation
          this.tweens.add({
            targets: this.ball,
            scaleX: 0.1,
            scaleY: 0.1,
            x: this.wormhole.x,
            y: this.wormhole.y,
            alpha: 0,
            duration: 300,
            onComplete: () => {
              playSynthSound('victory');
              this.showVictoryScreen();
            }
          });
        }
      }
    }
  }

  private async showVictoryScreen() {
    const { width, height } = this.scale;
    const scaleFactor = Math.min(width / 1024, height / 768);

    // Disable HUD exit buttons
    this.victoryContainer = this.add.container(width / 2, height / 2).setDepth(50);

    // Dark screen backing
    const screenBg = this.add.rectangle(0, 0, width, height, 0x000000, 0.7);
    this.victoryContainer.add(screenBg);

    // Glass panel
    const panel = this.add.rectangle(0, 0, 480, 520, 0x111126, 0.95)
      .setStrokeStyle(2, 0x00f2fe, 0.5)
      .setOrigin(0.5);
    this.victoryContainer.add(panel);

    // Victory Title
    const title = this.add.text(0, -210, 'ORBIT STABILIZED', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '20px',
      color: '#00f2fe',
      align: 'center'
    }).setOrigin(0.5);
    this.victoryContainer.add(title);

    // Level Title
    const lvlName = this.add.text(0, -165, this.levelData?.title || 'MISSION COMPLETED', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '18px',
      color: '#8b8ba8'
    }).setOrigin(0.5);
    this.victoryContainer.add(lvlName);

    // Statistics Rows
    const createRowText = (y: number, label: string, value: string, valColor: string) => {
      const lbl = this.add.text(-180, y, label, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '16px',
        color: '#8b8ba8'
      }).setOrigin(0, 0.5);
      const val = this.add.text(180, y, value, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '12px',
        color: valColor
      }).setOrigin(1, 0.5);
      this.victoryContainer?.add([lbl, val]);
    };

    createRowText(-100, '🔋 SHOTS TAKEN', String(this.shots), '#ffffff');
    const par = this.levelData?.par ?? 2;
    const diff = this.shots - par;
    let parText = `PAR ${par}`;
    let parColor = '#ffd700';
    if (diff < 0) {
      parText = `${Math.abs(diff)} UNDER PAR!`;
      parColor = '#00ff00';
    } else if (diff === 0) {
      parText = 'EQUAL PAR!';
    } else {
      parText = `${diff} OVER PAR`;
      parColor = '#ff3333';
    }
    createRowText(-60, '🎯 TARGET PAR', parText, parColor);
    createRowText(-20, '⭐ STARS RETRIEVED', `${this.starsCollected} / ${this.levelData?.stars.length}`, '#ffd700');

    // Action button creation helper
    const createBtn = (y: number, text: string, color: number, onClick: () => void) => {
      const btn = this.add.rectangle(0, y, 380, 44, 0xffffff, 0.03)
        .setStrokeStyle(1.5, color, 0.5)
        .setOrigin(0.5);
      const lbl = this.add.text(0, y, text, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '10px',
        color: '#ffffff'
      }).setOrigin(0.5);

      btn.setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          btn.setStrokeStyle(2.5, color, 0.9);
          btn.setFillStyle(0xffffff, 0.08);
        })
        .on('pointerout', () => {
          btn.setStrokeStyle(1.5, color, 0.4);
          btn.setFillStyle(0xffffff, 0.03);
        })
        .on('pointerdown', () => {
          playSynthSound('click');
          onClick();
        });

      this.victoryContainer?.add([btn, lbl]);
    };

    if (this.mode === 'campaign') {
      // 1. Submit campaign challenge scores
      const statusText = this.add.text(0, 30, '📡 Transmitting sector status...', {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '13px',
        color: '#00f2fe'
      }).setOrigin(0.5);
      this.victoryContainer.add(statusText);

      try {
        const response = await fetch('/api/campaign/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ levelIndex: this.campaignIndex })
        });

        if (response.ok) {
          const res = await response.json();
          if (res.starsAwarded > 0) {
            statusText.setText(`✅ SECTOR STABILIZED: +${res.starsAwarded} STARS LOGGED!`);
            statusText.setStyle({ color: '#00ff00' });
          } else {
            statusText.setText('🛰️ Sector verified. (Previously Cleared)');
            statusText.setStyle({ color: '#8b8ba8' });
          }

          // Sync local registry stats
          const pData = this.registry.get('playerData') as InitResponse | null;
          if (pData) {
            pData.stats.levelsCleared = res.levelsCleared;
            pData.stats.totalStars = res.totalStars;
            this.registry.set('playerData', pData);
          }
        }
      } catch (err) {
        console.error('Failed to submit campaign progress:', err);
        statusText.setText('❌ Communication line jammed.');
        statusText.setStyle({ color: '#ff3333' });
      }

      // Add Campaign Victory Buttons
      const hasNext = this.campaignIndex < 19;
      if (hasNext) {
        createBtn(100, 'LAUNCH NEXT SECTOR MISSION', 0x00ff66, () => {
          this.scene.start('Game', {
            mode: 'campaign',
            campaignIndex: this.campaignIndex + 1,
            levelData: CAMPAIGN_LEVELS[this.campaignIndex + 1]
          });
          this.victoryContainer?.destroy();
          this.isVictorious = false;
        });

        createBtn(160, 'REPLAY THIS SECTOR', 0xffffff, () => {
          this.restartLevel();
          this.victoryContainer?.destroy();
          this.isVictorious = false;
        });

        createBtn(220, 'EXIT TO CAMPAIGN SECTORS', 0xc700ff, () => {
          this.scene.start('CampaignList');
        });
      } else {
        // Ultimate Victory! Completed Level 20
        const victoryHeader = this.add.text(0, 95, '🏆 APEX COMMAND UNLOCKED! 🏆', {
          fontFamily: "'Press Start 2P', monospace",
          fontSize: '11px',
          color: '#ffd700'
        }).setOrigin(0.5);
        this.victoryContainer.add(victoryHeader);

        createBtn(150, 'REPLAY SECTOR 20', 0xffffff, () => {
          this.restartLevel();
          this.victoryContainer?.destroy();
          this.isVictorious = false;
        });

        createBtn(210, 'EXIT TO CAMPAIGN SECTORS', 0xc700ff, () => {
          this.scene.start('CampaignList');
        });
      }

    } else if (this.mode === 'daily') {
      // 1. Submit daily challenge scores
      const statusText = this.add.text(0, 30, '🛰️ Uploading to Reddit Command...', {
        fontFamily: 'Courier New, monospace',
        fontSize: '13px',
        color: '#00f2fe'
      }).setOrigin(0.5);
      this.victoryContainer.add(statusText);

      try {
        const response = await fetch('/api/daily/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score: this.shots, starsCollected: this.starsCollected })
        });

        if (response.ok) {
          const res = (await response.json()) as SubmitDailyResponse;
          statusText.setText(res.personalBest ? '🔥 NEW PERSONAL BEST DETECTED!' : '🛰️ Mission logged in coordinates.');
          statusText.setStyle({ color: res.personalBest ? '#00ff00' : '#8b8ba8' });

          // Refresh registry stars data
          const pData = this.registry.get('playerData');
          if (pData) {
            // Update cached stars
            pData.stats.totalStars = (pData.stats.totalStars || 0) + this.starsCollected;
            pData.hasCompletedDailyToday = true;
            this.registry.set('playerData', pData);
          }
        }
      } catch (err) {
        console.error('Leaderboard submit failed:', err);
        statusText.setText('❌ Communication line jammed.');
        statusText.setStyle({ color: '#ff3333' });
      }

      // 2. Fetch daily leaderboard
      const leadTitle = this.add.text(-180, 75, 'TOP DAILY ASTRONAUTS', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        color: '#c700ff',
        fontStyle: 'bold'
      }).setOrigin(0, 0.5);
      this.victoryContainer.add(leadTitle);

      try {
        const lResponse = await fetch('/api/daily/leaderboard');
        if (lResponse.ok) {
          const lData = (await lResponse.json()) as GetLeaderboardResponse;
          
          // Draw mini-table lines
          lData.leaderboard.slice(0, 5).forEach((entry, idx) => {
            const tableY = 100 + idx * 22;
            const rankText = this.add.text(-180, tableY, `#${idx+1} ${entry.username}`, {
              fontFamily: 'Courier, monospace',
              fontSize: '13px',
              color: entry.username === this.username ? '#00ff00' : '#ffffff'
            }).setOrigin(0, 0.5);
            const scoreText = this.add.text(180, tableY, `${entry.score} shots (⭐${entry.starsCollected})`, {
              fontFamily: 'Courier, monospace',
              fontSize: '13px',
              color: '#8b8ba8'
            }).setOrigin(1, 0.5);

            this.victoryContainer?.add([rankText, scoreText]);
          });
        }
      } catch (err) {
        console.error('Failed to load leaderboard table:', err);
      }

      // Exit button
      createBtn(225, 'RETURN TO SECTOR SECTOR', 0xc700ff, () => {
        this.scene.start('MainMenu');
      });

    } else if (this.mode === 'test') {
      // Editor test mode - show options to publish or go back to editor
      createBtn(80, 'PUBLISH THIS SECTOR MAP', 0x00f2fe, async () => {
        // Publish level
        const statusText = this.add.text(0, 130, '📡 Deploying sector configurations...', {
          fontFamily: 'Courier New, monospace',
          fontSize: '13px',
          color: '#00f2fe'
        }).setOrigin(0.5);
        this.victoryContainer?.add(statusText);

        try {
          const response = await fetch('/api/levels/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ level: this.levelData })
          });
          if (response.ok) {
            statusText.setText('✅ Sector map published successfully!');
            statusText.setStyle({ color: '#00ff00' });
            
            this.time.delayedCall(1500, () => {
              this.scene.start('Editor');
            });
          } else {
            throw new Error('Failed');
          }
        } catch {
          statusText.setText('❌ Core transmitter offline.');
          statusText.setStyle({ color: '#cc3333' });
        }
      });

      createBtn(140, 'BACK TO BLUEPRINT DESIGN', 0xff9500, () => {
        this.scene.start('Editor');
      });

      createBtn(200, 'TRY TESTING AGAIN', 0xffffff, () => {
        this.restartLevel();
        this.victoryContainer?.destroy();
        this.isVictorious = false;
      });
    } else {
      // Community mode - simple statistics screen
      createBtn(100, 'REPLAY THIS MISSION', 0xffffff, () => {
        this.restartLevel();
        this.victoryContainer?.destroy();
        this.isVictorious = false;
      });

      createBtn(160, 'RETURN TO LEVEL SECTOR', 0xc700ff, () => {
        this.scene.start('LevelList');
      });
    }

    this.victoryContainer.setScale(scaleFactor);
  }

  private updateLayout(): void {
    this.cameras.resize(1024, 768);

    if (this.hudText) {
      this.hudText.setScale(1);
    }

    if (this.victoryContainer) {
      this.victoryContainer.setPosition(512, 384);
      this.victoryContainer.setScale(1);
    }
  }
}
