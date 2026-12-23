import { type ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  PreloadAllModules,
  RedirectCommand,
  Router,
  provideRouter,
  withComponentInputBinding,
  withEnabledBlockingInitialNavigation,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      // The outline in index.html stays until the first page is ready to replace all of it.
      withEnabledBlockingInitialNavigation(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      withPreloading(PreloadAllModules),
      withViewTransitions({
        skipInitialTransition: true,
        // Going back is instant. A phone's swipe already has the system's own animation.
        onViewTransitionCreated: ({ transition }) => {
          if (inject(Router).currentNavigation()?.trigger === 'popstate') {
            transition.skipTransition();
          }
        },
      }),
      withNavigationErrorHandler(
        () =>
          new RedirectCommand(inject(Router).parseUrl('/not-loaded'), { skipLocationChange: true }),
      ),
    ),
  ],
};
