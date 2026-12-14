import { useState, useEffect, useMemo } from "react";
import {
  ConfigProvider,
  Layout,
  Menu,
  Drawer,
  Badge,
  Button,
  Spin,
  theme as antdTheme,
  App as AntApp,
} from "antd";
import {
  HomeOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  UnorderedListOutlined,
  WalletOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  UserOutlined,
  MenuOutlined,
  BellOutlined,
} from "@ant-design/icons";
import {
  BrowserRouter as Router,
  Route,
  Switch,
  Redirect,
  useHistory,
  useLocation,
} from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { setAuthenticated, setUnauthenticated } from "./store/slices/authSlice";
import { useLoadData } from "./shared/hooks/useLoadData";
import { useBudgetAlerts } from "./shared/hooks/useBudgetAlerts";
import { useStreakReminder } from "./shared/hooks/useStreakReminder";
import { useResponsive } from "./shared/hooks/useResponsive";
import { themeTokens, componentTokens } from "./shared/theme/tokens";
import ThemeToggle from "./shared/components/ThemeToggle";
import ProfileAvatar from "./shared/components/ProfileAvatar";
import InstallPrompt from "./shared/components/InstallPrompt";
import Dashboard from "./features/dashboard/components/Dashboard";
import TransactionList from "./features/transactions/components/TransactionList";
import TransactionDetail from "./features/transactions/components/TransactionDetail";
import AddTransaction from "./features/transactions/components/AddTransaction";
import WalletList from "./features/wallets/components/WalletList";
import CategoryList from "./features/categories/components/CategoryList";
import Insights from "./features/insights/components/Insights";
import Profile from "./features/profile/components/Profile";
import NotificationCenter from "./features/notifications/components/NotificationCenter";
import Login from "./features/auth/components/Login";
import LandingPage from "./features/auth/components/LandingPage";
import Analytics from "./shared/analytics/ConsentBanner";

const { Header, Content, Sider } = Layout;

// ── All navigation items (merged for desktop sidebar) ──────────────────────────
const ALL_NAV_ITEMS = [
  { key: "/", icon: <HomeOutlined />, label: "Home" },
  { key: "/add", icon: <PlusCircleOutlined />, label: "Add" },
  {
    key: "/transactions",
    icon: <UnorderedListOutlined />,
    label: "Transactions",
  },
  { key: "/wallets", icon: <WalletOutlined />, label: "Wallets" },
  { key: "/categories", icon: <AppstoreOutlined />, label: "Categories" },
  { key: "/insights", icon: <BarChartOutlined />, label: "Insights" },
  { key: "/profile", icon: <UserOutlined />, label: "Profile" },
];

// ── Secondary nav items for mobile drawer ──────────────────────────────────────
const DRAWER_ITEMS = [
  { key: "/wallets", icon: <WalletOutlined />, label: "Wallets" },
  { key: "/categories", icon: <AppstoreOutlined />, label: "Categories" },
  { key: "/insights", icon: <BarChartOutlined />, label: "Insights" },
  { key: "/profile", icon: <UserOutlined />, label: "Profile" },
];

