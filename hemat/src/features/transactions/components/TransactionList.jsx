import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Input, Select, Typography, Rate, Flex, theme } from 'antd';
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
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);

  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [walletFilter, setWalletFilter] = useState(null);
  const [sortBy, setSortBy] = useState('date-desc');

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || 'Unknown';
  };

  const getCategoryType = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.type || 'expense';
  };

  const getWalletName = (walletId) => {
    const wallet = wallets.find(w => w.id === walletId);
    return wallet?.name || 'Unknown';
  };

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
        case 'date-desc':
          return new Date(b.date) - new Date(a.date);
        case 'date-asc':
          return new Date(a.date) - new Date(b.date);
        case 'amount-desc':
          return b.amount - a.amount;
        case 'amount-asc':
          return a.amount - b.amount;
        default:
          return 0;
      }
    });

  return (
    <div style={{ padding: '0 16px' }}>
      <Card title="Transactions" style={{ marginBottom: 16 }}>
        <Search
          placeholder="Search by notes..."
          allowClear
          onChange={(e) => setSearchText(e.target.value)}
          style={{ marginBottom: 12 }}
        />
        
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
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
            {wallets.map(wallet => (
              <Option key={wallet.id} value={wallet.id}>{wallet.name}</Option>
            ))}
          </Select>
        </div>

        <Select
          value={sortBy}
          onChange={setSortBy}
          style={{ width: '100%' }}
        >
          <Option value="date-desc">Newest First</Option>
          <Option value="date-asc">Oldest First</Option>
          <Option value="amount-desc">Highest Amount</Option>
          <Option value="amount-asc">Lowest Amount</Option>
        </Select>
      </Card>

      {filteredTransactions.length === 0 ? (
        <Text type="secondary">No transactions found</Text>
      ) : (
        filteredTransactions.map((item) => {
          const isIncome = getCategoryType(item.categoryId) === 'income';
          return (
            <Card
              key={item.id}
              size="small"
              style={{ marginBottom: 8 }}
              onClick={() => history.push(`/transactions/${item.id}`)}
            >
              <Flex justify="space-between" align="flex-start">
                <div style={{ flex: 1 }}>
                  <Text strong>{item.notes || 'Transaction'}</Text>
                  <br />
                  <Text type="secondary">{getCategoryName(item.categoryId)} • {getWalletName(item.walletId)}</Text>
                  <br />
                  <Text type="secondary">{item.date}</Text>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Rate 
                      value={item.rating || 0} 
                      onChange={(rating) => handleRate(item.id, rating)} 
                      style={{ fontSize: 14, marginTop: 4 }}
                    />
                  </div>
                </div>
                <Text strong style={{ color: isIncome ? token.colorSuccess : token.colorError, fontSize: 16 }}>
                  {isIncome ? '+' : '-'}{formatCurrency(Math.abs(item.amount))}
                </Text>
              </Flex>
            </Card>
          );
        })
      )}
    </div>
  );
}

export default TransactionList;
