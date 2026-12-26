import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  input,
  output,
} from '@angular/core';
import {
  Preference,
  PreferenceName,
} from '../../../core/interfaces/preference';
import { Preferences } from '../../../core/interfaces/preferences';
import { User } from '../../../core/interfaces/user';

type PreferenceValues = Record<PreferenceName, string | undefined>;

/** One question about a way of life. An answer is saved as soon as it is picked. */
@Component({
  selector: 'app-preference',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preference.component.html',
  styleUrl: './preference.component.css',
})
export class PreferenceComponent {
  private readonly changeDetector = inject(ChangeDetectorRef);

  readonly preference = input.required<Preference>();
  readonly user = input.required<User>();
  readonly updateEvent = output<void>();

  isSelected(attribute: string, property: PreferenceName): boolean {
    return this.valuesOf(this.user().preferences)[property] === attribute;
  }

  select(attribute: string, property: PreferenceName): void {
    if (this.isSelected(attribute, property)) {
      return;
    }
    const user = this.user();
    user.preferences ??= {};
    this.valuesOf(user.preferences)[property] = attribute;
    this.changeDetector.markForCheck();
    this.updateEvent.emit();
  }

  private valuesOf(preferences: Preferences | undefined): PreferenceValues {
    return (preferences ?? {}) as PreferenceValues;
  }
}
