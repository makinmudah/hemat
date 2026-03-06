import { Button, theme as antdTheme } from 'antd';
import { GoogleOutlined } from '@ant-design/icons';

export default function Login() {
  const { token } = antdTheme.useToken();
  const googleUrl = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/google`;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: token.colorBgLayout,
        padding: 24,
      }}
    >
      <h1 style={{ fontSize: 48, fontWeight: 700, marginBottom: 8, color: token.colorText }}>
        hemat
      </h1>
      <p style={{ color: token.colorTextSecondary, marginBottom: 32, fontSize: 16 }}>
        Track spending, save more
      </p>
      <Button
        type="primary"
        size="large"
        icon={<GoogleOutlined />}
        href={googleUrl}
      >
        Sign in with Google
      </Button>
    </div>
  );
}
