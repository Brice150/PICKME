import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ACCOUNTS_ENABLED } from '../core/guards/accounts.guard';
import { ConnectComponent } from './connect.component';

describe('ConnectComponent without an API', () => {
  it('says accounts are closed and offers no form', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ACCOUNTS_ENABLED, useValue: false },
      ],
    });
    const fixture = TestBed.createComponent(ConnectComponent);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.textContent).toContain('Sign-ups are closed for now');
    expect(page.querySelector('app-login, app-register, form')).toBeNull();
  });
});
