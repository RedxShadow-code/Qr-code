/**
 * Haptic Vibration Feedback Utility
 * Uses navigator.vibrate API with defensive checks for mobile browsers
 */

export type HapticType = 'light' | 'medium' | 'success' | 'double' | 'error';

/**
 * Triggers subtle vibration feedback for mobile users
 * @param type 'light' (15ms), 'medium' (30ms), 'success' (40ms, 30ms pause, 60ms), 'error' (60ms, 40ms pause, 60ms)
 */
export const triggerHaptic = (type: HapticType = 'light'): boolean => {
  if (typeof window === 'undefined') return false;

  // Check if browser and device support the Vibration API
  if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
    try {
      switch (type) {
        case 'light':
          // Subtle tap feedback for button clicks & add-to-cart
          return navigator.vibrate(15);
        case 'medium':
          // Noticeable pulse for drawer opens or confirmations
          return navigator.vibrate(30);
        case 'success':
          // Rhythmic celebration pattern for checkout completion
          return navigator.vibrate([40, 30, 60]);
        case 'double':
          return navigator.vibrate([20, 20, 20]);
        case 'error':
          return navigator.vibrate([60, 40, 60]);
        default:
          return navigator.vibrate(15);
      }
    } catch {
      // Gracefully handle any permission or hardware restrictions
      return false;
    }
  }

  return false;
};
