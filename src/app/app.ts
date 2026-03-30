import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { GameService } from './services/game.service';
import { GameState } from './interfaces/game-state.interface';
import { MenuComponent } from './components/menu/menu.component';
import { GameComponent } from './components/game/game.component';
import { GameoverComponent } from './components/gameover/gameover.component';
import { PacmanComponent } from './components/pacman/pacman.component';
import { PacmanGameoverComponent } from './components/pacman/pacman-gameover.component';
import { MinesweeperComponent } from './components/minesweeper/minesweeper.component';

@Component({
  selector: 'app-root',
  imports: [CommonModule, MenuComponent, GameComponent, GameoverComponent, PacmanComponent, PacmanGameoverComponent, MinesweeperComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {
  public currentGameState!: GameState;
  private gameSubscription!: Subscription;

  constructor(
    private gameService: GameService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.gameSubscription = this.gameService.gameState$.subscribe(
      (state: GameState) => {
        this.currentGameState = state;
        this.cdr.detectChanges();
      }
    );
  }

  ngOnDestroy(): void {
    if (this.gameSubscription) {
      this.gameSubscription.unsubscribe();
    }
  }
}
