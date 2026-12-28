export type ChangeType = 'feature' | 'improvement' | 'fix';

export interface Release {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  summary?: string;
  changes: { type: ChangeType; text: string }[];
}

/** Newest first. The version of the latest entry has to match the one of package.json. */
export const RELEASES: Release[] = [
  {
    version: '2.1.0',
    date: '2026-12-28',
    changes: [
      { type: 'improvement', text: 'Technical update of the application.' },
    ],
  },
  {
    version: '2.0.0',
    date: '2026-12-26',
    summary: 'A whole new PickMe: a new look and a much faster application.',
    changes: [
      {
        type: 'feature',
        text: 'Swipe cards: drag right to like, left to pass, and use the arrows to see the other photos.',
      },
      {
        type: 'feature',
        text: 'New messaging: conversations side by side, new matches up front and icebreakers to get started.',
      },
      {
        type: 'feature',
        text: 'Profile page with a photo grid, a completion meter and one-tap lifestyle answers.',
      },
      {
        type: 'feature',
        text: 'Light and dark themes, following your device.',
      },
      { type: 'feature', text: 'This changelog.' },
      {
        type: 'feature',
        text: 'A home page, feature pages and a demo to try without an account.',
      },
      {
        type: 'improvement',
        text: 'Photos are lighter and load much faster, and the matches page only loads what it shows.',
      },
      {
        type: 'improvement',
        text: 'New navigation and notification panel, with a tab bar on mobile.',
      },
      {
        type: 'fix',
        text: 'Messages longer than 255 characters can now be sent.',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2024-04-15',
    summary: 'First release of PickMe.',
    changes: [
      { type: 'feature', text: 'Profiles, likes, matches and messages.' },
    ],
  },
];

export const APP_VERSION = RELEASES[0].version;
