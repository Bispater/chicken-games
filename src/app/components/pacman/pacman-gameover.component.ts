import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameService } from '../../services/game.service';
import { GameState } from '../../interfaces/game-state.interface';
import { FirebaseService } from '../../services/firebase.service';

@Component({
  selector: 'app-pacman-gameover',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="gameover-container">
      <div class="gameover-content">
        <h1 class="gameover-title">GAME OVER</h1>

        <div class="score-block">
          <span class="score-label">PUNTUACIÓN CHICKEN PAC</span>
          <span class="score-value">{{ gameState.score }}</span>
        </div>

        @if (!saved) {
          <div class="name-input-block">
            <label class="name-label">Tu nombre para el ranking:</label>
            <div class="name-row">
              <input type="text" [(ngModel)]="playerName" placeholder="NOMBRE" maxlength="12" class="name-input" (keyup.enter)="saveScore()" [disabled]="saving" />
              <button class="btn-save" (click)="saveScore()" [disabled]="saving">{{ saving ? '...' : 'OK' }}</button>
            </div>
          </div>
        } @else {
          <div class="saved-msg">¡Guardado! Posición #{{ rankPosition }}</div>
        }

        <div class="gameover-buttons">
          <button class="btn-play" (click)="playAgain()">JUGAR DE NUEVO</button>
          <button class="btn-menu" (click)="backToMenu()">MENÚ PRINCIPAL</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .gameover-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      color: #fff;
      font-family: 'Press Start 2P', 'Courier New', monospace;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .gameover-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      max-width: 500px;
    }
    .gameover-title {
      font-size: 28px;
      color: #FF6B6B;
      text-shadow: 3px 3px 0px #000;
      letter-spacing: 4px;
      margin: 0;
    }
    .score-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      background: rgba(0, 0, 0, 0.6);
      border: 2px solid #FFD700;
      border-radius: 8px;
      padding: 16px 24px;
    }
    .score-label {
      font-size: 10px;
      color: #aaa;
    }
    .score-value {
      font-size: 36px;
      color: #00FF00;
      text-shadow: 0 0 10px #00FF00;
    }
    .name-input-block {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }
    .name-label {
      font-size: 9px;
      color: #aaa;
    }
    .name-row {
      display: flex;
      gap: 8px;
    }
    .name-input {
      flex: 1;
      background: rgba(0, 0, 0, 0.6);
      border: 2px solid #FFD700;
      border-radius: 6px;
      padding: 10px 12px;
      font-family: 'Press Start 2P', monospace;
      font-size: 12px;
      color: #fff;
      outline: none;
      text-transform: uppercase;
    }
    .name-input:focus {
      border-color: #00FF00;
    }
    .btn-save {
      background: #FFD700;
      border: none;
      border-radius: 6px;
      padding: 10px 16px;
      font-family: 'Press Start 2P', monospace;
      font-size: 12px;
      color: #000;
      cursor: pointer;
    }
    .btn-save:hover {
      background: #FFA500;
    }
    .saved-msg {
      font-size: 12px;
      color: #00FF00;
      text-shadow: 0 0 8px rgba(0, 255, 0, 0.4);
    }
    .gameover-buttons {
      display: flex;
      gap: 12px;
      width: 100%;
    }
    .btn-play, .btn-menu {
      flex: 1;
      padding: 14px 16px;
      border: none;
      border-radius: 8px;
      font-family: 'Press Start 2P', monospace;
      font-size: 11px;
      cursor: pointer;
      color: #fff;
    }
    .btn-play {
      background: linear-gradient(135deg, #4ECDC4, #44AF69);
    }
    .btn-play:hover {
      transform: scale(1.03);
    }
    .btn-menu {
      background: linear-gradient(135deg, #FF6B6B, #EE5A24);
    }
    .btn-menu:hover {
      transform: scale(1.03);
    }
  `]
})
export class PacmanGameoverComponent {
  public gameState: GameState;
  public playerName = '';
  public saved = false;
  public saving = false;
  public rankPosition = 0;

  constructor(
    private gameService: GameService,
    private firebaseService: FirebaseService,
    private cdr: ChangeDetectorRef
  ) {
    this.gameState = this.gameService.currentGameState;
  }

  async saveScore(): Promise<void> {
    if (!this.playerName.trim() || this.saving) return;
    this.saving = true;
    this.cdr.detectChanges();

    try {
      this.rankPosition = await this.firebaseService.addScore(
        this.playerName,
        this.gameState.score,
        1 // Pac-Man doesn't have rounds in same way
      );
      this.saved = true;
    } catch (error) {
      console.error('Error saving score:', error);
      this.saved = true;
      this.rankPosition = 0;
    }

    this.saving = false;
    this.cdr.detectChanges();
  }

  playAgain(): void {
    this.gameService.updateGameState({ gameStatus: 'pacman', score: 0 });
    this.cdr.detectChanges();
  }

  backToMenu(): void {
    this.gameService.resetToMenu();
    this.cdr.detectChanges();
  }
}
