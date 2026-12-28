import {
  maxLength,
  minLength,
  required,
  SchemaPath,
  validate,
} from '@angular/forms/signals';

/** A password and its confirmation, which have to be the same. */
export function passwordRules(
  password: SchemaPath<string>,
  duplicate: SchemaPath<string>,
): void {
  for (const path of [password, duplicate]) {
    required(path);
    minLength(path, 5);
    maxLength(path, 30);
  }
  const fits = (value: string) => value.length >= 5 && value.length <= 30;
  validate(duplicate, ({ value, valueOf }) => {
    const expected = valueOf(password);
    return fits(expected) && fits(value()) && value() !== expected
      ? { kind: 'passwordMismatch' }
      : undefined;
  });
}
