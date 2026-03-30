import { Injectable } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { getDatabase, ref, push, get, Database } from 'firebase/database';

export interface FirebaseLeaderboardEntry {
  name: string;
  score: number;
  round: number;
  date: string;
  timestamp: number;
}

const firebaseConfig = {
  databaseURL: 'https://chicken-hunt-3f1cd-default-rtdb.firebaseio.com'
};

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private app: FirebaseApp;
  private db: Database;

  constructor() {
    this.app = initializeApp(firebaseConfig);
    this.db = getDatabase(this.app);
  }

  async addScore(name: string, score: number, round: number): Promise<number> {
    const entry: FirebaseLeaderboardEntry = {
      name: name.trim().toUpperCase().slice(0, 12),
      score,
      round,
      date: new Date().toLocaleDateString('es-CL'),
      timestamp: Date.now()
    };

    const leaderboardRef = ref(this.db, 'leaderboard');
    await push(leaderboardRef, entry);

    // Get rank position
    const position = await this.getRankPosition(score);
    return position;
  }

  async getTopScores(limit: number = 100): Promise<FirebaseLeaderboardEntry[]> {
    try {
      const leaderboardRef = ref(this.db, 'leaderboard');
      const snapshot = await get(leaderboardRef);

      if (!snapshot.exists()) return [];

      const entries: FirebaseLeaderboardEntry[] = [];
      snapshot.forEach((child) => {
        entries.push(child.val() as FirebaseLeaderboardEntry);
      });

      // Sort descending by score and limit results
      return entries.sort((a, b) => b.score - a.score).slice(0, limit);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      return [];
    }
  }

  async getRankPosition(score: number): Promise<number> {
    const entries = await this.getTopScores(100);
    const position = entries.filter(e => e.score > score).length + 1;
    return position;
  }
}
