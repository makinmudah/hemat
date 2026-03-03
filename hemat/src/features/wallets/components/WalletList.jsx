import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Form, Input, Button, Card, Typography, Modal, message, Tag, Flex, Skeleton, theme } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, InboxOutlined } from '@ant-design/icons';
import { addWallet, updateWallet, deleteWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';
import WalletTransfer from './WalletTransfer';

const { Text } = Typography;

export function WalletList() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const wallets = useSelector(state => state.wallets.items);
  const loading = useSelector(state => state.wallets.loading);
  const transactions = useSelector(state => state.transactions.items);
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);

  const activeWallets = wallets.filter(w => !w.archived);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getTransactionCount = (walletId) => {
    return transactions.filter(t => t.walletId === walletId).length;
  };

  const handleSubmit = async (values) => {
    const enteredBalance = parseFloat(values.balance) || 0;
    
    const walletData = {
      ...values,
      balance: enteredBalance,
      createdAt: editingWallet?.createdAt || new Date().toISOString(),
    };

    if (editingWallet) {
      // When editing: update initialBalance if balance changed
      // This adjusts the starting point for the wallet
      const balanceDiff = enteredBalance - editingWallet.balance;
      walletData.initialBalance = (editingWallet.initialBalance ?? editingWallet.balance) + balanceDiff;
      
      await db.wallets.update(editingWallet.id, walletData);
      dispatch(updateWallet({ ...walletData, id: editingWallet.id }));
      message.success('Wallet updated');
    } else {
      // When creating: set initialBalance = balance
      walletData.initialBalance = enteredBalance;
      
      const id = await db.wallets.add(walletData);
      dispatch(addWallet({ ...walletData, id }));
      message.success('Wallet added');
    }

    form.resetFields();
    setIsModalOpen(false);
    setEditingWallet(null);
  };

  const openEditModal = (wallet) => {
    setEditingWallet(wallet);
    form.setFieldsValue(wallet);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    form.resetFields();
    setIsModalOpen(false);
    setEditingWallet(null);
  };

  const handleArchive = (wallet) => {
    Modal.confirm({
      title: 'Archive Wallet',
      content: `Archive "${wallet.name}"? You can restore it later.`,
      okText: 'Archive',
      onOk: async () => {
        await db.wallets.update(wallet.id, { archived: true });
        dispatch(updateWallet({ ...wallet, archived: true }));
        message.success('Wallet archived');
      },
    });
  };

  const handleDelete = (wallet) => {
    const txCount = getTransactionCount(wallet.id);
    
    if (txCount > 0) {
      message.error('Cannot delete wallet with transactions. Please archive instead.');
      return;
    }

    if (activeWallets.length <= 1) {
      message.error('Cannot delete the last wallet. At least one wallet is required.');
      return;
    }

    Modal.confirm({
      title: 'Delete Wallet',
      content: `Are you sure you want to permanently delete "${wallet.name}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        await db.wallets.delete(wallet.id);
        dispatch(deleteWallet(wallet.id));
        message.success('Wallet deleted');
      },
    });
  };

  if (loading) {
    return (
      <Flex vertical gap={12} style={{ padding: 16 }}>
        <Skeleton active paragraph={{ rows: 2 }} />
        <Skeleton active paragraph={{ rows: 2 }} />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>

      {/* ── Action buttons ─────────────────────────────────────────────────── */}
      <Flex gap={8}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
          Add Wallet
        </Button>
        <WalletTransfer />
      </Flex>

      {/* ── Wallet rows ────────────────────────────────────────────────────── */}
      <Card styles={{ body: { padding: '0 16px' } }}>
        {activeWallets.length === 0 ? (
          <Flex justify="center" style={{ padding: '20px 0' }}>
            <Text type="secondary">No wallets yet</Text>
          </Flex>
        ) : (
          activeWallets.map((item, index) => {
            const txCount = getTransactionCount(item.id);
            const isLast = index === activeWallets.length - 1;
            return (
              <Flex
                key={item.id}
                justify="space-between"
                align="center"
                style={{
                  padding: '14px 0',
                  borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}`,
                }}
              >
                {/* Name + meta */}
                <div style={{ flex: 1 }}>
                  <Text strong style={{ fontSize: 15 }}>{item.name}</Text>
                  <div>
                    {txCount > 0 && (
                      <Tag color="blue" style={{ marginTop: 2 }}>{txCount} tx</Tag>
                    )}
                  </div>
                </div>

                {/* Balance */}
                <Text strong style={{ color: token.colorPrimary, fontSize: 16, marginRight: 8 }}>
                  {formatCurrency(item.balance)}
                </Text>

                {/* Action buttons */}
                <Flex gap={2}>
                  <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEditModal(item)} title="Edit wallet" aria-label="Edit wallet" style={{ minWidth: 44, minHeight: 44 }} />
                  <Button type="text" size="small" icon={<InboxOutlined />} onClick={() => handleArchive(item)} title="Archive" aria-label="Archive wallet" style={{ minWidth: 44, minHeight: 44 }} />
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleDelete(item)}
                    disabled={txCount > 0}
                    title={txCount > 0 ? 'Archive first — has transactions' : 'Delete wallet'}
                    aria-label={txCount > 0 ? 'Archive first — has transactions' : 'Delete wallet'}
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                </Flex>
              </Flex>
            );
          })
        )}
      </Card>

      {/* ── Add / Edit modal ───────────────────────────────────────────────── */}
      <Modal
        title={editingWallet ? 'Edit Wallet' : 'Add Wallet'}
        open={isModalOpen}
        onCancel={closeModal}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="Wallet Name"
            name="name"
            rules={[{ required: true, message: 'Please enter wallet name' }]}
          >
            <Input placeholder="e.g., Bank BCA, Cash, E-Wallet" />
          </Form.Item>
          <Form.Item
            label="Balance"
            name="balance"
            rules={[{ required: true, message: 'Please enter balance' }]}
          >
            <Input type="number" placeholder="0" prefix="Rp" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingWallet ? 'Update Wallet' : 'Save Wallet'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

    </Flex>
  );
}

export default WalletList;
