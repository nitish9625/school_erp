import { ApplicationConfig, provideZonelessChangeDetection, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache } from '@apollo/client/core';
import { SetContextLink } from '@apollo/client/link/context';

import { routes } from './app.routes';
import { authInterceptor, errorInterceptor } from './core/interceptors';
import { environment } from '../environments';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    provideApollo(() => {
      const httpLink = inject(HttpLink);

      // Context link for injecting JWT token and Tenant ID into Apollo requests
      const authLink = new SetContextLink((operation, prevContext) => {
        const token = localStorage.getItem('erp_token');
        const orgId = localStorage.getItem('erp_org_id');
        const prevHeaders = (prevContext as any)?.headers || {};
        return {
          headers: {
            ...prevHeaders,
            authorization: token ? `Bearer ${token}` : '',
            'x-organization-id': orgId || '',
          }
        };
      });

      return {
        link: authLink.concat(httpLink.create({ uri: environment.graphqlUrl })),
        cache: new InMemoryCache(),
      };
    })
  ]
};
