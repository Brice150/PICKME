import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Picture } from '../../../core/interfaces/picture';
import { User } from '../../../core/interfaces/user';
import { SelectService } from '../../../core/services/select.service';
import { distanceLabel } from '../../../core/utils/distance';
import { pictureUrl } from '../../../core/utils/picture-url';
import { lifestyleOf } from '../../../core/utils/lifestyle';
import { AgePipe } from '../../pipes/age.pipe';
import { PhotoViewerComponent } from '../photo-viewer/photo-viewer.component';

export interface ProfileDialogData {
  user: User;
  /** Decides which actions are offered. */
  mode: 'select' | 'match' | 'admin';
}

export type ProfileAction = 'like' | 'dislike' | 'delete';

@Component({
  selector: 'app-profile-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgePipe, PhotoViewerComponent],
  templateUrl: './profile-dialog.component.html',
  styleUrl: './profile-dialog.component.css',
})
export class ProfileDialogComponent implements OnInit {
  private readonly dialogRef = inject<DialogRef<ProfileAction>>(DialogRef);
  private readonly selectService = inject(SelectService);
  private readonly data = inject<ProfileDialogData>(DIALOG_DATA);

  readonly user = this.data.user;
  readonly mode = this.data.mode;
  readonly distance = distanceLabel(this.user.geolocation?.distance);
  readonly lifestyle = lifestyleOf(this.user);

  private readonly album = signal<Picture[]>(this.user.pictures ?? []);
  readonly photos = computed(() =>
    this.album().map((picture) => pictureUrl(picture)),
  );

  ngOnInit(): void {
    // A profile listed on a screen only carries its main picture: the album is read on opening.
    if (this.user.picturesLoaded || !this.user.id || this.mode === 'admin') {
      return;
    }
    this.selectService.getUserPictures(this.user.id).subscribe({
      next: (pictures) => this.album.set(pictures),
      // The interceptor reports the failure, the main picture stays on screen.
      error: () => undefined,
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  decide(action: ProfileAction): void {
    this.dialogRef.close(action);
  }
}
