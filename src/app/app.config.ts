import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import {
  ApplicationConfig,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import {
  provideRouter,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';
import { routes } from './app.routes';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { SmartPreloading } from './core/services/smart-preloading.service';

export const appConfig: ApplicationConfig = {
  providers: [
    // The screens hold their state in signals and every component is checked on push: nothing
    // depends on zone.js noticing a task any more, so the change detection is driven by the
    // notifications the signals send.
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled',
      }),
      withPreloading(SmartPreloading),
    ),
    provideHttpClient(withFetch(), withInterceptors([errorInterceptor])),
    // Takes over the prerendered pages instead of drawing them again.
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
  ],
};
