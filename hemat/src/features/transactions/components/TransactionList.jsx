import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Input, Select, Typography, Rate, Flex, Skeleton, theme } from 'antd';
import { useHistory } from 'react-router-dom';
import { updateTransaction } from '@/store/slices/transactionsSlice';
import { db } from '@/shared/services/db';

const { Search } = Input;
const { Option } = Select;
const { Text } = Typography;

export function TransactionList() {
  const { token } = theme.useToken();
  const history = useHistory();
  const dispatch = useDispatch();
  const transactions = useSelector(state => state.transactions.items);
  const loading = useSelector(state => state.transactions.loading);
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);

  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [walletFilter, setWalletFilter] = useState(null);
  const [sortBy, setSortBy] = useState('date-desc');

  const fmt = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  const getCategoryName = (id) => categories.find(c => c.id === id)?.name || 'Unknown';
  const getCategoryType = (id) => categories.find(c => c.id === id)?.type || 'expense';
  const getWalletName = (id) => wallets.find(w => w.id === id)?.name || 'Unknown';

  const handleRate = async (transactionId, rating) => {
    const transaction = transactions.find(t => t.id === transactionId);
    if (transaction) {
      await db.transactions.update(transactionId, { rating });
      dispatch(updateTransaction({ ...transaction, rating }));
    }
  };

  const filteredTransactions = transactions
    .filter(t => {
      const matchesSearch = !searchText ||
        (t.notes && t.notes.toLowerCase().includes(searchText.toLowerCase()));
      const matchesCategory = !categoryFilter || t.categoryId === categoryFilter;
      const matchesWallet = !walletFilter || t.walletId === walletFilter;
      return matchesSearch && matchesCategory && matchesWallet;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return new Date(b.date) - new Date(a.date);
        case 'date-asc':  return new Date(a.date) - new Date(b.date);
        case 'amount-desc': return b.amount - a.amount;
        case 'amount-asc':  return a.amount - b.amount;
        default: return 0;
      }
    });

  if (loading) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 3 }} />
        <Skeleton active paragraph={{ rows: 3 }} />
        <Skeleton active paragraph={{ rows: 3 }} />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Filter / sort controls ─────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '12px 16px' } }}>
        <Flex vertical gap={8}>
          <Search
            placeholder="Search by notes…"
            allowClear
            onChange={(e) => setSearchText(e.target.value)}
          />
          <Flex gap={8}>
            <Select
              placeholder="Category"
              allowClear
              style={{ flex: 1 }}
              onChange={setCategoryFilter}
            >
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.name}</Option>
              ))}
            </Select>
            <Select
              placeholder="Wallet"
              allowClear
              style={{ flex: 1 }}
              onChange={setWalletFilter}
            >
              {wallets.map(w => (
                <Option key={w.id} value={w.id}>{w.name}</Option>
              ))}
            </Select>
          </Flex>
          <Select value={sortBy} onChange={setSortBy} style={{ width: '100%' }}>
            <Option value="date-desc">Newest First</Option>
            <Option value="date-asc">Oldest First</Option>
            <Option value="amount-desc">Highest Amount</Option>
            <Option value="amount-asc">Lowest Amount</Option>
          </Select>
        </Flex>
      </Card>

      {/* ── Transaction rows ───────────────────────────────────────────────── */}
      {filteredTransactions.length === 0 ? (
        <Flex justify="center" style={{ padding: '24px 0' }}>
          <Text type="secondary">No transactions found</Text>
        </Flex>
      ) : (
        filteredTransactions.map((item) => {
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
                  <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>{item.date}</Text>
                  {/* Star rating — stopPropagation so clicking stars doesn't open detail */}
                  <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 4 }}>
                    <Rate
                      value={item.rating || 0}
                      onChange={(rating) => handleRate(item.id, rating)}
                      style={{ fontSize: 12 }}
                    />
                  </div>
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
        })
      )}
    </Flex>
  );
}

export default TransactionList;
