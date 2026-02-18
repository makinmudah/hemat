import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Rate, message, Modal, Typography, Row, Col, theme } from 'antd';
import { EditOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { deleteTransaction } from '@/store/slices/transactionsSlice';
import { updateTransaction } from '@/store/slices/transactionsSlice';
import { db } from '@/shared/services/db';

const { Text } = Typography;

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
      <div style={{ padding: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push('/transactions')}>
          Back
        </Button>
        <Card style={{ marginTop: 16 }}>
          <Text>Transaction not found</Text>
        </Card>
      </div>
    );
  }

  const category = categories.find(c => c.id === transaction.categoryId);
  const wallet = wallets.find(w => w.id === transaction.walletId);
  const isIncome = category?.type === 'income';

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleDelete = () => {
    Modal.confirm({
      title: 'Delete Transaction',
      content: 'Are you sure you want to delete this transaction?',
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        await db.transactions.delete(transaction.id);
        dispatch(deleteTransaction(transaction.id));
        message.success('Transaction deleted');
        history.push('/transactions');
      },
    });
  };

  const handleSaveEdit = async () => {
    const updated = {
      ...transaction,
      notes: editedNotes,
      rating: editedRating,
    };
    await db.transactions.update(transaction.id, { notes: editedNotes, rating: editedRating });
    dispatch(updateTransaction(updated));
    setIsEditMode(false);
    message.success('Transaction updated');
  };

  return (
    <div style={{ padding: '0 16px' }}>
      <Button 
        icon={<ArrowLeftOutlined />} 
        onClick={() => history.push('/transactions')}
        style={{ marginBottom: 16 }}
      >
        Back
      </Button>

      <Card title="Transaction Details">
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <Text type="secondary">Amount</Text>
            <div style={{ fontSize: 24, fontWeight: 'bold', color: isIncome ? token.colorSuccess : token.colorError }}>
              {isIncome ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}
            </div>
          </Col>

          <Col span={24}>
            <Text type="secondary">Category</Text>
            <div>{category?.name || 'Unknown'}</div>
          </Col>

          <Col span={24}>
            <Text type="secondary">Wallet</Text>
            <div>{wallet?.name || 'Unknown'}</div>
          </Col>

          <Col span={24}>
            <Text type="secondary">Date</Text>
            <div>{transaction.date}</div>
          </Col>

          <Col span={24}>
            <Text type="secondary">Notes</Text>
            {isEditMode ? (
              <textarea
                value={editedNotes}
                onChange={(e) => setEditedNotes(e.target.value)}
                style={{ width: '100%', marginTop: 4, padding: 8 }}
                rows={3}
              />
            ) : (
              <div>{transaction.notes || '-'}</div>
            )}
          </Col>

          <Col span={24}>
            <Text type="secondary">Rating</Text>
            <div>
              {isEditMode ? (
                <Rate value={editedRating} onChange={setEditedRating} />
              ) : (
                <Rate disabled value={transaction.rating || 0} />
              )}
            </div>
          </Col>
        </Row>

        <div style={{ marginTop: 24, display: 'flex', gap: 8 }}>
          {isEditMode ? (
            <>
              <Button type="primary" onClick={handleSaveEdit}>Save</Button>
              <Button onClick={() => setIsEditMode(false)}>Cancel</Button>
            </>
          ) : (
            <>
              <Button icon={<EditOutlined />} onClick={startEdit}>
                Edit
              </Button>
              <Button icon={<DeleteOutlined />} danger onClick={handleDelete}>
                Delete
              </Button>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

export default TransactionDetail;
