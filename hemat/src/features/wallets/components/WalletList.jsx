import { useSelector } from 'react-redux';
import { Card, List, Typography } from 'antd';

const { Text } = Typography;

export function WalletList() {
  const wallets = useSelector(state => state.wallets.items);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div style={{ padding: '0 16px' }}>
      <Card title="Wallets">
        <List
          dataSource={wallets}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={item.name}
                description={`Created: ${item.createdAt?.split('T')[0] || 'N/A'}`}
              />
              <Text strong>{formatCurrency(item.balance)}</Text>
            </List.Item>
          )}
          locale={{ emptyText: 'No wallets yet' }}
        />
      </Card>
    </div>
  );
}

export default WalletList;
