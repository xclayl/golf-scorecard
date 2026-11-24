import { Component } from '@angular/core';
import { GameService } from './game.service';

@Component({
  selector: 'app-game-play',
  standalone: true,
  templateUrl: './game-play.component.html'
})
export class GamePlayComponent {
  constructor(public game: GameService) {}
}