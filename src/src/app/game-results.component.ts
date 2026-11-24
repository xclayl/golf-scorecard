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
}