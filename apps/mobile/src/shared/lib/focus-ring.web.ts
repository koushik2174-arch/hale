import { colors } from '@/shared/theme';

const ID = 'hale-focus-ring';

/**
 * A visible ring for keyboard users only (`:focus-visible`), never on a mouse click. Text fields
 * are left out: they show focus with their own border. `!important` beats react-native-web's
 * inline `outline: none`.
 */
export function installFocusRing(): void {
  if (typeof document === 'undefined' || document.getElementById(ID)) return;
  const style = document.createElement('style');
  style.id = ID;
  style.textContent = `
    [role="button"]:focus-visible, [role="tab"]:focus-visible, [role="switch"]:focus-visible,
    [role="link"]:focus-visible, a:focus-visible, input[type="checkbox"]:focus-visible {
      outline: 2px solid ${colors.primary} !important;
      outline-offset: 3px;
    }`;
  document.head.appendChild(style);
}
