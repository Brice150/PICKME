import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  linkedSignal,
} from '@angular/core';
import { form, FormField, required, max, min } from '@angular/forms/signals';
import { SegmentedComponent } from '@brice150/socle-ui/segmented';
import { SliderComponent } from '@brice150/socle-ui/slider';
import { Gender } from '../../core/enums/gender';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';

@Component({
  selector: 'app-gender-age',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, SegmentedComponent, SliderComponent],
  templateUrl: './gender-age.component.html',
  styleUrl: './gender-age.component.css',
})
export class GenderAgeComponent {
  private readonly connectService = inject(ConnectService);

  readonly user = input.required<User>();
  readonly model = linkedSignal(() => {
    const { gender, genderSearch, minAge, maxAge } = this.user().genderAge;
    return { gender, genderSearch, minAge, maxAge };
  });
  readonly genderAgeForm = form(this.model, (path) => {
    required(path.gender);
    required(path.genderSearch);
    required(path.minAge);
    required(path.maxAge);
    for (const age of [path.minAge, path.maxAge]) {
      min(age, 18);
      max(age, 80);
    }
  });
  readonly genders = Object.values(Gender).map((gender) => ({
    value: gender,
    label: gender,
  }));
  readonly updateEvent = output<string>();

  updateGenderAge(): void {
    this.setGenderAge();
    this.updateEvent.emit('Gender and Age Updated');
  }

  setGenderAge(): void {
    const user = this.user();
    if (user) {
      Object.assign(user.genderAge, this.model());
      this.genderAgeForm().reset();
    }
  }

  cancel(): void {
    const user = this.user();
    const connectedGenderAge = this.connectService.connectedUser()?.genderAge;
    if (user && connectedGenderAge) {
      user.genderAge.gender = connectedGenderAge.gender;
      user.genderAge.genderSearch = connectedGenderAge.genderSearch;
      user.genderAge.minAge = connectedGenderAge.minAge;
      user.genderAge.maxAge = connectedGenderAge.maxAge;
      this.genderAgeForm().reset({ ...connectedGenderAge });
    }
  }

  choose(name: 'gender' | 'genderSearch', value: string): void {
    const field = this.genderAgeForm[name]();
    field.value.set(value as Gender);
    field.markAsDirty();
  }
}
