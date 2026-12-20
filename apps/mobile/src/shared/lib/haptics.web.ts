const none = (): void => undefined;

/** Browsers have no haptics worth using; the visual feedback carries the moment. */
export const haptics = { selection: none, tap: none, success: none };
