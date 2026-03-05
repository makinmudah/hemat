import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Form, Input, Select, Button, Card, Radio, message, InputNumber, Space } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import { addTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';
import ReceiptCapture from './ReceiptCapture';

export function AddTransaction() {
  const dispatch = useDispatch();
  const history = useHistory();
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);
  const [form] = Form.useForm();

  const [transactionType, setTransactionType] = useState('expense');
  const [itemsTotal, setItemsTotal] = useState(null);

  const handleItemsChange = (_, allItems) => {
    const total = (allItems || []).reduce((sum, item) => {
      const qty = parseFloat(item?.qty) || 0;
      const unitPrice = parseFloat(item?.unitPrice) || 0;
      return sum + qty * unitPrice;
    }, 0);
    setItemsTotal(total > 0 ? total : null);
    if (total > 0) {
      form.setFieldsValue({ amount: total });
    }
  };

  const onFinish = async (values) => {
    const rawAmount = itemsTotal != null ? itemsTotal : parseFloat(values.amount);
    const amount = transactionType === 'expense'
      ? -Math.abs(rawAmount)
      : Math.abs(rawAmount);

    const newTransaction = {
      categoryId: values.categoryId,
      walletId: values.walletId,
      date: values.date || new Date().toISOString().split('T')[0],
      notes: values.notes,
      amount,
      createdAt: new Date().toISOString(),
    };

    const id = await db.transactions.add(newTransaction);

    let savedItems = [];
    if (values.items && values.items.length > 0) {
      const itemsToAdd = values.items.map(item => ({
        transactionId: id,
        name: item.name,
        qty: parseFloat(item.qty) || 1,
        unitPrice: parseFloat(item.unitPrice) || 0,
      }));
      const ids = await db.receiptItems.bulkAdd(itemsToAdd, { allKeys: true });
      savedItems = itemsToAdd.map((item, i) => ({ ...item, id: ids[i] }));
    }

    dispatch(addTransaction({ ...newTransaction, id, items: savedItems }));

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
          onValuesChange={(_, all) => handleItemsChange(null, all.items)}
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

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 4 }} align="baseline">
                    <Form.Item
                      {...restField}
                      name={[name, 'name']}
                      rules={[{ required: true, message: 'Item name required' }]}
                    >
                      <Input placeholder="Item name" style={{ width: 160 }} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'qty']}
                      rules={[{ required: true, message: 'Qty' }]}
                    >
                      <InputNumber placeholder="Qty" min={1} style={{ width: 70 }} />
                    </Form.Item>
                    <Form.Item
                      {...restField}
                      name={[name, 'unitPrice']}
                      rules={[{ required: true, message: 'Price' }]}
                    >
                      <InputNumber placeholder="Unit price" min={0} style={{ width: 120 }} />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} />
                  </Space>
                ))}
                <Form.Item>
                  <Button
                    type="dashed"
                    onClick={() => add()}
                    block
                    icon={<PlusOutlined />}
                  >
                    Add Item
                  </Button>
                </Form.Item>
                {itemsTotal != null && (
                  <Form.Item>
                    <strong>Items Total: Rp {itemsTotal.toLocaleString('id-ID')}</strong>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>

          <Form.Item
            label="Amount"
            name="amount"
            rules={itemsTotal == null ? [{ required: true, message: 'Please enter amount' }] : []}
          >
            <Input
              type="number"
              placeholder="0"
              prefix="Rp"
              disabled={itemsTotal != null}
            />
          </Form.Item>

          <Form.Item
            label="Category"
            name="categoryId"
            rules={[{ required: true, message: 'Please select category' }]}
          >
            <Select
              placeholder="Select category"
              options={categories
                .filter(cat =>
                  transactionType === 'expense'
                    ? cat.type === 'expense'
                    : cat.type === 'income'
                )
                .map(cat => ({ value: cat.id, label: cat.name }))}
            />
          </Form.Item>

          <Form.Item
            label="Wallet"
            name="walletId"
            rules={[{ required: true, message: 'Please select wallet' }]}
          >
            <Select
              placeholder="Select wallet"
              options={wallets.map(w => ({ value: w.id, label: w.name }))}
            />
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
