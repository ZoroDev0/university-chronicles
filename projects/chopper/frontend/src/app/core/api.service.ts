import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import {
  AiInsight,
  AiStatus,
  ExperimentSummary,
  HistoryItem,
  Json,
  ModelSummary,
  Page,
  PatientFeatures,
  PredictionRequest,
  PredictionResponse,
  SystemStatus,
} from './models';

export const API_BASE = '/api';

/** Error shape used by every page for its error state. */
export interface ApiError {
  status: number;
  title: string;
  detail: string;
  fieldErrors?: Record<string, string>;
}

export function toApiError(err: HttpErrorResponse): ApiError {
  const body = err.error && typeof err.error === 'object' ? err.error : {};
  if (err.status === 0) {
    return { status: 0, title: 'Backend unreachable', detail: 'Could not reach the CHOPPER backend. Is it running?' };
  }
  return {
    status: err.status,
    title: body.title ?? `HTTP ${err.status}`,
    detail: body.detail ?? err.message,
    fieldErrors: body.errors,
  };
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  private wrap<T>(obs: Observable<T>): Observable<T> {
    return obs.pipe(catchError((e: HttpErrorResponse) => throwError(() => toApiError(e))));
  }

  predict(req: PredictionRequest): Observable<PredictionResponse> {
    return this.wrap(this.http.post<PredictionResponse>(`${API_BASE}/predictions`, req));
  }

  aiInsight(model: string | null, features: PatientFeatures): Observable<AiInsight> {
    return this.wrap(this.http.post<AiInsight>(`${API_BASE}/insights/ai`, { model, features }));
  }

  aiStatus(): Observable<AiStatus> {
    return this.wrap(this.http.get<AiStatus>(`${API_BASE}/insights/ai/status`));
  }

  history(page = 0, size = 20): Observable<Page<HistoryItem>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.wrap(this.http.get<Page<HistoryItem>>(`${API_BASE}/predictions`, { params }));
  }

  models(): Observable<ModelSummary[]> {
    return this.wrap(this.http.get<ModelSummary[]>(`${API_BASE}/models`));
  }

  modelMetrics(name: string): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/models/${encodeURIComponent(name)}/metrics`));
  }

  compare(): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/models/compare`));
  }

  explain(name: string): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/explain/${encodeURIComponent(name)}`));
  }

  datasetSummary(): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/dataset/summary`));
  }

  datasetGraphs(): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/dataset/graphs`));
  }

  experiments(): Observable<ExperimentSummary[]> {
    return this.wrap(this.http.get<ExperimentSummary[]>(`${API_BASE}/experiments`));
  }

  experiment(key: string): Observable<Json> {
    return this.wrap(this.http.get<Json>(`${API_BASE}/experiments/${encodeURIComponent(key)}`));
  }

  status(): Observable<SystemStatus> {
    return this.wrap(this.http.get<SystemStatus>(`${API_BASE}/system/status`));
  }

  /** ML-service graph URLs look like "/graphs/x.png"; the backend proxies them under /api/graphs. */
  graphUrl(mlUrl: string): string {
    return `${API_BASE}${mlUrl.startsWith('/') ? mlUrl : '/' + mlUrl}`;
  }
}
