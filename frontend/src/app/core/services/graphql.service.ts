import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { DocumentNode } from 'graphql';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthPayload, SystemMenu, UserPermissionItem } from '../interfaces';

@Injectable({
  providedIn: 'root'
})
export class GraphQLService {
  private readonly apollo = inject(Apollo);

  /**
   * Execute a GraphQL query using Apollo Client
   */
  query<T = any, V extends Record<string, any> = Record<string, any>>(
    query: DocumentNode,
    variables?: V
  ): Observable<T> {
    return this.apollo
      .query<T>({
        query,
        variables,
        fetchPolicy: 'network-only'
      })
      .pipe(
        map(result => result.data as T)
      );
  }

  /**
   * Execute a GraphQL mutation using Apollo Client
   */
  mutate<T = any, V extends Record<string, any> = Record<string, any>>(
    mutation: DocumentNode,
    variables?: V
  ): Observable<T> {
    return this.apollo
      .mutate<T>({
        mutation,
        variables
      })
      .pipe(
        map(result => result.data as T)
      );
  }
}
