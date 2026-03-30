import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameService } from '../../services/game.service';
import { GameState } from '../../interfaces/game-state.interface';
import { LeaderboardService, Prize } from '../../services/leaderboard.service';
import { FirebaseService } from '../../services/firebase.service';

@Component({
  selector: 'app-gameover',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gameover.component.html',
  styleUrls: ['./gameover.component.css']
})
export class GameoverComponent {
  public gameState: GameState;
  public prize: Prize;
  public playerName = '';
  public saved = false;
  public saving = false;
  public rankPosition = 0;

  constructor(
    private gameService: GameService,
    private leaderboardService: LeaderboardService,
    private firebaseService: FirebaseService,
    private cdr: ChangeDetectorRef
  ) {
    this.gameState = this.gameService.currentGameState;
    this.prize = this.leaderboardService.getPrizeForScore(this.gameState.score);
  }

  async saveScore(): Promise<void> {
    if (!this.playerName.trim() || this.saving) return;
    this.saving = true;
    this.cdr.detectChanges();

    try {
      // Save to Firebase
      this.rankPosition = await this.firebaseService.addScore(
        this.playerName,
        this.gameState.score,
        this.gameState.round
      );

      // Also save locally
      this.leaderboardService.addEntry(
        this.playerName,
        this.gameState.score,
        this.gameState.round
      );

      this.saved = true;
    } catch (error) {
      console.error('Error saving score:', error);
      // Fallback to local only
      this.rankPosition = this.leaderboardService.addEntry(
        this.playerName,
        this.gameState.score,
        this.gameState.round
      );
      this.saved = true;
    }

    this.saving = false;
    this.cdr.detectChanges();
  }

  playAgain(): void {
    this.gameService.startGame();
    this.cdr.detectChanges();
  }

  backToMenu(): void {
    this.gameService.resetToMenu();
    this.cdr.detectChanges();
  }
}
