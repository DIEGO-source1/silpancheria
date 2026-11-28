import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { ApiUser, CurrentUserResponse, LoginResponse } from '../api/contracts';
import { SessionStore } from './session.store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionStore = inject(SessionStore);

  login(email: string, password: string): Observable<ApiUser> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap(({ user, token }) => this.sessionStore.startApiSession(user, token)),
      map(({ user }) => user),
    );
  }

  restoreSession(): Observable<boolean> {
    const session = this.sessionStore.session();
    if (!session) return of(false);
    if (session.source === 'demo') return of(true);

    return this.http.get<CurrentUserResponse>('/api/me').pipe(
      tap(({ user }) => this.sessionStore.updateApiUser(user)),
      map(() => true),
      catchError(() => {
        this.sessionStore.endSession();
        return of(false);
      }),
    );
  }
}
