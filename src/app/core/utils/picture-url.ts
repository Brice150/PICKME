import { environment } from '../../../environments/environment';
import { Picture } from '../interfaces/picture';

export const NO_IMAGE = `${environment.imagePath}No-Image.png`;

/**
 * Address an image tag can load. The API answers with paths relative to its own root, which is not
 * the origin of the application.
 *
 * @param picture picture to display, the placeholder standing in for a missing one
 * @param thumbnail asks for the small version, for lists and avatars
 */
export function pictureUrl(picture?: Picture, thumbnail = false): string {
  const path = thumbnail ? picture?.thumbnailUrl : picture?.url;
  if (!path) {
    return NO_IMAGE;
  }
  // The sample profiles of the demonstration point at files shipped with the application.
  return path.startsWith('./') ? path : `${environment.apiBaseUrl}${path}`;
}
