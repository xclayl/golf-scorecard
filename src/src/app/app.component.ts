import { Component } from '@angular/core';
import { GamePlayComponent } from './game-play.component';
import { GameResultsComponent } from './game-results.component';
import { GameSetupComponent } from './game-setup.component';
import { GameService } from './game.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [GameSetupComponent, GamePlayComponent, GameResultsComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  constructor(public game: GameService) {}
}