// ── Desktop Layout: Sidebar + Centered Content ─────────────────────────────────
function DesktopLayout() {
  const { token } = antdTheme.useToken();
  const history = useHistory();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const avatar = useSelector((state) => state.profile.avatar);

  const navItems = useMemo(() => ALL_NAV_ITEMS.map(item =>
    item.key === '/profile'
      ? { ...item, icon: <ProfileAvatar avatar={avatar} size={20} /> }
      : item
  ), [avatar]);

  const getCurrentKey = () => {
    const path = location.pathname;
    if (path === "/") return "/";
    if (path.startsWith("/transactions")) return "/transactions";
    if (path.startsWith("/add")) return "/add";
    if (path.startsWith("/wallets")) return "/wallets";
    if (path.startsWith("/categories")) return "/categories";
    if (path.startsWith("/insights")) return "/insights";
    if (path.startsWith("/profile")) return "/profile";
    return "/";
  };

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        collapsedWidth={80}
        width={200}
        theme="light"
        className="app-sider"
        style={{
          background: token.colorBgContainer,
          borderRight: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        {/* Flex container for sidebar content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            minHeight: "100%",
          }}
        >
          {/* App branding */}
          <div
            style={{
              height: 48,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              padding: collapsed ? 0 : "0 16px",
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: token.colorText,
                whiteSpace: "nowrap",
              }}
            >
              {collapsed ? "H" : "hemat"}
            </span>
          </div>

          {/* Navigation Menu */}
          <Menu
            mode="inline"
            selectedKeys={[getCurrentKey()]}
            onClick={({ key }) => history.push(key)}
            style={{ border: "none", marginTop: 8 }}
            items={navItems}
          />

          {/* Spacer to push bottom controls down */}
          <div style={{ flex: 1 }} />

          {/* Bottom controls: notification bell + theme toggle */}
          <div
            style={{
              flexShrink: 0,
              padding: "8px 0",
              marginBottom: 4,
              borderTop: `1px solid ${token.colorBorderSecondary}`,
              display: "flex",
              justifyContent: collapsed ? "center" : "flex-start",
              gap: collapsed ? 0 : 8,
              paddingLeft: collapsed ? 0 : 16,
            }}
          >
            <Badge count={unreadCount} size="small" offset={[-2, 2]}>
              <Button
                type="text"
                icon={<BellOutlined style={{ fontSize: 18 }} />}
                onClick={() => setNotificationDrawerOpen(true)}
                style={{ minWidth: 44, minHeight: 44 }}
                aria-label="Notifications"
              />
            </Badge>
            <ThemeToggle />
          </div>
        </div>
      </Sider>

      {/* Content */}
      <Content
        className="app-content-with-sider"
        style={{ marginLeft: collapsed ? 80 : 200, minHeight: "100vh" }}
      >
        <div className="desktop-content-container">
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
        </div>
      </Content>

      {/* Notification Center */}
      <NotificationCenter
        open={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
      />
    </Layout>
  );
}

// ── Mobile Layout: Header + Bottom Nav + FAB ────────────────────────────────────
function MobileLayout() {
  const { token } = antdTheme.useToken();
  const history = useHistory();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const avatar = useSelector((state) => state.profile.avatar);

  const drawerItems = useMemo(() => DRAWER_ITEMS.map(item =>
    item.key === '/profile'
      ? { ...item, icon: <ProfileAvatar avatar={avatar} size={20} /> }
      : item
  ), [avatar]);

  // Active state logic for bottom nav tabs
  const isHomeActive = location.pathname === "/";
  const isAddActive = location.pathname.startsWith("/add");
  const isTransactionsActive = location.pathname.startsWith("/transactions");

  return (
    <Layout style={{ minHeight: "100vh" }}>
      {/* Header */}
      <Header
        style={{
          position: "fixed",
          top: 0,
          width: "100%",
          zIndex: 1002,
          height: 48,
          lineHeight: "48px",
          padding: "0 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <span
          style={{
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "-0.5px",
            color: token.colorText,
          }}
        >
          hemat
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <Button
            type="text"
            onClick={() => history.push('/profile')}
            style={{ padding: 0, minWidth: 44, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            aria-label="Profile"
          >
            <ProfileAvatar avatar={avatar} size={28} />
          </Button>
          <Badge count={unreadCount} size="small" offset={[-2, 2]}>
            <Button
              type="text"
              icon={<BellOutlined style={{ fontSize: 18 }} />}
              onClick={() => setNotificationDrawerOpen(true)}
              style={{ minWidth: 44, minHeight: 44 }}
              aria-label="Notifications"
            />
          </Badge>
          <ThemeToggle />
          <Button
            type="text"
            icon={<MenuOutlined style={{ fontSize: 18 }} />}
            onClick={() => setDrawerOpen(true)}
            style={{ minWidth: 44, minHeight: 44 }}
            aria-label="Open menu"
          />
        </div>
      </Header>

      {/* Content */}
      <Content style={{ marginTop: 48 }} className="app-content-mobile">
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

      {/* Bottom Nav with centered tabs */}
      <nav
        role="navigation"
        aria-label="Main navigation"
        className="bottom-nav-centered"
        style={{
          position: "fixed",
          bottom: 0,
          width: "100%",
          background: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          padding: "8px 0",
          paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
          zIndex: 1000,
        }}
      >
        <Button
          type="text"
          icon={<HomeOutlined style={{ fontSize: 22 }} />}
          style={{
            color: isHomeActive ? token.colorPrimary : token.colorText,
            minWidth: 44,
            minHeight: 44,
          }}
          onClick={() => history.push("/")}
          aria-label="Home"
          aria-pressed={isHomeActive}
        />
        <Button
          type="primary"
          icon={<PlusOutlined style={{ fontSize: 24 }} />}
          aria-label="Add transaction"
          aria-pressed={isAddActive}
          onClick={() => history.push("/add")}
          style={{
            borderRadius: "50%",
            width: 56,
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: isAddActive
              ? `0 0 0 3px ${token.colorPrimaryBorder}`
              : undefined,
          }}
        />
        <Button
          type="text"
          icon={<UnorderedListOutlined style={{ fontSize: 22 }} />}
          style={{
            color: isTransactionsActive ? token.colorPrimary : token.colorText,
            minWidth: 44,
            minHeight: 44,
          }}
          onClick={() => history.push("/transactions")}
          aria-label="Transactions"
          aria-pressed={isTransactionsActive}
        />
      </nav>

      {/* Hamburger drawer for secondary nav */}
      <Drawer
        title="Menu"
        placement="right"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        size={240}
      >
        <Menu
          mode="inline"
          onClick={({ key }) => {
            history.push(key);
            setDrawerOpen(false);
          }}
          style={{ border: "none" }}
          items={drawerItems}
        />
      </Drawer>

      {/* Notification Center */}
      <NotificationCenter
        open={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
      />
    </Layout>
  );
}

// ── App Layout: Conditional rendering based on breakpoint ────────────────────────
function AppLayout() {
  const { isDesktop } = useResponsive();

  if (isDesktop) {
    return <DesktopLayout />;
  }

  return <MobileLayout />;
}

// ── Auth Gate: checks session, shows Login or App ────────────────────────────────
function AuthGate() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  useEffect(() => {
    async function checkAuth() {
      // Extract token from OAuth redirect (?token=<jwt>)
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        // Strip token from URL bar before storing — minimises exposure window
        window.history.replaceState({}, document.title, window.location.pathname);
        localStorage.setItem('token', urlToken);
      }

      const token = urlToken || localStorage.getItem('token');
      if (!token) {
        dispatch(setUnauthenticated());
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL || ''}/auth/me`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.ok) {
          const json = await response.json();
          dispatch(setAuthenticated(json.data));
        } else if (response.status === 401) {
          // Token is invalid or expired — clear it so the user must re-authenticate
          localStorage.removeItem('token');
          dispatch(setUnauthenticated());
        } else {
          // 5xx or other server error — do NOT remove token; server may be temporarily down
          dispatch(setUnauthenticated());
        }
      } catch {
        // Network error — do NOT remove token
        dispatch(setUnauthenticated());
      }
    }
    checkAuth();
  }, [dispatch]);

  if (isAuthenticated === null) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Router>
        <Switch>
          <Route exact path="/login" component={Login} />
          <Route exact path="/" component={LandingPage} />
          <Redirect to="/" />
        </Switch>
        {/* visitor statistics for the signed-out pages only, after the visitor accepts (src/shared/analytics): the signed-in app below never renders this */}
        <Analytics />
      </Router>
    );
  }

  return <AuthenticatedApp />;
}

// ── Authenticated App: loads data + renders layout ───────────────────────────────
function AuthenticatedApp() {
  useLoadData();
  useBudgetAlerts();
  useStreakReminder();

  return (
    <Router>
      <AppLayout />
      <InstallPrompt />
    </Router>
  );
}

// ── App: Root component with theme provider ─────────────────────────────────────
function App() {
  const mode = useSelector((state) => state.theme.mode);
  const algorithm =
    mode === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm;

  return (
    <ConfigProvider
      theme={{ token: themeTokens, algorithm, components: componentTokens }}
    >
      <AntApp>
        <AuthGate />
      </AntApp>
    </ConfigProvider>
  );
}

export default App;
