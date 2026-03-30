export interface GameState {
  score: number;
  shotsRemaining: number;
  round: number;
  chickensHit: number;
  chickensMissed: number;
  chickensPerRound: number;
  lives: number;
  timeRemaining: number;
  isPaused: boolean;
  gameStatus: 'menu' | 'playing' | 'gameover' | 'paused' | 'pacman' | 'pacman_gameover' | 'minesweeper';
  highScore: number;
}
