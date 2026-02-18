import { useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { Card, Row, Col, Statistic, Typography, Flex, Progress, theme } from 'antd';
import { WalletOutlined, ArrowUpOutlined, ArrowDownOutlined, RightOutlined } from '@ant-design/icons';

const { Text } = Typography;

export function Dashboard() {
  const { token } = theme.useToken();
  const history = useHistory();
  const transactions = useSelector(state => state.transactions.items);
  const wallets = useSelector(state => state.wallets.items);
  const categories = useSelector(state => state.categories.items);

  const activeWallets = wallets.filter(w => !w.archived);
  const totalBalance = activeWallets.reduce((sum, wallet) => sum + wallet.balance, 0);

  const getCategoryType = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.type || 'expense';
  };

  const now = new Date();
  const thisMonth = transactions.filter(t => {
    const tDate = new Date(t.date);
    return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
  });

  const income = thisMonth
    .filter(t => getCategoryType(t.categoryId) === 'income')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const expense = thisMonth
    .filter(t => getCategoryType(t.categoryId) === 'expense')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const categorySpending = categories
    .filter(c => c.type === 'expense')
    .map(category => {
      const spent = transactions
        .filter(t => t.categoryId === category.id)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      return { ...category, spent };
    })
    .filter(c => c.spent > 0)
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 3);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div style={{ padding: '0 16px' }}>
      <Row gutter={16}>
        <Col span={24}>
          <Card>
            <Statistic
              title="Total Balance"
              value={totalBalance}
              precision={0}
              prefix={<WalletOutlined />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card>
            <Statistic
              title="Income This Month"
              value={income}
              precision={0}
              prefix={<ArrowUpOutlined style={{ color: token.colorSuccess }} />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <Statistic
              title="Expense This Month"
              value={expense}
              precision={0}
              prefix={<ArrowDownOutlined style={{ color: token.colorError }} />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
      </Row>

      <Card 
        title="Top Spending Categories" 
        style={{ marginTop: 16 }}
        hoverable
        onClick={() => history.push('/insights')}
        extra={<RightOutlined />}
      >
        {categorySpending.length === 0 ? (
          <Text type="secondary">No spending data yet</Text>
        ) : (
          categorySpending.map((item) => {
            const budget = item.budget || 0;
            const percentage = budget > 0 ? Math.min((item.spent / budget) * 100, 100) : 0;
            const isOverBudget = budget > 0 && item.spent > budget;

            return (
              <Flex key={item.id} vertical style={{ padding: '8px 0', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                <Flex justify="space-between" align="center">
                  <Text>{item.name}</Text>
                  <Text type={isOverBudget ? 'danger' : 'secondary'}>
                    {formatCurrency(item.spent)}
                    {budget > 0 && ` / ${formatCurrency(budget)}`}
                  </Text>
                </Flex>
                {budget > 0 && (
                  <Progress 
                    percent={percentage} 
                    size="small" 
                    status={isOverBudget ? 'exception' : 'normal'}
                    style={{ marginTop: 4 }}
                  />
                )}
              </Flex>
            );
          })
        )}
      </Card>

      <Card title="Recent Transactions" style={{ marginTop: 16 }}>
        {recentTransactions.length === 0 ? (
          <Text type="secondary">No transactions yet</Text>
        ) : (
          recentTransactions.map((item) => {
            const isIncome = getCategoryType(item.categoryId) === 'income';
            return (
              <Flex key={item.id} justify="space-between" align="center">
                <div>
                  <Text strong>{item.notes || 'Transaction'}</Text>
                  <br />
                  <Text type="secondary">{item.date}</Text>
                </div>
                <Text style={{ color: isIncome ? token.colorSuccess : token.colorError }}>
                  {isIncome ? '+' : '-'}{formatCurrency(Math.abs(item.amount))}
                </Text>
              </Flex>
            );
          })
        )}
      </Card>
    </div>
  );
}

export default Dashboard;
