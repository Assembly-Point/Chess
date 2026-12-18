// Vertical field of view for the 3D view. The scene is framed for a landscape window (50 degrees). On a
// portrait phone that leaves the sides of the table out of frame, so the vertical angle widens to keep the
// same horizontal angle the landscape framing has.
const LANDSCAPE_FOV = 50;

export function fovForAspect(aspect: number): number {
  if (!(aspect > 0) || aspect >= 1) return LANDSCAPE_FOV;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const halfHorizontal = Math.tan(rad(LANDSCAPE_FOV / 2));
  return (2 * Math.atan(halfHorizontal / aspect) * 180) / Math.PI;
}
