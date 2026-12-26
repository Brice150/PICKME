import { PreferenceName } from '../interfaces/preference';
import { User } from '../interfaces/user';

export const LIFESTYLE_ICONS: Record<PreferenceName, string> = {
  alcoholDrinking: 'bx bx-drink',
  smokes: 'bx bx-wind',
  sportPractice: 'bx bx-dumbbell',
  parenthood: 'bx bx-child',
  gamer: 'bx bx-joystick',
  animals: 'bx bxs-cat',
  organised: 'bx bx-layer',
  personality: 'bx bx-user-voice',
};

/** The answers a user gave about their way of life, ready to be listed as tags. */
export function lifestyleOf(user: User): { label: string; icon: string }[] {
  const preferences = (user.preferences ?? {}) as Partial<
    Record<PreferenceName, string>
  >;
  return (Object.keys(LIFESTYLE_ICONS) as PreferenceName[])
    .filter((name) => !!preferences[name])
    .map((name) => ({
      label: preferences[name]!,
      icon: LIFESTYLE_ICONS[name],
    }));
}
