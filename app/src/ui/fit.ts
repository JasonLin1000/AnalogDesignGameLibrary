// The side panel never scrolls the page: when its task list does not fit, it gets denser step by step
// (data-fit on the aside, styled in styles.css): 1 folds the coach card, 2 shortens rows, 3 collapses bonus tiers, 4 trims notes.
import { useLayoutEffect, type RefObject } from 'react';

export const FIT_STEPS = 4;

export function useFit(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const aside = ref.current;
    const task = aside?.querySelector<HTMLElement>('.brief-task');
    if (!aside || !task) return;
    let busy = false;
    const fit = () => {
      if (busy) return;
      busy = true;
      for (let lv = 0; lv <= FIT_STEPS; lv++) {
        aside.dataset.fit = String(lv);
        if (task.scrollHeight - task.clientHeight <= 2) break;
      }
      busy = false;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(aside);
    // results arriving, hints opening, tabs switching: re-fit on any content change
    const mo = new MutationObserver(fit);
    mo.observe(aside, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [ref]);
}
