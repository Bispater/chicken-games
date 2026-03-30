import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameService } from '../../services/game.service';

interface Cell {
  isChicken: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacentChickens: number;
  isExploded: boolean;
}

type Difficulty = 'easy' | 'medium' | 'hard';

@Component({
  selector: 'app-minesweeper',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="minesweeper-container">
      <!-- Intro Screen -->
      <div class="intro-screen" *ngIf="!gameStarted">
        <h1 class="title">🐔 CHICKEN SWEEP 🐔</h1>
        <p class="subtitle">by Chicken Love You</p>
        
        <div class="character-preview">
          <img src="assets/character.png" alt="Character" class="char-img">
        </div>

        <div class="rules-box">
          <h3>📋 REGLAS</h3>
          <ul>
            <li>🖱️ Click izquierdo para revelar</li>
            <li>🚩 Click derecho para marcar</li>
            <li>🐔 Evita los pollos escondidos</li>
            <li>🔢 Los números indican pollos cercanos</li>
            <li>🏆 Revela todas las celdas seguras</li>
          </ul>
        </div>

        <div class="difficulty-selector">
          <h3>🎮 DIFICULTAD</h3>
          <div class="difficulty-buttons">
            <button 
              *ngFor="let diff of difficulties" 
              [class.selected]="selectedDifficulty === diff.key"
              (click)="selectedDifficulty = diff.key"
              class="diff-btn">
              {{ diff.label }}<br>
              <small>{{ diff.size }}</small>
            </button>
          </div>
        </div>

        <button class="start-btn" (click)="startGame()">▶ START</button>
        <button class="back-btn-intro" (click)="backToMenu()">← VOLVER AL MENÚ</button>
      </div>

      <!-- Game Screen -->
      <div class="game-screen" *ngIf="gameStarted">
        <div class="game-header">
          <button class="back-btn-small" (click)="backToMenu()">←</button>
          <div class="stats">
            <span class="chickens">🐔 {{ remainingChickens }}</span>
            <span class="timer">⏱️ {{ timeElapsed }}s</span>
          </div>
          <button class="restart-btn" (click)="restartGame()">🔄</button>
        </div>

        <!-- Game Over Banner -->
        <div class="game-result-banner" *ngIf="gameOver">
          <span *ngIf="isWin" class="win-text">🏆 ¡GANASTE!</span>
          <span *ngIf="!isWin" class="lose-text">💥 ¡BOOM!</span>
        </div>

        <div class="grid-container">
          <div 
            class="grid" 
            [style.grid-template-columns]="'repeat(' + cols + ', 1fr)'"
            [class.medium-cells]="cols === 12"
            [class.small-cells]="cols > 12">
            <div 
              *ngFor="let cell of grid; let i = index"
              class="cell"
              [class.revealed]="cell.isRevealed"
              [class.flagged]="cell.isFlagged"
              [class.chicken]="cell.isRevealed && cell.isChicken"
              [class.exploded]="cell.isExploded"
              [attr.data-adjacent]="cell.adjacentChickens"
              (click)="revealCell(i)"
              (contextmenu)="toggleFlag(i, $event)">
              <span *ngIf="cell.isFlagged && !cell.isRevealed">🚩</span>
              <span *ngIf="cell.isRevealed && cell.isChicken && cell.isExploded" class="exploded-chicken">🐔❌</span>
              <span *ngIf="cell.isRevealed && cell.isChicken && !cell.isExploded">🐔</span>
              <span *ngIf="cell.isRevealed && !cell.isChicken && cell.adjacentChickens > 0" 
                    [class]="'num-' + cell.adjacentChickens">
                {{ cell.adjacentChickens }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .minesweeper-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      font-family: 'Press Start 2P', 'Courier New', monospace;
      color: white;
    }

    /* Intro Screen */
    .intro-screen {
      text-align: center;
      padding: 20px;
      max-width: 500px;
    }

    .title {
      font-size: 28px;
      color: #FFD700;
      margin-bottom: 5px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    }

    .subtitle {
      font-size: 10px;
      color: #FF6B6B;
      margin-bottom: 20px;
    }

    .character-preview {
      margin: 20px 0;
    }

    .char-img {
      width: 80px;
      height: auto;
      image-rendering: pixelated;
    }

    .rules-box {
      background: rgba(0,0,0,0.5);
      border: 2px solid #FFD700;
      border-radius: 10px;
      padding: 15px;
      margin: 20px 0;
      text-align: left;
    }

    .rules-box h3 {
      color: #FFD700;
      font-size: 12px;
      margin-bottom: 10px;
      text-align: center;
    }

    .rules-box ul {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .rules-box li {
      font-size: 9px;
      margin: 8px 0;
      line-height: 1.4;
    }

    .difficulty-selector {
      margin: 20px 0;
    }

    .difficulty-selector h3 {
      font-size: 12px;
      color: #FFD700;
      margin-bottom: 15px;
    }

    .difficulty-buttons {
      display: flex;
      gap: 10px;
      justify-content: center;
    }

    .diff-btn {
      background: #333;
      border: 2px solid #555;
      color: white;
      padding: 12px 20px;
      font-family: inherit;
      font-size: 10px;
      cursor: pointer;
      border-radius: 8px;
      transition: all 0.2s;
    }

    .diff-btn:hover {
      border-color: #FFD700;
    }

    .diff-btn.selected {
      background: #FFD700;
      color: #000;
      border-color: #FFD700;
    }

    .diff-btn small {
      font-size: 8px;
      opacity: 0.7;
    }

    .start-btn {
      background: #00AA00;
      border: none;
      color: white;
      padding: 15px 50px;
      font-family: inherit;
      font-size: 16px;
      cursor: pointer;
      border-radius: 10px;
      margin: 20px 0 10px;
      transition: background 0.2s;
    }

    .start-btn:hover {
      background: #00DD00;
    }

    .back-btn-intro {
      display: block;
      background: none;
      border: none;
      color: #888;
      font-family: inherit;
      font-size: 10px;
      cursor: pointer;
      margin: 15px auto 0;
    }

    .back-btn-intro:hover {
      color: white;
    }

    .game-result-banner {
      padding: 10px 30px;
      margin-bottom: 10px;
      border-radius: 8px;
      font-size: 16px;
      animation: pulse 0.5s ease-in-out;
    }

    .win-text {
      color: #00FF00;
    }

    .lose-text {
      color: #FF4444;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    /* Game Screen */
    .game-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 10px;
      max-height: 100vh;
    }

    .game-header {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 15px;
      padding: 10px 20px;
      background: rgba(0,0,0,0.5);
      border-radius: 10px;
    }

    .back-btn-small {
      background: none;
      border: 2px solid #666;
      color: #888;
      width: 35px;
      height: 35px;
      font-size: 16px;
      cursor: pointer;
      border-radius: 5px;
    }

    .back-btn-small:hover {
      border-color: #FFD700;
      color: #FFD700;
    }

    .stats {
      display: flex;
      gap: 25px;
      font-size: 14px;
    }

    .chickens { color: #FF6B6B; }
    .timer { color: #00FF00; }

    .restart-btn {
      background: #333;
      border: 2px solid #555;
      width: 35px;
      height: 35px;
      font-size: 16px;
      cursor: pointer;
      border-radius: 5px;
    }

    .restart-btn:hover {
      border-color: #FFD700;
    }

    .grid-container {
      overflow: auto;
      max-height: calc(100vh - 120px);
      padding: 10px;
    }

    .grid {
      display: grid;
      gap: 2px;
      background: #333;
      padding: 5px;
      border-radius: 5px;
    }

    .cell {
      width: 50px;
      height: 50px;
      background: #4a5568;
      border: 2px solid #718096;
      border-radius: 6px;
      display: flex;
      justify-content: center;
      align-items: center;
      cursor: pointer;
      font-size: 20px;
      transition: all 0.1s;
      user-select: none;
    }

    .medium-cells .cell {
      width: 42px;
      height: 42px;
      font-size: 16px;
    }

    .small-cells .cell {
      width: 35px;
      height: 35px;
      font-size: 14px;
    }

    .cell:hover:not(.revealed) {
      background: #5a6578;
      border-color: #FFD700;
    }

    .cell.revealed {
      background: #2d3748;
      border-color: #2d3748;
      cursor: default;
    }

    .cell.chicken {
      background: #992222;
    }

    .cell.exploded {
      background: #FF4444;
      animation: explode 0.3s ease-out;
      border: 3px solid #FF0000;
    }

    .exploded-chicken {
      font-size: 14px;
    }

    @keyframes explode {
      0% { transform: scale(1); }
      50% { transform: scale(1.2); }
      100% { transform: scale(1); }
    }

    .cell.flagged {
      background: #4a5568;
    }

    .num-1 { color: #3B82F6; }
    .num-2 { color: #10B981; }
    .num-3 { color: #EF4444; }
    .num-4 { color: #8B5CF6; }
    .num-5 { color: #F59E0B; }
    .num-6 { color: #06B6D4; }
    .num-7 { color: #000; }
    .num-8 { color: #6B7280; }

    .stats {
      min-width: 200px;
    }
  `]
})
export class MinesweeperComponent implements OnInit, OnDestroy {
  grid: Cell[] = [];
  rows = 8;
  cols = 8;
  totalChickens = 10;
  remainingChickens = 10;
  gameStarted = false;
  gameOver = false;
  isWin = false;
  timeElapsed = 0;
  timerInterval: any;
  selectedDifficulty: Difficulty = 'easy';
  firstClick = true;

  difficulties = [
    { key: 'easy' as Difficulty, label: 'FÁCIL', size: '8x8 · 10🐔' },
    { key: 'medium' as Difficulty, label: 'MEDIO', size: '12x12 · 25🐔' },
    { key: 'hard' as Difficulty, label: 'DIFÍCIL', size: '16x16 · 50🐔' }
  ];

  private sounds: HTMLAudioElement[] = [];

  constructor(
    private gameService: GameService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSounds();
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private loadSounds(): void {
    const soundFiles = [
      'assets/sounds/bawk.mp3',
      'assets/sounds/bawk2.mp3',
      'assets/sounds/bawk3.mp3'
    ];
    soundFiles.forEach(file => {
      const audio = new Audio(file);
      audio.volume = 0.5;
      this.sounds.push(audio);
    });
  }

  private playRandomSound(): void {
    if (this.sounds.length > 0) {
      const sound = this.sounds[Math.floor(Math.random() * this.sounds.length)];
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  }

  getDifficultyLabel(): string {
    return this.difficulties.find(d => d.key === this.selectedDifficulty)?.label || '';
  }

  startGame(): void {
    switch (this.selectedDifficulty) {
      case 'easy':
        this.rows = 8;
        this.cols = 8;
        this.totalChickens = 10;
        break;
      case 'medium':
        this.rows = 12;
        this.cols = 12;
        this.totalChickens = 25;
        break;
      case 'hard':
        this.rows = 16;
        this.cols = 16;
        this.totalChickens = 50;
        break;
    }

    this.remainingChickens = this.totalChickens;
    this.gameStarted = true;
    this.gameOver = false;
    this.isWin = false;
    this.timeElapsed = 0;
    this.firstClick = true;
    this.initGrid();
    this.cdr.detectChanges();
  }

  restartGame(): void {
    this.stopTimer();
    this.startGame();
  }

  private initGrid(): void {
    this.grid = [];
    const total = this.rows * this.cols;
    
    for (let i = 0; i < total; i++) {
      this.grid.push({
        isChicken: false,
        isRevealed: false,
        isFlagged: false,
        adjacentChickens: 0,
        isExploded: false
      });
    }
  }

  private placeChickens(excludeIndex: number): void {
    const total = this.rows * this.cols;
    const excludeArea = this.getNeighborIndices(excludeIndex);
    excludeArea.push(excludeIndex);

    let placed = 0;
    while (placed < this.totalChickens) {
      const idx = Math.floor(Math.random() * total);
      if (!this.grid[idx].isChicken && !excludeArea.includes(idx)) {
        this.grid[idx].isChicken = true;
        placed++;
      }
    }

    this.calculateAdjacentCounts();
  }

  private calculateAdjacentCounts(): void {
    for (let i = 0; i < this.grid.length; i++) {
      if (!this.grid[i].isChicken) {
        const neighbors = this.getNeighborIndices(i);
        this.grid[i].adjacentChickens = neighbors.filter(n => this.grid[n].isChicken).length;
      }
    }
  }

  private getNeighborIndices(index: number): number[] {
    const row = Math.floor(index / this.cols);
    const col = index % this.cols;
    const neighbors: number[] = [];

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
          neighbors.push(nr * this.cols + nc);
        }
      }
    }
    return neighbors;
  }

  revealCell(index: number): void {
    if (this.gameOver || this.grid[index].isRevealed || this.grid[index].isFlagged) {
      return;
    }

    if (this.firstClick) {
      this.firstClick = false;
      this.placeChickens(index);
      this.startTimer();
    }

    const cell = this.grid[index];
    cell.isRevealed = true;

    if (cell.isChicken) {
      cell.isExploded = true;
      this.playRandomSound();
      this.endGame(false);
      return;
    }

    if (cell.adjacentChickens === 0) {
      this.revealAdjacentEmpty(index);
    }

    this.checkWin();
    this.cdr.detectChanges();
  }

  private revealAdjacentEmpty(index: number): void {
    const neighbors = this.getNeighborIndices(index);
    for (const n of neighbors) {
      if (!this.grid[n].isRevealed && !this.grid[n].isFlagged) {
        this.grid[n].isRevealed = true;
        if (this.grid[n].adjacentChickens === 0) {
          this.revealAdjacentEmpty(n);
        }
      }
    }
  }

  toggleFlag(index: number, event: Event): void {
    event.preventDefault();
    if (this.gameOver || this.grid[index].isRevealed) return;

    this.grid[index].isFlagged = !this.grid[index].isFlagged;
    this.remainingChickens += this.grid[index].isFlagged ? -1 : 1;
    this.cdr.detectChanges();
  }

  private checkWin(): void {
    const nonChickenCells = this.grid.filter(c => !c.isChicken);
    const allRevealed = nonChickenCells.every(c => c.isRevealed);
    if (allRevealed) {
      this.endGame(true);
    }
  }

  private endGame(win: boolean): void {
    this.gameOver = true;
    this.isWin = win;
    this.stopTimer();

    if (!win) {
      this.grid.forEach(cell => {
        if (cell.isChicken) cell.isRevealed = true;
      });
    }

    this.cdr.detectChanges();
  }

  private startTimer(): void {
    this.timerInterval = setInterval(() => {
      this.timeElapsed++;
      this.cdr.detectChanges();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  backToMenu(): void {
    this.stopTimer();
    this.gameService.resetToMenu();
  }
}
