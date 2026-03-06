import { Button, Card, Col, Row, Typography, theme as antdTheme } from 'antd';
import { BellOutlined, CloudSyncOutlined, GoogleOutlined, WalletOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import ThemeToggle from '@/shared/components/ThemeToggle';

const { Title, Text, Paragraph } = Typography;

const FEATURES = [
  {
    icon: <WalletOutlined />,
    title: 'Tahu ke mana uangmu pergi',
    description: 'Catat setiap pengeluaran dan pemasukan di berbagai dompet — tunai, bank, atau e-wallet.',
  },
  {
    icon: <BellOutlined />,
    title: 'Jangan sampai over budget',
    description: 'Atur batas kategori dan terima notifikasi sebelum anggaran habis.',
  },
  {
    icon: <CloudSyncOutlined />,
    title: 'Kerja tanpa internet',
    description: 'Semua fitur tetap bisa dipakai saat offline — data otomatis tersinkron saat kembali online.',
  },
];

export default function LandingPage() {
  const { token } = antdTheme.useToken();

  return (
    <div style={{ minHeight: '100vh', background: token.colorBgLayout }}>

      {/* ── Theme toggle top-right ────────────────────────────────────────────── */}
      <div style={{ position: 'absolute', top: 12, right: 16 }}>
        <ThemeToggle />
      </div>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px 64px', textAlign: 'center' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Title style={{ fontSize: 52, fontWeight: 800, marginBottom: 8, color: token.colorText, letterSpacing: '-1px' }}>
            hemat
          </Title>
          <Title level={2} style={{ fontWeight: 600, marginTop: 0, marginBottom: 16, color: token.colorText }}>
            Kendalikan keuanganmu
          </Title>
          <Paragraph style={{ fontSize: 18, color: token.colorTextSecondary, maxWidth: 520, margin: '0 auto 40px' }}>
            Catat pengeluaran, pantau budget, dan hemat lebih banyak — langsung dari genggamanmu.
          </Paragraph>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            {/* Client-side navigation — no full reload */}
            <Link to="/login">
              <Button type="primary" size="large" icon={<GoogleOutlined />}>
                Masuk dengan Google
              </Button>
            </Link>
            {/* Hash anchor — intentionally plain href, not a route */}
            <Button size="large" href="#fitur">
              Pelajari fitur
            </Button>
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section id="fitur" style={{ padding: '64px 24px 80px', background: token.colorBgContainer }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Title level={3} style={{ textAlign: 'center', marginBottom: 40, color: token.colorText }}>
            Kenapa hemat?
          </Title>
          <Row gutter={[24, 24]}>
            {FEATURES.map((feature) => (
              <Col xs={24} sm={8} key={feature.title}>
                <Card styles={{ body: { padding: 24 } }} style={{ height: '100%' }}>
                  <div style={{ fontSize: 32, color: token.colorPrimary, marginBottom: 16 }}>
                    {feature.icon}
                  </div>
                  <Title level={5} style={{ marginTop: 0, marginBottom: 8, color: token.colorText }}>
                    {feature.title}
                  </Title>
                  <Text style={{ color: token.colorTextSecondary }}>
                    {feature.description}
                  </Text>
                </Card>
              </Col>
            ))}
          </Row>
        </div>

        {/* Secondary CTA repeated at bottom of features for users who scroll down */}
        <div style={{ textAlign: 'center', marginTop: 48 }}>
          <Link to="/login">
            <Button type="primary" size="large" icon={<GoogleOutlined />}>
              Masuk dengan Google
            </Button>
          </Link>
        </div>
      </section>

    </div>
  );
}
