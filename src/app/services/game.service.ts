import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { GameState } from '../interfaces/game-state.interface';

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private initialState: GameState = {
    score: 0,
    shotsRemaining: 3,
    round: 1,
    chickensHit: 0,
    chickensMissed: 0,
    chickensPerRound: 5,
    lives: 3,
    timeRemaining: 60,
    isPaused: false,
    gameStatus: 'menu',
    highScore: 0
  };

  private gameStateSubject = new BehaviorSubject<GameState>(this.initialState);
  public gameState$ = this.gameStateSubject.asObservable();

  constructor() {
    const savedHighScore = localStorage.getItem('chickenHuntHighScore');
    if (savedHighScore) {
      this.initialState.highScore = parseInt(savedHighScore, 10);
      this.gameStateSubject.next({ ...this.initialState });
    }
  }

  get currentGameState(): GameState {
    return this.gameStateSubject.getValue();
  }

  updateGameState(updates: Partial<GameState>): void {
    const currentState = this.currentGameState;
    const newState = { ...currentState, ...updates };

    if (newState.score < 0) newState.score = 0;

    if (newState.score > newState.highScore) {
      newState.highScore = newState.score;
      localStorage.setItem('chickenHuntHighScore', newState.highScore.toString());
    }

    this.gameStateSubject.next(newState);
  }

  startGame(): void {
    this.updateGameState({
      score: 0,
      shotsRemaining: 3,
      round: 1,
      chickensHit: 0,
      chickensMissed: 0,
      chickensPerRound: 5,
      gameStatus: 'playing'
    });
  }

  endGame(): void {
    this.updateGameState({ gameStatus: 'gameover' });
  }

  resetToMenu(): void {
    this.updateGameState({
      ...this.initialState,
      highScore: this.currentGameState.highScore,
      gameStatus: 'menu'
    });
  }

  chickenHit(): void {
    const state = this.currentGameState;
    this.updateGameState({
      score: state.score + 100,
      chickensHit: state.chickensHit + 1
    });
  }

  chickenEscaped(): void {
    const state = this.currentGameState;
    if (state.gameStatus !== 'playing') return;
    const newMissed = state.chickensMissed + 1;
    this.updateGameState({ chickensMissed: newMissed });
    if (newMissed >= 3) {
      setTimeout(() => {
        if (this.currentGameState.gameStatus === 'playing') {
          this.endGame();
        }
      }, 800);
    }
  }

  shotMissed(): void {
    const state = this.currentGameState;
    const newShots = Math.max(0, state.shotsRemaining - 1);
    this.updateGameState({
      score: state.score - 25,
      shotsRemaining: newShots
    });
  }

  reloadShots(): void {
    this.updateGameState({ shotsRemaining: this.getShotsForRound() });
  }

  getShotsForRound(): number {
    return this.currentGameState.round >= 10 ? 2 : 3;
  }

  nextRound(): void {
    const state = this.currentGameState;
    const newRound = state.round + 1;
    this.updateGameState({ round: newRound });
    this.updateGameState({
      chickensHit: 0,
      chickensMissed: 0,
      shotsRemaining: this.getShotsForRound(),
      chickensPerRound: Math.min(5 + newRound - 1, 12)
    });
  }

  getChickenSpeed(): number {
    const state = this.currentGameState;
    return 220 + (state.round - 1) * 50;
  }
}
