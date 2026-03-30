import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef } from '@angular/core';
import Phaser from 'phaser';
import { GameService } from '../../services/game.service';
import { Subscription } from 'rxjs';

const TILE_SIZE = 28;
const MAP_WIDTH = 19;
const MAP_HEIGHT = 21;

const MAZE_LAYOUT = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
  [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,0,1,1,0,1,2,1,1,1,1],
  [0,0,0,0,2,0,0,1,0,0,0,1,0,0,2,0,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,3,2,1,2,2,2,2,2,0,2,2,2,2,2,1,2,3,1],
  [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

class ChickenPacScene extends Phaser.Scene {
  private gameService: GameService;
  private player!: Phaser.GameObjects.Sprite;
  private ghosts: Phaser.GameObjects.Sprite[] = [];
  private pellets: Phaser.GameObjects.Graphics[] = [];
  private powerPellets: Phaser.GameObjects.Graphics[] = [];
  private walls: Phaser.GameObjects.Graphics[] = [];
  private score = 0;
  private lives = 3;
  private level = 1;
  private pelletsRemaining = 0;
  private direction: 'up' | 'down' | 'left' | 'right' = 'right';
  private nextDirection: 'up' | 'down' | 'left' | 'right' | null = null;
  private playerSpeed = 120;
  private ghostSpeed = 80;
  private isPoweredUp = false;
  private powerUpTimer: Phaser.Time.TimerEvent | null = null;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private gameOver = false;
  private gameStarted = false;
  private readonly W = MAP_WIDTH * TILE_SIZE;
  private readonly H = MAP_HEIGHT * TILE_SIZE + 60;
  private introElements: Phaser.GameObjects.GameObject[] = [];

  constructor(gameService: GameService) {
    super({ key: 'ChickenPacScene' });
    this.gameService = gameService;
  }

  preload() {
    this.load.image('character_img', 'assets/character.png');
    this.load.image('chicken_fly_img', 'assets/chicken_fly.png');
  }

  create() {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.gameOver = false;
    this.gameStarted = false;
    this.isPoweredUp = false;
    this.direction = 'right';
    this.nextDirection = null;
    this.pellets = [];
    this.powerPellets = [];
    this.walls = [];
    this.ghosts = [];
    this.pelletsRemaining = 0;
    this.introElements = [];

    // Background
    this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x1a1a2e);

    // Show intro screen first
    this.showIntroScreen();
  }

  private showIntroScreen() {
    // Dark overlay
    const overlay = this.add.rectangle(this.W / 2, this.H / 2, this.W, this.H, 0x000000, 0.85);
    overlay.setDepth(200);
    this.introElements.push(overlay);

    // Title
    const title = this.add.text(this.W / 2, 80, 'CHICKEN PAC', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '28px',
      color: '#FFD700'
    }).setOrigin(0.5).setDepth(201);
    this.introElements.push(title);

    // Subtitle
    const subtitle = this.add.text(this.W / 2, 120, 'by Chicken Love You', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#FF6B6B'
    }).setOrigin(0.5).setDepth(201);
    this.introElements.push(subtitle);

    // Character preview
    const charPreview = this.add.sprite(this.W / 2, 180, 'character_img');
    charPreview.setDisplaySize(60, 60);
    charPreview.setDepth(201);
    this.introElements.push(charPreview);

    // Ghosts preview
    const ghostColors = [0xFF0000, 0x00FFFF, 0xFFB8FF, 0xFFB852];
    for (let i = 0; i < 4; i++) {
      const ghost = this.add.sprite(this.W / 2 - 75 + i * 50, 260, 'chicken_fly_img');
      ghost.setDisplaySize(40, 40);
      ghost.setTint(ghostColors[i]);
      ghost.setDepth(201);
      this.introElements.push(ghost);
    }

    // Rules box
    const rulesBox = this.add.graphics();
    rulesBox.fillStyle(0x000000, 0.6);
    rulesBox.fillRoundedRect(this.W / 2 - 200, 300, 400, 180, 10);
    rulesBox.lineStyle(2, 0xFFD700);
    rulesBox.strokeRoundedRect(this.W / 2 - 200, 300, 400, 180, 10);
    rulesBox.setDepth(201);
    this.introElements.push(rulesBox);

    // Rules title
    const rulesTitle = this.add.text(this.W / 2, 320, 'CÓMO JUGAR', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '12px',
      color: '#FFD700'
    }).setOrigin(0.5).setDepth(202);
    this.introElements.push(rulesTitle);

    // Rules
    const rules = [
      '🎮 Flechas o click para moverse',
      '🥚 Come todos los huevos dorados',
      '🔴 Power-ups te dan superpoderes',
      '🐔 ¡Evita los pollos fantasma!',
      '❤️ Tienes 3 vidas'
    ];
    rules.forEach((rule, i) => {
      const ruleText = this.add.text(this.W / 2, 350 + i * 24, rule, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: '9px',
        color: '#FFFFFF'
      }).setOrigin(0.5).setDepth(202);
      this.introElements.push(ruleText);
    });

    // Start button
    const btnBg = this.add.graphics();
    btnBg.fillStyle(0x00AA00, 1);
    btnBg.fillRoundedRect(this.W / 2 - 100, 510, 200, 50, 10);
    btnBg.setDepth(201);
    this.introElements.push(btnBg);

    const startBtn = this.add.text(this.W / 2, 535, '▶ START', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '16px',
      color: '#FFFFFF'
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    this.introElements.push(startBtn);

    startBtn.on('pointerover', () => {
      btnBg.clear();
      btnBg.fillStyle(0x00DD00, 1);
      btnBg.fillRoundedRect(this.W / 2 - 100, 510, 200, 50, 10);
    });
    startBtn.on('pointerout', () => {
      btnBg.clear();
      btnBg.fillStyle(0x00AA00, 1);
      btnBg.fillRoundedRect(this.W / 2 - 100, 510, 200, 50, 10);
    });
    startBtn.on('pointerdown', () => {
      this.startGame();
    });

    // Back button
    const backBtn = this.add.text(this.W / 2, 590, '← VOLVER AL MENÚ', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#AAAAAA'
    }).setOrigin(0.5).setDepth(202).setInteractive({ useHandCursor: true });
    this.introElements.push(backBtn);

    backBtn.on('pointerover', () => backBtn.setColor('#FFFFFF'));
    backBtn.on('pointerout', () => backBtn.setColor('#AAAAAA'));
    backBtn.on('pointerdown', () => {
      this.scene.stop();
      this.gameService.resetToMenu();
    });
  }

  private startGame() {
    // Remove intro elements
    this.introElements.forEach(el => el.destroy());
    this.introElements = [];
    this.gameStarted = true;

    // Setup game
    this.setupGameUI();
    this.drawMaze();
    this.createPlayer();
    this.createGhosts();
    this.setupInput();
  }

  private setupGameUI() {
    // HUD Bar
    const hudBar = this.add.graphics();
    hudBar.fillStyle(0x000000, 0.9);
    hudBar.fillRect(0, 0, this.W, 50);
    hudBar.setDepth(100);

    // Back button
    const backBtn = this.add.text(10, 25, '←', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#AAAAAA'
    }).setOrigin(0, 0.5).setDepth(101).setInteractive({ useHandCursor: true });
    backBtn.on('pointerover', () => backBtn.setColor('#FFFFFF'));
    backBtn.on('pointerout', () => backBtn.setColor('#AAAAAA'));
    backBtn.on('pointerdown', () => {
      this.scene.stop();
      this.gameService.resetToMenu();
    });

    // Title
    this.add.text(this.W / 2, 25, 'CHICKEN PAC', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '14px',
      color: '#FFD700'
    }).setOrigin(0.5).setDepth(101);

    // Score
    this.scoreText = this.add.text(this.W - 10, 15, 'SCORE: 0', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#00FF00'
    }).setOrigin(1, 0).setDepth(101);

    // Lives
    this.livesText = this.add.text(this.W - 10, 32, 'VIDAS: 3', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#FF6B6B'
    }).setOrigin(1, 0).setDepth(101);

    // Level
    this.levelText = this.add.text(40, 25, 'LVL 1', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '10px',
      color: '#FFFFFF'
    }).setOrigin(0, 0.5).setDepth(101);
  }

  private createPlayer() {
    const playerStart = this.getTileCenter(9, 15);
    this.player = this.add.sprite(playerStart.x, playerStart.y, 'character_img');
    this.player.setDisplaySize(TILE_SIZE - 4, TILE_SIZE - 4);
    this.player.setDepth(50);
  }

  private setupInput() {
    this.cursors = this.input.keyboard!.createCursorKeys();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.gameStarted) return;
      const dx = pointer.x - this.player.x;
      const dy = pointer.y - this.player.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.nextDirection = dx > 0 ? 'right' : 'left';
      } else {
        this.nextDirection = dy > 0 ? 'down' : 'up';
      }
    });
  }

  private drawMaze() {
    const offsetY = 55;

    for (let row = 0; row < MAP_HEIGHT; row++) {
      for (let col = 0; col < MAP_WIDTH; col++) {
        const tile = MAZE_LAYOUT[row][col];
        const x = col * TILE_SIZE + TILE_SIZE / 2;
        const y = row * TILE_SIZE + TILE_SIZE / 2 + offsetY;

        if (tile === 1) {
          // Wall
          const wall = this.add.graphics();
          wall.fillStyle(0x2563eb, 1);
          wall.fillRoundedRect(x - TILE_SIZE / 2 + 2, y - TILE_SIZE / 2 + 2, TILE_SIZE - 4, TILE_SIZE - 4, 4);
          wall.lineStyle(2, 0x3b82f6, 1);
          wall.strokeRoundedRect(x - TILE_SIZE / 2 + 2, y - TILE_SIZE / 2 + 2, TILE_SIZE - 4, TILE_SIZE - 4, 4);
          wall.setDepth(10);
          this.walls.push(wall);
        } else if (tile === 2) {
          // Pellet (egg)
          const pellet = this.add.graphics();
          pellet.fillStyle(0xFFD700, 1);
          pellet.fillCircle(x, y, 4);
          pellet.setDepth(5);
          pellet.setData('col', col);
          pellet.setData('row', row);
          this.pellets.push(pellet);
          this.pelletsRemaining++;
        } else if (tile === 3) {
          // Power pellet
          const power = this.add.graphics();
          power.fillStyle(0xFF6B6B, 1);
          power.fillCircle(x, y, 8);
          power.setDepth(5);
          power.setData('col', col);
          power.setData('row', row);
          this.powerPellets.push(power);
          this.pelletsRemaining++;
        }
      }
    }
  }

  private createGhosts() {
    // Posiciones fuera de la ghost house para que puedan moverse libremente
    const ghostPositions = [
      { col: 1, row: 1 },
      { col: 17, row: 1 },
      { col: 1, row: 19 },
      { col: 17, row: 19 }
    ];

    const colors = [0xFF0000, 0x00FFFF, 0xFFB8FF, 0xFFB852];
    const directions = ['right', 'left', 'right', 'left'];

    ghostPositions.forEach((pos, i) => {
      const { x, y } = this.getTileCenter(pos.col, pos.row);
      const ghost = this.add.sprite(x, y, 'chicken_fly_img');
      ghost.setDisplaySize(TILE_SIZE - 4, TILE_SIZE - 4);
      ghost.setTint(colors[i % colors.length]);
      ghost.setDepth(40);
      ghost.setData('direction', directions[i]);
      ghost.setData('startCol', pos.col);
      ghost.setData('startRow', pos.row);
      ghost.setData('moveTimer', 0);
      this.ghosts.push(ghost);
    });
  }

  private getTileCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: col * TILE_SIZE + TILE_SIZE / 2,
      y: row * TILE_SIZE + TILE_SIZE / 2 + 55
    };
  }

  private getTileFromPos(x: number, y: number): { col: number; row: number } {
    return {
      col: Math.floor(x / TILE_SIZE),
      row: Math.floor((y - 55) / TILE_SIZE)
    };
  }

  private canMove(col: number, row: number): boolean {
    if (col < 0 || col >= MAP_WIDTH || row < 0 || row >= MAP_HEIGHT) {
      return col < 0 || col >= MAP_WIDTH; // Allow tunnel
    }
    return MAZE_LAYOUT[row][col] !== 1;
  }

  private isAtTileCenter(sprite: Phaser.GameObjects.Sprite): boolean {
    const { col, row } = this.getTileFromPos(sprite.x, sprite.y);
    const center = this.getTileCenter(col, row);
    return Math.abs(sprite.x - center.x) < 3 && Math.abs(sprite.y - center.y) < 3;
  }

  public override update(_time: number, delta: number): void {
    if (this.gameOver || !this.gameStarted) return;

    // Handle input
    if (this.cursors?.left?.isDown) this.nextDirection = 'left';
    else if (this.cursors?.right?.isDown) this.nextDirection = 'right';
    else if (this.cursors?.up?.isDown) this.nextDirection = 'up';
    else if (this.cursors?.down?.isDown) this.nextDirection = 'down';

    // Move player
    this.movePlayer(delta);

    // Move ghosts
    this.moveGhosts(delta);

    // Check pellet collision
    this.checkPelletCollision();

    // Check ghost collision
    this.checkGhostCollision();

    // Update HUD
    this.scoreText.setText('SCORE: ' + this.score);
    this.livesText.setText('VIDAS: ' + this.lives);
    this.levelText.setText('LVL ' + this.level);
  }

  private movePlayer(delta: number) {
    const speed = (this.playerSpeed * delta) / 1000;
    const { col, row } = this.getTileFromPos(this.player.x, this.player.y);

    // Try to change direction at tile center
    if (this.isAtTileCenter(this.player) && this.nextDirection) {
      let nextCol = col;
      let nextRow = row;
      if (this.nextDirection === 'left') nextCol--;
      else if (this.nextDirection === 'right') nextCol++;
      else if (this.nextDirection === 'up') nextRow--;
      else if (this.nextDirection === 'down') nextRow++;

      if (this.canMove(nextCol, nextRow)) {
        this.direction = this.nextDirection;
        this.nextDirection = null;
        // Snap to center
        const center = this.getTileCenter(col, row);
        this.player.x = center.x;
        this.player.y = center.y;
      }
    }

    // Move in current direction
    let nextCol = col;
    let nextRow = row;
    if (this.direction === 'left') nextCol--;
    else if (this.direction === 'right') nextCol++;
    else if (this.direction === 'up') nextRow--;
    else if (this.direction === 'down') nextRow++;

    const center = this.getTileCenter(col, row);
    const canContinue = this.canMove(nextCol, nextRow);

    if (this.direction === 'left') {
      if (canContinue || this.player.x > center.x) {
        this.player.x -= speed;
        this.player.setFlipX(true);
      }
    } else if (this.direction === 'right') {
      if (canContinue || this.player.x < center.x) {
        this.player.x += speed;
        this.player.setFlipX(false);
      }
    } else if (this.direction === 'up') {
      if (canContinue || this.player.y > center.y) {
        this.player.y -= speed;
      }
    } else if (this.direction === 'down') {
      if (canContinue || this.player.y < center.y) {
        this.player.y += speed;
      }
    }

    // Tunnel wrap
    if (this.player.x < 0) this.player.x = this.W;
    if (this.player.x > this.W) this.player.x = 0;
  }

  private moveGhosts(delta: number) {
    const baseSpeed = this.isPoweredUp ? this.ghostSpeed * 0.5 : this.ghostSpeed + this.level * 8;
    const speed = (baseSpeed * delta) / 1000;

    this.ghosts.forEach((ghost, ghostIndex) => {
      if (!ghost.active) return;

      const { col, row } = this.getTileFromPos(ghost.x, ghost.y);
      let dir = ghost.getData('direction') as string;
      const center = this.getTileCenter(col, row);
      const atCenter = Math.abs(ghost.x - center.x) < 2 && Math.abs(ghost.y - center.y) < 2;

      if (atCenter) {
        // Snap to center
        ghost.x = center.x;
        ghost.y = center.y;

        // Choose new direction
        const directions = ['up', 'down', 'left', 'right'];
        const opposite: Record<string, string> = { up: 'down', down: 'up', left: 'right', right: 'left' };
        const validDirs = directions.filter(d => {
          if (d === opposite[dir]) return false;
          let nc = col, nr = row;
          if (d === 'left') nc--;
          else if (d === 'right') nc++;
          else if (d === 'up') nr--;
          else if (d === 'down') nr++;
          return this.canMove(nc, nr);
        });

        if (validDirs.length > 0) {
          // Different behavior per ghost
          const playerTile = this.getTileFromPos(this.player.x, this.player.y);
          const chaseChance = this.isPoweredUp ? 0 : 0.4 + ghostIndex * 0.1;

          if (Math.random() < chaseChance) {
            // Chase player
            if (this.isPoweredUp) {
              // Run away from player
              if (playerTile.col > col && validDirs.includes('left')) dir = 'left';
              else if (playerTile.col < col && validDirs.includes('right')) dir = 'right';
              else if (playerTile.row > row && validDirs.includes('up')) dir = 'up';
              else if (playerTile.row < row && validDirs.includes('down')) dir = 'down';
              else dir = validDirs[Math.floor(Math.random() * validDirs.length)];
            } else {
              if (playerTile.col < col && validDirs.includes('left')) dir = 'left';
              else if (playerTile.col > col && validDirs.includes('right')) dir = 'right';
              else if (playerTile.row < row && validDirs.includes('up')) dir = 'up';
              else if (playerTile.row > row && validDirs.includes('down')) dir = 'down';
              else dir = validDirs[Math.floor(Math.random() * validDirs.length)];
            }
          } else {
            dir = validDirs[Math.floor(Math.random() * validDirs.length)];
          }
          ghost.setData('direction', dir);
        } else if (validDirs.length === 0) {
          // Dead end, go back
          dir = opposite[dir];
          ghost.setData('direction', dir);
        }
      }

      // Move ghost
      if (dir === 'left') ghost.x -= speed;
      else if (dir === 'right') ghost.x += speed;
      else if (dir === 'up') ghost.y -= speed;
      else if (dir === 'down') ghost.y += speed;

      // Flip based on direction
      ghost.setFlipX(dir === 'left');

      // Visual feedback for powered up
      const colors = [0xFF0000, 0x00FFFF, 0xFFB8FF, 0xFFB852];
      if (this.isPoweredUp) {
        ghost.setTint(0x0000FF);
      } else {
        ghost.setTint(colors[ghostIndex % colors.length]);
      }
    });
  }

  private checkPelletCollision() {
    const playerTile = this.getTileFromPos(this.player.x, this.player.y);

    // Check regular pellets
    this.pellets.forEach(pellet => {
      if (!pellet.active) return;
      const col = pellet.getData('col');
      const row = pellet.getData('row');
      if (col === playerTile.col && row === playerTile.row) {
        pellet.destroy();
        this.score += 10;
        this.pelletsRemaining--;
        this.checkLevelComplete();
      }
    });

    // Check power pellets
    this.powerPellets.forEach(power => {
      if (!power.active) return;
      const col = power.getData('col');
      const row = power.getData('row');
      if (col === playerTile.col && row === playerTile.row) {
        power.destroy();
        this.score += 50;
        this.pelletsRemaining--;
        this.activatePowerUp();
        this.checkLevelComplete();
      }
    });
  }

  private activatePowerUp() {
    this.isPoweredUp = true;
    if (this.powerUpTimer) this.powerUpTimer.destroy();
    this.powerUpTimer = this.time.delayedCall(8000, () => {
      this.isPoweredUp = false;
      this.ghosts.forEach((ghost, i) => {
        const colors = [0xFF0000, 0x00FFFF, 0xFFB8FF, 0xFFB852];
        ghost.setTint(colors[i % colors.length]);
      });
    });
  }

  private checkGhostCollision() {
    const playerBounds = new Phaser.Geom.Rectangle(
      this.player.x - 12, this.player.y - 12, 24, 24
    );

    this.ghosts.forEach((ghost, index) => {
      if (!ghost.active) return;
      const ghostBounds = new Phaser.Geom.Rectangle(
        ghost.x - 12, ghost.y - 12, 24, 24
      );

      if (Phaser.Geom.Rectangle.Overlaps(playerBounds, ghostBounds)) {
        if (this.isPoweredUp) {
          // Eat ghost
          this.score += 200;
          const startCol = ghost.getData('startCol');
          const startRow = ghost.getData('startRow');
          const center = this.getTileCenter(startCol, startRow);
          ghost.x = center.x;
          ghost.y = center.y;
          const colors = [0xFF0000, 0x00FFFF, 0xFFB8FF, 0xFFB852];
          ghost.setTint(colors[index % colors.length]);
        } else {
          // Lose life
          this.lives--;
          if (this.lives <= 0) {
            this.endGame();
          } else {
            this.resetPositions();
          }
        }
      }
    });
  }

  private resetPositions() {
    const playerStart = this.getTileCenter(9, 15);
    this.player.x = playerStart.x;
    this.player.y = playerStart.y;
    this.direction = 'right';

    const ghostPositions = [
      { col: 9, row: 9 },
      { col: 8, row: 9 },
      { col: 10, row: 9 },
      { col: 9, row: 10 }
    ];

    this.ghosts.forEach((ghost, i) => {
      const pos = ghostPositions[i];
      const center = this.getTileCenter(pos.col, pos.row);
      ghost.x = center.x;
      ghost.y = center.y;
    });
  }

  private checkLevelComplete() {
    if (this.pelletsRemaining <= 0) {
      this.level++;
      this.ghostSpeed += 15;
      this.scene.restart();
    }
  }

  private endGame() {
    this.gameOver = true;
    this.gameService.updateGameState({ score: this.score, gameStatus: 'pacman_gameover' });
  }
}

