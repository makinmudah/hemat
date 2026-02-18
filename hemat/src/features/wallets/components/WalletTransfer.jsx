import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Button, Modal, Form, InputNumber, Select, message, Typography } from 'antd';
import { SwapOutlined } from '@ant-design/icons';
import { addTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';

const { Text } = Typography;
const { Option } = Select;

export function WalletTransfer() {
  const dispatch = useDispatch();
  const wallets = useSelector(state => state.wallets.items.filter(w => !w.archived));
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleTransfer = async (values) => {
    if (values.fromWallet === values.toWallet) {
      message.error('Cannot transfer to the same wallet');
      return;
    }

    setLoading(true);

    try {
      const amount = Math.abs(values.amount);
      const fromWallet = wallets.find(w => w.id === values.fromWallet);
      const toWallet = wallets.find(w => w.id === values.toWallet);

      if (fromWallet.balance < amount) {
        message.error('Insufficient balance');
        setLoading(false);
        return;
      }

      const expenseTx = {
        amount: -amount,
        categoryId: 1,
        walletId: values.fromWallet,
        date: new Date().toISOString().split('T')[0],
        notes: `Transfer to ${toWallet.name}`,
        createdAt: new Date().toISOString(),
      };

      const incomeTx = {
        amount: amount,
        categoryId: 1,
        walletId: values.toWallet,
        date: new Date().toISOString().split('T')[0],
        notes: `Transfer from ${fromWallet.name}`,
        createdAt: new Date().toISOString(),
      };

      await db.transactions.add(expenseTx);
      await db.transactions.add(incomeTx);
      dispatch(addTransaction(expenseTx));
      dispatch(addTransaction(incomeTx));

      await db.wallets.update(values.fromWallet, { 
        balance: fromWallet.balance - amount 
      });
      await db.wallets.update(values.toWallet, { 
        balance: toWallet.balance + amount 
      });
      dispatch(updateWallet({ ...fromWallet, balance: fromWallet.balance - amount }));
      dispatch(updateWallet({ ...toWallet, balance: toWallet.balance + amount }));

      message.success(`Transferred Rp ${amount.toLocaleString('id-ID')} to ${toWallet.name}`);
      setIsModalOpen(false);
      form.resetFields();
    } catch {
      message.error('Transfer failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button 
        icon={<SwapOutlined />} 
        onClick={() => setIsModalOpen(true)}
        block
      >
        Transfer
      </Button>

      <Modal
        title="Transfer Between Wallets"
        open={isModalOpen}
        onCancel={() => {
          setIsModalOpen(false);
          form.resetFields();
        }}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleTransfer}
        >
          <Form.Item
            label="From Wallet"
            name="fromWallet"
            rules={[{ required: true, message: 'Please select source wallet' }]}
          >
            <Select placeholder="Select source wallet">
              {wallets.map(wallet => (
                <Option key={wallet.id} value={wallet.id}>
                  {wallet.name} (Rp {wallet.balance.toLocaleString('id-ID')})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="To Wallet"
            name="toWallet"
            rules={[{ required: true, message: 'Please select destination wallet' }]}
          >
            <Select placeholder="Select destination wallet">
              {wallets.map(wallet => (
                <Option key={wallet.id} value={wallet.id}>
                  {wallet.name} (Rp {wallet.balance.toLocaleString('id-ID')})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Amount"
            name="amount"
            rules={[
              { required: true, message: 'Please enter amount' },
              { type: 'number', min: 1, message: 'Amount must be at least 1' }
            ]}
          >
            <InputNumber 
              placeholder="0" 
              style={{ width: '100%' }} 
              prefix="Rp"
              formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              Transfer
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default WalletTransfer;
