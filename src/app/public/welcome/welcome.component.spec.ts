import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ACCOUNTS_ENABLED } from '../../core/guards/accounts.guard';
import { WelcomeComponent } from './welcome.component';

describe('WelcomeComponent', () => {
  function render(accountsEnabled: boolean): HTMLElement {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ACCOUNTS_ENABLED, useValue: accountsEnabled },
      ],
    });
    const fixture = TestBed.createComponent(WelcomeComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('offers to open an account when there is an API', () => {
    const page = render(true);

    expect(page.textContent).toContain('Create my account');
    expect(page.textContent).toContain('Sign in');
    expect(page.querySelector('#run')).toBeNull();
  });

  it('explains how to run the project when accounts are closed', () => {
    const page = render(false);

    expect(page.textContent).toContain('Sign-ups are closed for now');
    expect(page.textContent).not.toContain('Create my account');
    expect(page.querySelector('#run')?.textContent).toContain('git clone');
  });
});
