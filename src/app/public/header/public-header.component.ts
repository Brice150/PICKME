import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ACCOUNTS_ENABLED } from '../../core/guards/accounts.guard';

/** Navigation of the pages read without an account. */
@Component({
  selector: 'app-public-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './public-header.component.html',
  styleUrl: './public-header.component.css',
})
export class PublicHeaderComponent {
  readonly accountsEnabled = inject(ACCOUNTS_ENABLED);
}
