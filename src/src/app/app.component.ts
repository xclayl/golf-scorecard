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
  holePars?: number[];
}

const STORAGE_KEY = 'greenway-mini-golf-game';
const HOLE_PARS = [2, 3, 2, 3, 2, 3];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  screen: SavedGame['screen'] = 'setup';
  players: Player[] = [this.newPlayer(1), this.newPlayer(2)];
  hole = 0;
  holePars = [HOLE_PARS[0]];
  nextId = 3;

  constructor() {
    this.restoreGame();
  }

  get par(): number { return this.holePars[this.hole] ?? this.defaultPar(this.hole); }
  get completedHoles(): number { return this.screen === 'results' ? this.holePars.length : this.hole; }
  get totalPar(): number { return this.holePars.slice(0, this.completedHoles).reduce((sum, value) => sum + value, 0); }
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
    this.players = cleaned.map(player => ({ ...player, scores: [] }));
    this.hole = 0;
    this.holePars = [this.defaultPar(0)];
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

  changePar(amount: number): void {
    this.holePars[this.hole] = Math.max(1, this.par + amount);
    this.saveGame();
  }

  goToHole(offset: number): void {
    this.players.forEach(player => {
      if (!player.scores[this.hole]) player.scores[this.hole] = this.par;
    });
    this.hole = Math.max(0, this.hole + offset);
    while (this.holePars.length <= this.hole) this.holePars.push(this.defaultPar(this.holePars.length));
    this.saveGame();
  }

  finishGame(): void {
    while (this.holePars.length <= this.hole) this.holePars.push(this.defaultPar(this.holePars.length));
    this.players.forEach(player => {
      for (let i = 0; i < this.holePars.length; i++) {
        if (!player.scores[i]) player.scores[i] = this.holePars[i];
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


  newGame(): void {
    this.screen = 'setup';
    this.hole = 0;
    this.holePars = [this.defaultPar(0)];
    this.players = [this.newPlayer(this.nextId++), this.newPlayer(this.nextId++)];
    this.saveGame();
  }

  private newPlayer(id: number): Player { return { id, name: '', scores: [] }; }

  private defaultPar(hole: number): number { return HOLE_PARS[hole % HOLE_PARS.length]; }

  saveGame(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ screen: this.screen, players: this.players, hole: this.hole, holePars: this.holePars }));
    } catch { /* Storage may be unavailable in private browsing. */ }
  }

  private restoreGame(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedGame;
      if (!['setup', 'play', 'results'].includes(saved.screen) || !Array.isArray(saved.players) || saved.players.length < 1 || saved.players.length > 8) return;
      this.screen = saved.screen;
      const restoredHole = Number.isFinite(saved.hole) ? Math.max(0, Math.floor(saved.hole)) : 0;
      const savedHole = saved.screen === 'results' && !Array.isArray(saved.holePars) ? HOLE_PARS.length - 1 : restoredHole;
      const savedScores = saved.players.map(player => Array.isArray(player.scores) ? player.scores : []);
      const storedPars = Array.isArray(saved.holePars) ? saved.holePars : null;
      const holeCount = Math.max(storedPars?.length ?? HOLE_PARS.length, savedHole + 1, ...savedScores.map(scores => scores.length));
      this.holePars = Array.from({ length: holeCount }, (_, hole) => {
        const par = Number(storedPars?.[hole]);
        return Number.isFinite(par) && par >= 1 ? Math.floor(par) : this.defaultPar(hole);
      });
      this.players = saved.players.map((player, index) => ({
        id: Number.isFinite(player.id) ? player.id : index + 1,
        name: typeof player.name === 'string' ? player.name : '',
        scores: Array.from({ length: holeCount }, (_, hole) => {
          const score = Number(savedScores[index][hole]);
          return Number.isFinite(score) && score >= 1 ? Math.floor(score) : 0;
        })
      }));
      this.hole = Math.min(holeCount - 1, savedHole);
      this.nextId = Math.max(0, ...this.players.map(player => player.id)) + 1;
    } catch { /* Ignore invalid or unavailable saved state. */ }
  }
}
