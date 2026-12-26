import { AbstractControl } from '@angular/forms';

/**
 * Message to show under a field, once the user has been through it.
 *
 * @param control control of the field
 * @param label name of the field as the message words it
 */
export function fieldError(
  control: AbstractControl | null,
  label: string,
): string | undefined {
  if (!control?.touched || !control.errors) {
    return undefined;
  }
  if (control.errors['required']) {
    return `${label} is required`;
  }
  if (control.errors['email']) {
    return `${label} is invalid`;
  }
  if (control.errors['minlength']) {
    return `${label} is too short`;
  }
  if (control.errors['maxlength']) {
    return `${label} is too long`;
  }
  if (control.errors['passwordMismatch']) {
    return "Passwords don't match";
  }
  return `${label} is invalid`;
}
