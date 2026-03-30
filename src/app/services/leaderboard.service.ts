import { Injectable } from '@angular/core';

export interface LeaderboardEntry {
  name: string;
  score: number;
  round: number;
  date: string;
}

export interface Prize {
  minScore: number;
  maxScore: number;
  title: string;
  description: string;
  discount: string;
  icon: string;
}

@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private readonly STORAGE_KEY = 'chicken_hunt_leaderboard';
  private readonly MAX_ENTRIES = 10;

  readonly prizes: Prize[] = [
    {
      minScore: 0,
      maxScore: 999,
      title: 'Participación',
      description: '¡Gracias por jugar!',
      discount: '5% OFF en tu próxima compra',
      icon: '🎟️'
    },
    {
      minScore: 1000,
      maxScore: 2999,
      title: 'Cazador Novato',
      description: 'Vas por buen camino',
      discount: '10% OFF en cualquier combo',
      icon: '🥉'
    },
    {
      minScore: 3000,
      maxScore: 5999,
      title: 'Cazador Experto',
      description: '¡Buena puntería!',
      discount: '15% OFF en tu pedido',
      icon: '🥈'
    },
    {
      minScore: 6000,
      maxScore: 11999,
      title: 'Cazador Maestro',
      description: '¡Impresionante!',
      discount: '20% OFF + bebida gratis',
      icon: '🥇'
    },
    {
      minScore: 12000,
      maxScore: 19999,
      title: 'Leyenda del Pollo',
      description: '¡Eres increíble!',
      discount: '25% OFF + postre gratis',
      icon: '🏆'
    },
    {
      minScore: 20000,
      maxScore: Infinity,
      title: 'Rey del Pollo',
      description: '¡LEGENDARIO! 🐔👑',
      discount: '🍔 ¡HAMBURGUESA GRATIS!',
      icon: '👑'
    }
  ];

  getLeaderboard(): LeaderboardEntry[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  addEntry(name: string, score: number, round: number): number {
    const entries = this.getLeaderboard();
    const entry: LeaderboardEntry = {
      name: name.trim().toUpperCase(),
      score,
      round,
      date: new Date().toLocaleDateString('es-CL')
    };
    entries.push(entry);
    entries.sort((a, b) => b.score - a.score);
    const trimmed = entries.slice(0, this.MAX_ENTRIES);
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed.findIndex(e => e === entry) + 1;
  }

  getPrizeForScore(score: number): Prize {
    return this.prizes.find(p => score >= p.minScore && score <= p.maxScore) || this.prizes[0];
  }

  isTopScore(score: number): boolean {
    const entries = this.getLeaderboard();
    if (entries.length < this.MAX_ENTRIES) return true;
    return score > entries[entries.length - 1].score;
  }
}
