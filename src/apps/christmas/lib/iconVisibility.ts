import { useCallback } from 'react';
import { BUILT_IN_CHRISTMAS_SHAPES } from './christmasIcons';
import type { CustomIcon } from '../types/christmas';

const BUILT_IN_IDS = new Set(BUILT_IN_CHRISTMAS_SHAPES.map((s) => s.id));

/**
 * Whether an icon was switched off in the admin page: it then disappears everywhere, together with the wishes
 * that use it (they are only hidden, never deleted). Selfies are not icons, so they always stay.
 * A custom icon that is not in the active list (hidden or deleted) counts as switched off.
 */
export function useIsIconHidden(disabledBuiltInIds: string[], customIcons: CustomIcon[]) {
  return useCallback(
    (shapeId: string) => {
      if (shapeId.startsWith('selfie-')) return false;
      if (BUILT_IN_IDS.has(shapeId)) return disabledBuiltInIds.includes(shapeId);
      return !customIcons.some((icon) => icon.id === shapeId && icon.active);
    },
    [disabledBuiltInIds, customIcons],
  );
}
