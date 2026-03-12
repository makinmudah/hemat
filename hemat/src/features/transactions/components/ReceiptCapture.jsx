import { useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Card, Button, message, Modal, Typography, Alert } from 'antd';
import { CameraOutlined, LoadingOutlined } from '@ant-design/icons';
import { receiptApi } from '@/shared/services/receiptApi';

const { Text } = Typography;

export function ReceiptCapture({ onScanComplete }) {
  const geminiKeyConfigured = useSelector(state => state.profile.geminiKeyConfigured);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const processReceipt = async () => {
    if (!selectedFile) {
      message.error('Please select an image first');
      return;
    }

    setIsProcessing(true);

    try {
      const result = await receiptApi.scan(selectedFile);
      setScanResult(result);
      message.success('Receipt processed. Review and apply to form.');
    } catch (err) {
      message.error(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const applyToForm = () => {
    if (!scanResult) return;
    if (typeof onScanComplete === 'function') {
      onScanComplete(scanResult);
      message.info('Scanned data applied. Category is still required.');
    }
    handleClose();
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setImagePreview(null);
    setScanResult(null);
    setSelectedFile(null);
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
        {!scanResult ? (
          <>
            {!geminiKeyConfigured && (
              <Alert
                message="Using shared quota"
                description="Connect your Gemini API key in Profile → Integrations for unlimited scanning."
                type="info"
                showIcon
                style={{ marginBottom: 12 }}
              />
            )}
            <input
              type="file"
              accept="image/*"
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
          <>
            <Alert
              message="Receipt Processed"
              description="Review extracted data and apply it to Add Transaction."
              type="success"
              showIcon
              style={{ marginBottom: 16 }}
            />

            <Card size="small" style={{ marginBottom: 16 }}>
              <Text strong>Extracted Data:</Text>
              <div style={{ marginTop: 8 }}>
                <Text>Amount: </Text>
                <Text strong>
                  Rp {(scanResult?.extracted?.amount || 0).toLocaleString('id-ID')}
                </Text>
              </div>
              <div>
                <Text>Merchant: </Text>
                <Text strong>{scanResult?.extracted?.merchant || '-'}</Text>
              </div>
              <div>
                <Text>Date: </Text>
                <Text strong>{scanResult?.extracted?.date || '-'}</Text>
              </div>
              <div>
                <Text>Items: </Text>
                <Text strong>{scanResult?.extracted?.lineItems?.length || 0}</Text>
              </div>
            </Card>

            {(scanResult?.warnings || []).length > 0 && (
              <Alert
                type="warning"
                showIcon
                style={{ marginBottom: 12 }}
                message="Some fields need review"
                description={scanResult.warnings.join(' • ')}
              />
            )}

            <Button type="primary" block onClick={applyToForm}>
              Apply to Add Transaction
            </Button>

            <Button block style={{ marginTop: 8 }} onClick={() => setScanResult(null)}>
              Scan Another
            </Button>

            <Button block style={{ marginTop: 8 }} onClick={handleClose}>
              Cancel
            </Button>

          </>
        )}
      </Modal>
    </>
  );
}

export default ReceiptCapture;
