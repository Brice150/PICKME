import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ToastService } from '../core/services/toast.service';
import { lifestyleOf } from '../core/utils/lifestyle';
import { pictureUrl } from '../core/utils/picture-url';
import { APP_VERSION } from '../changelog/releases';
import { AgePipe } from '../shared/pipes/age.pipe';
import { Geolocation } from '../core/interfaces/geolocation';
import { User } from '../core/interfaces/user';
import { ConnectService } from '../core/services/connect.service';
import { ProfileService } from '../core/services/profile.service';
import { DeleteAccountComponent } from './delete-account/delete-account.component';
import { DescriptionComponent } from './description/description.component';
import { GenderAgeComponent } from './gender-age/gender-age.component';
import { MainInfosComponent } from './main-infos/main-infos.component';
import { PasswordComponent } from './password/password.component';
import { PicturesComponent } from './pictures/pictures.component';
import { PreferencesComponent } from './preferences/preferences.component';

@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AgePipe,
    RouterLink,
    PasswordComponent,
    DescriptionComponent,
    GenderAgeComponent,
    MainInfosComponent,
    PicturesComponent,
    PreferencesComponent,
    DeleteAccountComponent,
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent implements OnInit {
  private readonly connectService = inject(ConnectService);
  private readonly toast = inject(ToastService);
  private readonly profileService = inject(ProfileService);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * The account the panels edit, a copy of the connected one: an abandoned edition has to be
   * able to fall back on what the server holds.
   */
  readonly user = signal<User | undefined>({
    ...this.connectService.connectedUser()!,
  });
  geolocation: Geolocation = {} as Geolocation;

  readonly version = APP_VERSION;
  /** Changes on every update of the account: the profile itself is edited in place. */
  readonly avatar = computed(() =>
    pictureUrl(this.connectService.connectedUser()?.pictures?.[0], true),
  );
  /** Share of what makes a profile worth a like: pictures, a few words and a way of life. */
  readonly completion = computed(() => {
    const user = this.connectService.connectedUser();
    if (!user) {
      return 0;
    }
    const filled = [
      !!user.pictures?.length,
      (user.pictures?.length ?? 0) >= 3,
      !!user.description,
      !!user.height,
      lifestyleOf(user).length >= 4,
    ].filter(Boolean).length;
    return filled * 20;
  });

  ngOnInit(): void {
    this.connectService
      .getGeolocation()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (geolocation: Geolocation) => {
          this.geolocation.latitude = geolocation.latitude;
          this.geolocation.longitude = geolocation.longitude;
          if (geolocation.city === geolocation.country_capital) {
            navigator.geolocation.getCurrentPosition((position) => {
              this.geolocation.latitude = position.coords.latitude.toString();
              this.geolocation.longitude = position.coords.longitude.toString();
            });
          }
        },
      });
  }

  updateUser(message: string): void {
    const user = this.user()!;
    user.geolocation.latitude = this.geolocation.latitude;
    user.geolocation.longitude = this.geolocation.longitude;
    this.profileService.updateUser(user).subscribe({
      next: (updatedUser: User) => {
        user.password = undefined;
        this.connectService.connectedUser.set(updatedUser);
      },
      complete: () => {
        this.toast.success('Your profile has been updated', message);
      },
    });
  }

  refreshUser(message: string): void {
    const texts: Record<string, string> = {
      'Main Picture Selected': 'Your main picture has been selected',
      'Picture Deleted': 'Picture has been deleted',
      'Picture Added': 'Picture has been added',
    };
    this.connectService.getConnectedUser().subscribe({
      next: () => {
        if (texts[message]) {
          this.toast.success(texts[message], message);
        }
      },
    });
  }

  deleteAccount(): void {
    this.profileService.deleteConnectedUser().subscribe({
      next: () => {
        this.user.set(undefined);
        this.connectService.logout();
      },
      complete: () => {
        this.toast.success('Your account has been deleted', 'Account Deleted');
      },
    });
  }
}
