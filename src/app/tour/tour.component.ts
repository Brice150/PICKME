import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { Gender } from '../core/enums/gender';
import { User } from '../core/interfaces/user';
import { ConnectService } from '../core/services/connect.service';
import { ToastService } from '../core/services/toast.service';
import { ALBUMS } from '../public/demo/sample-albums';

/** The tour a new account goes through before its first profile. */

@Component({
  selector: 'app-tour',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tour.component.html',
  styleUrl: './tour.component.css',
})
export class TourComponent {
  private readonly connectService = inject(ConnectService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly steps = [
    {
      icon: 'bx bx-images',
      title: 'Build your profile',
      text: 'Add up to 6 pictures, a few words and your way of life: a complete profile gets more matches.',
      side: 'own',
      picture: 0,
    },
    {
      icon: 'bx bx-compass',
      title: 'Swipe',
      text: 'Drag a card right to like, left to pass. A "Likes you" badge means this person already liked you: like back to match!',
      side: 'searched',
      picture: 1,
    },
    {
      icon: 'bx bx-message-rounded-dots',
      title: 'Chat',
      text: 'Once you match, write to each other. Messages arrive live, and the bell tells you about them from any page.',
      side: 'searched',
      picture: 0,
    },
  ];

  readonly currentIndex = signal(0);
  readonly current = computed(() => this.steps[this.currentIndex()]);
  readonly isLast = computed(
    () => this.currentIndex() === this.steps.length - 1,
  );

  /** The profile step shows the user their own side, the others the one they look for. */
  readonly picture = computed(() => {
    const genderAge = this.connectService.registeredUser()?.genderAge;
    const step = this.current();
    const own = step.side === 'own';
    const gender = own
      ? (genderAge?.gender ?? Gender.MAN)
      : (genderAge?.genderSearch ?? Gender.WOMAN);
    const [woman, man] = own
      ? (['julie', 'hugo'] as const)
      : (['alice', 'leo'] as const);
    const person = gender === Gender.WOMAN ? woman : man;
    return `${environment.imagePath}people/${person}/${ALBUMS[person][step.picture]}.webp`;
  });

  previous(): void {
    this.currentIndex.update((index) => Math.max(0, index - 1));
  }

  next(): void {
    this.currentIndex.update((index) =>
      Math.min(this.steps.length - 1, index + 1),
    );
  }

  startNow(): void {
    const registeredUser = this.connectService.registeredUser();
    if (registeredUser) {
      this.loginUser(registeredUser);
    } else {
      this.router.navigate(['/']);
    }
  }

  private loginUser(user: User): void {
    this.connectService.login(user).subscribe({
      next: () => {
        this.router.navigate(['/profile']);
        this.toast.celebrate('You are logged in !', 'Logged In');
      },
    });
  }
}
