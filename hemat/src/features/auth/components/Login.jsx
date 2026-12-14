import { Button, theme as antdTheme } from 'antd';
import { GoogleOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';

export default function Login() {
  const { token } = antdTheme.useToken();
  const googleUrl = `${import.meta.env.VITE_API_BASE_URL || ''}/auth/google`;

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
      {/* Client-side navigation back to landing — no full reload */}
      <Link
        to="/"
        style={{ color: token.colorTextSecondary, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
      >
        <ArrowLeftOutlined /> Kembali ke beranda
      </Link>
      <h1 style={{ fontSize: 48, fontWeight: 700, marginBottom: 8, color: token.colorText }}>
        hemat
      </h1>
      <p style={{ color: token.colorTextSecondary, marginBottom: 32, fontSize: 16 }}>
        Kelola keuanganmu dengan mudah
      </p>
      <Button
        type="primary"
        size="large"
        icon={<GoogleOutlined />}
        href={googleUrl}
        data-track="login_clicked"
        data-track-cta="login-google"
      >
        Masuk dengan Google
      </Button>
    </div>
  );
}
