import { environment } from '../../../environments/environment';
import { Gender } from '../../core/enums/gender';
import { UserRole } from '../../core/enums/user-role';
import { Picture } from '../../core/interfaces/picture';
import { User } from '../../core/interfaces/user';

function album(folder: string, order: number[]): Picture[] {
  return order.map((number, index) => {
    const url = `${environment.imagePath}${folder}-demo/Picture${number}.webp`;
    return { id: number, url, thumbnailUrl: url, isMainPicture: index === 0 };
  });
}

function profile(
  id: number,
  nickname: string,
  age: number,
  job: string,
  description: string,
  pictures: Picture[],
  extra: Partial<User> = {},
): User {
  const birthDate = new Date();
  birthDate.setFullYear(birthDate.getFullYear() - age);
  return {
    id,
    userRole: UserRole.HIDDEN,
    nickname,
    job,
    description,
    birthDate,
    email: '',
    height: 168,
    genderAge: {
      gender: Gender.WOMAN,
      genderSearch: Gender.MAN,
      minAge: 18,
      maxAge: 60,
    },
    geolocation: {
      latitude: '0',
      longitude: '0',
      distanceSearch: 100,
      distance: 3 * id,
    },
    // Nothing to read from a server: the album is already there.
    pictures,
    picturesLoaded: true,
    ...extra,
  };
}

/** Invented people, to try the application without an account. */
export function sampleProfiles(): User[] {
  return [
    profile(
      1,
      'Alice',
      29,
      'Designer',
      'Sketchbook in the bag, always looking for the next good coffee.',
      album('woman-select', [1, 2, 3]),
      { gold: true },
    ),
    profile(
      2,
      'Julie',
      31,
      'Nurse',
      'Long walks, bad puns and weekends by the sea.',
      album('woman-profile', [1, 2, 3]),
    ),
    profile(
      3,
      'Emma',
      27,
      'Architect',
      'Museums on Saturday, climbing on Sunday.',
      album('woman-select', [3, 1, 2]),
    ),
  ];
}
