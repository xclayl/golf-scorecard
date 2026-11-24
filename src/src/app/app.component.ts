import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Player {
  id: number;
  name: string;
  scores: number[];
}

interface SavedGame {
  screen: 'setup' | 'play' | 'results';
  players: Player[];
  hole: number;
}

const STORAGE_KEY = 'greenway-mini-golf-game';
const HOLE_PARS = [2, 3, 2, 3, 2, 3];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent {
  screen: SavedGame['screen'] = 'setup';
  players: Player[] = [this.newPlayer(1), this.newPlayer(2)];
  hole = 0;
  nextId = 3;

  constructor() {
    this.restoreGame();
  }

  get par(): number { return HOLE_PARS[this.hole] ?? 2; }
  get completedHoles(): number { return this.screen === 'results' ? HOLE_PARS.length : this.hole; }
  get canStartGame(): boolean { return this.players.some(player => player.name.trim().length > 0); }
  get sortedPlayers(): Player[] {
    return [...this.players].sort((a, b) => this.total(a) - this.total(b));
  }

  addPlayer(): void {
    if (this.players.length >= 8) return;
    this.players = [...this.players, this.newPlayer(this.nextId++)];
    this.saveGame();
  }

  removePlayer(id: number): void {
    if (this.players.length <= 1) return;
    this.players = this.players.filter(player => player.id !== id);
    this.saveGame();
  }

  startGame(): void {
    const cleaned = this.players.map(player => ({ ...player, name: player.name.trim() }))
      .filter(player => player.name.length > 0);
    if (!cleaned.length) return;
    this.players = cleaned.map(player => ({ ...player, scores: HOLE_PARS.map(() => 0) }));
    this.hole = 0;
    this.screen = 'play';
    this.saveGame();
  }

  changeScore(player: Player, amount: number): void {
    const score = player.scores[this.hole] || this.par;
    player.scores[this.hole] = Math.max(1, score + amount);
    this.saveGame();
  }

  scoreFor(player: Player): number {
    return player.scores[this.hole] || this.par;
  }

  goToHole(offset: number): void {
    this.players.forEach(player => {
      if (!player.scores[this.hole]) player.scores[this.hole] = this.par;
    });
    this.hole = Math.max(0, Math.min(HOLE_PARS.length - 1, this.hole + offset));
    this.saveGame();
  }

  finishGame(): void {
    this.players.forEach(player => {
      for (let i = 0; i < HOLE_PARS.length; i++) {
        if (!player.scores[i]) player.scores[i] = HOLE_PARS[i];
      }
    });
    this.screen = 'results';
    this.saveGame();
  }

  viewResults(): void {
    this.finishGame();
  }

  total(player: Player): number {
    return player.scores.slice(0, this.completedHoles).reduce((sum, score) => sum + (score || 0), 0);
  }

  scoreLabel(player: Player): string {
    const score = this.total(player);
    const par = HOLE_PARS.slice(0, this.completedHoles).reduce((sum, value) => sum + value, 0);
    const difference = score - par;
    return difference === 0 ? 'Even par' : difference < 0 ? `${Math.abs(difference)} under par` : `${difference} over par`;
  }

  newGame(): void {
    this.screen = 'setup';
    this.hole = 0;
    this.players = [this.newPlayer(this.nextId++), this.newPlayer(this.nextId++)];
    this.saveGame();
  }

  private newPlayer(id: number): Player { return { id, name: '', scores: [] }; }

  saveGame(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ screen: this.screen, players: this.players, hole: this.hole }));
    } catch { /* Storage may be unavailable in private browsing. */ }
  }

  private restoreGame(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedGame;
      if (!['setup', 'play', 'results'].includes(saved.screen) || !Array.isArray(saved.players) || saved.players.length > 8) return;
      this.screen = saved.screen;
      this.players = saved.players.map((player, index) => ({
        id: Number.isFinite(player.id) ? player.id : index + 1,
        name: typeof player.name === 'string' ? player.name : '',
        scores: Array.from({ length: HOLE_PARS.length }, (_, hole) => {
          const score = Number(player.scores?.[hole]);
          return Number.isFinite(score) && score >= 1 ? Math.floor(score) : 0;
        })
      }));
      this.hole = Math.max(0, Math.min(HOLE_PARS.length - 1, Math.floor(saved.hole || 0)));
      this.nextId = Math.max(0, ...this.players.map(player => player.id)) + 1;
    } catch { /* Ignore invalid or unavailable saved state. */ }
  }
}
