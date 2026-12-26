import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_VERSION } from '../../changelog/releases';

@Component({
  selector: 'app-public-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer>
      <span>PickMe, a portfolio project</span>
      <a routerLink="/changelog">What's new · version {{ version }}</a>
      <a
        href="https://github.com/Brice150/PICKME"
        target="_blank"
        rel="noopener noreferrer"
        >Source code</a
      >
    </footer>
  `,
  styles: `
    footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-4);
      padding: var(--space-5) var(--space-4);
      border-top: 1px solid var(--border);
      color: var(--text-subtle);
      font-size: var(--font-size-meta);
    }

    a {
      color: inherit;
    }
  `,
})
export class PublicFooterComponent {
  readonly version = APP_VERSION;
}
