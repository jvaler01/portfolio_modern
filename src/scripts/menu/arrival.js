export const MENU_END = 3.8;

export function initialMenuTime(referrer, origin, navigationType) {
  if (navigationType === "back_forward") return MENU_END;
  if (!referrer || navigationType === "reload") return 0;
  try {
    const source = new URL(referrer);
    return source.origin === origin && source.pathname === "/" ? MENU_END : 0;
  } catch {
    return 0;
  }
}
