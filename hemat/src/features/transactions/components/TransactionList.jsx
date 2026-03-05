import { useSelector } from 'react-redux';
import { Card, Typography, Flex, Skeleton, theme, Button, Row, Col } from 'antd';
import { useHistory, useLocation } from 'react-router-dom';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';

const { Text } = Typography;

export function TransactionList() {
  const { token } = theme.useToken();
  const history = useHistory();
  const location = useLocation();
  const transactions = useSelector(state => state.transactions.items);
  const loading = useSelector(state => state.transactions.loading);
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);

  const fmt = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  const getCategoryName = (id) => categories.find(c => c.id === id)?.name || 'Unknown';
  const getCategoryType = (id) => categories.find(c => c.id === id)?.type || 'expense';
  const getWalletName = (id) => allWallets.find(w => w.id === id)?.name || 'Unknown';

  // ── Month navigation (URL-persisted) ────────────────────────────────────
  const now = new Date();

  const parseMonthParam = () => {
    const params = new URLSearchParams(location.search);
    const m = params.get('month');
    if (m && /^\d{4}-\d{2}$/.test(m)) {
      const [y, mo] = m.split('-').map(Number);
      return { year: y, month: mo - 1 }; // 0-indexed month
    }
    return { month: now.getMonth(), year: now.getFullYear() };
  };
  const selectedDate = parseMonthParam();

  const setMonth = (year, month) => {
    const pad = String(month + 1).padStart(2, '0');
    history.replace(`/transactions?month=${year}-${pad}`);
  };
  const prevMonth = () => {
    const { year, month } = selectedDate;
    month === 0 ? setMonth(year - 1, 11) : setMonth(year, month - 1);
  };
  const nextMonth = () => {
    const { year, month } = selectedDate;
    month === 11 ? setMonth(year + 1, 0) : setMonth(year, month + 1);
  };
  const isCurrentMonth =
    selectedDate.month === now.getMonth() && selectedDate.year === now.getFullYear();

  // ── Date formatting ──────────────────────────────────────────────────────
  const monthLabel = new Date(selectedDate.year, selectedDate.month)
    .toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  const lastDayDate = new Date(selectedDate.year, selectedDate.month + 1, 0);
  const lastDayLabel = lastDayDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const balanceLabel = `Balance (${lastDayLabel})`;

  const formatDateHeader = (dateStr) =>
    new Date(dateStr).toLocaleDateString('id-ID', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    });

  // ── Filtered & grouped transactions ─────────────────────────────────────
  const monthTransactions = transactions
    .filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === selectedDate.month && d.getFullYear() === selectedDate.year;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const grouped = monthTransactions.reduce((acc, t) => {
    if (!acc[t.date]) acc[t.date] = [];
    acc[t.date].push(t);
    return acc;
  }, {});
  const sortedDateKeys = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

  // ── Summary calculations ─────────────────────────────────────────────────
  const totalIncome = monthTransactions
    .filter(t => getCategoryType(t.categoryId) === 'income')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalExpense = monthTransactions
    .filter(t => getCategoryType(t.categoryId) === 'expense')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const net = totalIncome - totalExpense;

  // ── Cumulative balance at end of selected month ──────────────────────────
  const hasInitialBalance = allWallets.length > 0 && allWallets.every(w => w.initialBalance !== undefined);
  const totalInitial = allWallets.reduce((sum, w) => sum + (w.initialBalance ?? 0), 0);
  const cumulative = transactions
    .filter(t => new Date(t.date) <= lastDayDate)
    .reduce((sum, t) => sum + t.amount, 0);
  const balanceAtEndOfMonth = hasInitialBalance ? totalInitial + cumulative : null;

  if (loading) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 2 }} />
        <Skeleton active paragraph={{ rows: 3 }} />
        <Skeleton active paragraph={{ rows: 3 }} />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Month Navigator ─────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '8px 16px' } }}>
        <Flex justify="space-between" align="center">
          <Button type="text" icon={<LeftOutlined />} onClick={prevMonth} />
          <Text strong style={{ fontSize: 16 }}>{monthLabel}</Text>
          <Button type="text" icon={<RightOutlined />} onClick={nextMonth} disabled={isCurrentMonth} />
        </Flex>
      </Card>

      {/* ── Summary Card ────────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '12px 16px' } }}>
        {/* Hero row: Net + Balance */}
        <Row gutter={12} style={{ marginBottom: 8 }}>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 11 }}>Net</Text>
            <Text strong style={{ display: 'block', fontSize: 18, color: net >= 0 ? token.colorSuccess : token.colorError }}>
              {net >= 0 ? '+' : '−'}{fmt(Math.abs(net))}
            </Text>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 11 }}>{balanceLabel}</Text>
            <Text strong style={{ display: 'block', fontSize: 18 }}>
              {balanceAtEndOfMonth !== null ? fmt(balanceAtEndOfMonth) : '—'}
            </Text>
          </Col>
        </Row>
        {/* Secondary row: Income + Expense */}
        <Row gutter={12}>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 11 }}>Income</Text>
            <Text style={{ display: 'block', fontSize: 13, color: token.colorSuccess }}>{fmt(totalIncome)}</Text>
          </Col>
          <Col span={12}>
            <Text type="secondary" style={{ fontSize: 11 }}>Expense</Text>
            <Text style={{ display: 'block', fontSize: 13, color: token.colorError }}>{fmt(totalExpense)}</Text>
          </Col>
        </Row>
      </Card>

      {/* ── Empty state ─────────────────────────────────────────────────────── */}
      {monthTransactions.length === 0 && (
        <Flex justify="center" style={{ padding: '24px 0' }}>
          <Text type="secondary">No transactions in {monthLabel}</Text>
        </Flex>
      )}

      {/* ── Date-grouped transaction rows ────────────────────────────────────── */}
      {sortedDateKeys.map(dateKey => (
        <div key={dateKey}>
          <Text type="secondary" style={{ fontSize: 12, padding: '4px 4px 4px 0', display: 'block' }}>
            {formatDateHeader(dateKey)}
          </Text>
          <Flex vertical gap={8}>
            {grouped[dateKey].map(item => {
              const isIncome = getCategoryType(item.categoryId) === 'income';
              return (
                <Card
                  key={item.id}
                  styles={{ body: { padding: '12px 16px' } }}
                  style={{
                    borderLeft: `4px solid ${isIncome ? token.colorSuccess : token.colorError}`,
                    cursor: 'pointer',
                    borderRadius: token.borderRadius,
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`View transaction: ${item.notes || 'Transaction'}`}
                  onClick={() => history.push(`/transactions/${item.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') history.push(`/transactions/${item.id}`); }}
                >
                  <Flex justify="space-between" align="flex-start" gap={12}>
                    {/* Left: details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text strong style={{ display: 'block' }}>{item.notes || 'Transaction'}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {getCategoryName(item.categoryId)} · {getWalletName(item.walletId)}
                      </Text>
                    </div>
                    {/* Right: amount */}
                    <Text
                      strong
                      style={{
                        color: isIncome ? token.colorSuccess : token.colorError,
                        fontSize: 15,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isIncome ? '+' : '−'}{fmt(Math.abs(item.amount))}
                    </Text>
                  </Flex>
                </Card>
              );
            })}
          </Flex>
        </div>
      ))}
    </Flex>
  );
}

export default TransactionList;
