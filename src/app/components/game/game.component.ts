import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef } from '@angular/core';
import Phaser from 'phaser';
import { GameService } from '../../services/game.service';
import { GameState } from '../../interfaces/game-state.interface';
import { Subscription } from 'rxjs';

class SqueakSound {
  private audioCtx: AudioContext | null = null;

  play() {
    try {
      if (!this.audioCtx) this.audioCtx = new AudioContext();
      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch (e) { /* audio not available */ }
  }

  playMiss() {
    try {
      if (!this.audioCtx) this.audioCtx = new AudioContext();
      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.15);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) { /* audio not available */ }
  }

  playEscape() {
    try {
      if (!this.audioCtx) this.audioCtx = new AudioContext();
      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(400 - i * 80, now + i * 0.12);
        gain.gain.setValueAtTime(0.08, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.12 + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.1);
      }
    } catch (e) { /* audio not available */ }
  }

  playRoundComplete() {
    try {
      if (!this.audioCtx) this.audioCtx = new AudioContext();
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + i * 0.15);
        gain.gain.setValueAtTime(0.1, now + i * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.12);
      });
    } catch (e) { /* audio not available */ }
  }
}

export class ChickenHuntScene extends Phaser.Scene {
  private readonly W = 1280;
  private readonly H = 720;
  private readonly GRASS_Y = 520;

  private gameService: GameService;
  private crosshair!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private roundText!: Phaser.GameObjects.Text;
  private missedIcons: Phaser.GameObjects.Graphics[] = [];
  private shotsIcons: Phaser.GameObjects.Graphics[] = [];
  private grassForeground!: Phaser.GameObjects.Graphics;
  private characterSprite!: Phaser.GameObjects.Image;
  private sound_fx = new SqueakSound();

  private readonly TAUNTS_ESCAPE = [
    '¡JAJAJA!',
    '¡MUY LENTO!',
    '¡SE FUE!',
    '¡NOOO!',
    '¡MALÍSIMO!',
    '¡QUÉ PENA!',
    '¡LO AGARRÉ YO PRIMERO!',
    '¡JEJE!'
  ];
  private readonly TAUNTS_ROUND = [
    '¡VAMOS!',
    '¡BIEN AHÍ!',
    '¡CRACK!',
    '¡SIGUE ASÍ!',
    '¡GRANDE!',
    '¡MUY BIEN!',
    '¡EXCELENTE!',
    '¡PERFECTO!',
    '¡IMPOSIBLE!',
    '¡ESTÁS PARA EL PODIO!'
  ];

  private chickensSpawned = 0;
  private chickensHandled = 0;
  private activeChicken: Phaser.GameObjects.Sprite | null = null;
  private chickenState: 'waiting' | 'flying' | 'hit' | 'escaping' | 'escaped' | 'round_pause' = 'waiting';
  private spawnTimer = 0;
  private escapeTimer = 0;
  private readonly ESCAPE_TIME = 2500;
  private wingFrame = 0;
  private wingTimer = 0;
  private soundMode: 'mp3' | 'synth' | 'muted' = 'mp3';
  private soundBtn!: Phaser.GameObjects.Text;

  constructor(gameService: GameService) {
    super({ key: 'ChickenHuntScene' });
    this.gameService = gameService;
  }

  preload() {
    this.load.image('chicken_fly_img', 'assets/chicken_fly.png');
    this.load.image('chicken_hit_img', 'assets/chicken_hit.png');
    this.load.image('grass_img', 'assets/grass.png');
    this.load.image('tree_left_img', 'assets/tree_left.png');
    this.load.image('character_img', 'assets/character.png');
    this.load.image('cloud_img', 'assets/cloud.png');
    // Load squeak sounds
    for (let i = 1; i <= 5; i++) {
      this.load.audio('squeak' + i, 'assets/sounds/sound-' + i + '.mp3');
    }
  }

  create() {
    const W = this.W;
    const H = this.H;

    // === SKY ===
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x63B3ED, 0x63B3ED, 0x3182CE, 0x3182CE);
    sky.fillRect(0, 0, W, H);

