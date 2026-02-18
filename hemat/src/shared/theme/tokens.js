/**
 * Hemat Design System — Ant Design Theme Tokens
 *
 * Single source of truth for all global Ant Design theme overrides.
 * Applied via <ConfigProvider theme={{ token: themeTokens }}> in App.jsx.
 *
 * Do NOT add component-level overrides here (use theme.components in App.jsx if needed).
 * Do NOT duplicate these values in individual component files.
 *
 * @see https://ant.design/docs/react/customize-theme
 */

/** @type {import('antd').ThemeConfig['token']} */
export const themeTokens = {
  /**
   * Primary brand color — teal-600.
   * Chosen for its association with financial trust, health, and savings.
   * Drives: primary buttons, links, active states, focus rings, progress bars.
   */
  colorPrimary: '#0d9488',

  /**
   * Success color — slightly warmer green to complement the teal primary.
   * Used for: income amounts, positive balances, success notifications.
   */
  colorSuccess: '#16a34a',

  /**
   * Warning color — amber.
   * Used for: budget warnings (75–90%), caution states.
   */
  colorWarning: '#d97706',

  /**
   * Error color — rose-red.
   * Used for: budget exceeded alerts, destructive actions, expense amounts.
   */
  colorError: '#e11d48',

  /**
   * Border radius — applied to all cards, buttons, inputs, modals.
   * 8px gives a modern rounded look without being too circular.
   */
  borderRadius: 8,

  /**
   * Border radius for large components (modals, drawers, large cards).
   */
  borderRadiusLG: 12,

  /**
   * Base font size — 14px is the Ant Design default; kept here explicitly
   * so it can be changed in one place if needed.
   */
  fontSize: 14,

  /**
   * Font size for large text (headings inside cards, stat numbers).
   */
  fontSizeLG: 16,

  /**
   * Font family — Inter for a modern, legible fintech feel.
   * Falls back to system-ui for performance on devices without Inter.
   */
  fontFamily: "'Inter', 'system-ui', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",

  /**
   * Base background color for the app shell / page background.
   * Light neutral gray — avoids the harsh white-page look.
   */
  colorBgLayout: '#f5f5f5',

  /**
   * Card and container background.
   */
  colorBgContainer: '#ffffff',

  /**
   * Motion speed — slightly faster than Ant Design default for a snappier feel.
   */
  motionDurationMid: '0.15s',
  motionDurationSlow: '0.25s',
};

export default themeTokens;
