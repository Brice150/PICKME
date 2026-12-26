import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ACCOUNTS_ENABLED } from '../../core/guards/accounts.guard';
import { FEATURES } from '../features/feature-content';
import { PublicFooterComponent } from '../footer/public-footer.component';
import { PublicHeaderComponent } from '../header/public-header.component';

@Component({
  selector: 'app-welcome',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PublicHeaderComponent, PublicFooterComponent],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.css',
})
export class WelcomeComponent {
  readonly accountsEnabled = inject(ACCOUNTS_ENABLED);
  readonly imagePath = environment.imagePath;
  readonly features = FEATURES;

  readonly steps = [
    {
      title: 'Tell us who you are',
      text: 'A few details, a few photos and what you are looking for.',
    },
    {
      title: 'Swipe',
      text: 'Like the profiles that speak to you, pass on the others.',
    },
    {
      title: 'Talk',
      text: 'When the like goes both ways, the conversation opens.',
    },
  ];

  readonly commands = `git clone https://github.com/Brice150/PICKME.git
cd PICKME
docker compose up -d              # PostgreSQL
cd backend && ./mvnw spring-boot:run
npm install && npm start          # in a second terminal, from PICKME`;
}
