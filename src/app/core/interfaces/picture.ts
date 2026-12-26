export interface Picture {
  id: number;
  /** Paths relative to the root of the API, absent for a picture without a file. */
  url?: string;
  thumbnailUrl?: string;
  isMainPicture: boolean;
}
