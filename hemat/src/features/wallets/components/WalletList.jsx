import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Form, Input, Button, Card, Typography, Modal, message, Tag, Flex, theme } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, InboxOutlined } from '@ant-design/icons';
import { addWallet, updateWallet, deleteWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';
import WalletTransfer from './WalletTransfer';

const { Text } = Typography;

export function WalletList() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const wallets = useSelector(state => state.wallets.items);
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
    const walletData = {
      ...values,
      balance: parseFloat(values.balance) || 0,
      createdAt: editingWallet?.createdAt || new Date().toISOString(),
    };

    if (editingWallet) {
      await db.wallets.update(editingWallet.id, walletData);
      dispatch(updateWallet({ ...walletData, id: editingWallet.id }));
      message.success('Wallet updated');
    } else {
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

  return (
    <div style={{ padding: '0 16px' }}>
      <Card title="Wallets">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsModalOpen(true)}
          style={{ marginBottom: 16 }}
        >
          Add Wallet
        </Button>

        <WalletTransfer style={{ marginLeft: 8 }} />

        {activeWallets.length === 0 ? (
          <Text type="secondary">No wallets yet</Text>
        ) : (
          activeWallets.map((item) => {
            const txCount = getTransactionCount(item.id);
            return (
              <Flex key={item.id} justify="space-between" align="center" style={{ padding: '12px 0', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
                <div>
                  <Text strong>{item.name}</Text>
                  <br />
                  <Text type="secondary">
                    Created: {item.createdAt?.split('T')[0] || 'N/A'}
                    {txCount > 0 && <Tag color="blue" style={{ marginLeft: 8 }}>{txCount} transactions</Tag>}
                  </Text>
                </div>
                <Flex gap={4}>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => openEditModal(item)}
                  />
                  <Button
                    type="text"
                    icon={<InboxOutlined />}
                    onClick={() => handleArchive(item)}
                    title="Archive wallet"
                  />
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleDelete(item)}
                    disabled={txCount > 0}
                    title={txCount > 0 ? 'Cannot delete wallet with transactions' : 'Delete wallet'}
                  />
                </Flex>
                <Text strong style={{ marginLeft: 16 }}>{formatCurrency(item.balance)}</Text>
              </Flex>
            );
          })
        )}
      </Card>

      <Modal
        title={editingWallet ? 'Edit Wallet' : 'Add Wallet'}
        open={isModalOpen}
        onCancel={closeModal}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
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
    </div>
  );
}

export default WalletList;
