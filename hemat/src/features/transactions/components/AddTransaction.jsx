import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Form, Input, Select, Button, Card, Radio, message, InputNumber, Space, Collapse, theme } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import { addTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';
import ReceiptCapture from './ReceiptCapture';
import { useResponsive } from '@/shared/hooks/useResponsive';

export function AddTransaction() {
  const dispatch = useDispatch();
  const history = useHistory();
  const { token } = theme.useToken();
  const { isMobile } = useResponsive();
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);
  const [form] = Form.useForm();

  const [transactionType, setTransactionType] = useState('expense');
  const [itemsTotal, setItemsTotal] = useState(null);

  // Use local date (not UTC) to avoid midnight-7AM off-by-one for WIB (UTC+7) users
  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, '0')}-${String(_d.getDate()).padStart(2, '0')}`;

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
      date: values.date,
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
    <div style={{
      backgroundColor: transactionType === 'expense' ? token.colorErrorBg : token.colorSuccessBg,
      transition: 'background-color 0.2s',
      padding: '16px 16px 0',
    }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <Card
          title="Add Transaction"
          styles={{ body: { padding: '16px' } }}
          style={{ marginBottom: isMobile ? 80 : 16 }}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            validateTrigger="onBlur"
            onValuesChange={(_, all) => handleItemsChange(null, all.items)}
          >

            {/* 1. Wallet — FIRST FIELD */}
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

            {/* 2. Scan Receipt — right after wallet so scanned data populates the form */}
            <Collapse
              ghost
              defaultActiveKey={[]}
              items={[{
                key: 'receipt',
                label: 'Scan Receipt (optional)',
                children: <ReceiptCapture />,
              }]}
              style={{ marginBottom: 8 }}
            />

            {/* 3. Type toggle — clears category on type change to avoid stale categoryId */}
            <Form.Item label="Type">
              <Radio.Group
                value={transactionType}
                onChange={(e) => {
                  setTransactionType(e.target.value);
                  form.setFieldValue('categoryId', undefined);
                }}
                buttonStyle="solid"
                style={{ width: '100%' }}
              >
                <Radio.Button value="expense" style={{ width: '50%', textAlign: 'center' }}>
                  Expense
                </Radio.Button>
                <Radio.Button value="income" style={{ width: '50%', textAlign: 'center' }}>
                  Income
                </Radio.Button>
              </Radio.Group>
            </Form.Item>

            {/* 3. Line Items (Form.List) — below type for seamless item-entry flow */}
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
                        <Input placeholder="Item name" style={{ width: 140 }} />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'qty']}
                        rules={[{ required: true, message: 'Qty' }]}
                      >
                        <InputNumber placeholder="Qty" min={1} style={{ width: 60 }} />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'unitPrice']}
                        rules={[{ required: true, message: 'Price' }]}
                      >
                        <InputNumber placeholder="Unit price" min={0} style={{ width: 100 }} />
                      </Form.Item>
                      <MinusCircleOutlined onClick={() => remove(name)} />
                    </Space>
                  ))}
                  <Form.Item>
                    <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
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

            {/* 4. Amount — auto-filled when items are present */}
            <Form.Item
              label="Amount"
              name="amount"
              rules={itemsTotal == null ? [{ required: true, message: 'Please enter amount' }] : []}
            >
              <Input
                type="number"
                inputMode="decimal"
                placeholder="0"
                prefix="Rp"
                disabled={itemsTotal != null}
                style={{ fontSize: 28, fontWeight: 600 }}
              />
            </Form.Item>

            {/* 5. Category — filtered by transactionType */}
            <Form.Item
              label="Category"
              name="categoryId"
              rules={[{ required: true, message: 'Please select category' }]}
            >
              <Select
                placeholder="Select category"
                options={categories
                  .filter(cat => cat.type === transactionType)
                  .map(cat => ({ value: cat.id, label: cat.name }))}
              />
            </Form.Item>

            {/* 6. Date — defaults to today; required to prevent empty date in DB */}
            <Form.Item
              label="Date"
              name="date"
              initialValue={today}
              rules={[{ required: true, message: 'Please enter date' }]}
            >
              <Input type="date" />
            </Form.Item>

            {/* 7. Notes */}
            <Form.Item label="Notes" name="notes">
              <Input.TextArea rows={3} placeholder="Optional notes" />
            </Form.Item>

            {/* 8. Submit — normal flow on desktop only */}
            {!isMobile && (
              <Form.Item style={{ marginBottom: 0 }}>
                <Button type="primary" htmlType="submit" block size="large">
                  Save Transaction
                </Button>
              </Form.Item>
            )}

          </Form>
        </Card>
      </div>

      {/* Fixed submit bar — mobile only, positioned above the bottom nav (zIndex 1000) */}
      {isMobile && (
        <div style={{
          position: 'fixed',
          bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))',
          left: 0,
          right: 0,
          padding: '12px 16px',
          background: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          zIndex: 1001,
        }}>
          <Button type="primary" block size="large" onClick={() => form.submit()}>
            Save Transaction
          </Button>
        </div>
      )}
    </div>
  );
}

export default AddTransaction;
