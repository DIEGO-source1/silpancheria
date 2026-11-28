import { Injectable, signal } from '@angular/core';
import { DemoSession, SessionRole, isSessionRole } from './session-role';

const STORAGE_KEY = 'silpancheria-demo-session';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  readonly session = signal<DemoSession | null>(this.restoreSession());

  startDemo(role: SessionRole): void {
    this.setDemoRole(role);
  }

  setDemoRole(role: SessionRole): void {
    const nextSession: DemoSession = {
      displayName: 'Equipo de demostración',
      initials: 'ED',
      role,
    };

    this.session.set(nextSession);
    this.persist(nextSession);
  }

  endDemo(): void {
    this.session.set(null);

    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }

  private restoreSession(): DemoSession | null {
    if (typeof window === 'undefined') {
      return null;
    }

    try {
      const storedValue = window.sessionStorage.getItem(STORAGE_KEY);
      if (!storedValue) return null;

      const parsedValue: unknown = JSON.parse(storedValue);
      if (
        typeof parsedValue === 'object' &&
        parsedValue !== null &&
        'role' in parsedValue &&
        isSessionRole(parsedValue.role)
      ) {
        return {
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

  private persist(session: DemoSession): void {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ role: session.role }));
    }
  }
}
