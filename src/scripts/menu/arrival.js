export const MENU_END = 3.8;

// A fresh arrival, including Entrar from the cover, plays the menu's own formation; history returns settled.
export function initialMenuTime(navigationType) {
  return navigationType === "back_forward" ? MENU_END : 0;
}
