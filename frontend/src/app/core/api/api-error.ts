import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof HttpErrorResponse)) return fallback;
  if (error.status === 0) return 'No se pudo conectar con el backend. Verifica que esté iniciado en el puerto 3000.';
  const message = error.error?.error;
  if (typeof message === 'string' && message.trim()) return message;
  if (error.status === 401) return 'La sesión venció. Vuelve a ingresar para continuar.';
  if (error.status === 403) return 'Tu perfil no tiene permiso para realizar esta acción.';
  return fallback;
}
