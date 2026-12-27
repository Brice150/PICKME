import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { ACCOUNTS_ENABLED, accountsGuard } from './accounts.guard';

describe('accountsGuard', () => {
  function run(enabled: boolean): unknown {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ACCOUNTS_ENABLED, useValue: enabled },
      ],
    });
    return TestBed.runInInjectionContext(() =>
      accountsGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  it('lets the sign in screens through when there is an API', () => {
    expect(run(true)).toBe(true);
  });

  it('sends the showcase to the page saying accounts are closed', () => {
    const result = run(false) as UrlTree;

    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/connect');
  });
});
