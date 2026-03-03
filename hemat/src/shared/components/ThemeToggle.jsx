import { Button } from 'antd';
import { SunOutlined, MoonOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { toggleTheme } from '@/store/slices/themeSlice';

/**
 * ThemeToggle — switches between light and dark mode.
 * Reads theme.mode from Redux; dispatches toggleTheme on click.
 * Rendered in AppLayout (App.jsx) at fixed top-right position.
 */
function ThemeToggle() {
  const mode = useSelector((state) => state.theme.mode);
  const dispatch = useDispatch();

  const isDark = mode === 'dark';

  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <Button
      type="text"
      icon={isDark ? <SunOutlined /> : <MoonOutlined />}
      onClick={() => dispatch(toggleTheme())}
      title={label}
      aria-label={label}
      style={{ fontSize: 18, minWidth: 44, minHeight: 44 }}
    />
  );
}

export default ThemeToggle;
