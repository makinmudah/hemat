import { useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { Button, Card, Row, Col, Typography, Flex, Progress, Skeleton, theme } from 'antd';
import { WalletOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

export function Dashboard() {
  const { token } = theme.useToken();
  const history = useHistory();
  const transactions = useSelector(state => state.transactions.items);
  const loading = useSelector(state => state.transactions.loading);
  const wallets = useSelector(state => state.wallets.items);
  const categories = useSelector(state => state.categories.items);

  const getCategoryType = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.type || 'expense';
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || 'Unknown';
  };

  const getWalletName = (walletId) => {
    const wallet = wallets.find(w => w.id === walletId);
    return wallet?.name || 'Unknown';
  };

  // Filter active wallets
  const activeWallets = wallets.filter(w => !w.archived);

  // Total balance = sum of all active wallet balances
  // (wallet.balance is updated when transactions are added/deleted)
  const totalBalance = activeWallets.reduce((sum, wallet) => sum + (wallet.balance || 0), 0);

  // Get this month's transactions (for income/expense cards)
  const now = new Date();
  const thisMonth = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  // Calculate this month's income and expense (for display cards)
  const income = thisMonth
    .filter(t => getCategoryType(t.categoryId) === 'income')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const expense = thisMonth
    .filter(t => getCategoryType(t.categoryId) === 'expense')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  // Use thisMonth for consistency with income/expense summary cards above
  const categorySpending = categories
    .filter(c => c.type === 'expense')
    .map(category => {
      const spent = thisMonth
        .filter(t => t.categoryId === category.id)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      return { ...category, spent };
    })
    .filter(c => c.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 3);

  const fmt = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  if (loading) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 4 }} />
        <Skeleton active paragraph={{ rows: 2 }} />
        <Skeleton active paragraph={{ rows: 2 }} />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Hero balance card ─────────────────────────────────────────────── */}
      <Card
        style={{
          background: `linear-gradient(135deg, ${token.colorPrimary} 0%, ${token.colorPrimaryActive} 100%)`,
          border: 'none',
          borderRadius: token.borderRadiusLG,
        }}
        styles={{ body: { padding: '20px 24px' } }}
      >
        <Flex justify="space-between" align="flex-start">
          <div>
            <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, display: 'block' }}>
              Total Balance
            </Text>
            <Title
              level={2}
              style={{ color: '#fff', margin: '4px 0 0', fontSize: 32, fontWeight: 700, lineHeight: 1.2 }}
            >
              {fmt(totalBalance)}
            </Title>
            <Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 6, display: 'block' }}>
              {activeWallets.length} wallet{activeWallets.length !== 1 ? 's' : ''}
            </Text>
          </div>
          <WalletOutlined style={{ fontSize: 24, color: 'rgba(255,255,255,0.55)' }} />
        </Flex>
      </Card>

      {/* ── Income / Expense summary cards ────────────────────────────────── */}
      <Row gutter={12}>
        <Col span={12}>
          <Card
            style={{
              borderLeft: `4px solid ${token.colorSuccess}`,
              borderRadius: token.borderRadius,
            }}
            styles={{ body: { padding: '14px 16px' } }}
          >
            <Flex align="center" gap={8}>
              <ArrowUpOutlined style={{ color: token.colorSuccess, fontSize: 16 }} />
              <div>
                <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Income</Text>
                <Text strong style={{ fontSize: 15, color: token.colorSuccess }}>{fmt(income)}</Text>
              </div>
            </Flex>
          </Card>
        </Col>
        <Col span={12}>
          <Card
            style={{
              borderLeft: `4px solid ${token.colorError}`,
              borderRadius: token.borderRadius,
            }}
            styles={{ body: { padding: '14px 16px' } }}
          >
            <Flex align="center" gap={8}>
              <ArrowDownOutlined style={{ color: token.colorError, fontSize: 16 }} />
              <div>
                <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>Expense</Text>
                <Text strong style={{ fontSize: 15, color: token.colorError }}>{fmt(expense)}</Text>
              </div>
            </Flex>
          </Card>
        </Col>
      </Row>

      {/* ── Top Spending Categories ────────────────────────────────────────── */}
      <Card
        title="Top Spending"
        extra={
          <Button
            type="link"
            size="small"
            onClick={(e) => { e.stopPropagation(); history.push('/insights'); }}
            style={{ padding: 0, fontSize: 13, height: 'auto' }}
          >
            View All →
          </Button>
        }
        hoverable
        onClick={() => history.push('/insights')}
        styles={{ body: { padding: '0 16px' } }}
      >
        {categorySpending.length === 0 ? (
          <Flex justify="center" style={{ padding: '20px 0' }}>
            <Text type="secondary">No spending data yet</Text>
          </Flex>
        ) : (
          categorySpending.map((item, index) => {
            const budget = item.budget || 0;
            const percentage = budget > 0 ? Math.min((item.spent / budget) * 100, 100) : 0;
            const isOverBudget = budget > 0 && item.spent > budget;
            const isLast = index === categorySpending.length - 1;

            return (
              <Flex
                key={item.id}
                vertical
                style={{
                  padding: '10px 0',
                  borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}`,
                }}
              >
                <Flex justify="space-between" align="center">
                  <Text strong>{item.name}</Text>
                  <Text type={isOverBudget ? 'danger' : 'secondary'} style={{ fontSize: 13 }}>
                    {fmt(item.spent)}
                    {budget > 0 && ` / ${fmt(budget)}`}
                  </Text>
                </Flex>
                {budget > 0 && (
                  <Progress
                    percent={percentage}
                    size="small"
                    status={isOverBudget ? 'exception' : 'normal'}
                    style={{ marginTop: 4, marginBottom: 0 }}
                  />
                )}
              </Flex>
            );
          })
        )}
      </Card>

      {/* ── Recent Transactions ────────────────────────────────────────────── */}
      <Card
        title="Recent Transactions"
        styles={{ body: { padding: '0 16px' } }}
      >
        {recentTransactions.length === 0 ? (
          <Flex justify="center" style={{ padding: '20px 0' }}>
            <Text type="secondary">No transactions yet</Text>
          </Flex>
        ) : (
          recentTransactions.map((item, index) => {
            const isIncome = getCategoryType(item.categoryId) === 'income';
            const isLast = index === recentTransactions.length - 1;
            return (
              <Flex
                key={item.id}
                justify="space-between"
                align="center"
                role="button"
                tabIndex={0}
                aria-label={`View transaction: ${item.notes || 'Transaction'}`}
                style={{
                  padding: '10px 0',
                  borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}`,
                  cursor: 'pointer',
                }}
                onClick={() => history.push(`/transactions/${item.id}`)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') history.push(`/transactions/${item.id}`); }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text strong style={{ display: 'block' }} ellipsis>
                    {item.notes || 'Transaction'}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {getCategoryName(item.categoryId)} · {getWalletName(item.walletId)}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                    {item.date}
                  </Text>
                </div>
                <Text
                  strong
                  style={{
                    color: isIncome ? token.colorSuccess : token.colorError,
                    fontSize: 15,
                    marginLeft: 12,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isIncome ? '+' : '−'}{fmt(Math.abs(item.amount))}
                </Text>
              </Flex>
            );
          })
        )}
      </Card>

    </Flex>
  );
}

export default Dashboard;
