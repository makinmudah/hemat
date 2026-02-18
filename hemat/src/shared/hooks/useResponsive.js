import { Grid } from 'antd';

/**
 * Responsive breakpoint hook using Ant Design's Grid.useBreakpoint().
 * 
 * Returns:
 * - isMobile: true when viewport width < 768px (md breakpoint)
 * - isDesktop: true when viewport width >= 768px
 * - screens: raw breakpoint object from Ant Design
 * 
 * Note: Ant Design handles resize debouncing internally, so no additional
 * debouncing is needed here. The hook re-renders efficiently on breakpoint changes.
 */
export function useResponsive() {
  const screens = Grid.useBreakpoint();
  // Fallback to mobile if screens is undefined (SSR/initial mount)
  const isDesktop = screens?.md ?? false;
  const isMobile = !isDesktop;
  return { isMobile, isDesktop, screens };
}
