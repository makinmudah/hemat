import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Form, Input, Button, Card, message, Modal } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { addWallet } from '@/store/slices/walletsSlice';
import { db } from '@/shared/services/db';

export function AddWallet() {
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const onFinish = async (values) => {
    const initialBalance = parseFloat(values.balance) || 0;
    const newWallet = {
      ...values,
      balance: initialBalance,
      initialBalance,
      createdAt: new Date().toISOString(),
    };

    const id = await db.wallets.add(newWallet);
    dispatch(addWallet({ ...newWallet, id }));
    
    message.success('Wallet added successfully');
    form.resetFields();
    setIsModalOpen(false);
  };

  return (
    <>
      <Button 
        type="primary" 
        icon={<PlusOutlined />} 
        onClick={() => setIsModalOpen(true)}
        style={{ marginBottom: 16 }}
      >
        Add Wallet
      </Button>

      <Modal
        title="Add Wallet"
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
          onFinish={onFinish}
        >
          <Form.Item
            label="Wallet Name"
            name="name"
            rules={[{ required: true, message: 'Please enter wallet name' }]}
          >
            <Input placeholder="e.g., Bank BCA, Cash, E-Wallet" />
          </Form.Item>

          <Form.Item
            label="Initial Balance"
            name="balance"
            rules={[{ required: true, message: 'Please enter initial balance' }]}
          >
            <Input type="number" placeholder="0" prefix="Rp" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Save Wallet
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default AddWallet;
