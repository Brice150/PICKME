import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { Picture } from '../../core/interfaces/picture';
import { User } from '../../core/interfaces/user';
import { SelectService } from '../../core/services/select.service';
import { distanceLabel } from '../../core/utils/distance';
import { lifestyleOf } from '../../core/utils/lifestyle';
import { pictureUrl } from '../../core/utils/picture-url';
import { PhotoViewerComponent } from '../../shared/components/photo-viewer/photo-viewer.component';
import { AgePipe } from '../../shared/pipes/age.pipe';

/** How far a card has to be dragged, in pixels, for the gesture to count as a decision. */
export const SWIPE_DISTANCE = 110;

export type Decision = 'like' | 'dislike';

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AgePipe, PhotoViewerComponent],
  templateUrl: './card.component.html',
  styleUrl: './card.component.css',
  host: {
    '[style.transform]': 'transform()',
    '[class.dragging]': 'dragStart() !== undefined',
    '[class.leaving]': 'leaving() !== undefined',
    '(pointerdown)': 'startDrag($event)',
    '(pointermove)': 'drag($event)',
    '(pointerup)': 'endDrag()',
    '(pointercancel)': 'cancelDrag()',
    '(document:keydown)': 'onKey($event)',
  },
})
export class CardComponent {
  private readonly selectService = inject(SelectService);

  readonly user = input.required<User>();
  /** Only the card on top of the deck reacts. */
  readonly active = input(false);
  readonly busy = input(false);
  readonly likeEvent = output<void>();
  readonly dislikeEvent = output<void>();
  readonly infoEvent = output<void>();

  readonly dragStart = signal<number | undefined>(undefined);
  readonly offset = signal(0);

  /** Side the card flies to. A failed decision brings it back, once the request is over. */
  readonly leaving = linkedSignal<boolean, Decision | undefined>({
    source: this.busy,
    computation: (busy, previous) => (busy ? previous?.value : undefined),
  });

  readonly stamp = computed<Decision | undefined>(() => {
    if (this.leaving()) {
      return this.leaving();
    }
    if (Math.abs(this.offset()) < SWIPE_DISTANCE / 2) {
      return undefined;
    }
    return this.offset() > 0 ? 'like' : 'dislike';
  });

  readonly transform = computed(() => {
    if (this.leaving()) {
      const side = this.leaving() === 'like' ? 1 : -1;
      return `translateX(${side * 120}%) rotate(${side * 18}deg)`;
    }
    const offset = this.offset();
    return offset === 0
      ? null
      : `translateX(${offset}px) rotate(${offset / 22}deg)`;
  });

  /** The album, read when the card comes on top: the profile only carries its main picture. */
  private readonly album = signal<Picture[] | undefined>(undefined);
  readonly photos = computed(() =>
    (this.album() ?? this.user().pictures ?? []).map((picture) =>
      pictureUrl(picture),
    ),
  );

  readonly distance = computed(() =>
    distanceLabel(this.user().geolocation?.distance),
  );
  readonly highlights = computed(() => lifestyleOf(this.user()).slice(0, 3));

  constructor() {
    effect(() => {
      if (this.active()) {
        untracked(() => this.loadAlbum());
      }
    });
  }

  like(): void {
    this.decide('like');
  }

  dislike(): void {
    this.decide('dislike');
  }

  moreInfo(): void {
    this.infoEvent.emit();
  }

  startDrag(event: PointerEvent): void {
    // The buttons and the sides of the photo are clicked, not dragged.
    if (!this.active() || this.busy() || this.isControl(event.target)) {
      return;
    }
    this.dragStart.set(event.clientX);
    (event.currentTarget as Element | null)?.setPointerCapture?.(
      event.pointerId,
    );
  }

  drag(event: PointerEvent): void {
    const start = this.dragStart();
    if (start !== undefined) {
      this.offset.set(event.clientX - start);
    }
  }

  endDrag(): void {
    const offset = this.offset();
    this.cancelDrag();
    if (Math.abs(offset) >= SWIPE_DISTANCE) {
      this.decide(offset > 0 ? 'like' : 'dislike');
    }
  }

  cancelDrag(): void {
    this.dragStart.set(undefined);
    this.offset.set(0);
  }

  onKey(event: KeyboardEvent): void {
    // A dialog over the deck, or a field being typed in, keeps its arrows.
    if (event.target !== document.body) {
      return;
    }
    if (event.key === 'ArrowRight') {
      this.decide('like');
    } else if (event.key === 'ArrowLeft') {
      this.decide('dislike');
    }
  }

  private decide(decision: Decision): void {
    if (!this.active() || this.busy() || this.leaving()) {
      return;
    }
    this.leaving.set(decision);
    if (decision === 'like') {
      this.likeEvent.emit();
    } else {
      this.dislikeEvent.emit();
    }
  }

  private isControl(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('button');
  }

  private loadAlbum(): void {
    const user = this.user();
    if (user.picturesLoaded || !user.id) {
      return;
    }
    this.selectService.getUserPictures(user.id).subscribe({
      next: (pictures) => {
        // Kept on the profile too, so that its sheet does not read the album a second time.
        user.pictures = pictures;
        user.picturesLoaded = true;
        this.album.set(pictures);
      },
      error: () => undefined,
    });
  }
}
