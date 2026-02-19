import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Form, Input, Select, Button, Card, Radio, message, Divider } from 'antd';
import { useHistory } from 'react-router-dom';
import { addTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';
import ReceiptCapture from './ReceiptCapture';

const { Option } = Select;

export function AddTransaction() {
  const dispatch = useDispatch();
  const history = useHistory();
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);
  const [form] = Form.useForm();

  const [transactionType, setTransactionType] = useState('expense');

  const onFinish = async (values) => {
    const amount = transactionType === 'expense' 
      ? -Math.abs(values.amount) 
      : Math.abs(values.amount);

    const newTransaction = {
      ...values,
      amount,
      date: values.date || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };

    const id = await db.transactions.add(newTransaction);
    dispatch(addTransaction({ ...newTransaction, id }));

    // Update wallet balance
    const wallet = allWallets.find(w => w.id === values.walletId);
    if (wallet) {
      const newBalance = wallet.balance + amount;
      await db.wallets.update(values.walletId, { balance: newBalance });
      dispatch(updateWallet({ ...wallet, balance: newBalance }));
    }
    
    message.success('Transaction added successfully');
    history.push('/transactions');
  };

  return (
    <div style={{ padding: '0 16px' }}>
      <Card title="Add Transaction" style={{ marginBottom: 16 }}>
        <ReceiptCapture />
      </Card>

      <Card title="Manual Entry">
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
        >
          <Form.Item label="Type" name="type">
            <Radio.Group 
              value={transactionType} 
              onChange={(e) => setTransactionType(e.target.value)}
              buttonStyle="solid"
            >
              <Radio.Button value="expense">Expense</Radio.Button>
              <Radio.Button value="income">Income</Radio.Button>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            label="Amount"
            name="amount"
            rules={[{ required: true, message: 'Please enter amount' }]}
          >
            <Input type="number" placeholder="0" prefix="Rp" />
          </Form.Item>

          <Form.Item
            label="Category"
            name="categoryId"
            rules={[{ required: true, message: 'Please select category' }]}
          >
            <Select placeholder="Select category">
              {categories
                .filter(cat => 
                  transactionType === 'expense' 
                    ? cat.type === 'expense' 
                    : cat.type === 'income'
                )
                .map(cat => (
                  <Option key={cat.id} value={cat.id}>{cat.name}</Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="Wallet"
            name="walletId"
            rules={[{ required: true, message: 'Please select wallet' }]}
          >
            <Select placeholder="Select wallet">
              {wallets.map(wallet => (
                <Option key={wallet.id} value={wallet.id}>{wallet.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Date" name="date">
            <Input type="date" />
          </Form.Item>

          <Form.Item label="Notes" name="notes">
            <Input.TextArea rows={3} placeholder="Optional notes" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Save Transaction
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default AddTransaction;
