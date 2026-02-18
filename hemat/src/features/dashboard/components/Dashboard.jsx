import { useSelector } from 'react-redux';
import { Card, Row, Col, Statistic, Typography, Flex, Divider } from 'antd';
import { WalletOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';

const { Text } = Typography;

export function Dashboard() {
  const transactions = useSelector(state => state.transactions.items);
  const wallets = useSelector(state => state.wallets.items);
  const categories = useSelector(state => state.categories.items);

  const totalBalance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);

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
              prefix={<ArrowUpOutlined style={{ color: '#52c41a' }} />}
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
              prefix={<ArrowDownOutlined style={{ color: '#ff4d4f' }} />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
      </Row>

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
                <Text style={{ color: isIncome ? '#52c41a' : '#ff4d4f' }}>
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
