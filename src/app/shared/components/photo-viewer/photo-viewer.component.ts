import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
} from '@angular/core';
import { pictureUrl } from '../../../core/utils/picture-url';

/** One photo at a time, an arrow on each side leading to the previous and the next one. */
@Component({
  selector: 'app-photo-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './photo-viewer.component.html',
  styleUrl: './photo-viewer.component.css',
})
export class PhotoViewerComponent {
  /** Addresses of the photos, the first one shown. */
  readonly photos = input.required<string[]>();
  readonly name = input.required<string>();

  /** Back to the first photo when the album is replaced by another one. */
  readonly index = linkedSignal<string | undefined, number>({
    source: () => this.photos()[0],
    computation: () => 0,
  });

  readonly current = computed(
    () => this.photos()[this.index()] ?? pictureUrl(),
  );

  previous(): void {
    this.index.update((index) => Math.max(0, index - 1));
  }

  next(): void {
    this.index.update((index) => Math.min(this.photos().length - 1, index + 1));
  }
}
