import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ConfirmationDialogComponent } from '../../shared/components/confirmation-dialog/confirmation-dialog.component';
import {
  ProfileAction,
  ProfileDialogComponent,
  ProfileDialogData,
} from '../../shared/components/profile-dialog/profile-dialog.component';

@Injectable({
  providedIn: 'root',
})
export class DialogService {
  private readonly dialog = inject(Dialog);

  /**
   * Asks before an action that cannot be undone.
   *
   * @param action what is about to happen, completing "Are you sure you want to …?"
   * @return whether the user agreed
   */
  confirm(action: string): Observable<boolean> {
    return this.dialog
      .open<boolean>(ConfirmationDialogComponent, {
        data: action,
        panelClass: 'dialog-panel',
        ariaLabel: 'Confirmation',
      })
      .closed.pipe(map((confirmed) => confirmed === true));
  }

  /** Shows a whole profile, and reports what the user decided about it. */
  openProfile(data: ProfileDialogData): Observable<ProfileAction | undefined> {
    return this.dialog.open<ProfileAction>(ProfileDialogComponent, {
      data,
      panelClass: 'dialog-panel',
      ariaLabel: `Profile of ${data.user.nickname}`,
    }).closed;
  }
}