@Component({
  selector: 'app-pacman',
  standalone: true,
  imports: [],
  template: `
    <div class="pacman-wrapper">
      <div id="pacman-container"></div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: #1a1a2e;
    }
    .pacman-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    #pacman-container {
      display: flex;
      justify-content: center;
      align-items: center;
    }
    #pacman-container canvas {
      display: block;
      margin: auto;
    }
  `]
})
export class PacmanComponent implements OnInit, OnDestroy, AfterViewInit {
  private phaserGame!: Phaser.Game;
  private gameSubscription!: Subscription;

  constructor(
    private elementRef: ElementRef,
    private gameService: GameService
  ) {}

  ngOnInit(): void {
    this.gameSubscription = this.gameService.gameState$.subscribe(() => {});
  }

  ngAfterViewInit(): void {
    this.initializePhaserGame();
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
    const gameWidth = MAP_WIDTH * TILE_SIZE;
    const gameHeight = MAP_HEIGHT * TILE_SIZE + 60;
    
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: gameWidth,
      height: gameHeight,
      parent: this.elementRef.nativeElement.querySelector('#pacman-container') as HTMLElement,
      scale: {
        mode: Phaser.Scale.NONE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [new ChickenPacScene(this.gameService)],
      backgroundColor: '#1a1a2e'
    };

    this.phaserGame = new Phaser.Game(config);
  }
}
