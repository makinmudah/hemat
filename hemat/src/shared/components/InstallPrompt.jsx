import { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Typography, Flex, theme } from 'antd';
import { DownloadOutlined, ShareAltOutlined, PlusOutlined } from '@ant-design/icons';

const { Text, Title } = Typography;

// Check if running as standalone PWA (computed once at module level)
function checkStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true;
}

// Check if iOS (computed once at module level)
function checkIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

export function InstallPrompt() {
  const { token } = theme.useToken();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);

  // Memoize platform detection to avoid recomputation
  const isStandalone = useMemo(() => checkStandalone(), []);
  const isIOS = useMemo(() => checkIOS(), []);

  useEffect(() => {
    // Listen for beforeinstallprompt event (Chrome, Edge, etc.)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // Show prompt after a delay (don't show immediately)
      setTimeout(() => {
        // Check if user hasn't dismissed before
        const dismissed = localStorage.getItem('pwa-install-dismissed');
        if (!dismissed) {
          setShowPrompt(true);
        }
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if app was installed
    window.addEventListener('appinstalled', () => {
      setDeferredPrompt(null);
      setShowPrompt(false);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();

    // Wait for user response
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      setShowPrompt(false);
    }

    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-install-dismissed', 'true');
  };

  // Don't show if already installed
  if (isStandalone) return null;

  // iOS instructions modal
  if (isIOS && showPrompt) {
    return (
      <Modal
        open={showPrompt}
        onCancel={handleDismiss}
        footer={null}
        width={320}
        centered
      >
        <Flex vertical align="center" gap={16} style={{ padding: '16px 0' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: `linear-gradient(135deg, ${token.colorPrimary} 0%, ${token.colorPrimaryActive} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              color: '#fff',
              fontWeight: 700,
            }}
          >
            H
          </div>
          <Title level={4} style={{ margin: 0 }}>Install hemat</Title>
          <Text type="secondary" style={{ textAlign: 'center' }}>
            Add to your home screen for quick access
          </Text>
          
          <Flex vertical gap={12} style={{ width: '100%', padding: '8px 0' }}>
            <Flex align="center" gap={12}>
              <ShareAltOutlined style={{ fontSize: 24, color: token.colorPrimary }} />
              <Text>Tap the Share button below</Text>
            </Flex>
            <Flex align="center" gap={12}>
              <PlusOutlined style={{ fontSize: 24, color: token.colorPrimary }} />
              <Text>Tap &quot;Add to Home Screen&quot;</Text>
            </Flex>
          </Flex>

          <Button block onClick={handleDismiss}>
            Got it
          </Button>
        </Flex>
      </Modal>
    );
  }

  // Android/Chrome install prompt
  if (showPrompt && deferredPrompt) {
    return (
      <Modal
        open={showPrompt}
        onCancel={handleDismiss}
        footer={null}
        width={320}
        centered
      >
        <Flex vertical align="center" gap={16} style={{ padding: '16px 0' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: `linear-gradient(135deg, ${token.colorPrimary} 0%, ${token.colorPrimaryActive} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 32,
              color: '#fff',
              fontWeight: 700,
            }}
          >
            H
          </div>
          <Title level={4} style={{ margin: 0 }}>Install hemat</Title>
          <Text type="secondary" style={{ textAlign: 'center' }}>
            Install this app on your device for a better experience
          </Text>

          <Flex gap={8} style={{ width: '100%' }}>
            <Button block onClick={handleDismiss}>
              Not now
            </Button>
            <Button type="primary" block icon={<DownloadOutlined />} onClick={handleInstall}>
              Install
            </Button>
          </Flex>
        </Flex>
      </Modal>
    );
  }

  return null;
}

export default InstallPrompt;
