import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  code?: string;
  message?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

// Our own wording for the errors people meet most often.
// Any other code falls back to the message the server sent, which is already readable.
const MESSAGES: Record<string, string> = {
  'Auth.InvalidCredentials': 'The email or password is not correct.',
  'Auth.Unauthorized': 'Your session has ended. Please sign in again.',
  'Auth.Forbidden': 'Your role is not allowed to do this.',
  'Reservation.NoAvailability': 'There are not enough free rooms for these dates.',
  'Guest.Duplicate': 'This guest is already registered.',
  'Server.Error': 'Something went wrong on the server. Please try again.',
};

export function friendlyMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Something went wrong. Please try again.';
  }
  if (err.status === 0) {
    return 'Cannot reach the server. Check that the API is running.';
  }

  const body = (err.error ?? {}) as ApiErrorBody;

  if (body.code && MESSAGES[body.code]) {
    return MESSAGES[body.code];
  }
  if (body.code === 'Validation.Failed' && body.errors) {
    const first = Object.values(body.errors).flat()[0];
    return first ? `Please check the form: ${first}` : 'Some fields are not valid.';
  }
  return body.message ?? 'Something went wrong. Please try again.';
}