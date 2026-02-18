import { useState } from 'react';
import { ConfigProvider, Layout, Menu, Drawer, Badge, Button, theme as antdTheme } from 'antd';
import {
  HomeOutlined,
  PlusCircleOutlined,
  UnorderedListOutlined,
  WalletOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  UserOutlined,
  MenuOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { BrowserRouter as Router, Route, Switch, Redirect, useHistory, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useLoadData } from './shared/hooks/useLoadData';
import { useBudgetAlerts } from './shared/hooks/useBudgetAlerts';
import { useStreakReminder } from './shared/hooks/useStreakReminder';
import { themeTokens } from './shared/theme/tokens';
import ThemeToggle from './shared/components/ThemeToggle';
import Dashboard from './features/dashboard/components/Dashboard';
import TransactionList from './features/transactions/components/TransactionList';
import TransactionDetail from './features/transactions/components/TransactionDetail';
import AddTransaction from './features/transactions/components/AddTransaction';
import WalletList from './features/wallets/components/WalletList';
import CategoryList from './features/categories/components/CategoryList';
import Insights from './features/insights/components/Insights';
import Profile from './features/profile/components/Profile';
import NotificationCenter from './features/notifications/components/NotificationCenter';

const { Header, Content } = Layout;

// ── Bottom nav: 3 core action tabs ──────────────────────────────────────────
const BottomNav = ({ current, onNavigate }) => (
  <Menu
    mode="horizontal"
    selectedKeys={[current]}
    onClick={({ key }) => onNavigate(key)}
    className="bottom-nav"
    style={{ position: 'fixed', bottom: 0, width: '100%', zIndex: 1000, height: 52 }}
    items={[
      { key: '/',             icon: <HomeOutlined />,          label: 'Home' },
      { key: '/add',          icon: <PlusCircleOutlined />,    label: 'Add' },
      { key: '/transactions', icon: <UnorderedListOutlined />, label: 'Transactions' },
    ]}
  />
);

// ── Secondary nav items shown in the Drawer ──────────────────────────────────
const DRAWER_ITEMS = [
  { key: '/wallets',    icon: <WalletOutlined />,   label: 'Wallets' },
  { key: '/categories', icon: <AppstoreOutlined />, label: 'Categories' },
  { key: '/insights',   icon: <BarChartOutlined />, label: 'Insights' },
  { key: '/profile',    icon: <UserOutlined />,     label: 'Profile' },
];

function AppLayout() {
  // useToken() reads the fully-computed token values AFTER the algorithm runs.
  // This means colorBgContainer, colorText, colorBorderSecondary etc. are
  // all correct for whichever mode (light/dark) is active.
  const { token } = antdTheme.useToken();
  const history = useHistory();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const unreadCount = useSelector(state => state.notifications.unreadCount);

  const getCurrentKey = () => {
    const path = location.pathname;
    if (path === '/') return '/';
    if (path.startsWith('/transactions')) return '/transactions';
    if (path.startsWith('/add')) return '/add';
    return '/';
  };

  const handleBottomNav = (key) => {
    history.push(key);
  };

  const handleDrawerNav = ({ key }) => {
    history.push(key);
    setDrawerOpen(false);
  };

  // Feed the algorithm-computed container background back into ConfigProvider
  // as a component-level override for Layout.Header and the Menu inside it.
  // This is the correct pattern: derive from token (post-algorithm), not hardcode.
  const headerOverride = {
    Layout: { headerBg: token.colorBgContainer },
    Menu:   { colorItemBg: token.colorBgContainer },
  };

  return (
    // Inner ConfigProvider applies header-specific component overrides only,
    // using live token values so it works correctly in both light and dark mode.
    <ConfigProvider theme={{ components: headerOverride }}>
      <Layout style={{ minHeight: '100vh', paddingBottom: 60 }}>

        {/* ── Fixed top header ───────────────────────────────────────────── */}
        <Header
          style={{
            position: 'fixed',
            top: 0,
            width: '100%',
            zIndex: 1002,
            height: 48,
            lineHeight: '48px',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {/* App name — inherits colorText from algorithm */}
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.5px', color: token.colorText }}>
            hemat
          </span>

          {/* Right controls: notification bell + theme toggle + menu — all ≥ 44px tap target */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {/* Notification bell with badge */}
            <Badge count={unreadCount} size="small" offset={[-2, 2]}>
              <Button
                type="text"
                icon={<BellOutlined style={{ fontSize: 18 }} />}
                onClick={() => setNotificationDrawerOpen(true)}
                style={{ minWidth: 44, minHeight: 44 }}
              />
            </Badge>
            <ThemeToggle />
            <Menu
              mode="horizontal"
              selectable={false}
              style={{ border: 'none', minWidth: 44, lineHeight: '46px' }}
              items={[
                {
                  key: 'menu',
                  icon: <MenuOutlined style={{ fontSize: 18 }} />,
                  onClick: () => setDrawerOpen(true),
                  style: { minWidth: 44, minHeight: 44 },
                },
              ]}
            />
          </div>
        </Header>

        {/* ── Page content ─────────────────────────────────────────────────── */}
        <Content style={{ padding: '0', marginTop: 48 }}>
          {/* Key on pathname triggers re-mount → CSS fade-in animation fires */}
          <div key={location.pathname} className="page-enter">
            <Switch>
              <Route exact path="/" component={Dashboard} />
              <Route exact path="/transactions" component={TransactionList} />
              <Route path="/transactions/:id" component={TransactionDetail} />
              <Route path="/add" component={AddTransaction} />
              <Route path="/wallets" component={WalletList} />
              <Route path="/categories" component={CategoryList} />
              <Route path="/insights" component={Insights} />
              <Route path="/profile" component={Profile} />
              <Redirect to="/" />
            </Switch>
          </div>
        </Content>

        {/* ── Fixed bottom nav ─────────────────────────────────────────────── */}
        <BottomNav current={getCurrentKey()} onNavigate={handleBottomNav} />

        {/* ── Secondary navigation Drawer ──────────────────────────────────── */}
        <Drawer
          title="Menu"
          placement="right"
          onClose={() => setDrawerOpen(false)}
          open={drawerOpen}
          width={240}
        >
          <Menu
            mode="inline"
            onClick={handleDrawerNav}
            style={{ border: 'none' }}
            items={DRAWER_ITEMS}
          />
        </Drawer>

        {/* ── Notification center Drawer ───────────────────────────────────── */}
        <NotificationCenter
          open={notificationDrawerOpen}
          onClose={() => setNotificationDrawerOpen(false)}
        />

      </Layout>
    </ConfigProvider>
  );
}

function App() {
  useLoadData();
  useBudgetAlerts();
  useStreakReminder();
  const mode = useSelector((state) => state.theme.mode);
  const algorithm = mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm;

  return (
    <ConfigProvider theme={{ token: themeTokens, algorithm }}>
      <Router>
        <AppLayout />
      </Router>
    </ConfigProvider>
  );
}

export default App;
