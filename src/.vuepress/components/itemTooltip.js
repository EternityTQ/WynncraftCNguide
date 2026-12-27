export function itemTooltipPosition(anchor, popup) {
  const rect = anchor.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const gutter = 8;
  const gap = 10;
  // 用未缩放尺寸测量，避免在连续切换装备时重复缩小。
  const scale = Math.min(1, (vw - gutter * 2) / popup.offsetWidth, (vh - gutter * 2) / popup.offsetHeight);
  const w = popup.offsetWidth * scale;
  const h = popup.offsetHeight * scale;

  const maxLeft = Math.max(gutter, vw - w - gutter);
  const maxTop = Math.max(gutter, vh - h - gutter);
  const centeredLeft = Math.max(gutter, Math.min(maxLeft, rect.left + rect.width / 2 - w / 2));
  const centeredTop = Math.max(gutter, Math.min(maxTop, rect.top + rect.height / 2 - h / 2));

  let left = centeredLeft;
  let top = centeredTop;

  if (rect.top - h - gap >= gutter) {
    top = rect.top - h - gap;
  } else if (rect.bottom + gap + h <= vh - gutter) {
    top = rect.bottom + gap;
  } else if (rect.right + gap + w <= vw - gutter) {
    left = rect.right + gap;
    top = centeredTop;
  } else if (rect.left - gap - w >= gutter) {
    left = rect.left - gap - w;
    top = centeredTop;
  }

  return {
    transformOrigin: 'top left',
    transform: 'scale(' + scale + ')',
    left: `${left}px`,
    top: `${top}px`,
  };
}
