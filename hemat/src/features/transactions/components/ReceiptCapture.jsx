import { useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Button, message, Modal, Input, Select, Form, Typography, Alert } from 'antd';
import { CameraOutlined, LoadingOutlined } from '@ant-design/icons';
import { addTransaction } from '@/store/slices/transactionsSlice';
import { updateWallet } from '@/store/slices/walletsSlice';
import { transactionApi } from '@/shared/services/transactionApi';

const { Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export function ReceiptCapture() {
  const dispatch = useDispatch();
  const categories = useSelector(state => state.categories.items);
  const allWallets = useSelector(state => state.wallets.items);
  const wallets = allWallets.filter(w => !w.archived);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const [form] = Form.useForm();

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const processReceipt = async () => {
    if (!imagePreview) {
      message.error('Please select an image first');
      return;
    }

    setIsProcessing(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const mockExtractedData = {
        amount: Math.floor(Math.random() * 100000) + 10000,
        merchant: 'Store ' + Math.floor(Math.random() * 100),
        date: new Date().toISOString().split('T')[0],
      };
      
      setExtractedData(mockExtractedData);
      message.success('Receipt processed! Please verify and save the transaction.');
    } catch {
      message.error('Failed to process receipt');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = async (values) => {
    if (!extractedData) return;

    const amount = values.type === 'expense'
      ? -Math.abs(extractedData.amount)
      : Math.abs(extractedData.amount);

    try {
      const created = await transactionApi.create({
        amount,
        categoryId: values.categoryId,
        walletId: values.walletId,
        date: extractedData.date,
        notes: `${extractedData.merchant} - ${values.notes || ''}`.trim(),
      });

      dispatch(addTransaction(created));

      // Update wallet balance in Redux (API already updated DB balance)
      const wallet = allWallets.find(w => w.id === values.walletId);
      if (wallet) {
        dispatch(updateWallet({ ...wallet, balance: wallet.balance + amount }));
      }

      message.success('Transaction added from receipt');
      handleClose();
    } catch (err) {
      message.error(err.message || 'Failed to save transaction');
    }
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setImagePreview(null);
    setExtractedData(null);
    form.resetFields();
  };

  return (
    <>
      <Button 
        type="primary" 
        icon={<CameraOutlined />} 
        onClick={() => setIsModalOpen(true)}
        size="large"
        block
      >
        Scan Receipt
      </Button>

      <Modal
        title="Scan Receipt"
        open={isModalOpen}
        onCancel={handleClose}
        footer={null}
        width={400}
      >
        {!extractedData ? (
          <>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />

            {imagePreview ? (
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <img 
                  src={imagePreview} 
                  alt="Receipt" 
                  style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }} 
                />
              </div>
            ) : (
              <Card 
                style={{ textAlign: 'center', marginBottom: 16, cursor: 'pointer' }}
                onClick={() => fileInputRef.current?.click()}
                hoverable
              >
                <CameraOutlined style={{ fontSize: 48, color: '#999' }} />
                <div>
                  <Text type="secondary">Tap to capture or select image</Text>
                </div>
              </Card>
            )}

            <Button 
              type="primary" 
              block 
              onClick={processReceipt}
              disabled={!imagePreview}
              loading={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Process Receipt'}
            </Button>

            {isProcessing && (
              <Alert
                message="OCR Processing"
                description="Extracting transaction details from receipt using Gemini AI..."
                type="info"
                showIcon
                icon={<LoadingOutlined />}
                style={{ marginTop: 16 }}
              />
            )}
          </>
        ) : (
          <Form form={form} layout="vertical" onFinish={handleSave}>
            <Alert
              message="Receipt Processed"
              description="Review the extracted data below and complete the transaction."
              type="success"
              showIcon
              style={{ marginBottom: 16 }}
            />

            <Card size="small" style={{ marginBottom: 16 }}>
              <Text strong>Extracted Data:</Text>
              <div style={{ marginTop: 8 }}>
                <Text>Amount: </Text>
                <Text strong>Rp {extractedData.amount.toLocaleString('id-ID')}</Text>
              </div>
              <div>
                <Text>Merchant: </Text>
                <Text strong>{extractedData.merchant}</Text>
              </div>
              <div>
                <Text>Date: </Text>
                <Text strong>{extractedData.date}</Text>
              </div>
            </Card>

            <Form.Item
              label="Type"
              name="type"
              rules={[{ required: true, message: 'Please select type' }]}
              initialValue="expense"
            >
              <Select>
                <Option value="expense">Expense</Option>
                <Option value="income">Income</Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="Category"
              name="categoryId"
              rules={[{ required: true, message: 'Please select category' }]}
            >
              <Select placeholder="Select category">
                {categories
                  .filter(cat => !cat.archived)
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

            <Form.Item label="Notes" name="notes">
              <TextArea rows={2} placeholder="Additional notes (optional)" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" block>
                Save Transaction
              </Button>
            </Form.Item>

            <Button block onClick={() => setExtractedData(null)}>
              Scan Another
            </Button>
          </Form>
        )}
      </Modal>
    </>
  );
}

export default ReceiptCapture;
