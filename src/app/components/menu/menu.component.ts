import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../../services/game.service';
import { LeaderboardService, LeaderboardEntry, Prize } from '../../services/leaderboard.service';
import { FirebaseService, FirebaseLeaderboardEntry } from '../../services/firebase.service';

@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent {
  readonly Infinity = Infinity;
  activeView: 'main' | 'leaderboard' | 'prizes' = 'main';
  leaderboard: FirebaseLeaderboardEntry[] = [];
  topThree: FirebaseLeaderboardEntry[] = [];
  restOfLeaderboard: FirebaseLeaderboardEntry[] = [];
  prizes: Prize[] = [];
  loadingLeaderboard = false;

  constructor(
    private gameService: GameService,
    private leaderboardService: LeaderboardService,
    private firebaseService: FirebaseService,
    private cdr: ChangeDetectorRef
  ) {
    this.prizes = this.leaderboardService.prizes;
  }

  startGame(): void {
    this.gameService.startGame();
    this.cdr.detectChanges();
  }

  startPacman(): void {
    this.gameService.updateGameState({ gameStatus: 'pacman', score: 0 });
    this.cdr.detectChanges();
  }

  startMinesweeper(): void {
    this.gameService.updateGameState({ gameStatus: 'minesweeper', score: 0 });
    this.cdr.detectChanges();
  }

  async showLeaderboard(): Promise<void> {
    this.activeView = 'leaderboard';
    this.loadingLeaderboard = true;
    this.cdr.detectChanges();

    try {
      this.leaderboard = await this.firebaseService.getTopScores(100);
      this.topThree = this.leaderboard.slice(0, 3);
      this.restOfLeaderboard = this.leaderboard.slice(3);
    } catch (error) {
      console.error('Error loading leaderboard:', error);
      // Fallback to local
      const local = this.leaderboardService.getLeaderboard();
      this.leaderboard = local.map(e => ({ ...e, timestamp: 0 }));
      this.topThree = this.leaderboard.slice(0, 3);
      this.restOfLeaderboard = this.leaderboard.slice(3);
    }

    this.loadingLeaderboard = false;
    this.cdr.detectChanges();
  }

  showPrizes(): void {
    this.activeView = 'prizes';
    this.cdr.detectChanges();
  }

  backToMain(): void {
    this.activeView = 'main';
    this.cdr.detectChanges();
  }
}
