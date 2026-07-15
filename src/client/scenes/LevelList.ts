import { Scene } from 'phaser';
import type { LevelData, ListLevelsResponse } from '../../shared/api';
import { playSynthSound } from '../utils/sound';

export class LevelList extends Scene {
  levels: LevelData[] = [];
  currentPage = 0;
  itemsPerPage = 4;

  // Visual groups
  cardContainers: Phaser.GameObjects.Container[] = [];
  navButtons: Phaser.GameObjects.Text[] = [];
  statusText: Phaser.GameObjects.Text | null = null;
  titleText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('LevelList');
  }

  init(): void {
    this.levels = [];
    this.currentPage = 0;
    this.cardContainers = [];
    this.navButtons = [];
    this.statusText = null;
    this.titleText = null;
  }

  async create() {
    const { width, height } = this.scale;

    // Background setup
    this.cameras.main.setBackgroundColor(0x04040f);
    const bg = this.add.image(width / 2, height / 2, 'background').setAlpha(0.15);
    if (bg.width && bg.height) {
      const scale = Math.max(width / bg.width, height / bg.height);
      bg.setScale(scale);
    }

    // Title
    this.titleText = this.add.text(width / 2, 60, 'COMMUNITY SENSORS', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '22px',
      color: '#c700ff',
      stroke: '#000000',
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(10);

    // Subtitle
    this.add.text(width / 2, 105, 'EXPLORE USER GENERATED GRAVITY MAPS', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '14px',
      color: '#8b8ba8'
    }).setOrigin(0.5).setDepth(10);

    // Back to Menu Button
    const backBtn = this.add.text(40, 50, '⬅️ HANGAR', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '10px',
      color: '#ffffff',
      backgroundColor: '#33334b',
      padding: { x: 12, y: 6 }
    })
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      playSynthSound('click');
      this.scene.start('MainMenu');
    });

    // Loading status indicator
    this.statusText = this.add.text(width / 2, height / 2, '📡 Scan in progress... connecting transmitter...', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '16px',
      color: '#00f2fe'
    }).setOrigin(0.5);

    // Fetch Level lists
    await this.fetchCommunityLevels();

    // Resize handling
    this.scale.on('resize', () => {
      this.updateLayout();
      backBtn.setPosition(40, 50);
    });
    this.updateLayout();
  }

  private async fetchCommunityLevels() {
    try {
      const response = await fetch('/api/levels/list');
      if (response.ok) {
        const data = (await response.json()) as ListLevelsResponse;
        this.levels = data.levels;

        if (this.levels.length === 0) {
          this.statusText?.setText('📡 SCAN EXPIRED: No active community sectors found.\nOpen the Map Factory and launch a blueprint!');
          this.statusText?.setStyle({ align: 'center', color: '#8b8ba8' });
        } else {
          this.statusText?.setAlpha(0);
          this.renderPage();
        }
      } else {
        throw new Error('Server error');
      }
    } catch (err) {
      console.error('Failed to retrieve community levels:', err);
      this.statusText?.setText('❌ CONNECTION LOST: Level transmitter offline.');
      this.statusText?.setStyle({ color: '#ff3333' });
    }
  }

  private renderPage() {
    const { width, height } = this.scale;
    const scaleFactor = Math.min(width / 1024, height / 768);

    // Clean old elements
    this.cardContainers.forEach(c => c.destroy());
    this.cardContainers = [];
    this.navButtons.forEach(b => b.destroy());
    this.navButtons = [];

    const startX = width / 2;
    const startY = height * 0.22;
    const cardHeight = 90;
    const gap = 15;

    const startIdx = this.currentPage * this.itemsPerPage;
    const endIdx = Math.min(startIdx + this.itemsPerPage, this.levels.length);
    const visibleLevels = this.levels.slice(startIdx, endIdx);

    visibleLevels.forEach((level, idx) => {
      const yPos = startY + idx * (cardHeight + gap);
      const container = this.add.container(startX, yPos);

      // Glass Card
      const backing = this.add.rectangle(0, 0, 560, cardHeight, 0xffffff, 0.02)
        .setStrokeStyle(1.5, 0xc700ff, 0.4)
        .setOrigin(0.5);

      const title = this.add.text(-250, -22, level.title.toUpperCase(), {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '10px',
        color: '#ffffff'
      }).setOrigin(0, 0.5);

      const creator = this.add.text(-250, 6, `Mapped by: u/${level.creator}`, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '13px',
        color: '#8b8ba8'
      }).setOrigin(0, 0.5);

      // Stats
      const starsCount = level.stars.length;
      const par = level.par;
      const plays = level.plays || 0;
      const statsText = this.add.text(250, 0, `Plays: ${plays}  |  ⭐: ${starsCount}  |  Par: ${par}`, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '14px',
        color: '#00f2fe'
      }).setOrigin(1, 0.5);

      container.add([backing, title, creator, statsText]);
      container.setScale(scaleFactor);

      // Setup actions
      backing.setInteractive({ useHandCursor: true })
        .on('pointerover', () => {
          this.tweens.add({
            targets: container,
            scaleX: scaleFactor * 1.03,
            scaleY: scaleFactor * 1.03,
            duration: 150
          });
          backing.setStrokeStyle(2, 0xc700ff, 0.85);
          backing.setFillStyle(0xffffff, 0.06);
        })
        .on('pointerout', () => {
          this.tweens.add({
            targets: container,
            scaleX: scaleFactor,
            scaleY: scaleFactor,
            duration: 150
          });
          backing.setStrokeStyle(1.5, 0xc700ff, 0.4);
          backing.setFillStyle(0xffffff, 0.02);
        })
        .on('pointerdown', async () => {
          playSynthSound('click');
          // Fetch complete level data first
          backing.disableInteractive();
          title.setText('LAUNCHING FLIGHT CORE...');
          
          try {
            const getResponse = await fetch(`/api/levels/get/${level.id}`);
            if (getResponse.ok) {
              const fullLevel = (await getResponse.json()) as LevelData;
              this.scene.start('Game', { mode: 'community', levelData: fullLevel });
            } else {
              throw new Error('Load failed');
            }
          } catch {
            title.setText('COULD NOT LOAD SECTOR DATA!');
            backing.setInteractive();
          }
        });

      this.cardContainers.push(container);
    });

    // Pagination controls
    const navY = startY + this.itemsPerPage * (cardHeight + gap) + 15;
    
    if (this.currentPage > 0) {
      const prevBtn = this.add.text(width / 2 - 120, navY, '⬅️ PREVIOUS SECTOR', {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '9px',
        color: '#ffffff'
      })
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5)
      .on('pointerdown', () => {
        playSynthSound('click');
        this.currentPage--;
        this.renderPage();
      });
      
      this.navButtons.push(prevBtn);
    }

    if (endIdx < this.levels.length) {
      const nextBtn = this.add.text(width / 2 + 120, navY, 'NEXT SECTOR ➡️', {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '9px',
        color: '#ffffff'
      })
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5)
      .on('pointerdown', () => {
        playSynthSound('click');
        this.currentPage++;
        this.renderPage();
      });
      
      this.navButtons.push(nextBtn);
    }

    this.navButtons.forEach(btn => btn.setScale(scaleFactor));
  }

  private updateLayout(): void {
    this.cameras.resize(1024, 768);

    if (this.titleText) {
      this.titleText.setPosition(512, 60).setScale(1);
    }
    if (this.statusText) {
      this.statusText.setPosition(512, 384).setScale(1);
    }

    if (this.levels.length > 0) {
      this.renderPage();
    }
  }
}
