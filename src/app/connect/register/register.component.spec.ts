import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ToastService } from '../../core/services/toast.service';
import { of, throwError } from 'rxjs';
import { createSpyObj, SpyObj } from '../../../testing/spy';
import { Gender } from '../../core/enums/gender';
import { Geolocation } from '../../core/interfaces/geolocation';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  const birthDate = '1995-06-15';
  let fixture: ComponentFixture<RegisterComponent>;
  let component: RegisterComponent;
  let connectService: SpyObj<ConnectService>;
  let router: SpyObj<Router>;
  let toast: SpyObj<ToastService>;

  /** Fills the three steps of the form with a valid registration. */
  function fillForm(): void {
    component.registerForm.about().value.set({
      nickname: 'Alice',
      job: 'Architecte',
      birthDate,
      distanceSearch: 50,
    });
    component.registerForm.search().value.set({
      gender: Gender.WOMAN,
      genderSearch: Gender.MAN,
      minAge: 25,
      maxAge: 40,
    });
    component.registerForm.account().value.set({
      email: 'alice@pickme.com',
      password: 'password',
      passwordDuplicate: 'password',
    });
  }

  beforeEach(async () => {
    connectService = {
      registeredUser: signal<User | undefined>(undefined),
      getGeolocation: vi.fn().mockReturnValue(
        of({
          latitude: '48.8566',
          longitude: '2.3522',
          city: 'Rouen',
          country_capital: 'Paris',
        } as Geolocation),
      ),
      register: vi.fn(),
    } as unknown as SpyObj<ConnectService>;
    router = createSpyObj<Router>(['navigate']);
    toast = createSpyObj<ToastService>(['success', 'error', 'celebrate']);
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        { provide: ConnectService, useValue: connectService },
        { provide: Router, useValue: router },
        { provide: ToastService, useValue: toast },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('only accepts users who are at least eighteen', () => {
    const field = component.registerForm.about.birthDate();

    field.value.set(component.maxBirthDate);
    expect(field.valid()).toBe(true);

    field.value.set(`${new Date().getFullYear() - 10}-01-01`);
    expect(field.errors().some((error) => error.kind === 'underage')).toBe(
      true,
    );
  });

  it('locates the user from their ip address', () => {
    expect(component.geolocation.latitude).toBe('48.8566');
    expect(component.geolocation.longitude).toBe('2.3522');
  });

  it('rejects an incomplete registration', () => {
    expect(component.registerForm().valid()).toBe(false);

    component.registerUser();

    expect(connectService.register).not.toHaveBeenCalled();
  });

  it('rejects two passwords that do not match', () => {
    fillForm();
    component.registerForm.account.passwordDuplicate().value.set('different');

    expect(
      component.registerForm.account
        .passwordDuplicate()
        .errors()
        .some((error) => error.kind === 'passwordMismatch'),
    ).toBe(true);
  });

  it('gathers the three steps into a single account', () => {
    fillForm();

    const user = component.setUser();

    expect(user).toEqual({
      nickname: 'Alice',
      job: 'Architecte',
      birthDate,
      genderAge: {
        gender: Gender.WOMAN,
        genderSearch: Gender.MAN,
        minAge: 25,
        maxAge: 40,
      },
      email: 'alice@pickme.com',
      password: 'password',
      geolocation: {
        latitude: '48.8566',
        longitude: '2.3522',
        distanceSearch: 50,
      },
    });
  });

  it('opens the demonstration once the account is created', () => {
    fillForm();
    connectService.register.mockReturnValue(of('OK'));

    component.registerUser();

    expect(connectService.register).toHaveBeenCalled();
    expect(connectService.registeredUser()?.email).toBe('alice@pickme.com');
    expect(router.navigate).toHaveBeenCalledWith(['/tour']);
    expect(component.loading()).toBe(false);
    expect(toast.celebrate.mock.lastCall![1]).toBe('Registration Successful');
  });

  it('keeps the user on the form when the registration is refused', () => {
    fillForm();
    connectService.register.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({ error: 'Email already taken', status: 403 }),
      ),
    );

    component.registerUser();

    expect(router.navigate).not.toHaveBeenCalled();
    expect(component.loading()).toBe(false);
    expect(toast.error.mock.lastCall![1]).toBe('Error');
  });

  it('only moves to the next step once the current one is filled in', () => {
    component.submit();
    expect(component.step()).toBe(0);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nickname is required');

    fillForm();
    component.submit();
    component.submit();
    component.next();
    expect(component.step()).toBe(2);
    expect(connectService.register).not.toHaveBeenCalled();

    component.previous();
    expect(component.step()).toBe(1);
  });

  it('registers from the last step', () => {
    fillForm();
    connectService.register.mockReturnValue(of('OK'));
    component.step.set(2);

    component.submit();

    expect(connectService.register).toHaveBeenCalled();
  });

  it('takes the gender picked on the second step', () => {
    component.choose('gender', Gender.OTHER);

    expect(component.model().search.gender).toBe(Gender.OTHER);
  });
});
