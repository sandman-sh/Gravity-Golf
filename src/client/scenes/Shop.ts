import { Scene } from 'phaser';
import type { InitResponse, BuyUpgradeResponse } from '../../shared/api';
import { playSynthSound } from '../utils/sound';

export class Shop extends Scene {
  // Loaded state
  playerData: InitResponse | null = null;
  
  // UI Objects
  titleText: Phaser.GameObjects.Text | null = null;
  balanceText: Phaser.GameObjects.Text | null = null;
  statusText: Phaser.GameObjects.Text | null = null;
  
  cards: Phaser.GameObjects.Container[] = [];

  constructor() {
    super('Shop');
  }

  init() {
    this.playerData = this.registry.get('playerData') || null;
    this.cards = [];
    this.titleText = null;
    this.balanceText = null;
    this.statusText = null;
  }

  create() {
    const { width, height } = this.scale;

    // Background setup
    this.cameras.main.setBackgroundColor(0x04040f);
    const bg = this.add.image(width / 2, height / 2, 'background').setAlpha(0.15);
    if (bg.width && bg.height) {
      const scale = Math.max(width / bg.width, height / bg.height);
      bg.setScale(scale);
    }

    // Title
    this.titleText = this.add.text(width / 2, 60, 'UPGRADE LAB', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '24px',
      color: '#ffeb3b',
      stroke: '#000000',
      strokeThickness: 5
    }).setOrigin(0.5).setDepth(10);

