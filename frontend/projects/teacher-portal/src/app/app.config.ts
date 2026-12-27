import { ApplicationConfig, provideZonelessChangeDetection, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache } from '@apollo/client/core';
import { SetContextLink } from '@apollo/client/link/context';

import { routes } from './app.routes';
import { authInterceptor, errorInterceptor } from './core/interceptors/auth.interceptor';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideApollo(() => {
      const httpLink = inject(HttpLink);
      const authLink = new SetContextLink((_op, prev) => {
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('sp_token') : null;
        const orgId = typeof localStorage !== 'undefined' ? localStorage.getItem('sp_org_id') : null;
        const prevHeaders = (prev as any)?.headers || {};
        return {
          headers: {
            ...prevHeaders,
            authorization: token ? `Bearer ${token}` : '',
            'x-organization-id': orgId || '',
          },
        };
      });

      return {
        link: authLink.concat(httpLink.create({ uri: environment.graphqlUrl })),
        cache: new InMemoryCache({
          typePolicies: {
            SystemMenuType: {
              fields: {
                subItems: { merge: (_existing, incoming) => incoming },
                children: { merge: (_existing, incoming) => incoming },
              },
            },
          },
        }),
      };
    }),
  ],
};
