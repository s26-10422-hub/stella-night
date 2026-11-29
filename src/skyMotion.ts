export type MovingMeteor = { x: number; y: number; speed: number; tail: number };

export function advanceMeteor(meteor: MovingMeteor, dt: number, width: number, height: number, random: () => number) {
  meteor.x -= dt * meteor.speed * .56;
  meteor.y += dt * meteor.speed * .83;
  // Wait until the glow AND the full tail have left the actual canvas.
  const goneLeft = meteor.x + Math.max(16, meteor.tail * .56) < -24;
  const goneBottom = meteor.y - Math.max(16, meteor.tail * .83) > height + 24;
  if (!goneLeft && !goneBottom) return false;

  // Re-enter from outside the top/right, never from another visible position.
  if (random() < .5) {
    meteor.x = width * (.1 + random() * .9);
    meteor.y = -40;
  } else {
    meteor.x = width + 40;
    meteor.y = height * random() * .6;
  }
  return true;
}
