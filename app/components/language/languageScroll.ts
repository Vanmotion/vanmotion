type ScrollPosition = {
  selector: string | null;
  top: number;
  left: number;
  anchor: string | null;
  offset: number;
};

export type LanguageScrollSnapshot = ScrollPosition[];

function selectorFor(element: Element): string {
  if (element.id) {
    return "#" + CSS.escape(element.id);
  }

  for (const attr of [
    "data-vanmotion-home-scroll",
    "data-vm-page-viewport",
    "data-chapter",
    "data-recommendation-id",
  ]) {
    if (element.hasAttribute(attr)) {
      return "[" + attr + '="' +
        CSS.escape(element.getAttribute(attr) || "") + '"]';
    }
  }

  if (element === document.body) return "body";

  const parent = element.parentElement;
  const tag = element.tagName.toLowerCase();

  if (!parent) return tag;

  const siblings = Array.from(parent.children).filter(
    (child) => child.tagName === element.tagName
  );

  return selectorFor(parent) + " > " + tag +
    ":nth-of-type(" + (siblings.indexOf(element) + 1) + ")";
}

export function captureLanguageScroll(): LanguageScrollSnapshot {
  const snapshot: LanguageScrollSnapshot = [];
  const root = document.scrollingElement as HTMLElement | null;

  const capture = (
    element: HTMLElement,
    isDocument: boolean
  ) => {
    const top = isDocument
      ? 0
      : element.getBoundingClientRect().top;

    const line = top + Math.min(element.clientHeight * 0.25, 180);

    let anchor: HTMLElement | undefined;

    if (element.scrollTop > 1) {
      const scope = isDocument ? document.body : element;

      anchor = Array.from(
        scope.querySelectorAll<HTMLElement>(
          "section, article, [data-chapter], [data-recommendation-id]"
        )
      ).filter((node) => {
        const rect = node.getBoundingClientRect();

        return rect.height > 40 &&
          rect.width > 0 &&
          rect.top <= line &&
          rect.bottom > line;
      }).sort((a, b) =>
        a.getBoundingClientRect().height -
        b.getBoundingClientRect().height
      )[0];
    }

    snapshot.push({
      selector: isDocument ? null : selectorFor(element),
      top: element.scrollTop,
      left: element.scrollLeft,
      anchor: anchor ? selectorFor(anchor) : null,
      offset: anchor
        ? anchor.getBoundingClientRect().top - top
        : 0,
    });
  };

  if (root) capture(root, true);

  for (const element of Array.from(
    document.body.querySelectorAll<HTMLElement>("*")
  )) {
    if (element === root) continue;
    if (!element.clientWidth || !element.clientHeight) continue;

    const vertical =
      element.scrollHeight > element.clientHeight + 1;

    const horizontal =
      element.scrollWidth > element.clientWidth + 1;

    if (!vertical && !horizontal) continue;

    const style = window.getComputedStyle(element);

    if (
      (vertical && /auto|scroll/.test(style.overflowY)) ||
      (horizontal && /auto|scroll/.test(style.overflowX))
    ) {
      capture(element, false);
    }
  }

  return snapshot;
}

export function restoreLanguageScroll(
  snapshot: LanguageScrollSnapshot
) {
  for (const saved of snapshot) {
    const element = saved.selector
      ? document.querySelector<HTMLElement>(saved.selector)
      : document.scrollingElement as HTMLElement | null;

    if (!element) continue;

    let top = saved.top;

    if (saved.anchor) {
      const anchor = document.querySelector<HTMLElement>(
        saved.anchor
      );

      if (anchor && element.contains(anchor)) {
        const containerTop = saved.selector
          ? element.getBoundingClientRect().top
          : 0;

        top = element.scrollTop +
          anchor.getBoundingClientRect().top -
          containerTop - saved.offset;
      }
    }

    const behavior =
      element.style.getPropertyValue("scroll-behavior");

    const priority =
      element.style.getPropertyPriority("scroll-behavior");

    element.style.setProperty(
      "scroll-behavior", "auto", "important"
    );

    element.scrollTop = Math.max(0, top);
    element.scrollLeft = saved.left;

    if (behavior) {
      element.style.setProperty(
        "scroll-behavior", behavior, priority
      );
    } else {
      element.style.removeProperty("scroll-behavior");
    }
  }
}
