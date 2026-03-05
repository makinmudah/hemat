import { useSelector } from 'react-redux';
import { Card, Typography, Flex, Progress, Row, Col, Statistic, theme } from 'antd';
import { RiseOutlined, FallOutlined } from '@ant-design/icons';
import StreaksBadges from './StreaksBadges';

const { Text, Title } = Typography;

export function Insights() {
  const { token } = theme.useToken();
  const transactions = useSelector(state => state.transactions.items);
  const categories = useSelector(state => state.categories.items);
  const wallets = useSelector(state => state.wallets.items);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const expenseTransactions = transactions.filter(t => {
    const category = categories.find(c => c.id === t.categoryId);
    return category?.type === 'expense';
  });

  const totalExpense = expenseTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const incomeTransactions = transactions.filter(t => {
    const category = categories.find(c => c.id === t.categoryId);
    return category?.type === 'income';
  });

  const totalIncome = incomeTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const categorySpending = categories
    .filter(c => c.type === 'expense')
    .map(category => {
      const spent = transactions
        .filter(t => t.categoryId === category.id)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      return {
        ...category,
        spent,
        percentage: totalExpense > 0 ? (spent / totalExpense) * 100 : 0,
      };
    })
    .filter(c => c.spent > 0)
    .sort((a, b) => b.spent - a.spent);

  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

  const topSpending = categorySpending.slice(0, 5);

  const avgDailyExpense = () => {
    if (expenseTransactions.length === 0) return 0;
    const dates = [...new Set(expenseTransactions.map(t => t.date))];
    return totalExpense / (dates.length || 1);
  };

  return (
    <div style={{ padding: '0 16px' }}>
      <StreaksBadges />

      <Row gutter={16}>
        <Col span={12}>
          <Card>
            <Statistic
              title="Total Balance"
              value={totalBalance}
              precision={0}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <Statistic
              title="Total Income"
              value={totalIncome}
              precision={0}
              prefix={<RiseOutlined style={{ color: token.colorSuccess }} />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card>
            <Statistic
              title="Total Expense"
              value={totalExpense}
              precision={0}
              prefix={<FallOutlined style={{ color: token.colorError }} />}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <Statistic
              title="Avg Daily Expense"
              value={avgDailyExpense()}
              precision={0}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Spending by Category" style={{ marginTop: 16 }}>
        {categorySpending.length === 0 ? (
          <Text type="secondary">No expense data yet</Text>
        ) : (
          <>
            {topSpending.map((item) => (
              <Flex key={item.id} vertical style={{ padding: '12px 0', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                <Flex justify="space-between" align="center">
                  <Text strong>{item.name}</Text>
                  <Text>{formatCurrency(item.spent)} ({item.percentage.toFixed(2)}%)</Text>
                </Flex>
                <Progress 
                  percent={item.percentage} 
                  size="small" 
                  showInfo={false}
                  style={{ marginTop: 4 }}
                />
              </Flex>
            ))}
            {categorySpending.length > 5 && (
              <Text type="secondary">+{categorySpending.length - 5} more categories</Text>
            )}
          </>
        )}
      </Card>

      <Card title="Budget Progress" style={{ marginTop: 16 }}>
        {categories
          .filter(c => c.type === 'expense' && c.budget > 0)
          .map(category => {
            const spent = transactions
              .filter(t => t.categoryId === category.id)
              .reduce((sum, t) => sum + Math.abs(t.amount), 0);
            const rawPercentage = (spent / category.budget) * 100;
            const percentage = Math.min(rawPercentage, 100);
            const isOverBudget = spent > category.budget;

            return (
              <Flex key={category.id} vertical style={{ padding: '12px 0', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                <Flex justify="space-between" align="center">
                  <Text strong>{category.name}</Text>
                  <Text type={isOverBudget ? 'danger' : 'secondary'}>
                    {formatCurrency(spent)} / {formatCurrency(category.budget)} ({rawPercentage.toFixed(2)}%)
                  </Text>
                </Flex>
                <Progress
                  percent={percentage}
                  size="small"
                  status={isOverBudget ? 'exception' : 'normal'}
                  showInfo={false}
                  style={{ marginTop: 4 }}
                />
              </Flex>
            );
          })}
        {categories.filter(c => c.type === 'expense' && c.budget > 0).length === 0 && (
          <Text type="secondary">No budgets set</Text>
        )}
      </Card>
    </div>
  );
}

export default Insights;
