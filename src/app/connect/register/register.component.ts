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
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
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
import { fieldError } from '../../core/utils/field-error';

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    SegmentedComponent,
    SliderComponent,
    SpinnerComponent,
    StepperComponent,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly connectService = inject(ConnectService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly hide = signal(true);
  readonly hideDuplicate = signal(true);
  registerForm!: FormGroup;
  firstFormGroup!: FormGroup;
  secondFormGroup!: FormGroup;
  thirdFormGroup!: FormGroup;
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

  /** A date field accepts any typed value, its maximum only greys out the calendar. */
  private readonly adultValidator = (
    control: AbstractControl,
  ): { underage: true } | null =>
    control.value && control.value > this.maxBirthDate
      ? { underage: true }
      : null;

  constructor() {
    const today = new Date();
    this.maxBirthDate = [
      today.getFullYear() - 18,
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
  }

  ngOnInit(): void {
    this.firstFormGroup = this.fb.group({
      nickname: [
        '',
        [
          Validators.required,
          Validators.maxLength(30),
          Validators.minLength(2),
        ],
      ],
      job: [
        '',
        [
          Validators.required,
          Validators.maxLength(30),
          Validators.minLength(2),
        ],
      ],
      birthDate: ['', [Validators.required, this.adultValidator]],
      distanceSearch: [100, [Validators.required]],
    });

    this.secondFormGroup = this.fb.group({
      gender: ['', [Validators.required]],
      genderSearch: ['', [Validators.required]],
      minAge: [18, Validators.required],
      maxAge: [40, Validators.required],
    });

    this.thirdFormGroup = this.fb.group(
      {
        email: [
          '',
          [Validators.required, Validators.email, Validators.maxLength(30)],
        ],
        password: [
          '',
          [
            Validators.required,
            Validators.maxLength(30),
            Validators.minLength(5),
          ],
        ],
        passwordDuplicate: [
          '',
          [
            Validators.required,
            Validators.maxLength(30),
            Validators.minLength(5),
          ],
        ],
      },
      { validators: this.passwordMatchValidator },
    );

    this.registerForm = this.fb.group({
      firstFormGroup: this.firstFormGroup,
      secondFormGroup: this.secondFormGroup,
      thirdFormGroup: this.thirdFormGroup,
    });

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

  passwordMatchValidator(control: AbstractControl): void {
    const password = control.get('password')?.value;
    const passwordDuplicate = control.get('passwordDuplicate')?.value;

    if (
      control.get('password')!.valid &&
      passwordDuplicate &&
      passwordDuplicate !== '' &&
      password !== passwordDuplicate &&
      !control.get('passwordDuplicate')!.hasError('minlength') &&
      !control.get('passwordDuplicate')!.hasError('maxlength')
    ) {
      control.get('passwordDuplicate')?.setErrors({ passwordMismatch: true });
    }
  }

  registerUser() {
    if (this.registerForm.valid) {
      this.loading.set(true);
      const user: User = this.setUser();
      this.connectService.register(user).subscribe({
        next: () => {
          this.loading.set(false);
          this.connectService.registeredUser.set(user);
          this.router.navigate(['/demo']);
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
    const user: User = {
      nickname: this.registerForm.get('firstFormGroup.nickname')
        ?.value as string,
      job: this.registerForm.get('firstFormGroup.job')?.value as string,
      birthDate: this.registerForm.get('firstFormGroup.birthDate')?.value,
      genderAge: {
        gender: this.registerForm.get('secondFormGroup.gender')
          ?.value as Gender,
        genderSearch: this.registerForm.get('secondFormGroup.genderSearch')
          ?.value as Gender,
        minAge: this.registerForm.get('secondFormGroup.minAge')?.value,
        maxAge: this.registerForm.get('secondFormGroup.maxAge')?.value,
      },
      email: this.registerForm.get('thirdFormGroup.email')?.value as string,
      password: this.registerForm.get('thirdFormGroup.password')
        ?.value as string,
      geolocation: {
        latitude: this.geolocation.latitude,
        longitude: this.geolocation.longitude,
        distanceSearch: this.registerForm.get('firstFormGroup.distanceSearch')
          ?.value as number,
      },
    };
    return user;
  }

  get currentGroup(): FormGroup {
    return [this.firstFormGroup, this.secondFormGroup, this.thirdFormGroup][
      this.step()
    ];
  }

  next(): void {
    if (this.currentGroup.valid) {
      this.step.update((step) => Math.min(step + 1, this.steps.length - 1));
    } else {
      this.currentGroup.markAllAsTouched();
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
    this.secondFormGroup.get(name)?.setValue(value);
  }

  error(name: string, label: string): string | undefined {
    return fieldError(this.currentGroup.get(name), label);
  }
}
