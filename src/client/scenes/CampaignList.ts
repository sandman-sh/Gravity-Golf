import { Scene } from 'phaser';
import { CAMPAIGN_LEVELS } from '../../shared/campaign';
import type { InitResponse } from '../../shared/api';
import { playSynthSound } from '../utils/sound';

export class CampaignList extends Scene {
  titleText: Phaser.GameObjects.Text | null = null;
  statusText: Phaser.GameObjects.Text | null = null;
  levelGrid: Phaser.GameObjects.Container[] = [];
  playerStats: InitResponse | null = null;

  constructor() {
    super('CampaignList');
  }

  init() {
    this.levelGrid = [];
  }

  create() {
    const { width, height } = this.scale;

    // 1. Background setup
    const bg = this.add.image(width / 2, height / 2, 'background').setAlpha(0.2);
    if (bg.width && bg.height) {
      const scale = Math.max(width / bg.width, height / bg.height);
      bg.setScale(scale);
    }

    // 2. Title Header
    this.titleText = this.add.text(width / 2, 60, 'STELLAR CAMPAIGN MAP', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '24px',
      color: '#00ff66',
      stroke: '#000000',
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(10);

    this.add.text(width / 2, 105, 'SLINGSHOT THROUGH ALL 20 SECTORS TO UNLOCK DEEP ORBIT DEFIANCE', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '14px',
      color: '#8b8ba8'
    }).setOrigin(0.5).setDepth(10);

    // 3. Back to Menu Button
    this.add.text(40, 50, '⬅️ HANGAR', {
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

    // 4. Retrieve stats
    const playerData = this.registry.get('playerData') as InitResponse | null;
    const clearedCount = playerData?.stats.levelsCleared ?? 0;

    // 5. Draw Level Grid
    const columns = 5;
    const rows = 4;
    const cardWidth = 145;
    const cardHeight = 90;
    const gapX = 25;
    const gapY = 25;

    // Total width = 5 * 145 + 4 * 25 = 725 + 100 = 825px
    // Center it horizontally: (1024 - 825) / 2 = 99.5px
    const startX = 100 + cardWidth / 2;
    const startY = 175 + cardHeight / 2;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const index = row * columns + col;
        if (index >= CAMPAIGN_LEVELS.length) break;

        const level = CAMPAIGN_LEVELS[index];
        if (!level) continue;
        const xPos = startX + col * (cardWidth + gapX);
        const yPos = startY + row * (cardHeight + gapY);

        const container = this.add.container(xPos, yPos).setDepth(12);

        // Status determinations
        const isCompleted = index < clearedCount;
        const isCurrent = index === clearedCount;
        const isLocked = index > clearedCount;

        let strokeColor = 0x44445c;
        let strokeAlpha = 0.4;
        let fillColor = 0xffffff;
        let fillAlpha = 0.02;

        if (isCompleted) {
          strokeColor = 0x00ff66; // Green for cleared
          strokeAlpha = 0.6;
          fillColor = 0x00ff66;
          fillAlpha = 0.04;
        } else if (isCurrent) {
          strokeColor = 0x00f2fe; // Cyan for current unlocked
          strokeAlpha = 0.85;
          fillColor = 0x00f2fe;
          fillAlpha = 0.08;
        }

        // Draw card backing
        const backing = this.add.rectangle(0, 0, cardWidth, cardHeight, fillColor, fillAlpha)
          .setStrokeStyle(1.5, strokeColor, strokeAlpha)
          .setOrigin(0.5);
        container.add(backing);

        // Header label
        const lvlHeader = this.add.text(0, -22, `SECTOR ${index + 1}`, {
          fontFamily: "'Press Start 2P', monospace",
          fontSize: '9px',
          color: isLocked ? '#66667d' : (isCurrent ? '#00f2fe' : '#00ff66')
        }).setOrigin(0.5);
        container.add(lvlHeader);

        if (isLocked) {
          // Lock symbol
          const lock = this.add.text(0, 10, '🔒 LOCKED', {
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '14px',
            color: '#66667d'
          }).setOrigin(0.5);
          container.add(lock);
        } else {
          // Level Title
          const shortTitle = level.title.substring(level.title.indexOf('.') + 2);
          const titleTextObj = this.add.text(0, 2, shortTitle, {
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '12px',
            color: '#ffffff',
            align: 'center'
          }).setOrigin(0.5);
          container.add(titleTextObj);

          // Sub-stats (Par)
          const parLabel = this.add.text(0, 22, `PAR: ${level.par}`, {
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '10px',
            color: '#8b8ba8'
          }).setOrigin(0.5);
          container.add(parLabel);

          // Interaction triggers
          backing.setInteractive({ useHandCursor: true })
            .on('pointerover', () => {
              this.tweens.add({
                targets: container,
                scaleX: 1.06,
                scaleY: 1.06,
                duration: 100
              });
              backing.setStrokeStyle(2, strokeColor, 1);
            })
            .on('pointerout', () => {
              this.tweens.add({
                targets: container,
                scaleX: 1,
                scaleY: 1,
                duration: 100
              });
              backing.setStrokeStyle(1.5, strokeColor, strokeAlpha);
            })
            .on('pointerdown', () => {
              playSynthSound('click');
              this.scene.start('Game', {
                mode: 'campaign',
                campaignIndex: index,
                levelData: level
              });
            });

          // Add a subtle scanline or pulsing aura to active node
          if (isCurrent) {
            this.tweens.add({
              targets: backing,
              strokeAlpha: 0.4,
              duration: 1200,
              yoyo: true,
              loop: -1,
              ease: 'Sine.easeInOut'
            });
          }
        }

        this.levelGrid.push(container);
      }
    }
  }
}
