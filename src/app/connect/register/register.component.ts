import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  email,
  form,
  FormField,
  maxLength,
  minLength,
  required,
  validate,
  max,
  min,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { Gender } from '../../core/enums/gender';
import { Geolocation } from '../../core/interfaces/geolocation';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { HttpErrorResponse } from '@angular/common/http';
import { SegmentedComponent } from '@brice150/socle-ui/segmented';
import { SliderComponent } from '@brice150/socle-ui/slider';
import { SpinnerComponent } from '@brice150/socle-ui/spinner';
import { StepperComponent } from '@brice150/socle-ui/stepper';
import { passwordRules } from '../../core/utils/password-rules';
import { fieldError } from '../../core/utils/field-error';

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    SegmentedComponent,
    SliderComponent,
    SpinnerComponent,
    StepperComponent,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent implements OnInit {
  private readonly connectService = inject(ConnectService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly hide = signal(true);
  readonly hideDuplicate = signal(true);
  readonly model = signal({
    about: {
      nickname: '',
      job: '',
      birthDate: '',
      distanceSearch: 100,
    },
    search: {
      gender: '' as Gender | '',
      genderSearch: '' as Gender | '',
      minAge: 18,
      maxAge: 40,
    },
    account: { email: '', password: '', passwordDuplicate: '' },
  });
  readonly registerForm = form(this.model, ({ about, search, account }) => {
    for (const text of [about.nickname, about.job]) {
      required(text);
      minLength(text, 2);
      maxLength(text, 30);
    }
    required(about.birthDate);
    // A date field accepts any typed value, its maximum only greys out the calendar.
    validate(about.birthDate, ({ value }) =>
      value() > this.maxBirthDate ? { kind: 'underage' } : undefined,
    );
    required(about.distanceSearch);
    min(about.distanceSearch, 10);
    max(about.distanceSearch, 500);
    required(search.gender);
    required(search.genderSearch);
    required(search.minAge);
    required(search.maxAge);
    for (const age of [search.minAge, search.maxAge]) {
      min(age, 18);
      max(age, 80);
    }
    required(account.email);
    email(account.email);
    maxLength(account.email, 30);
    passwordRules(account.password, account.passwordDuplicate);
  });
  /** Latest birth date of an adult, as a date field words it. */
  readonly maxBirthDate: string;
  readonly genders = Object.values(Gender).map((gender) => ({
    value: gender,
    label: gender,
  }));
  readonly steps = [
    { label: 'About you' },
    { label: 'Your search' },
    { label: 'Account' },
  ];
  readonly step = signal(0);
  geolocation: Geolocation = {} as Geolocation;
  readonly loading = signal(false);

  constructor() {
    const today = new Date();
    this.maxBirthDate = [
      today.getFullYear() - 18,
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
  }

  ngOnInit(): void {
    this.connectService
      .getGeolocation()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (geolocation: Geolocation) => {
          this.geolocation.latitude = geolocation.latitude;
          this.geolocation.longitude = geolocation.longitude;
          if (geolocation.city === geolocation.country_capital) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                this.geolocation.latitude = position.coords.latitude.toString();
                this.geolocation.longitude =
                  position.coords.longitude.toString();
              },
              () => {
                // Keeps the IP based location when the browser one is refused
              },
            );
          }
        },
      });
  }

  registerUser() {
    if (this.registerForm().valid()) {
      this.loading.set(true);
      const user: User = this.setUser();
      this.connectService.register(user).subscribe({
        next: () => {
          this.loading.set(false);
          this.connectService.registeredUser.set(user);
          this.router.navigate(['/tour']);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.toast.error(error.message, 'Error');
        },
        complete: () => {
          this.toast.celebrate(
            'You are now registered !',
            'Registration Successful',
          );
        },
      });
    }
  }

  setUser(): User {
    const { about, search, account } = this.model();
    return {
      nickname: about.nickname,
      job: about.job,
      birthDate: about.birthDate as unknown as User['birthDate'],
      genderAge: {
        gender: search.gender as Gender,
        genderSearch: search.genderSearch as Gender,
        minAge: search.minAge,
        maxAge: search.maxAge,
      },
      email: account.email,
      password: account.password,
      geolocation: {
        latitude: this.geolocation.latitude,
        longitude: this.geolocation.longitude,
        distanceSearch: about.distanceSearch,
      },
    };
  }

  private currentGroup() {
    const { about, search, account } = this.registerForm;
    return [about, search, account][this.step()]();
  }

  next(): void {
    if (this.currentGroup().valid()) {
      this.step.update((step) => Math.min(step + 1, this.steps.length - 1));
    } else {
      this.currentGroup().markAsTouched();
    }
  }

  previous(): void {
    this.step.update((step) => Math.max(step - 1, 0));
  }

  /** Enter moves to the next step, and only registers from the last one. */
  submit(): void {
    if (this.step() < this.steps.length - 1) {
      this.next();
    } else {
      this.registerUser();
    }
  }

  choose(name: 'gender' | 'genderSearch', value: string): void {
    this.registerForm.search[name]().value.set(value as Gender);
  }

  error(
    name:
      | 'nickname'
      | 'job'
      | 'birthDate'
      | 'email'
      | 'password'
      | 'passwordDuplicate'
      | 'gender'
      | 'genderSearch',
    label: string,
  ): string | undefined {
    const { about, search, account } = this.registerForm;
    const fields = {
      nickname: about.nickname,
      job: about.job,
      birthDate: about.birthDate,
      gender: search.gender,
      genderSearch: search.genderSearch,
      email: account.email,
      password: account.password,
      passwordDuplicate: account.passwordDuplicate,
    };
    return fieldError(fields[name](), label);
  }
}
