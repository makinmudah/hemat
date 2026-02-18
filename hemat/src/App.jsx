import { ConfigProvider, Layout, Menu, theme as antdTheme } from 'antd';
import { HomeOutlined, PlusCircleOutlined, WalletOutlined, AppstoreOutlined, SearchOutlined } from '@ant-design/icons';
import { BrowserRouter as Router, Route, Switch, Redirect, useHistory, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useLoadData } from './shared/hooks/useLoadData';
import { useBudgetAlerts } from './shared/hooks/useBudgetAlerts';
import { themeTokens } from './shared/theme/tokens';
import ThemeToggle from './shared/components/ThemeToggle';
import Dashboard from './features/dashboard/components/Dashboard';
import TransactionList from './features/transactions/components/TransactionList';
import TransactionDetail from './features/transactions/components/TransactionDetail';
import AddTransaction from './features/transactions/components/AddTransaction';
import WalletList from './features/wallets/components/WalletList';
import CategoryList from './features/categories/components/CategoryList';
import Insights from './features/insights/components/Insights';

const { Content } = Layout;

const BottomNav = ({ current, onNavigate }) => (
  <Menu
    mode="horizontal"
    selectedKeys={[current]}
    onClick={({ key }) => onNavigate(key)}
    style={{ position: 'fixed', bottom: 0, width: '100%', zIndex: 1000 }}
    items={[
      { key: '/', icon: <HomeOutlined />, label: 'Home' },
      { key: '/transactions', icon: <SearchOutlined />, label: 'Transactions' },
      { key: '/add', icon: <PlusCircleOutlined />, label: 'Add' },
      { key: '/wallets', icon: <WalletOutlined />, label: 'Wallets' },
      { key: '/categories', icon: <AppstoreOutlined />, label: 'Categories' },
    ]}
  />
);

function AppLayout() {
  const history = useHistory();
  const location = useLocation();

  const getCurrentKey = () => {
    const path = location.pathname;
    if (path === '/') return '/';
    if (path.startsWith('/transactions')) return '/transactions';
    if (path.startsWith('/wallets')) return '/wallets';
    if (path.startsWith('/categories')) return '/categories';
    if (path.startsWith('/insights')) return '/insights';
    if (path.startsWith('/add')) return '/add';
    return '/';
  };

  const handleNavigate = (key) => {
    history.push(key);
  };

  return (
    <Layout style={{ minHeight: '100vh', paddingBottom: 60 }}>
      {/* Theme toggle — fixed top-right, above bottom nav and notifications */}
      <div style={{ position: 'fixed', top: 12, right: 16, zIndex: 1001 }}>
        <ThemeToggle />
      </div>
      <Content style={{ padding: '0', marginTop: 24 }}>
        <Switch>
          <Route exact path="/" component={Dashboard} />
          <Route exact path="/transactions" component={TransactionList} />
          <Route path="/transactions/:id" component={TransactionDetail} />
          <Route path="/add" component={AddTransaction} />
          <Route path="/wallets" component={WalletList} />
          <Route path="/categories" component={CategoryList} />
          <Route path="/insights" component={Insights} />
          <Redirect to="/" />
        </Switch>
      </Content>
      <BottomNav current={getCurrentKey()} onNavigate={handleNavigate} />
    </Layout>
  );
}

function App() {
  useLoadData();
  useBudgetAlerts();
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
