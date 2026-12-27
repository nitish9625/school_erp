import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { DocumentNode } from 'graphql';
import { Observable, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class GraphQLService {
  private readonly apollo = inject(Apollo);

  query<T = any, V extends Record<string, any> = Record<string, any>>(
    query: DocumentNode,
    variables?: V
  ): Observable<T> {
    return this.apollo
      .query<T>({ query, variables, fetchPolicy: 'network-only' })
      .pipe(map((r) => r.data as T));
  }

  mutate<T = any, V extends Record<string, any> = Record<string, any>>(
    mutation: DocumentNode,
    variables?: V
  ): Observable<T> {
    return this.apollo
      .mutate<T>({ mutation, variables })
      .pipe(map((r) => r.data as T));
  }
}
