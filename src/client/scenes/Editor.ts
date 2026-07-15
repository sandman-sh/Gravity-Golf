import { Scene } from 'phaser';
import type { LevelData, PlanetData, HazardData, StarData, Point } from '../../shared/api';
import { playSynthSound } from '../utils/sound';

// Inline distance helper (replaces Phaser.Math.Distance.Between)
function distBetween(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export class Editor extends Scene {
  // Brush states
  activeTool: 'planet_s' | 'planet_m' | 'planet_l' | 'spike' | 'star' | 'eraser' = 'planet_m';
  parValue = 3;
  levelTitle = 'My Orbit Map';

  // Placed data
  startPos: Point = { x: 150, y: 384 };
  targetPos: Point = { x: 870, y: 384 };
  planets: PlanetData[] = [];
  hazards: HazardData[] = [];
  stars: StarData[] = [];

  // Phaser visual sprites
  gridGraphics: Phaser.GameObjects.Graphics | null = null;
  placedSprites: Phaser.GameObjects.GameObject[] = [];
  previewGraphics: Phaser.GameObjects.Graphics | null = null;
  startSprite: Phaser.GameObjects.Sprite | null = null;
  targetSprite: Phaser.GameObjects.Sprite | null = null;

  // UI Panel elements
  toolButtons: { key: string; backing: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text }[] = [];
  parText: Phaser.GameObjects.Text | null = null;
  titleInput: Phaser.GameObjects.Text | null = null;
  panelContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Editor');
  }

  init(): void {
    this.placedSprites = [];
    this.previewGraphics = null;
    this.toolButtons = [];
    this.parText = null;
    this.titleInput = null;
    this.panelContainer = null;
    this.startSprite = null;
    this.targetSprite = null;

    // Restore state from registry if they are returning from testing
    const savedState = this.registry.get('editorState');
    if (savedState) {
      this.planets = savedState.planets || [];
      this.hazards = savedState.hazards || [];
      this.stars = savedState.stars || [];
      this.parValue = savedState.parValue || 3;
      this.levelTitle = savedState.levelTitle || 'My Orbit Map';
      this.startPos = savedState.startPos || { x: 150, y: 384 };
      this.targetPos = savedState.targetPos || { x: 870, y: 384 };
    } else {
      // Fresh state
      this.planets = [];
      this.hazards = [];
      this.stars = [];
      this.parValue = 3;
      this.levelTitle = 'Orbit Map ' + Math.floor(Math.random() * 900 + 100);
      this.startPos = { x: 150, y: 384 };
      this.targetPos = { x: 870, y: 384 };
    }
  }

  create() {
    const { width, height } = this.scale;

    // Background setup
    this.cameras.main.setBackgroundColor(0x04040f);
    const bg = this.add.image(width / 2, height / 2, 'background').setAlpha(0.15).setDepth(-10);
    if (bg.width && bg.height) {
      const scale = Math.max(width / bg.width, height / bg.height);
      bg.setScale(scale);
    }

    // Render sci-fi blueprint grids
    this.drawBlueprintGrid();

    // Render fixed Start Pad & Wormhole Target
    this.startSprite = this.add.sprite(this.startPos.x, this.startPos.y, 'ball_default').setDepth(5).setAlpha(0.5);
    this.add.text(this.startPos.x, this.startPos.y - 24, 'START', { fontFamily: 'Courier', fontSize: '11px', color: '#8b8ba8' }).setOrigin(0.5);

    this.targetSprite = this.add.sprite(this.targetPos.x, this.targetPos.y, 'wormhole').setDepth(5);
    this.add.text(this.targetPos.x, this.targetPos.y - 40, 'PORTAL', { fontFamily: 'Courier', fontSize: '11px', color: '#00f2fe' }).setOrigin(0.5);
    this.tweens.add({
      targets: this.targetSprite,
      angle: 360,
      duration: 8000,
      loop: -1
    });

    // Populate previously placed items
    this.redrawPlacedItems();

    // Create the real-time brush preview graphics container
    this.previewGraphics = this.add.graphics().setDepth(10);

    // Build tool palette
    this.createToolPanel();

    // Work-space mouse click listener
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Prevent placement clicks if clicking inside the right panel zone
      const panelWidth = 240;
      if (pointer.x > width - panelWidth) return;

      this.handleCanvasClick(pointer.x, pointer.y);
    });

    // Real-time brush preview move listener
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.updateBrushPreview(pointer);
    });

    this.input.on('gameout', () => {
      if (this.previewGraphics) this.previewGraphics.clear();
    });

    // Handle screen scaling
    this.scale.on('resize', () => {
      this.updateLayout();
    });
    this.updateLayout();
  }

  private drawBlueprintGrid() {
    if (this.gridGraphics) this.gridGraphics.destroy();
    
    this.gridGraphics = this.add.graphics().setDepth(-5);
    this.gridGraphics.lineStyle(1, 0x00f2fe, 0.05);

    const gridSize = 64;
    const { width, height } = this.scale;

    // Verticals
    for (let x = 0; x < width; x += gridSize) {
      this.gridGraphics.moveTo(x, 0);
      this.gridGraphics.lineTo(x, height);
    }
    // Horizontals
    for (let y = 0; y < height; y += gridSize) {
      this.gridGraphics.moveTo(0, y);
      this.gridGraphics.lineTo(width, y);
    }
    this.gridGraphics.strokePath();
  }

  private redrawPlacedItems() {
    // Clear old visual references
    this.placedSprites.forEach(s => s.destroy());
    this.placedSprites = [];

    // Redraw Planets
    this.planets.forEach(p => {
      const g = this.add.graphics().setDepth(2);
      const color = p.color || 0x6a1b9a;
      g.fillStyle(color, 0.85);
      g.fillCircle(p.x, p.y, p.radius);
      g.lineStyle(1.5, 0xffffff, 0.2);
      g.strokeCircle(p.x, p.y, p.radius);
      
      // Store visual reference
      this.placedSprites.push(g);
    });

    // Redraw Hazards (Spikes)
    this.hazards.forEach(h => {
      const s = this.add.sprite(h.x, h.y, 'spike').setScale(0.9).setDepth(2);
      this.placedSprites.push(s);
    });

    // Redraw Stars
    this.stars.forEach(st => {
      const s = this.add.sprite(st.x, st.y, 'star').setScale(0.8).setDepth(2);
      this.placedSprites.push(s);
    });
  }

  private handleCanvasClick(x: number, y: number) {
    // 1. Eraser check: remove items under click
    if (this.activeTool === 'eraser') {
      let removed = false;

      // Check stars
      for (let i = 0; i < this.stars.length; i++) {
        const star = this.stars[i];
        if (star && distBetween(x, y, star.x, star.y) < 20) {
          this.stars.splice(i, 1);
          removed = true;
          break;
        }
      }
      // Check hazards
      if (!removed) {
        for (let i = 0; i < this.hazards.length; i++) {
          const hazard = this.hazards[i];
          if (hazard && distBetween(x, y, hazard.x, hazard.y) < 20) {
            this.hazards.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      // Check planets
      if (!removed) {
        for (let i = 0; i < this.planets.length; i++) {
          const planet = this.planets[i];
          if (planet && distBetween(x, y, planet.x, planet.y) < planet.radius) {
            this.planets.splice(i, 1);
            removed = true;
            break;
          }
        }
      }

      if (removed) {
        playSynthSound('click');
        this.redrawPlacedItems();
        this.saveEditorState();
      }
      return;
    }

    // 2. Prevent overlapping start or exit pads
    if (distBetween(x, y, this.startPos.x, this.startPos.y) < 50 ||
        distBetween(x, y, this.targetPos.x, this.targetPos.y) < 60) {
      return;
    }

    // 3. Place new elements based on tool brush
    if (this.activeTool === 'planet_s') {
      this.planets.push({ x, y, mass: 4500, radius: 35, color: 0x4caf50 }); // Green
    } else if (this.activeTool === 'planet_m') {
      this.planets.push({ x, y, mass: 9000, radius: 55, color: 0x00bcd4 }); // Cyan
    } else if (this.activeTool === 'planet_l') {
      this.planets.push({ x, y, mass: 16000, radius: 80, color: 0xc700ff }); // Magenta
    } else if (this.activeTool === 'spike') {
      this.hazards.push({ x, y, radius: 15 });
    } else if (this.activeTool === 'star') {
      this.stars.push({ x, y });
    }

    playSynthSound('click');
    this.redrawPlacedItems();
    this.saveEditorState();
  }

  private saveEditorState() {
    this.registry.set('editorState', {
      planets: this.planets,
      hazards: this.hazards,
      stars: this.stars,
      parValue: this.parValue,
      levelTitle: this.levelTitle,
      startPos: this.startPos,
      targetPos: this.targetPos
    });
  }

  private createToolPanel() {
    const { width, height } = this.scale;
    const panelWidth = 240;

    this.panelContainer = this.add.container(width - panelWidth, 0).setDepth(30);

    // Panel background
    const bg = this.add.rectangle(panelWidth / 2, height / 2, panelWidth, height, 0x0a0a1a, 0.95)
      .setStrokeStyle(2, 0xffffff, 0.05);
    this.panelContainer.add(bg);

    // Header Title
    const header = this.add.text(panelWidth / 2, 40, 'MAP FACTORY', {
      fontFamily: 'Impact, sans-serif',
      fontSize: '24px',
      color: '#00f2fe',
      letterSpacing: 2
    }).setOrigin(0.5);
    this.panelContainer.add(header);

    // Brush Tool Configs
    const toolConfigs = [
      { id: 'planet_s', name: '🪐 Small Planet', color: 0x4caf50 },
      { id: 'planet_m', name: '🪐 Medium Planet', color: 0x00bcd4 },
      { id: 'planet_l', name: '🪐 Heavy Planet', color: 0xc700ff },
      { id: 'spike', name: '🔺 Hazard Spike', color: 0xff2d55 },
      { id: 'star', name: '⭐ Space Star', color: 0xffeb3b },
      { id: 'eraser', name: '🧽 Object Eraser', color: 0x8b8ba8 }
    ];

    const startY = 90;
    const itemHeight = 42;
    const gap = 10;

    toolConfigs.forEach((cfg, idx) => {
      const btnY = startY + idx * (itemHeight + gap);
      const container = this.add.container(panelWidth / 2, btnY);

      const backing = this.add.rectangle(0, 0, panelWidth - 40, itemHeight, 0xffffff, 0.02)
        .setStrokeStyle(1.5, this.activeTool === cfg.id ? cfg.color : 0x33334b, 0.6)
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      const text = this.add.text(0, 0, cfg.name, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: this.activeTool === cfg.id ? '#ffffff' : '#8b8ba8'
      }).setOrigin(0.5);

      container.add([backing, text]);
      this.panelContainer?.add(container);

      // Handle brush click
      backing.on('pointerdown', () => {
        this.activeTool = cfg.id as any;
        playSynthSound('click');
        this.updateToolButtonsSelection();
      });

      this.toolButtons.push({ key: cfg.id, backing, text });
    });

    // Target Par Adjuster
    const parY = startY + toolConfigs.length * (itemHeight + gap) + 15;
    const parLabel = this.add.text(panelWidth / 2, parY, 'TARGET SHOTS (PAR)', {
      fontFamily: "'Share Tech Mono', monospace",
      fontSize: '12px',
      color: '#8b8ba8'
    }).setOrigin(0.5);
    this.panelContainer.add(parLabel);

    const minusBtn = this.add.text(panelWidth / 2 - 50, parY + 28, '➖', { fontSize: '18px' })
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5)
      .on('pointerdown', () => {
        if (this.parValue > 1) {
          playSynthSound('click');
          this.parValue--;
          this.parText?.setText(String(this.parValue));
          this.saveEditorState();
        }
      });

    this.parText = this.add.text(panelWidth / 2, parY + 28, String(this.parValue), {
      fontFamily: "'Press Start 2P', monospace",
      fontSize: '18px',
      color: '#00f2fe'
    }).setOrigin(0.5);

    const plusBtn = this.add.text(panelWidth / 2 + 50, parY + 28, '➕', { fontSize: '18px' })
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5)
      .on('pointerdown', () => {
        if (this.parValue < 10) {
          playSynthSound('click');
          this.parValue++;
          this.parText?.setText(String(this.parValue));
          this.saveEditorState();
        }
      });
    
    this.panelContainer.add([minusBtn, this.parText, plusBtn]);

    // Bottom Action Buttons
    const bottomY = height - 150;
    
    // 1. Reset Map button
    const resetBtn = this.add.rectangle(panelWidth / 2, bottomY, panelWidth - 40, 38, 0xcc3333, 0.2)
      .setStrokeStyle(1.5, 0xcc3333, 0.6)
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    const resetLbl = this.add.text(panelWidth / 2, bottomY, 'RESET BLUEPRINT', { fontFamily: "'Press Start 2P', monospace", fontSize: '9px' }).setOrigin(0.5);
    
    resetBtn.on('pointerdown', () => {
      playSynthSound('click');
      this.planets = [];
      this.hazards = [];
      this.stars = [];
      this.parValue = 3;
      this.parText?.setText('3');
      this.redrawPlacedItems();
      this.saveEditorState();
    });

    // 2. Launch Test button
    const testBtn = this.add.rectangle(panelWidth / 2, bottomY + 50, panelWidth - 40, 44, 0x00ff00, 0.2)
      .setStrokeStyle(1.5, 0x00ff00, 0.6)
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    const testLbl = this.add.text(panelWidth / 2, bottomY + 50, '🚀 TEST FLIGHT', { fontFamily: "'Press Start 2P', monospace", fontSize: '10px', color: '#ffffff' }).setOrigin(0.5);
    
    testBtn.on('pointerdown', () => {
      playSynthSound('click');
      this.saveEditorState();
      
      const levelData: LevelData = {
        title: this.levelTitle,
        creator: 'anonymous',
        start: this.startPos,
        target: this.targetPos,
        planets: this.planets,
        hazards: this.hazards,
        stars: this.stars,
        par: this.parValue
      };

      this.scene.start('Game', { mode: 'test', levelData });
    });

    // 3. Exit button
    const exitBtn = this.add.rectangle(panelWidth / 2, bottomY + 98, panelWidth - 40, 38, 0xffffff, 0.02)
      .setStrokeStyle(1.5, 0xffffff, 0.2)
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    const exitLbl = this.add.text(panelWidth / 2, bottomY + 98, 'EXIT TO HANGAR', { fontFamily: "'Press Start 2P', monospace", fontSize: '9px' }).setOrigin(0.5);
    
    exitBtn.on('pointerdown', () => {
      playSynthSound('click');
      this.registry.set('editorState', null); // clear temp progress
      this.scene.start('MainMenu');
    });

    this.panelContainer.add([resetBtn, resetLbl, testBtn, testLbl, exitBtn, exitLbl]);
  }

  private updateToolButtonsSelection() {
    this.toolButtons.forEach(btn => {
      // Find matching color
      let baseColor = 0x33334b;
      let activeColor = 0xc700ff;

      if (btn.key === 'planet_s') activeColor = 0x4caf50;
      else if (btn.key === 'planet_m') activeColor = 0x00bcd4;
      else if (btn.key === 'planet_l') activeColor = 0xc700ff;
      else if (btn.key === 'spike') activeColor = 0xff2d55;
      else if (btn.key === 'star') activeColor = 0xffeb3b;
      else if (btn.key === 'eraser') activeColor = 0x8b8ba8;

      const isSelected = btn.key === this.activeTool;
      btn.backing.setStrokeStyle(1.5, isSelected ? activeColor : baseColor, 0.6);
      btn.text.setStyle({ color: isSelected ? '#ffffff' : '#8b8ba8' });
    });
  }

  private updateLayout(): void {
    const panelWidth = 240;
    this.cameras.resize(1024, 768);
    this.drawBlueprintGrid();

    if (this.panelContainer) {
      this.panelContainer.setPosition(1024 - panelWidth, 0);
    }
  }

  private updateBrushPreview(pointer: Phaser.Input.Pointer) {
    if (!this.previewGraphics) return;
    this.previewGraphics.clear();

    const { width } = this.scale;
    const panelWidth = 240;

    // Don't show preview if mouse is over the control panel
    if (pointer.x > width - panelWidth) return;

    // Draw outline matching the active tool brush
    this.previewGraphics.lineStyle(1.5, 0xffffff, 0.4);

    if (this.activeTool === 'planet_s') {
      this.previewGraphics.strokeCircle(pointer.x, pointer.y, 35);
      this.previewGraphics.fillStyle(0x4caf50, 0.15);
      this.previewGraphics.fillCircle(pointer.x, pointer.y, 35);
    } else if (this.activeTool === 'planet_m') {
      this.previewGraphics.strokeCircle(pointer.x, pointer.y, 55);
      this.previewGraphics.fillStyle(0x00bcd4, 0.15);
      this.previewGraphics.fillCircle(pointer.x, pointer.y, 55);
    } else if (this.activeTool === 'planet_l') {
      this.previewGraphics.strokeCircle(pointer.x, pointer.y, 80);
      this.previewGraphics.fillStyle(0xc700ff, 0.15);
      this.previewGraphics.fillCircle(pointer.x, pointer.y, 80);
    } else if (this.activeTool === 'spike') {
      this.previewGraphics.strokeCircle(pointer.x, pointer.y, 15);
      this.previewGraphics.fillStyle(0xff2d55, 0.15);
      this.previewGraphics.fillCircle(pointer.x, pointer.y, 15);
    } else if (this.activeTool === 'star') {
      this.previewGraphics.strokeCircle(pointer.x, pointer.y, 12);
      this.previewGraphics.fillStyle(0xffeb3b, 0.15);
      this.previewGraphics.fillCircle(pointer.x, pointer.y, 12);
    } else if (this.activeTool === 'eraser') {
      // Square selector for eraser
      this.previewGraphics.strokeRect(pointer.x - 15, pointer.y - 15, 30, 30);
      this.previewGraphics.fillStyle(0xffffff, 0.1);
      this.previewGraphics.fillRect(pointer.x - 15, pointer.y - 15, 30, 30);
    }
  }
}
