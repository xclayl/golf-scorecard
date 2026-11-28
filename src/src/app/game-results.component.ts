import { Component } from '@angular/core';
import { GameService } from './game.service';

@Component({
  selector: 'app-game-results',
  standalone: true,
  templateUrl: './game-results.component.html',
  styleUrl: './game-results.component.css'
})
export class GameResultsComponent {
  constructor(public game: GameService) {}

  get isTie(): boolean {
    const players = this.game.sortedPlayers;
    return players.length > 1 && this.game.total(players[0]) === this.game.total(players[1]);
  }
}