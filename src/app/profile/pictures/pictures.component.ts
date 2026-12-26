import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, finalize, from } from 'rxjs';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { ToastService } from '../../core/services/toast.service';
import { resizePicture } from '../../core/utils/resize-picture';
import { Picture } from '../../core/interfaces/picture';
import { User } from '../../core/interfaces/user';
import { ProfileService } from '../../core/services/profile.service';
import { PictureComponent } from './picture/picture.component';

export const MAX_PICTURES = 6;

@Component({
  selector: 'app-pictures',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PictureComponent, SpinnerComponent],
  templateUrl: './pictures.component.html',
  styleUrl: './pictures.component.css',
})
export class PicturesComponent {
  private readonly profileService = inject(ProfileService);
  private readonly toast = inject(ToastService);

  readonly user = input<User>();
  readonly refreshEvent = output<string>();
  // Always in the template: the file input is what gets reset once a picture has been added.
  private readonly imageInput =
    viewChild.required<ElementRef<HTMLInputElement>>('imageInput');
  readonly isLoading = signal(false);

  /**
   * The album on screen. It follows the account it is read from, and an edition republishes it
   * rather than reaching into it: the carousel and the slides only see a value that has been
   * handed to them.
   */
  readonly pictures = linkedSignal<Picture[]>(
    () => this.user()?.pictures ?? [],
  );

  /** The free places of the album, each of them an invitation to fill it. */
  readonly freeSlots = computed(() =>
    Array.from(
      { length: Math.max(0, MAX_PICTURES - this.pictures().length) },
      (_, index) => index,
    ),
  );

  addPicture(files: FileList | File[] | null): void {
    const chosen = Array.from(files ?? []).slice(0, this.freeSlots().length);
    if (chosen.length === 0) {
      return;
    }
    this.isLoading.set(true);
    // One after the other: the server decides which picture is the main one as they arrive.
    from(chosen)
      .pipe(
        concatMap((file) => from(resizePicture(file))),
        concatMap((blob) => this.profileService.addPicture(blob)),
        finalize(() => {
          this.isLoading.set(false);
          this.imageInput().nativeElement.value = '';
        }),
      )
      .subscribe({
        next: (picture: Picture) => {
          this.setPictures([...this.pictures(), picture]);
          this.refreshEvent.emit('Picture Added');
        },
        // A refused file has been reported by the interceptor, or could not be read at all.
        error: (error: unknown) => {
          if (!(error instanceof HttpErrorResponse)) {
            this.toast.error('This file is not a picture', 'Error');
          }
        },
      });
  }

  deletePicture(pictureId: number): void {
    this.isLoading.set(true);
    this.profileService.deletePicture(pictureId).subscribe({
      next: () => {
        const deleted = this.pictures().find(
          (picture: Picture) => picture.id === pictureId,
        );
        if (!deleted) {
          return;
        }
        // Angular owns the slides: removing the picture from the album removes its slide, and
        // the carousel only recomputes its geometry once the view has caught up.
        const remaining = this.pictures().filter(
          (picture: Picture) => picture.id !== pictureId,
        );
        // The album is never left without a main picture.
        if (deleted.isMainPicture && remaining.length !== 0) {
          remaining[0] = { ...remaining[0], isMainPicture: true };
        }
        this.setPictures(remaining);
        this.refreshEvent.emit('Picture Deleted');
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  selectMainPicture(pictureId: number): void {
    this.isLoading.set(true);
    this.profileService.selectMainPicture(pictureId).subscribe({
      next: () => {
        this.setPictures(
          this.pictures().map((picture: Picture) => ({
            ...picture,
            isMainPicture: picture.id === pictureId,
          })),
        );
        this.refreshEvent.emit('Main Picture Selected');
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private setPictures(pictures: Picture[]): void {
    const user = this.user();
    if (user) {
      user.pictures = pictures;
    }
    this.pictures.set(pictures);
  }
}
