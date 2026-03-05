import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Rate, message, Modal, Typography, Flex, theme, Input, Tag, InputNumber, Space } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { deleteTransaction, updateTransaction, setReceiptItems } from '@/store/slices/transactionsSlice';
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

  const [isItemEditMode, setIsItemEditMode] = useState(false);
  const [editItems, setEditItems] = useState([]);

  const startEdit = () => {
    setEditedNotes(transaction.notes || '');
    setEditedRating(transaction.rating || 0);
    setIsEditMode(true);
  };

  const startItemEdit = () => {
    setEditItems((transaction.items || []).map(item => ({ ...item })));
    setIsItemEditMode(true);
  };

  const addEditItem = () => {
    setEditItems(prev => [...prev, { name: '', qty: 1, unitPrice: 0 }]);
  };

  const removeEditItem = (index) => {
    setEditItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateEditItem = (index, field, value) => {
    setEditItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const handleSaveItems = async () => {
    // Delete existing items and re-insert
    await db.receiptItems.where({ transactionId: transaction.id }).delete();

    let savedItems = [];
    if (editItems.length > 0) {
      const itemsToAdd = editItems.map(item => ({
        transactionId: transaction.id,
        name: item.name,
        qty: parseFloat(item.qty) || 1,
        unitPrice: parseFloat(item.unitPrice) || 0,
      }));
      const ids = await db.receiptItems.bulkAdd(itemsToAdd, { allKeys: true });
      savedItems = itemsToAdd.map((item, i) => ({ ...item, id: ids[i] }));

      // Update transaction amount to items total
      const total = savedItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
      const isIncome = categories.find(c => c.id === transaction.categoryId)?.type === 'income';
      const newAmount = isIncome ? Math.abs(total) : -Math.abs(total);
      await db.transactions.update(transaction.id, { amount: newAmount });

      // Update wallet balance
      const wallet = wallets.find(w => w.id === transaction.walletId);
      if (wallet) {
        const balanceDiff = newAmount - transaction.amount;
        const newBalance = wallet.balance + balanceDiff;
        await db.wallets.update(wallet.id, { balance: newBalance });
        dispatch(updateWallet({ ...wallet, balance: newBalance }));
      }

      dispatch(updateTransaction({ ...transaction, amount: newAmount }));
    }

    dispatch(setReceiptItems({ transactionId: transaction.id, items: savedItems }));
    setIsItemEditMode(false);
    message.success('Items updated');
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
  const items = transaction.items || [];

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
        // Cascade delete receipt items
        await db.receiptItems.where({ transactionId: transaction.id }).delete();

        // Reverse the transaction amount from wallet balance
        const wallet = wallets.find(w => w.id === transaction.walletId);
        if (wallet) {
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

  const editItemsTotal = editItems.reduce((sum, item) => sum + (parseFloat(item.qty) || 0) * (parseFloat(item.unitPrice) || 0), 0);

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

      {/* ── Receipt items card ───────────────────────────────────────────── */}
      <Card
        title="Items"
        styles={{ body: { padding: '12px 20px' } }}
        extra={
          !isItemEditMode && (
            <Button size="small" icon={<EditOutlined />} onClick={startItemEdit}>
              Edit Items
            </Button>
          )
        }
      >
        {isItemEditMode ? (
          <Flex vertical gap={8}>
            {editItems.map((item, index) => (
              <Space key={index} align="baseline">
                <Input
                  placeholder="Item name"
                  value={item.name}
                  onChange={(e) => updateEditItem(index, 'name', e.target.value)}
                  style={{ width: 150 }}
                />
                <InputNumber
                  placeholder="Qty"
                  min={1}
                  value={item.qty}
                  onChange={(v) => updateEditItem(index, 'qty', v)}
                  style={{ width: 70 }}
                />
                <InputNumber
                  placeholder="Unit price"
                  min={0}
                  value={item.unitPrice}
                  onChange={(v) => updateEditItem(index, 'unitPrice', v)}
                  style={{ width: 120 }}
                />
                <MinusCircleOutlined onClick={() => removeEditItem(index)} />
              </Space>
            ))}
            <Button type="dashed" icon={<PlusOutlined />} onClick={addEditItem} block>
              Add Item
            </Button>
            {editItemsTotal > 0 && (
              <Text strong>Total: {fmt(editItemsTotal)}</Text>
            )}
            <Flex gap={8}>
              <Button type="primary" onClick={handleSaveItems}>Save Items</Button>
              <Button onClick={() => setIsItemEditMode(false)}>Cancel</Button>
            </Flex>
          </Flex>
        ) : items.length > 0 ? (
          <Flex vertical gap={8}>
            {items.map((item, i) => (
              <Flex key={item.id ?? i} justify="space-between" align="center">
                <Text>{item.name}</Text>
                <Text type="secondary">
                  {item.qty} × {fmt(item.unitPrice)} = {fmt(item.qty * item.unitPrice)}
                </Text>
              </Flex>
            ))}
            <div style={{ borderTop: `1px solid ${token.colorBorderSecondary}`, paddingTop: 8 }}>
              <Flex justify="space-between">
                <Text strong>Total</Text>
                <Text strong>{fmt(items.reduce((s, item) => s + item.qty * item.unitPrice, 0))}</Text>
              </Flex>
            </div>
          </Flex>
        ) : (
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            block
            onClick={startItemEdit}
          >
            Add Items
          </Button>
        )}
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
