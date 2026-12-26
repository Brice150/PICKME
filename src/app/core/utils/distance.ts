/** Distance to another profile, as the screens word it. */
export function distanceLabel(distance: number | undefined): string {
  return `${distance ?? 0} km away`;
}
