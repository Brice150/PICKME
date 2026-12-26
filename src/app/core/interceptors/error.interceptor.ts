import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ToastService } from '../services/toast.service';
import { catchError, throwError } from 'rxjs';
import { ConnectService } from '../services/connect.service';

/**
 * Tells whether the failure means the account no longer exists: the menu polls the notifications
 * every ten seconds, so it is the first call to answer once an administrator closed the account.
 */
function isAccountGone(error: HttpErrorResponse): boolean {
  return (
    !!error.url?.includes('notification/all') &&
    (error.status === 404 || error.status === 500)
  );
}

/**
 * Reports the failed calls to the user.
 *
 * The session is only dropped when it is genuinely over: an expired session, or an account that
 * has been closed. A refused action or a server error leaves the user where they are, since
 * logging them out would cost them the screen they were on for a failure they can retry.
 *
 * The login call is left alone: the connection screen animates its own error.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const connectService = inject(ConnectService);

  if (req.url.includes('/login')) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.url?.includes('/registration')) {
        toast.error(error.error, 'Error');
      } else if (error.status === 401) {
        connectService.logout();
        toast.error('Please login again', 'Unauthorized');
      } else if (isAccountGone(error)) {
        connectService.logout();
        toast.error(
          'Your account has been deleted by an admin',
          'Account Deleted',
        );
      } else if (error.status === 403) {
        toast.error('You are not allowed to do this action', 'Forbidden');
      } else {
        toast.error(error.message, 'Error');
      }
      return throwError(() => error);
    }),
  );
};
