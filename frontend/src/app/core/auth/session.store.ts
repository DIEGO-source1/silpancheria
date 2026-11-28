import { Injectable, signal } from '@angular/core';
import type { ApiUser } from '../api/contracts';
import { ApiSession, DemoSession, SessionRole, WorkSession, isSessionRole, mapApiRoleToSessionRole } from './session-role';

const STORAGE_KEY = 'silpancheria-demo-session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  readonly session = signal<WorkSession | null>(this.restoreSession());

  startDemo(role: SessionRole): void {
    this.setDemoRole(role);
  }

  setDemoRole(role: SessionRole): void {
    const nextSession: DemoSession = {
      source: 'demo',
      displayName: 'Equipo de demostración',
      initials: 'ED',
      role,
    };

    this.session.set(nextSession);
    this.persist(nextSession);
  }

  startApiSession(user: ApiUser, token: string): void {
    const session: ApiSession = {
      source: 'api',
      displayName: user.name,
      initials: initialsFor(user.name),
      email: user.email,
      role: mapApiRoleToSessionRole(user.role),
      token,
    };
    this.session.set(session);
    this.persist(session);
  }

  updateApiUser(user: ApiUser): void {
    const current = this.session();
    if (!current || current.source !== 'api') return;
    this.startApiSession(user, current.token);
  }

  accessToken(): string | null {
    const current = this.session();
    return current?.source === 'api' ? current.token : null;
  }

  endSession(): void {
    this.session.set(null);

    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  private restoreSession(): WorkSession | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const storedValue = window.sessionStorage.getItem(STORAGE_KEY);
      if (!storedValue) return null;

      const parsedValue: unknown = JSON.parse(storedValue);
      if (isSession(parsedValue)) {
        return parsedValue;
      }
      // Accept the earlier demo storage shape while users have an existing tab open.
      if (typeof parsedValue === 'object' && parsedValue !== null && 'role' in parsedValue && isSessionRole(parsedValue.role)) {
        return {
          source: 'demo',
          displayName: 'Equipo de demostración',
          initials: 'ED',
          role: parsedValue.role,
        };
      }
    } catch {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }

    return null;
  }

  private persist(session: WorkSession): void {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    }
  }
}

function isSession(value: unknown): value is WorkSession {
  if (typeof value !== 'object' || value === null || !('role' in value) || !isSessionRole(value.role)) return false;
  if (!('source' in value)) return false;
  if (value.source === 'demo') return true;
  return value.source === 'api' && 'token' in value && typeof value.token === 'string' && 'email' in value && typeof value.email === 'string' && 'displayName' in value && typeof value.displayName === 'string' && 'initials' in value && typeof value.initials === 'string';
}

function initialsFor(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'EV';
}
