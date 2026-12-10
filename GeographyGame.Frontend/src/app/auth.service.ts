import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

const API = '';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenSignal = signal<string | null>(localStorage.getItem('gg-token'));

  readonly token = this.tokenSignal.asReadonly();
  readonly isAdmin = computed(() => {
    const token = this.tokenSignal();
    if (!token) {
      return false;
    }

    try {
      const encodedPayload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(encodedPayload)) as Record<string, unknown>;
      return Object.values(payload).includes('admin');
    } catch {
      return false;
    }
  });
  readonly isLoggedIn = computed(() => !!this.tokenSignal());

  constructor(private readonly http: HttpClient) {}

  login(login: string, password: string): Observable<{ token: string }> {
    return this.http
      .post<{ token: string }>(`${API}/api/Auth`, { login, password })
      .pipe(
        tap(({ token }) => {
          localStorage.setItem('gg-token', token);
          this.tokenSignal.set(token);
        })
      );
  }

  logout(): void {
    localStorage.removeItem('gg-token');
    this.tokenSignal.set(null);
  }
}
