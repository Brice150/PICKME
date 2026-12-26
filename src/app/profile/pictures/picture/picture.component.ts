import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { Picture } from '../../../core/interfaces/picture';
import { DialogService } from '../../../core/services/dialog.service';
import { pictureUrl } from '../../../core/utils/picture-url';

@Component({
  selector: 'app-picture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './picture.component.html',
  styleUrl: './picture.component.css',
})
export class PictureComponent {
  private readonly dialogService = inject(DialogService);

  readonly picture = input.required<Picture>();
  readonly isLoading = input<boolean>(false);
  readonly deleteEvent = output<void>();
  readonly selectMainEvent = output<void>();

  readonly source = computed(() => pictureUrl(this.picture()));

  openDialog(): void {
    this.dialogService.confirm('delete this picture').subscribe((confirmed) => {
      if (confirmed) {
        this.deleteEvent.emit();
      }
    });
  }

  selectMain(): void {
    this.selectMainEvent.emit();
  }
}
