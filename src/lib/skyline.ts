export type SiteStage = 'stuck' | 'hanging' | 'free' | 'done';

/**
 * How far the rescue at the unfinished building of this year is: the robot is stuck in the pit, hangs on the cable while
 * the building grows under it, or stands free on the roof. Nobody works on a building that is the tallest of all.
 */
export const siteStage = (count: number, tallest: number): SiteStage => {
  if (count > 0 && count >= tallest) {
    return 'done';
  }
  if (count < 150) {
    return 'stuck';
  }
  return count / tallest < 0.55 ? 'hanging' : 'free';
};

/** From this height on, the thief takes the plank to the new building. Before, it walks on the street. */
export const hasPlank = (count: number) => count >= 1000;
