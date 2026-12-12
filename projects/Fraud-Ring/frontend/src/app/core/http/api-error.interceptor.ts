import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ConnectionService } from '../services/connection.service';
import { toApiProblem } from './api-problem';

/**
 * Single error boundary for every backend call. Errors are never swallowed: they are
 * re-thrown as typed ApiProblemError objects, and transport failures flip the shared
 * connection state so the shell can show the API as offline.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const connection = inject(ConnectionService);
  const isApi = req.url.startsWith(environment.apiBaseUrl) || req.url.startsWith(environment.actuatorBaseUrl);
  if (!isApi) return next(req);

  return next(req).pipe(
    tap(() => connection.markReachable()),
    catchError((err: unknown) => {
      // Blob downloads carry their problem JSON inside a Blob; decode it first.
      if (err instanceof HttpErrorResponse && err.error instanceof Blob) {
        return from(err.error.text()).pipe(
          switchMap((text) => {
            const problem = toApiProblem(
              new HttpErrorResponse({ error: text, status: err.status, statusText: err.statusText, url: err.url ?? undefined }),
              environment.apiBaseUrl
            );
            report(connection, problem.unreachable);
            return throwError(() => problem);
          })
        );
      }
      const problem = toApiProblem(err, environment.apiBaseUrl);
      report(connection, problem.unreachable);
      return throwError(() => problem);
    })
  );
};

function report(connection: ConnectionService, unreachable: boolean | undefined): void {
  if (unreachable) connection.markUnreachable();
  else connection.markReachable();
}
