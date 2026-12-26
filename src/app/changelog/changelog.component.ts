import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConnectService } from '../core/services/connect.service';
import { APP_VERSION, ChangeType, RELEASES } from './releases';

@Component({
  selector: 'app-changelog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink],
  templateUrl: './changelog.component.html',
  styleUrl: './changelog.component.css',
})
export class ChangelogComponent {
  readonly connectService = inject(ConnectService);

  readonly releases = RELEASES;
  readonly version = APP_VERSION;
  readonly labels: Record<ChangeType, string> = {
    feature: 'New',
    improvement: 'Improved',
    fix: 'Fixed',
  };
}
