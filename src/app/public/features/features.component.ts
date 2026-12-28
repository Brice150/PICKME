import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { PublicFooterComponent } from '../footer/public-footer.component';
import { PublicHeaderComponent } from '../header/public-header.component';
import { FEATURES } from './feature-content';

@Component({
  selector: 'app-features',
  imports: [
    RouterLink,
    PublicHeaderComponent,
    PublicFooterComponent,
    NgOptimizedImage,
  ],
  templateUrl: './features.component.html',
  styleUrl: './features.component.css',
})
export class FeaturesComponent {
  readonly features = FEATURES;

  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(
      map((params) => params.get('feature')),
    ),
  );
  /** An unknown address shows the first feature rather than an empty page. */
  readonly feature = computed(
    () =>
      FEATURES.find((feature) => feature.slug === this.slug()) ?? FEATURES[0],
  );
}
