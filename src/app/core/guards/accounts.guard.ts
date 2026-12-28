import { InjectionToken, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../../environments/environment';

/** Whether this build of the application has an API to open accounts on. */
export const ACCOUNTS_ENABLED = new InjectionToken<boolean>(
  'ACCOUNTS_ENABLED',
  { providedIn: 'root', factory: () => environment.accountsEnabled },
);

/**
 * Keeps the screens that need the API out of reach of the showcase: the visitor lands on the sign in
 * page, which says accounts are paused.
 */
export const accountsGuard: CanActivateFn = () =>
  inject(ACCOUNTS_ENABLED) || inject(Router).createUrlTree(['/connect']);
