import { Component, input, linkedSignal, output } from '@angular/core';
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
  templateUrl: './preference.component.html',
  styleUrl: './preference.component.css',
})
export class PreferenceComponent {
  readonly preference = input.required<Preference>();
  readonly user = input.required<User>();
  readonly updateEvent = output<void>();
  /** Les réponses affichées, reprises du profil à chaque fois qu'il change. */
  private readonly answers = linkedSignal(() => ({
    ...this.valuesOf(this.user().preferences),
  }));

  isSelected(attribute: string, property: PreferenceName): boolean {
    return this.answers()[property] === attribute;
  }

  select(attribute: string, property: PreferenceName): void {
    if (this.isSelected(attribute, property)) {
      return;
    }
    const user = this.user();
    user.preferences ??= {};
    this.valuesOf(user.preferences)[property] = attribute;
    this.answers.update((answers) => ({ ...answers, [property]: attribute }));
    this.updateEvent.emit();
  }

  private valuesOf(preferences: Preferences | undefined): PreferenceValues {
    return (preferences ?? {}) as PreferenceValues;
  }
}
