import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ACCOUNTS_ENABLED } from '../../core/guards/accounts.guard';
import { FEATURES } from '../features/feature-content';
import { PublicFooterComponent } from '../footer/public-footer.component';
import { PublicHeaderComponent } from '../header/public-header.component';

@Component({
  selector: 'app-welcome',
  imports: [
    RouterLink,
    PublicHeaderComponent,
    PublicFooterComponent,
    NgOptimizedImage,
  ],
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
}
