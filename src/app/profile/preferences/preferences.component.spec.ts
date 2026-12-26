import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlcoholDrinking } from '../../core/enums/alcohol-drinking';
import { ConnectService } from '../../core/services/connect.service';
import { userFixture } from '../../core/testing/user.fixture';
import { PreferencesComponent } from './preferences.component';

describe('PreferencesComponent', () => {
  let fixture: ComponentFixture<PreferencesComponent>;
  let component: PreferencesComponent;
  let updates: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreferencesComponent],
      providers: [
        {
          provide: ConnectService,
          useValue: { connectedUser: signal(userFixture()) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PreferencesComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('user', userFixture({ preferences: {} }));
    fixture.detectChanges();
    updates = [];
    component.updateEvent.subscribe((message) => updates.push(message));
  });

  it('lists the eight questions at once', () => {
    expect(component.preferences.length).toBe(8);
    expect(
      fixture.nativeElement.querySelectorAll('app-preference').length,
    ).toBe(8);
  });

  it('offers every answer of the question it displays', () => {
    expect(component.preferences[0].name).toBe('alcoholDrinking');
    expect(component.preferences[0].elements).toEqual([
      AlcoholDrinking.NO,
      AlcoholDrinking.MAYBE,
      AlcoholDrinking.YES,
    ]);
  });

  it('asks for a save when an answer is confirmed', () => {
    component.updatePreferences();

    expect(updates).toEqual(['Preferences Updated']);
  });
});
