import { FieldState } from '@angular/forms/signals';

/** Messages of the rules a field can break, the first one found is shown. */
const MESSAGES: [kind: string, message: (label: string) => string][] = [
  ['required', (label) => `${label} is required`],
  ['email', (label) => `${label} is invalid`],
  ['minLength', (label) => `${label} is too short`],
  ['maxLength', (label) => `${label} is too long`],
  ['passwordMismatch', () => "Passwords don't match"],
];

/**
 * Message to show under a field, once the user has been through it.
 *
 * @param field state of the field
 * @param label name of the field as the message words it
 */
export function fieldError(
  field: Pick<FieldState<unknown>, 'touched' | 'errors'>,
  label: string,
): string | undefined {
  const errors = field.errors();
  if (!field.touched() || errors.length === 0) {
    return undefined;
  }
  const found = MESSAGES.find(([kind]) =>
    errors.some((error) => error.kind === kind),
  );
  return found ? found[1](label) : `${label} is invalid`;
}
