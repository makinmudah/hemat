import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Rate, message, Modal, Typography, Flex, theme, Input, Tag, InputNumber, Space, Select } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined, PlusOutlined, MinusCircleOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { deleteTransaction, updateTransaction, setReceiptItems } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';

const { Text } = Typography;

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

  // ── Details edit mode (category, wallet, date, notes) ───────────────────
  const [isDetailsEditMode, setIsDetailsEditMode] = useState(false);
  const [editedFields, setEditedFields] = useState({});

  const startDetailsEdit = () => {
    setEditedFields({
      categoryId: transaction.categoryId,
      walletId: transaction.walletId,
      date: transaction.date,
      notes: transaction.notes || '',
    });
    setIsDetailsEditMode(true);
  };

  const handleSaveDetails = async () => {
    const oldCategory = categories.find(c => c.id === transaction.categoryId);
    const newCategory = categories.find(c => c.id === editedFields.categoryId);
    const oldIsIncome = oldCategory?.type === 'income';
    const newIsIncome = newCategory?.type === 'income';

    // Flip amount sign if transaction type changed (expense ↔ income)
    let newAmount = transaction.amount;
    if (oldIsIncome !== newIsIncome) {
      newAmount = newIsIncome ? Math.abs(transaction.amount) : -Math.abs(transaction.amount);
    }

    const walletChanged = editedFields.walletId !== transaction.walletId;

    if (walletChanged) {
      // Reverse old amount from old wallet
      const oldWallet = wallets.find(w => w.id === transaction.walletId);
      if (oldWallet) {
        const oldWalletBalance = oldWallet.balance - transaction.amount;
        await db.wallets.update(oldWallet.id, { balance: oldWalletBalance });
        dispatch(updateWallet({ ...oldWallet, balance: oldWalletBalance }));
      }
      // Apply new amount to new wallet
      const newWallet = wallets.find(w => w.id === editedFields.walletId);
      if (newWallet) {
        const newWalletBalance = newWallet.balance + newAmount;
        await db.wallets.update(newWallet.id, { balance: newWalletBalance });
        dispatch(updateWallet({ ...newWallet, balance: newWalletBalance }));
      }
    } else if (newAmount !== transaction.amount) {
      // Same wallet but amount sign flipped — adjust balance diff
      const wallet = wallets.find(w => w.id === transaction.walletId);
      if (wallet) {
        const newBalance = wallet.balance + (newAmount - transaction.amount);
        await db.wallets.update(wallet.id, { balance: newBalance });
        dispatch(updateWallet({ ...wallet, balance: newBalance }));
      }
    }

    const updates = {
      categoryId: editedFields.categoryId,
      walletId: editedFields.walletId,
      date: editedFields.date,
      notes: editedFields.notes,
      amount: newAmount,
    };

    await db.transactions.update(transaction.id, updates);
    dispatch(updateTransaction({ ...transaction, ...updates }));
    setIsDetailsEditMode(false);
    message.success('Transaction updated');
  };

  // ── Items edit mode ──────────────────────────────────────────────────────
  const [isItemEditMode, setIsItemEditMode] = useState(false);
  const [editItems, setEditItems] = useState([]);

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

      const total = savedItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
      const isIncome = categories.find(c => c.id === transaction.categoryId)?.type === 'income';
      const newAmount = isIncome ? Math.abs(total) : -Math.abs(total);
      await db.transactions.update(transaction.id, { amount: newAmount });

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

  // ── Rating (auto-save on tap) ────────────────────────────────────────────
  const handleRatingSave = async (value) => {
    await db.transactions.update(transaction.id, { rating: value });
    dispatch(updateTransaction({ ...transaction, rating: value }));
  };

  // ── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = () => {
    Modal.confirm({
      title: 'Delete Transaction',
      content: 'This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        await db.receiptItems.where({ transactionId: transaction.id }).delete();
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

  if (!transaction) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => history.push('/transactions')}>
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

  const editItemsTotal = editItems.reduce(
    (sum, item) => sum + (parseFloat(item.qty) || 0) * (parseFloat(item.unitPrice) || 0), 0
  );

  // Category options grouped by type for the edit select
  const categoryOptions = [
    {
      label: 'Expense',
      options: categories.filter(c => c.type === 'expense').map(c => ({ value: c.id, label: c.name })),
    },
    {
      label: 'Income',
      options: categories.filter(c => c.type === 'income').map(c => ({ value: c.id, label: c.name })),
    },
  ];

  return (
    <Flex vertical gap={12} style={{ padding: 16, paddingBottom: isDetailsEditMode ? 100 : 16 }}>

      {/* ── Header: back + delete ────────────────────────────────────────── */}
      <Flex align="center" justify="space-between">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => history.push('/transactions')}
        >
          Back
        </Button>
        <Button
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={handleDelete}
        >
          Delete
        </Button>
      </Flex>

      {/* ── Hero: amount + type tag + rating ─────────────────────────────── */}
      <Card
        style={{
          background: token.colorFillQuaternary,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderLeft: `4px solid ${amountColor}`,
        }}
        styles={{ body: { padding: '16px 20px' } }}
      >
        <Flex align="center" justify="space-between" style={{ marginBottom: 16 }}>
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

        {/* Rating — always interactive, auto-saves on tap */}
        <div>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
            Rating
          </Text>
          <Rate
            value={transaction.rating || 0}
            onChange={handleRatingSave}
            style={{ fontSize: 24 }}
          />
        </div>
      </Card>

      {/* ── Receipt items ─────────────────────────────────────────────────── */}
      <Card
        title="Items"
        styles={{ body: { padding: '12px 20px' } }}
        extra={
          !isItemEditMode && (
            <Button size="small" icon={<EditOutlined />} onClick={startItemEdit}>
              Edit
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
                  style={{ width: 140 }}
                />
                <InputNumber
                  placeholder="Qty"
                  min={1}
                  value={item.qty}
                  onChange={(v) => updateEditItem(index, 'qty', v)}
                  style={{ width: 60 }}
                />
                <InputNumber
                  placeholder="Unit price"
                  min={0}
                  value={item.unitPrice}
                  onChange={(v) => updateEditItem(index, 'unitPrice', v)}
                  style={{ width: 100 }}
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
          <Button type="dashed" icon={<PlusOutlined />} block onClick={startItemEdit}>
            Add Items
          </Button>
        )}
      </Card>

      {/* ── Detail rows ───────────────────────────────────────────────────── */}
      <Card
        styles={{ body: { padding: '16px 20px' } }}
        extra={
          !isDetailsEditMode && (
            <Button size="small" icon={<EditOutlined />} onClick={startDetailsEdit}>
              Edit
            </Button>
          )
        }
      >
        <Flex vertical gap={16}>
          <DetailRow label="Category">
            {isDetailsEditMode ? (
              <Select
                value={editedFields.categoryId}
                onChange={(v) => setEditedFields(f => ({ ...f, categoryId: v }))}
                options={categoryOptions}
                style={{ width: '100%', marginTop: 4 }}
              />
            ) : (
              <Text style={{ fontSize: 15 }}>{category?.name || 'Unknown'}</Text>
            )}
          </DetailRow>

          <DetailRow label="Wallet">
            {isDetailsEditMode ? (
              <Select
                value={editedFields.walletId}
                onChange={(v) => setEditedFields(f => ({ ...f, walletId: v }))}
                options={wallets.map(w => ({ value: w.id, label: w.name }))}
                style={{ width: '100%', marginTop: 4 }}
              />
            ) : (
              <Text style={{ fontSize: 15 }}>{wallet?.name || 'Unknown'}</Text>
            )}
          </DetailRow>

          <DetailRow label="Date">
            {isDetailsEditMode ? (
              <Input
                type="date"
                value={editedFields.date}
                onChange={(e) => setEditedFields(f => ({ ...f, date: e.target.value }))}
                style={{ marginTop: 4 }}
              />
            ) : (
              <Text style={{ fontSize: 15 }}>{transaction.date}</Text>
            )}
          </DetailRow>

          <DetailRow label="Notes">
            {isDetailsEditMode ? (
              <Input.TextArea
                rows={3}
                value={editedFields.notes}
                onChange={(e) => setEditedFields(f => ({ ...f, notes: e.target.value }))}
                style={{ marginTop: 4 }}
              />
            ) : (
              <Text style={{ fontSize: 15 }}>{transaction.notes || <Text type="secondary">—</Text>}</Text>
            )}
          </DetailRow>
        </Flex>
      </Card>

      {/* ── Fixed save/cancel bar — details edit mode ────────────────────── */}
      {isDetailsEditMode && (
        <div style={{
          position: 'fixed',
          bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))',
          left: 0,
          right: 0,
          padding: '12px 16px',
          background: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          zIndex: 1001,
          display: 'flex',
          gap: 8,
        }}>
          <Button type="primary" block icon={<CheckOutlined />} onClick={handleSaveDetails}>
            Save Changes
          </Button>
          <Button block icon={<CloseOutlined />} onClick={() => setIsDetailsEditMode(false)}>
            Cancel
          </Button>
        </div>
      )}

    </Flex>
  );
}

export default TransactionDetail;
