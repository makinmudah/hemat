/**
 * Hemat Design System — Ant Design Theme Tokens
 *
 * Single source of truth for brand-level token overrides.
 * Applied via <ConfigProvider theme={{ token: themeTokens }}> in App.jsx.
 *
 * CRITICAL: Do NOT put background or text color tokens here.
 * Those are owned by the algorithm (defaultAlgorithm / darkAlgorithm) and
 * must not be overridden — otherwise dark mode won't work.
 *
 * Safe to put here: brand colors, radii, typography, motion speeds.
 *
 * @see https://ant.design/docs/react/customize-theme
 */

/** @type {import('antd').ThemeConfig['token']} */
export const themeTokens = {
  /**
   * Primary brand color — teal-600.
   * Drives: primary buttons, links, active states, focus rings, progress bars.
   */
  colorPrimary: '#0d9488',

  /**
   * Success color — used for income amounts, positive balances.
   */
  colorSuccess: '#16a34a',

  /**
   * Warning color — used for budget warnings (75–90%).
   */
  colorWarning: '#d97706',

  /**
   * Error color — used for budget exceeded, expense amounts, destructive actions.
   */
  colorError: '#e11d48',

  /**
   * Border radius — applied to all cards, buttons, inputs, modals.
   */
  borderRadius: 8,

  /**
   * Border radius for large components (modals, drawers, large cards).
   */
  borderRadiusLG: 12,

  /**
   * Base font size.
   */
  fontSize: 14,

  /**
   * Font size for large text.
   */
  fontSizeLG: 16,

  /**
   * Font family — Inter for a modern, legible fintech feel.
   */
  fontFamily: "'Inter', 'system-ui', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

  /**
   * Motion speed — slightly faster than Ant Design default.
   */
  motionDurationMid: '0.15s',
  motionDurationSlow: '0.25s',

  // NOTE: colorBgLayout, colorBgContainer, colorBgHeader are intentionally
  // NOT set here — they must be controlled by the algorithm so dark mode works.
};

export default themeTokens;

/**
 * Component-level token overrides — single source of truth for component theming.
 * Applied via <ConfigProvider theme={{ components: componentTokens }}> in App.jsx.
 *
 * Use 'transparent' so the dark/light algorithm controls actual background values —
 * this keeps component overrides algorithm-aware without hardcoding hex colours.
 *
 * @type {import('antd').ThemeConfig['components']}
 */
export const componentTokens = {
  /** Make Layout Header background transparent so algorithm-driven colorBgContainer shows through. */
  Layout: { headerBg: 'transparent' },
  /** Make Menu item background transparent — matches whatever container it sits in. */
  Menu: { itemBg: 'transparent' },
};
