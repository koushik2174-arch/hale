/** Browsers manage permissions in the address bar; there is no settings page to open. */
export function canOpenSettings(): boolean {
  return false;
}

export function openSettings(): void {
  // Nothing to open on the web.
}
