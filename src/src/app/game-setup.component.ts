import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameService } from './game.service';

@Component({
  selector: 'app-game-setup',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './game-setup.component.html'
})
export class GameSetupComponent {
  constructor(public game: GameService) {}
}