    // Subtitle
    this.add.text(width / 2, 105, 'EQUIP BALL UPGRADES AND COSMETIC MODIFICATIONS', {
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

    // Star balance
    this.balanceText = this.add.text(width / 2, 145, '', {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '13px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(10);

    // Toast status message
    this.statusText = this.add.text(width / 2, height - 60, '', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '16px',
      color: '#ffffff'
    }).setOrigin(0.5).setDepth(10);

    this.updateBalanceDisplay();

    // Render upgrade list cards
    this.renderShopCards();

    // Resize handling
    this.scale.on('resize', () => {
      this.updateLayout();
      backBtn.setPosition(40, 50);
    });
    this.updateLayout();
  }

  private updateBalanceDisplay() {
    const stars = this.playerData?.stats.totalStars ?? 0;
    this.balanceText?.setText(`⭐ BALANCE: ${stars} STARS`);
  }

  private renderShopCards() {
    const { width, height } = this.scale;
    const scaleFactor = Math.min(width / 1024, height / 768);

    // Destroy old cards
    this.cards.forEach(c => c.destroy());
    this.cards = [];

    const stats = this.playerData?.stats;
    const ownedSkins = this.playerData?.ownedSkins ?? ['default'];

    const cardWidth = 240;
    const cardHeight = 360;
    const gap = 30;
    const startX = width / 2 - cardWidth - gap;
    const startY = height * 0.26;

    // Helper for button styling
    const addShopButton = (container: Phaser.GameObjects.Container, y: number, text: string, costColor: number, isActionable: boolean, onClick: () => void) => {
      const btn = this.add.rectangle(0, y, cardWidth - 40, 40, 0xffffff, 0.03)
        .setStrokeStyle(1.5, isActionable ? costColor : 0x44445c, 0.6)
        .setOrigin(0.5);

      const lbl = this.add.text(0, y, text, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '9px',
        color: isActionable ? '#ffffff' : '#66667d'
      }).setOrigin(0.5);

      container.add([btn, lbl]);

      if (isActionable) {
        btn.setInteractive({ useHandCursor: true })
          .on('pointerover', () => {
            btn.setStrokeStyle(2.5, costColor, 0.9);
            btn.setFillStyle(0xffffff, 0.08);
          })
          .on('pointerout', () => {
            btn.setStrokeStyle(1.5, costColor, 0.4);
            btn.setFillStyle(0xffffff, 0.03);
          })
          .on('pointerdown', onClick);
      }
    };

    // Card 1: TRAJECTORY RADAR
    const radar = this.add.container(startX, startY);
    const radBacking = this.add.rectangle(0, cardHeight/2, cardWidth, cardHeight, 0xffffff, 0.02)
      .setStrokeStyle(1.5, 0x00f2fe, 0.3)
      .setOrigin(0.5);
    const radTitle = this.add.text(0, 30, 'TRAJECTORY RADAR', { fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#00f2fe' }).setOrigin(0.5);
    const radDesc = this.add.text(0, 75, 'Extends aim prediction line.\nAllows complex orbit routes.', { fontFamily: "'Share Tech Mono', monospace", fontSize: '13px', color: '#8b8ba8', align: 'center' }).setOrigin(0.5);
    
    const predLvl = stats?.upgrades.predictionLevel ?? 1;
    let radarStatusText = `Current: LEVEL ${predLvl} (80 Ticks)`;
    if (predLvl === 2) radarStatusText = `Current: LEVEL ${predLvl} (150 Ticks)`;
    if (predLvl === 3) radarStatusText = `Current: LEVEL ${predLvl} (MAX - 250 Ticks)`;

    const radStatus = this.add.text(0, 140, radarStatusText, { fontFamily: "'Share Tech Mono', monospace", fontSize: '13px', color: '#ffffff' }).setOrigin(0.5);
    radar.add([radBacking, radTitle, radDesc, radStatus]);

    if (predLvl < 3) {
      const cost = predLvl === 1 ? 10 : 20;
      addShopButton(radar, 240, `UPGRADE (${cost} ⭐)`, 0x00f2fe, true, () => {
        this.triggerPurchase('prediction');
      });
    } else {
      addShopButton(radar, 240, 'MAX LEVEL UNLOCKED', 0x00f2fe, false, () => {});
    }
    radar.setScale(scaleFactor);
    this.cards.push(radar);

    // Card 2: IONIC SHIELD
    const shield = this.add.container(startX + cardWidth + gap, startY);
    const shBacking = this.add.rectangle(0, cardHeight/2, cardWidth, cardHeight, 0xffffff, 0.02)
      .setStrokeStyle(1.5, 0x00f2fe, 0.3)
      .setOrigin(0.5);
    const shTitle = this.add.text(0, 30, 'DEFLECTIVE SHIELD', { fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#00f2fe' }).setOrigin(0.5);
    const shDesc = this.add.text(0, 75, 'Absorbs one planet crash\nper launch. Deflects path.', { fontFamily: "'Share Tech Mono', monospace", fontSize: '13px', color: '#8b8ba8', align: 'center' }).setOrigin(0.5);
    
    const shLvl = stats?.upgrades.shieldLevel ?? 0;
    const shStatusText = shLvl > 0 ? 'Current: UNLOCKED & ACTIVE' : 'Current: LOCKED';
    const shStatus = this.add.text(0, 140, shStatusText, { fontFamily: "'Share Tech Mono', monospace", fontSize: '13px', color: shLvl > 0 ? '#00ff00' : '#ff3333' }).setOrigin(0.5);
    shield.add([shBacking, shTitle, shDesc, shStatus]);

    if (shLvl === 0) {
      addShopButton(shield, 240, 'UNLOCK (15 ⭐)', 0x00f2fe, true, () => {
        this.triggerPurchase('shield');
      });
    } else {
      addShopButton(shield, 240, 'TECHNOLOGY ACTIVE', 0x00f2fe, false, () => {});
    }
    shield.setScale(scaleFactor);
    this.cards.push(shield);

    // Card 3: COSMETIC MODS
    const skins = this.add.container(startX + (cardWidth + gap) * 2, startY);
    const skBacking = this.add.rectangle(0, cardHeight/2, cardWidth, cardHeight, 0xffffff, 0.02)
      .setStrokeStyle(1.5, 0xc700ff, 0.3)
      .setOrigin(0.5);
    const skTitle = this.add.text(0, 25, 'SPACE BANNERS / SKINS', { fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#c700ff' }).setOrigin(0.5);
    skins.add([skBacking, skTitle]);

    // List the skins
    const skinsList = [
      { id: 'default', name: 'WHITE CADET', cost: 0 },
      { id: 'neon-red', name: 'NEON RAGE', cost: 5 },
      { id: 'hyperspace', name: 'HYPER SPACE', cost: 15 },
      { id: 'blackhole', name: 'VOID ABYSS', cost: 25 }
    ];

    skinsList.forEach((skin, idx) => {
      const skinY = 85 + idx * 60;
      const isActive = stats?.upgrades.activeSkin === skin.id;
      const isOwned = ownedSkins.includes(skin.id);

      const skinLabel = this.add.text(-90, skinY, skin.name, {
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: '13px',
        color: isActive ? '#ffffff' : '#8b8ba8'
      }).setOrigin(0, 0.5);
      
      skins.add(skinLabel);

      let btnText = `BUY (${skin.cost}⭐)`;
      let costColor = 0xc700ff;
      let actionable = true;

      if (isActive) {
        btnText = 'EQUIPPED';
        costColor = 0x00ff00;
        actionable = false;
      } else if (isOwned) {
        btnText = 'EQUIP';
        costColor = 0x00f2fe;
        actionable = true;
      }

      // Draw sub skin equip buttons inside the card container
      const sBtn = this.add.rectangle(55, skinY, 90, 24, 0xffffff, 0.03)
        .setStrokeStyle(1, actionable ? costColor : 0x44445c, 0.5)
        .setOrigin(0.5);
      const sLbl = this.add.text(55, skinY, btnText, {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '7px',
        color: actionable ? '#ffffff' : '#66667d'
      }).setOrigin(0.5);

      skins.add([sBtn, sLbl]);

      if (actionable) {
        sBtn.setInteractive({ useHandCursor: true })
          .on('pointerover', () => {
            sBtn.setStrokeStyle(1.5, costColor, 0.85);
            sBtn.setFillStyle(0xffffff, 0.08);
          })
          .on('pointerout', () => {
            sBtn.setStrokeStyle(1, costColor, 0.5);
            sBtn.setFillStyle(0xffffff, 0.03);
          })
          .on('pointerdown', () => {
            this.triggerPurchase('skin', skin.id);
          });
      }
    });

    skins.setScale(scaleFactor);
    this.cards.push(skins);
  }

  private async triggerPurchase(upgradeType: 'prediction' | 'shield' | 'skin', skinName?: string) {
    this.statusText?.setText('🛰️ Transmitting payload...');
    this.statusText?.setStyle({ color: '#00f2fe' });

    try {
      const response = await fetch('/api/shop/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upgradeType, skinName })
      });

      if (response.ok) {
        const data = (await response.json()) as BuyUpgradeResponse;
        
        if (data.status === 'success' && data.stats && data.ownedSkins) {
          playSynthSound('victory');
          this.statusText?.setText(data.message.toUpperCase());
          this.statusText?.setStyle({ color: '#00ff00' });

          // Update registry cache
          const originalData = this.registry.get('playerData');
          if (originalData) {
            originalData.stats = data.stats;
            originalData.ownedSkins = data.ownedSkins;
            this.registry.set('playerData', originalData);
          }

          // Redraw interface
          this.playerData = originalData;
          this.updateBalanceDisplay();
          this.renderShopCards();
        } else {
          playSynthSound('explosion');
          this.statusText?.setText(`❌ TECH SECURE FAILURE: ${data.message.toUpperCase()}`);
          this.statusText?.setStyle({ color: '#ff3333' });
        }
      } else {
        throw new Error('API Purchase failed');
      }
    } catch (error) {
      console.error('Purchase request failed:', error);
      this.statusText?.setText('❌ CONNECTION FAULT: API did not respond.');
      this.statusText?.setStyle({ color: '#ff3333' });
    }
  }

  private updateLayout(): void {
    this.cameras.resize(1024, 768);

    if (this.titleText) {
      this.titleText.setPosition(512, 60).setScale(1);
    }
    if (this.balanceText) {
      this.balanceText.setPosition(512, 145).setScale(1);
    }
    if (this.statusText) {
      this.statusText.setPosition(512, 708).setScale(1);
    }

    this.renderShopCards();
  }
}
