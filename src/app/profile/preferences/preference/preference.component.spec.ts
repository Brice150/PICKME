import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Smokes } from '../../../core/enums/smokes';
import { Preference } from '../../../core/interfaces/preference';
import { User } from '../../../core/interfaces/user';
import { userFixture } from '../../../core/testing/user.fixture';
import { PreferenceComponent } from './preference.component';

describe('PreferenceComponent', () => {
  const smokingPreference: Preference = {
    title: 'Smoking',
    name: 'smokes',
    elements: Object.values(Smokes),
    class: 'bx bx-wind',
  };
  let fixture: ComponentFixture<PreferenceComponent>;
  let component: PreferenceComponent;
  let user: User;
  let updates: number;

  beforeEach(async () => {
    user = userFixture({ preferences: { smokes: Smokes.NO } });
    await TestBed.configureTestingModule({
      imports: [PreferenceComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(PreferenceComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('preference', smokingPreference);
    fixture.componentRef.setInput('user', user);
    fixture.detectChanges();
    updates = 0;
    component.updateEvent.subscribe(() => updates++);
  });

  /** Returns the button offering an answer. */
  function choice(answer: string): HTMLButtonElement {
    return Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((button) => button.textContent?.trim() === answer)!;
  }

  it('shows the answer already saved as picked', () => {
    expect(choice(Smokes.NO).getAttribute('aria-pressed')).toBe('true');
    expect(choice(Smokes.YES).getAttribute('aria-pressed')).toBe('false');
  });

  it('saves the answer as soon as it is picked', () => {
    choice(Smokes.YES).click();
    fixture.detectChanges();

    expect(user.preferences?.smokes).toBe(Smokes.YES);
    expect(choice(Smokes.YES).getAttribute('aria-pressed')).toBe('true');
    expect(updates).toBe(1);
  });

  it('saves nothing when the answer is picked again', () => {
    component.select(Smokes.NO, 'smokes');

    expect(updates).toBe(0);
  });

  it('handles a profile that never answered that question', () => {
    fixture.componentRef.setInput(
      'user',
      userFixture({ preferences: undefined }),
    );
    fixture.detectChanges();
    expect(component.isSelected(Smokes.NO, 'smokes')).toBe(false);

    component.select(Smokes.NO, 'smokes');

    expect(component.user().preferences?.smokes).toBe(Smokes.NO);
  });
});
