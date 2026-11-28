import { Injectable } from '@angular/core';

export interface Player {
  id: number;
  name: string;
  scores: number[];
}

interface SavedGame {
  screen: 'setup' | 'play' | 'results';
  players: Player[];
  hole: number;
  gameFinished?: boolean;
}

const STORAGE_KEY = 'greenway-mini-golf-game';
const HOLE_LIMIT = 18;

@Injectable({ providedIn: 'root' })
export class GameService {
  screen: SavedGame['screen'] = 'setup';
  players: Player[] = [this.newPlayer(1), this.newPlayer(2)];
  hole = 0;
  gameFinished = false;
  readonly holeLimit = HOLE_LIMIT;
  nextId = 3;

  constructor() {
    this.restoreGame();
  }

  get completedHoles(): number {
    if (this.screen !== 'results') return this.hole;
    const holeCount = Math.max(this.hole + 1, ...this.players.map(player => player.scores.length));
    const lastHole = holeCount - 1;
    return this.players.every(player => (player.scores[lastHole] ?? 0) === 0) ? lastHole : holeCount;
  }
  get completedHoleNumbers(): number[] { return Array.from({ length: this.completedHoles }, (_, index) => index); }
  get canStartGame(): boolean { return this.players.some(player => player.name.trim().length > 0); }
  get isLastHole(): boolean { return this.hole >= this.holeLimit - 1; }
  get canFinishGame(): boolean { return this.players.every(player => this.scoreFor(player) > 0); }
  get canAdvance(): boolean { return !this.isLastHole && this.players.every(player => this.scoreFor(player) > 0); }
  get sortedPlayers(): Player[] {
    return [...this.players].sort((a, b) => this.total(a) - this.total(b));
  }
  get puttingOrder(): Player[] {
    const order = [...this.players];
    for (let hole = 0; hole < this.hole; hole++) {
      const previousOrder = new Map(order.map((player, index) => [player.id, index]));
      order.sort((a, b) => {
        const scoreDifference = (a.scores[hole] ?? 0) - (b.scores[hole] ?? 0);
        return scoreDifference || previousOrder.get(a.id)! - previousOrder.get(b.id)!;
      });
    }
    return order;
  }

  puttingTurn(player: Player): string {
    const position = this.puttingOrder.findIndex(candidate => candidate.id === player.id) + 1;
    const lastTwoDigits = position % 100;
    const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13 ? 'th' :
      position % 10 === 1 ? 'st' : position % 10 === 2 ? 'nd' : position % 10 === 3 ? 'rd' : 'th';
    return `${position}${suffix}`;
  }

  addPlayer(): void {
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
    this.players = cleaned.map(player => ({ ...player, scores: [0] }));
    this.hole = 0;
    this.gameFinished = false;
    this.screen = 'play';
    this.saveGame();
  }

  changeScore(player: Player, amount: number): void {
    const score = this.scoreFor(player);
    player.scores[this.hole] = Math.max(0, score + amount);
    this.saveGame();
  }

  scoreFor(player: Player): number {
    return player.scores[this.hole] ?? 0;
  }

  goToHole(offset: number): void {
    if (offset > 0 && !this.canAdvance) return;
    this.hole = Math.min(this.holeLimit - 1, Math.max(0, this.hole + offset));
    this.saveGame();
  }

  finishGame(): void {
    this.gameFinished = true;
    this.screen = 'results';
    this.saveGame();
  }

  viewTotals(): void {
    this.gameFinished = false;
    this.screen = 'results';
    this.saveGame();
  }

  returnToPlay(): void {
    this.screen = 'play';
    this.saveGame();
  }

  total(player: Player): number {
    return player.scores.slice(0, this.completedHoles).reduce((sum, score) => sum + (score || 0), 0);
  }

  newGame(): void {
    this.screen = 'setup';
    this.hole = 0;
    this.gameFinished = false;
    this.players = [this.newPlayer(this.nextId++), this.newPlayer(this.nextId++)];
    this.saveGame();
  }

  saveGame(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ screen: this.screen, players: this.players, hole: this.hole, gameFinished: this.gameFinished }));
    } catch { /* Storage may be unavailable in private browsing. */ }
  }

  private newPlayer(id: number): Player { return { id, name: '', scores: [] }; }

  private restoreGame(): void {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedGame;
      if (!['setup', 'play', 'results'].includes(saved.screen) || !Array.isArray(saved.players) || saved.players.length < 1) return;
      this.screen = saved.screen;
      this.gameFinished = saved.gameFinished === true;
      const restoredHole = Number.isFinite(saved.hole) ? Math.max(0, Math.floor(saved.hole)) : 0;
      const savedScores = saved.players.map(player => Array.isArray(player.scores) ? player.scores : []);
      const holeCount = Math.min(this.holeLimit, Math.max(restoredHole + 1, ...savedScores.map(scores => scores.length)));
      this.players = saved.players.map((player, index) => ({
        id: Number.isFinite(player.id) ? player.id : index + 1,
        name: typeof player.name === 'string' ? player.name : '',
        scores: Array.from({ length: holeCount }, (_, hole) => {
          const score = Number(savedScores[index][hole]);
          return Number.isFinite(score) && score >= 0 ? Math.floor(score) : 0;
        })
      }));
      this.hole = Math.min(holeCount - 1, restoredHole);
      this.nextId = Math.max(0, ...this.players.map(player => player.id)) + 1;
    } catch { /* Ignore invalid or unavailable saved state. */ }
  }
}