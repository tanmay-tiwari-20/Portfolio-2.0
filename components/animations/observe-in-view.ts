// CSS animations and canvas loops only need a notification at the boundary.
export function observeInView(
  element: HTMLElement | null,
  onChange?: () => void,
) {
  if (!element) return;
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    element.toggleAttribute("data-in-view", entry.isIntersecting);
    onChange?.();
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    element.removeAttribute("data-in-view");
  };
}
