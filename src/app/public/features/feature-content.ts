import { environment } from '../../../environments/environment';

export interface Feature {
  slug: string;
  icon: string;
  title: string;
  summary: string;
  picture: string;
  points: { title: string; text: string }[];
}

const sample = (path: string): string => `${environment.imagePath}${path}`;

export const FEATURES: Feature[] = [
  {
    slug: 'discover',
    icon: 'bx bx-compass',
    title: 'Discover',
    summary:
      'Profiles picked for you by distance, age and way of life, one card at a time.',
    picture: sample('woman-select-demo/Picture1.webp'),
    points: [
      {
        title: 'Swipe your way',
        text: 'Drag a card, tap a button or use your arrow keys.',
      },
      {
        title: 'Every photo at hand',
        text: 'Tap the sides of a picture to browse the album.',
      },
      {
        title: 'A hint when it counts',
        text: 'A badge tells you when someone already liked you.',
      },
    ],
  },
  {
    slug: 'chat',
    icon: 'bx bx-message-rounded-dots',
    title: 'Chat',
    summary:
      'A match opens a conversation, live, with new matches put up front.',
    picture: sample('man-select-demo/Picture2.webp'),
    points: [
      {
        title: 'Live messages',
        text: 'Messages and matches arrive without reloading the page.',
      },
      {
        title: 'Break the ice',
        text: 'Ready-made openers for the first message.',
      },
      {
        title: 'Your words, your call',
        text: 'Edit or delete what you sent, and unmatch at any time.',
      },
    ],
  },
  {
    slug: 'profile',
    icon: 'bx bx-user-circle',
    title: 'Profile',
    summary: 'Six photos, a few words and your way of life, saved in one tap.',
    picture: sample('man-profile-demo/Picture1.webp'),
    points: [
      {
        title: 'Photo grid',
        text: 'Pick your main picture, add or remove the others.',
      },
      {
        title: 'Completion meter',
        text: 'See at a glance what your profile still misses.',
      },
      {
        title: 'Lifestyle',
        text: 'Sport, animals, smoking, personality and more.',
      },
    ],
  },
  {
    slug: 'safety',
    icon: 'bx bx-shield-quarter',
    title: 'Safety',
    summary: 'You decide who reaches you, and your data leaves with you.',
    picture: sample('woman-profile-demo/Picture2.webp'),
    points: [
      {
        title: 'Matches only',
        text: 'Nobody can write to you without a like from both sides.',
      },
      {
        title: 'Delete for good',
        text: 'Closing an account removes its pictures, matches and messages.',
      },
      {
        title: 'Moderation',
        text: 'A back office lets administrators remove an account.',
      },
    ],
  },
];
