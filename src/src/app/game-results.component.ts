import { AfterViewInit, Component } from '@angular/core';
import { GameService } from './game.service';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

@Component({
  selector: 'app-game-results',
  standalone: true,
  templateUrl: './game-results.component.html',
  styleUrl: './game-results.component.css'
})
export class GameResultsComponent implements AfterViewInit {
  constructor(public game: GameService) {}

  ngAfterViewInit(): void {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  }

  get isTie(): boolean {
    const players = this.game.sortedPlayers;
    return players.length > 1 && this.game.total(players[0]) === this.game.total(players[1]);
  }
}