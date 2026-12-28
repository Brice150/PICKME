import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Gender } from '../../core/enums/gender';
import { User } from '../../core/interfaces/user';
import { ConnectService } from '../../core/services/connect.service';
import { userFixture } from '../../core/testing/user.fixture';
import { GenderAgeComponent } from './gender-age.component';

describe('GenderAgeComponent', () => {
  let fixture: ComponentFixture<GenderAgeComponent>;
  let component: GenderAgeComponent;
  let user: User;
  let updates: string[];

  beforeEach(async () => {
    user = userFixture();
    await TestBed.configureTestingModule({
      imports: [GenderAgeComponent],
      providers: [
        {
          provide: ConnectService,
          useValue: { connectedUser: signal(userFixture()) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GenderAgeComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    updates = [];
    component.updateEvent.subscribe((message) => updates.push(message));
  });

  it('offers every gender the application knows', () => {
    expect(component.genders.map((gender) => gender.value)).toEqual([
      'Man',
      'Woman',
      'Other',
    ]);

    component.choose('gender', Gender.OTHER);

    expect(component.model().gender).toBe(Gender.OTHER);
    expect(component.genderAgeForm().dirty()).toBe(true);
  });

  it('opens on the criteria already saved', () => {
    expect(component.model()).toEqual({
      gender: Gender.MAN,
      genderSearch: Gender.WOMAN,
      minAge: 18,
      maxAge: 99,
    });
  });

  it('requires every criterion', () => {
    component.model.update((value) => ({
      ...value,
      ...{ gender: '' as Gender, minAge: NaN },
    }));

    expect(component.genderAgeForm().valid()).toBe(false);
  });

  it('applies the new criteria and asks for a save', () => {
    component.model.update((value) => ({
      ...value,
      ...{
        gender: Gender.WOMAN,
        genderSearch: Gender.MAN,
        minAge: 25,
        maxAge: 40,
      },
    }));
    component.genderAgeForm().markAsDirty();

    component.updateGenderAge();

    expect(user.genderAge).toEqual({
      gender: Gender.WOMAN,
      genderSearch: Gender.MAN,
      minAge: 25,
      maxAge: 40,
    });
    expect(component.genderAgeForm().dirty()).toBe(false);
    expect(updates).toEqual(['Gender and Age Updated']);
  });

  it('restores the saved criteria when the edition is cancelled', () => {
    component.model.update((value) => ({
      ...value,
      ...{ minAge: 25, maxAge: 40 },
    }));
    component.genderAgeForm().markAsDirty();

    component.cancel();

    expect(user.genderAge.minAge).toBe(18);
    expect(user.genderAge.maxAge).toBe(99);
    expect(component.model().minAge).toBe(18);
    expect(component.genderAgeForm().dirty()).toBe(false);
    expect(updates).toEqual([]);
  });
});
