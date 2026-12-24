import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_URL } from './api.config';

type Query = Record<string, string | number | boolean | null | undefined>;

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private http = inject(HttpClient);

  get<T>(path: string, query?: Query) {
    return this.http.get<T>(API_URL + path, { params: this.params(query) });
  }

  post<T>(path: string, body: unknown = {}) {
    return this.http.post<T>(API_URL + path, body);
  }

  put<T>(path: string, body: unknown) {
    return this.http.put<T>(API_URL + path, body);
  }

  patch<T>(path: string, body: unknown) {
    return this.http.patch<T>(API_URL + path, body);
  }
  delete<T>(path: string) {
    return this.http.delete<T>(API_URL + path);
  }

  // Empty filters are left out, so { q: '' } does not become ?q=
  private params(query?: Query) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}