import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DeletedAccount } from '../../core/interfaces/deleted-account';
import { NO_IMAGE } from '../../core/utils/picture-url';
import { CustomDatePipe } from '../../shared/pipes/custom-date.pipe';

@Component({
  selector: 'app-deleted-account-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CustomDatePipe],
  templateUrl: './deleted-account-card.component.html',
  styleUrl: './deleted-account-card.component.css',
})
export class DeletedAccountCardComponent {
  readonly noImage = NO_IMAGE;
  readonly deletedAccount = input.required<DeletedAccount>();
}