    // === TITLE BAR with integrated HUD ===
    const titleBar = this.add.graphics();
    titleBar.fillStyle(0x000000, 0.9);
    titleBar.fillRect(0, 0, W, 48);
    titleBar.setDepth(100);

    // Back button (far left of title bar)
    const backBtn = this.add.text(12, 24, '←', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#AAAAAA',
      padding: { x: 6, y: 2 }
    }).setOrigin(0, 0.5).setDepth(102).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#FFFFFF'));
    backBtn.on('pointerout', () => backBtn.setColor('#AAAAAA'));
    backBtn.on('pointerdown', () => { this.gameService.resetToMenu(); });

    // Score (left area)
    this.scoreText = this.add.text(50, 24, 'SCORE: 00000', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#00FF00'
    }).setOrigin(0, 0.5).setDepth(101);

    // Title (center)
    this.add.text(W / 2, 24, 'CHICKEN HUNT', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#FFD700'
    }).setOrigin(0.5).setDepth(101);

    // Sound toggle button (right side, before ROUND)
    this.soundBtn = this.add.text(W - 180, 24, '🔊', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '18px',
      color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(102).setInteractive({ useHandCursor: true });
    this.soundBtn.on('pointerdown', () => this.toggleSound());

    // Round (right side)
    this.roundText = this.add.text(W - 16, 24, 'ROUND 1', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#FFFFFF'
    }).setOrigin(1, 0.5).setDepth(101);

    // === BOTTOM HUD BAR ===
    const bottomBar = this.add.graphics();
    bottomBar.fillStyle(0x000000, 0.85);
    bottomBar.fillRect(0, H - 40, W, 40);
    bottomBar.setDepth(100);

    // Miss X icons (bottom left)
    this.add.text(16, H - 28, 'MISS:', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#AAAAAA'
    }).setDepth(101);
    this.updateMissedDisplay();

    // Shots icons (bottom right)
    this.add.text(W - 140, H - 28, 'SHOTS:', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '12px',
      color: '#AAAAAA'
    }).setDepth(101);
    this.updateShotsDisplay();

    // Branding (bottom center)
    this.add.text(W / 2, H - 20, 'CHICKEN LOVE YOU', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '10px',
      color: '#FF6B6B'
    }).setOrigin(0.5).setDepth(101);

    // === TREE LEFT ===
    const treeLeft = this.add.image(0, this.GRASS_Y, 'tree_left_img');
    treeLeft.setOrigin(0, 1);
    treeLeft.setDisplaySize(180, 360);
    treeLeft.setDepth(4);

    // === CLOUDS (using cloud.png) ===
    const cloudPositions = [
      { x: 80, y: 80, s: 160 },
      { x: 350, y: 100, s: 140 },
      { x: 600, y: 75, s: 180 },
      { x: 900, y: 95, s: 150 },
      { x: 1150, y: 85, s: 170 }
    ];
    cloudPositions.forEach(cp => {
      const cloud = this.add.image(cp.x, cp.y, 'cloud_img');
      cloud.setDisplaySize(cp.s, cp.s);
      cloud.setDepth(3);
      cloud.setAlpha(0.9);
    });

    // === GRASS IMAGE (replaces procedural grass + trees) ===
    const grassImg = this.add.image(W / 2, this.GRASS_Y + 20, 'grass_img');
    grassImg.setDisplaySize(W, (H - this.GRASS_Y) + 40);
    grassImg.setOrigin(0.5, 0);
    grassImg.setY(this.GRASS_Y - 40);
    grassImg.setDepth(5);

    // === CHARACTER (behind grass, hidden by default) ===
    this.characterSprite = this.add.image(W - 200, this.GRASS_Y + 40, 'character_img');
    this.characterSprite.setDisplaySize(180, 180);
    this.characterSprite.setOrigin(0.5, 0.5);
    this.characterSprite.setDepth(8);
    this.characterSprite.setVisible(false);

    // === GRASS FOREGROUND (bottom fill below grass image) ===
    this.grassForeground = this.add.graphics();
    this.grassForeground.fillStyle(0x4CAF50, 1);
    this.grassForeground.fillRect(0, H - 60, W, 60);
    this.grassForeground.setDepth(50);

    // === CROSSHAIR ===
    this.crosshair = this.add.graphics();
    this.crosshair.setDepth(200);
    this.crosshair.setVisible(false);
    this.drawCrosshair();

    // === INPUT ===
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handleShoot(pointer.x, pointer.y);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.crosshair.setPosition(pointer.x, pointer.y);
      this.crosshair.setVisible(true);
    });

    // Start spawning
    this.chickenState = 'waiting';
    this.spawnTimer = 800;
    this.chickensSpawned = 0;
    this.chickensHandled = 0;
  }

  private generateChickenHitTexture() {
    const h = this.add.graphics();
    h.fillStyle(0xFFD700, 1);
    h.fillEllipse(32, 28, 48, 36);
    h.fillCircle(54, 14, 14);
    h.lineStyle(3, 0x000000, 1);
    h.lineBetween(53, 8, 59, 14);
    h.lineBetween(59, 8, 53, 14);
    h.fillStyle(0xFF6600, 1);
    h.fillTriangle(66, 10, 78, 8, 66, 14);
    h.fillTriangle(66, 16, 78, 20, 66, 20);
    h.fillStyle(0xFF0000, 1);
    h.fillCircle(52, 3, 5);
    h.fillCircle(46, 2, 4);
    h.fillStyle(0xE6C200, 1);
    h.fillTriangle(20, 20, 40, 28, 10, 40);
    h.fillTriangle(6, 20, 14, 28, 6, 36);
    h.generateTexture('chicken_hit', 80, 54);
    h.destroy();
  }

  private drawCloud(x: number, y: number) {
    const c = this.add.graphics();
    c.fillStyle(0xFFFFFF, 0.7);
    c.fillEllipse(x, y, 100, 45);
    c.fillEllipse(x + 35, y - 14, 65, 35);
    c.fillEllipse(x - 30, y + 4, 60, 30);
    c.setDepth(1);
  }

  private drawTree(x: number, baseY: number, scale: number) {
    const t = this.add.graphics();
    t.fillStyle(0x5D4037, 1);
    t.fillRect(x - 12 * scale, baseY - 70 * scale, 24 * scale, 90 * scale);
    t.fillStyle(0x2E7D32, 1);
    t.fillCircle(x, baseY - 90 * scale, 50 * scale);
    t.fillStyle(0x388E3C, 1);
    t.fillCircle(x - 18 * scale, baseY - 70 * scale, 40 * scale);
    t.fillCircle(x + 22 * scale, baseY - 75 * scale, 35 * scale);
    t.fillStyle(0x43A047, 1);
    t.fillCircle(x + 5 * scale, baseY - 110 * scale, 28 * scale);
    t.setDepth(4);
  }

  private drawGrass() {
    this.grassForeground.clear();
    const gy = this.GRASS_Y + 10;
    this.grassForeground.fillStyle(0x388E3C, 1);
    this.grassForeground.fillRect(0, gy, this.W, this.H - gy);
    for (let i = 0; i < this.W; i += 4) {
      const h = 20 + Math.random() * 40;
      const shade = Math.random() > 0.5 ? 0x2E7D32 : 0x4CAF50;
      this.grassForeground.fillStyle(shade, 1);
      this.grassForeground.fillRect(i, gy - h, 3, h + 5);
    }
    this.grassForeground.fillStyle(0x1B5E20, 1);
    this.grassForeground.fillRect(0, gy + 30, this.W, this.H - gy);
  }

  private drawCrosshair() {
    this.crosshair.clear();
    this.crosshair.lineStyle(3, 0xFF0000, 0.9);
    this.crosshair.strokeCircle(0, 0, 20);
    this.crosshair.lineStyle(2, 0xFF0000, 0.9);
    this.crosshair.lineBetween(-28, 0, -12, 0);
    this.crosshair.lineBetween(12, 0, 28, 0);
    this.crosshair.lineBetween(0, -28, 0, -12);
    this.crosshair.lineBetween(0, 12, 0, 28);
    this.crosshair.fillStyle(0xFF0000, 1);
    this.crosshair.fillCircle(0, 0, 3);
  }

  private updateMissedDisplay() {
    this.missedIcons.forEach(i => i.destroy());
    this.missedIcons = [];
    const missed = this.gameService.currentGameState.chickensMissed;
    for (let i = 0; i < 3; i++) {
      const icon = this.add.graphics();
      if (i < missed) {
        icon.fillStyle(0xFF0000, 1);
        icon.lineStyle(2, 0xFF0000, 1);
      } else {
        icon.fillStyle(0x444444, 1);
        icon.lineStyle(2, 0x666666, 1);
      }
      icon.lineBetween(80 + i * 28, this.H - 32, 92 + i * 28, this.H - 18);
      icon.lineBetween(92 + i * 28, this.H - 32, 80 + i * 28, this.H - 18);
      icon.setDepth(101);
      this.missedIcons.push(icon);
    }
  }

  private updateShotsDisplay() {
    this.shotsIcons.forEach(icon => icon.destroy());
    this.shotsIcons = [];
    const state = this.gameService.currentGameState;
    for (let i = 0; i < state.shotsRemaining; i++) {
      const icon = this.add.graphics();
      icon.fillStyle(0xFF6600, 1);
      icon.fillRect(this.W - 60 + i * 18, this.H - 34, 6, 16);
      icon.fillStyle(0xFFD700, 1);
      icon.fillRect(this.W - 61 + i * 18, this.H - 36, 8, 5);
      icon.setDepth(101);
      this.shotsIcons.push(icon);
    }
  }

  private spawnChicken() {
    const state = this.gameService.currentGameState;
    if (state.gameStatus !== 'playing') return;
    if (this.chickensSpawned >= state.chickensPerRound) return;

    this.chickensSpawned++;
    const x = 200 + Math.random() * (this.W - 400);

    const chicken = this.add.sprite(x, this.GRASS_Y + 30, 'chicken_fly_img');
    chicken.setDisplaySize(160, 120);
    chicken.setDepth(10);
    chicken.setData('hit', false);
    chicken.setFlipX(Math.random() > 0.5);

    this.activeChicken = chicken;
    this.chickenState = 'flying';
    this.escapeTimer = this.ESCAPE_TIME - (state.round - 1) * 200;
    if (this.escapeTimer < 1200) this.escapeTimer = 1200;
    this.gameService.reloadShots();
    this.updateShotsDisplay();

    const speed = this.gameService.getChickenSpeed();
    const targetY = 70 + Math.random() * 250;
    const targetX = 100 + Math.random() * (this.W - 200);

    this.tweens.add({
      targets: chicken,
      x: targetX,
      y: targetY,
      duration: Math.max(400 - state.round * 20, 180),
      ease: 'Power2',
      onComplete: () => {
        if (this.chickenState === 'flying') {
          this.flyChickenAround(chicken, speed);
        }
      }
    });
  }

  private flyChickenAround(chicken: Phaser.GameObjects.Sprite, speed: number) {
    if (this.chickenState !== 'flying' || !chicken.active) return;

    const newX = Phaser.Math.Clamp(Math.random() * (this.W - 100) + 50, 50, this.W - 50);
    const newY = Phaser.Math.Clamp(Math.random() * 350 + 60, 60, this.GRASS_Y - 80);
    const dist = Phaser.Math.Distance.Between(chicken.x, chicken.y, newX, newY);
    const duration = (dist / speed) * 1000;

    chicken.setFlipX(newX < chicken.x);

    this.tweens.add({
      targets: chicken,
      x: newX,
      y: newY,
      duration: Math.max(duration, 250),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.chickenState === 'flying') {
          this.flyChickenAround(chicken, speed);
        }
      }
    });
  }

  private handleShoot(x: number, y: number) {
    const state = this.gameService.currentGameState;
    if (state.gameStatus !== 'playing') return;
    if (this.chickenState !== 'flying' || !this.activeChicken) return;
    if (state.shotsRemaining <= 0) return;

    const chicken = this.activeChicken;
    const dist = Phaser.Math.Distance.Between(x, y, chicken.x, chicken.y);

    if (dist < 75) {
      this.chickenState = 'hit';
      chicken.setData('hit', true);
      this.tweens.killTweensOf(chicken);
      chicken.setTexture('chicken_hit_img');
      chicken.setDisplaySize(160, 120);
      this.playHitSound();
      this.gameService.chickenHit();
      this.updateShotsDisplay();
      this.showHitEffect(chicken.x, chicken.y);

      this.tweens.add({
        targets: chicken,
        y: this.GRASS_Y + 40,
        rotation: 2,
        duration: 500,
        ease: 'Bounce.easeIn',
        onComplete: () => {
          chicken.destroy();
          this.activeChicken = null;
          this.chickensHandled++;
          this.checkRoundEnd();
        }
      });
    } else {
      this.sound_fx.playMiss();
      this.gameService.shotMissed();
      this.updateShotsDisplay();

      const missText = this.add.text(x, y, 'MISS!', {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '18px',
        color: '#FF0000',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(102);
      this.tweens.add({
        targets: missText,
        y: y - 50,
        alpha: 0,
        duration: 500,
        onComplete: () => missText.destroy()
      });

      const newState = this.gameService.currentGameState;
      if (newState.shotsRemaining <= 0) {
        this.chickenEscapes();
      }
    }
  }

  private chickenEscapes() {
    if (!this.activeChicken || this.chickenState !== 'flying') return;
    this.chickenState = 'escaping';
    const chicken = this.activeChicken;
    this.tweens.killTweensOf(chicken);
    this.sound_fx.playEscape();

    this.tweens.add({
      targets: chicken,
      y: -80,
      duration: 500,
      ease: 'Power2',
      onComplete: () => {
        chicken.destroy();
        this.activeChicken = null;
        this.chickenState = 'escaped';
        this.gameService.chickenEscaped();
        this.chickensHandled++;
        this.updateMissedDisplay();
        this.showCharacterTaunt(false);
        this.checkRoundEnd();
      }
    });
  }

  private checkRoundEnd() {
    const state = this.gameService.currentGameState;
    if (state.gameStatus === 'gameover') return;
    if (state.chickensMissed >= 3) return;

    if (this.chickensHandled >= state.chickensPerRound) {
      this.chickenState = 'round_pause';
      this.sound_fx.playRoundComplete();
      this.showRoundPauseScreen(state);
    } else {
      this.chickenState = 'waiting';
      this.spawnTimer = 600;
    }
  }

  private showRoundPauseScreen(state: any) {
    const nextRound = state.round + 1;
    const pauseElements: Phaser.GameObjects.GameObject[] = [];

    // Dark overlay
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.6);
    overlay.fillRect(0, 48, this.W, this.H - 88);
    overlay.setDepth(140);
    pauseElements.push(overlay);

    // Round title
    const roundTitle = this.add.text(this.W / 2, this.H / 2 - 80, '¡RONDA COMPLETADA!', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '20px',
      color: '#00FF00',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(150);
    pauseElements.push(roundTitle);

    const nextRoundText = this.add.text(this.W / 2, this.H / 2 - 40, 'ROUND ' + nextRound, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '40px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5).setDepth(150);
    pauseElements.push(nextRoundText);

    // Score summary
    const scoreInfo = this.add.text(this.W / 2, this.H / 2 + 10, 'SCORE: ' + state.score, {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '16px',
      color: '#FFFFFF',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(150);
    pauseElements.push(scoreInfo);

    // Warning at round 10 about 2 shots
    if (nextRound === 10) {
      const warning = this.add.text(this.W / 2, this.H / 2 + 50, '⚠ DESDE AHORA: ¡SOLO 2 DISPAROS POR POLLO!', {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '14px',
        color: '#FF6B6B',
        stroke: '#000000',
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(150);
      pauseElements.push(warning);
    }

    // Difficulty info for high rounds
    const shotsForNext = nextRound >= 10 ? 2 : 3;
    if (nextRound >= 5) {
      const diffInfo = this.add.text(this.W / 2, this.H / 2 + (nextRound === 10 ? 80 : 50), '🔥 ' + this.gameService.currentGameState.chickensPerRound + ' pollos · ' + shotsForNext + ' tiros · velocidad x' + nextRound, {
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: '11px',
        color: '#FFAA00',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(150);
      pauseElements.push(diffInfo);
    }

    // CONTINUAR button
    const btnY = this.H / 2 + (nextRound >= 5 ? 130 : 80);
    const btnBg = this.add.graphics();
    btnBg.fillStyle(0x2E7D32, 1);
    btnBg.fillRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
    btnBg.lineStyle(2, 0x4CAF50, 1);
    btnBg.strokeRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
    btnBg.setDepth(150);
    pauseElements.push(btnBg);

    const btnText = this.add.text(this.W / 2, btnY, '▶ CONTINUAR', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '18px',
      color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(151).setInteractive({ useHandCursor: true });
    pauseElements.push(btnText);

    btnText.on('pointerover', () => {
      btnBg.clear();
      btnBg.fillStyle(0x43A047, 1);
      btnBg.fillRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
      btnBg.lineStyle(2, 0x66BB6A, 1);
      btnBg.strokeRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
    });
    btnText.on('pointerout', () => {
      btnBg.clear();
      btnBg.fillStyle(0x2E7D32, 1);
      btnBg.fillRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
      btnBg.lineStyle(2, 0x4CAF50, 1);
      btnBg.strokeRoundedRect(this.W / 2 - 130, btnY - 22, 260, 44, 8);
    });

    btnText.on('pointerdown', () => {
      pauseElements.forEach(el => el.destroy());
      this.gameService.nextRound();
      this.chickensSpawned = 0;
      this.chickensHandled = 0;
      this.chickenState = 'waiting';
      this.spawnTimer = 400;
      this.updateShotsDisplay();
      this.updateMissedDisplay();
    });

    this.showCharacterTaunt(true);
  }

  private showHitEffect(x: number, y: number) {
    const hitText = this.add.text(x, y - 30, '+100', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '28px',
      color: '#FFD700',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(102);

    this.tweens.add({
      targets: hitText,
      y: y - 90,
      alpha: 0,
      duration: 800,
      onComplete: () => hitText.destroy()
    });

    const bubble = this.add.text(x + 50, y - 45, '¡SQUEAK!', {
      fontFamily: '"Press Start 2P", "Courier New", monospace',
      fontSize: '14px',
      color: '#FFFFFF',
      backgroundColor: '#000000',
      padding: { x: 8, y: 5 }
    }).setOrigin(0.5).setDepth(102);

    this.tweens.add({
      targets: bubble,
      y: y - 80,
      alpha: 0,
      duration: 900,
      delay: 200,
      onComplete: () => bubble.destroy()
    });
  }

  private showCharacterTaunt(isRoundComplete: boolean) {
    const taunts = isRoundComplete ? this.TAUNTS_ROUND : this.TAUNTS_ESCAPE;
    const taunt = taunts[Math.floor(Math.random() * taunts.length)];
    const posX = isRoundComplete
      ? this.W * 0.82
      : 100 + Math.random() * (this.W - 200);

    this.characterSprite.setX(posX);
    this.characterSprite.setY(this.GRASS_Y + 80);
    this.characterSprite.setVisible(true);
    this.characterSprite.setAlpha(1);
    // Set higher depth when showing during round pause so it appears above the overlay
    this.characterSprite.setDepth(isRoundComplete ? 160 : 8);

    // Pop up from behind grass
    this.tweens.add({
      targets: this.characterSprite,
      y: this.GRASS_Y - 60,
      duration: 300,
      ease: 'Back.easeOut',
      onComplete: () => {
        // Show taunt bubble - also higher depth during round complete
        const bubble = this.add.text(posX, this.GRASS_Y - 150, taunt, {
          fontFamily: '"Press Start 2P", "Courier New", monospace',
          fontSize: '16px',
          color: isRoundComplete ? '#00FF00' : '#FF6B6B',
          backgroundColor: '#000000',
          padding: { x: 10, y: 6 }
        }).setOrigin(0.5).setDepth(isRoundComplete ? 161 : 60);

        // Hide after delay
        this.time.delayedCall(1000, () => {
          this.tweens.add({
            targets: [this.characterSprite, bubble],
            y: '+=120',
            alpha: 0,
            duration: 400,
            ease: 'Power2',
            onComplete: () => {
              this.characterSprite.setVisible(false);
              this.characterSprite.setDepth(8); // Reset depth
              bubble.destroy();
            }
          });
        });
      }
    });
  }

  private toggleSound(): void {
    if (this.soundMode === 'mp3') {
      this.soundMode = 'synth';
      this.soundBtn.setText('🔉');
    } else if (this.soundMode === 'synth') {
      this.soundMode = 'muted';
      this.soundBtn.setText('🔇');
    } else {
      this.soundMode = 'mp3';
      this.soundBtn.setText('🔊');
    }
  }

  private playHitSound(): void {
    if (this.soundMode === 'mp3') {
      this.sound.play('squeak' + (Math.floor(Math.random() * 5) + 1));
    } else if (this.soundMode === 'synth') {
      this.sound_fx.play();
    }
  }

  public override update(_time: number, delta: number): void {
    const state = this.gameService.currentGameState;
    if (state.gameStatus !== 'playing') return;

    this.scoreText.setText('SCORE: ' + String(state.score).padStart(5, '0'));
    this.roundText.setText('ROUND ' + state.round);

    if (this.chickenState === 'waiting') {
      this.spawnTimer -= delta;
      if (this.spawnTimer <= 0) {
        this.spawnChicken();
      }
    }

    if (this.chickenState === 'flying' && this.activeChicken) {
      this.escapeTimer -= delta;
      if (this.escapeTimer <= 0) {
        this.chickenEscapes();
      }

      this.wingTimer += delta;
      if (this.wingTimer > 120) {
        this.wingTimer = 0;
        this.wingFrame = (this.wingFrame + 1) % 2;
        if (this.activeChicken.active) {
          this.activeChicken.setRotation(this.wingFrame === 0 ? -0.12 : 0.12);
        }
      }
    }
  }
}

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [],
  templateUrl: './game.component.html',
  styleUrls: ['./game.component.css']
})
export class GameComponent implements OnInit, OnDestroy, AfterViewInit {
  private phaserGame!: Phaser.Game;
  private gameSubscription!: Subscription;
  public gameState!: GameState;

  constructor(
    private elementRef: ElementRef,
    private gameService: GameService
  ) {}

  ngOnInit(): void {
    this.gameSubscription = this.gameService.gameState$.subscribe(
      (state: GameState) => {
        this.gameState = state;
      }
    );
  }

  ngAfterViewInit(): void {
    this.requestFullscreen();
    this.initializePhaserGame();
  }

  private requestFullscreen(): void {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      const el = document.documentElement;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if ((el as any).webkitRequestFullscreen) {
        (el as any).webkitRequestFullscreen();
      }
      try {
        (screen.orientation as any).lock?.('landscape').catch(() => {});
      } catch (e) { /* not supported */ }
    }
  }

  ngOnDestroy(): void {
    if (this.gameSubscription) {
      this.gameSubscription.unsubscribe();
    }
    if (this.phaserGame) {
      this.phaserGame.destroy(true);
    }
  }

  private initializePhaserGame(): void {
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: 1280,
      height: 720,
      parent: this.elementRef.nativeElement.querySelector('#game-container') as HTMLElement,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      scene: [new ChickenHuntScene(this.gameService)],
      backgroundColor: '#63B3ED'
    };

    this.phaserGame = new Phaser.Game(config);
  }
}
