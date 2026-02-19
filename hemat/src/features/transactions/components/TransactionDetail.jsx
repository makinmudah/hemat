import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Rate, message, Modal, Typography, Flex, theme, Input, Tag } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { deleteTransaction, updateTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';

const { Text } = Typography;

// ── Reusable detail row ──────────────────────────────────────────────────────
function DetailRow({ label, children }) {
  return (
    <div>
      <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>{label}</Text>
      <div style={{ marginTop: 2 }}>{children}</div>
    </div>
  );
}

export function TransactionDetail() {
  const { token } = theme.useToken();
  const { id } = useParams();
  const history = useHistory();
  const dispatch = useDispatch();

  const transaction = useSelector(state =>
    state.transactions.items.find(t => t.id === parseInt(id))
  );
  const categories = useSelector(state => state.categories.items);
  const wallets = useSelector(state => state.wallets.items);

  const [isEditMode, setIsEditMode] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
  const [editedRating, setEditedRating] = useState(0);

  const startEdit = () => {
    setEditedNotes(transaction.notes || '');
    setEditedRating(transaction.rating || 0);
    setIsEditMode(true);
  };

  if (!transaction) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/transactions')}>
          Back
        </Button>
        <Card><Text type="secondary">Transaction not found</Text></Card>
      </Flex>
    );
  }

  const category = categories.find(c => c.id === transaction.categoryId);
  const wallet = wallets.find(w => w.id === transaction.walletId);
  const isIncome = category?.type === 'income';
  const amountColor = isIncome ? token.colorSuccess : token.colorError;

  const fmt = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);

  const handleDelete = () => {
    Modal.confirm({
      title: 'Delete Transaction',
      content: 'Are you sure you want to delete this transaction?',
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        // Reverse the transaction amount from wallet balance
        const wallet = wallets.find(w => w.id === transaction.walletId);
        if (wallet) {
          // Subtract the transaction amount to reverse it
          // (for income: amount is positive, so subtracting removes it)
          // (for expense: amount is negative, so subtracting adds it back)
          const newBalance = wallet.balance - transaction.amount;
          await db.wallets.update(wallet.id, { balance: newBalance });
          dispatch(updateWallet({ ...wallet, balance: newBalance }));
        }

        await db.transactions.delete(transaction.id);
        dispatch(deleteTransaction(transaction.id));
        message.success('Transaction deleted');
        history.push('/transactions');
      },
    });
  };

  const handleSaveEdit = async () => {
    const updated = { ...transaction, notes: editedNotes, rating: editedRating };
    await db.transactions.update(transaction.id, { notes: editedNotes, rating: editedRating });
    dispatch(updateTransaction(updated));
    setIsEditMode(false);
    message.success('Transaction updated');
  };

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* Back button */}
      <div>
        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/transactions')}>
          Back
        </Button>
      </div>

      {/* ── Hero amount card ─────────────────────────────────────────────── */}
      <Card
        style={{ background: token.colorFillQuaternary, border: `1px solid ${token.colorBorderSecondary}`, borderLeft: `4px solid ${amountColor}` }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Flex align="center" justify="space-between">
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>Amount</Text>
            <div style={{ fontSize: 28, fontWeight: 700, color: amountColor, lineHeight: 1.2 }}>
              {isIncome ? '+' : '−'}{fmt(Math.abs(transaction.amount))}
            </div>
          </div>
          <Tag color={isIncome ? 'success' : 'error'} style={{ fontSize: 13, padding: '2px 10px' }}>
            {isIncome ? 'Income' : 'Expense'}
          </Tag>
        </Flex>
      </Card>

      {/* ── Detail rows ──────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '16px 20px' } }}>
        <Flex vertical gap={16}>
          <DetailRow label="Category">
            <Text style={{ fontSize: 15 }}>{category?.name || 'Unknown'}</Text>
          </DetailRow>

          <DetailRow label="Wallet">
            <Text style={{ fontSize: 15 }}>{wallet?.name || 'Unknown'}</Text>
          </DetailRow>

          <DetailRow label="Date">
            <Text style={{ fontSize: 15 }}>{transaction.date}</Text>
          </DetailRow>

          <DetailRow label="Notes">
            {isEditMode ? (
              <Input.TextArea
                rows={3}
                value={editedNotes}
                onChange={(e) => setEditedNotes(e.target.value)}
                style={{ marginTop: 4 }}
              />
            ) : (
              <Text style={{ fontSize: 15 }}>{transaction.notes || '—'}</Text>
            )}
          </DetailRow>

          <DetailRow label="Rating">
            {isEditMode ? (
              <Rate value={editedRating} onChange={setEditedRating} />
            ) : (
              <Rate disabled value={transaction.rating || 0} />
            )}
          </DetailRow>
        </Flex>
      </Card>

      {/* ── Action buttons ───────────────────────────────────────────────── */}
      <Flex gap={8}>
        {isEditMode ? (
          <>
            <Button type="primary" onClick={handleSaveEdit}>Save</Button>
            <Button onClick={() => setIsEditMode(false)}>Cancel</Button>
          </>
        ) : (
          <>
            <Button icon={<EditOutlined />} onClick={startEdit}>Edit</Button>
            <Button icon={<DeleteOutlined />} danger onClick={handleDelete}>Delete</Button>
          </>
        )}
      </Flex>

    </Flex>
  );
}

export default TransactionDetail;
