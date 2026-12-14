import { Button, Card, Col, Row, Typography, theme as antdTheme } from 'antd';
import {
  BellOutlined,
  CloudSyncOutlined,
  GoogleOutlined,
  WalletOutlined,
  EditOutlined,
  BarChartOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { Link } from 'react-router-dom';
import ThemeToggle from '@/shared/components/ThemeToggle';
import { ChangeChoice } from '@/shared/analytics/ConsentBanner';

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

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: <GoogleOutlined />,
    title: 'Masuk dengan Google',
    description: 'Tidak perlu daftar. Cukup satu klik dengan akun Google yang sudah kamu punya.',
  },
  {
    step: '02',
    icon: <EditOutlined />,
    title: 'Catat pengeluaranmu',
    description: 'Tambah transaksi dalam hitungan detik — pilih kategori, dompet, dan jumlah. Semudah itu.',
  },
  {
    step: '03',
    icon: <BarChartOutlined />,
    title: 'Pantau dan hemat',
    description: 'Lihat ringkasan bulanan, cek mana kategori yang paling boros, dan mulai hemat lebih cerdas.',
  },
];

const HIGHLIGHTS = [
  { icon: <TrophyOutlined />, label: 'Gratis selamanya' },
  { icon: <CloudSyncOutlined />, label: 'Bisa offline' },
  { icon: <WalletOutlined />, label: 'Multi dompet' },
  { icon: <BellOutlined />, label: 'Notifikasi budget' },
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
            <Link to="/login" data-track="login_clicked" data-track-cta="landing">
              <Button type="primary" size="large" icon={<GoogleOutlined />}>
                Masuk dengan Google
              </Button>
            </Link>
            {/* Hash anchor — intentionally plain href, not a route */}
            <Button size="large" href="#cara-pakai">
              Lihat cara kerjanya
            </Button>
          </div>

          {/* Quick highlights row */}
          <div style={{ display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap', marginTop: 48 }}>
            {HIGHLIGHTS.map(({ icon, label }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, color: token.colorTextSecondary, fontSize: 14 }}>
                <span style={{ color: token.colorPrimary }}>{icon}</span>
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────────── */}
      <section id="cara-pakai" style={{ padding: '64px 24px', background: token.colorBgContainer }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Title level={3} style={{ textAlign: 'center', marginBottom: 8, color: token.colorText }}>
            Mudah banget, kok
          </Title>
          <Paragraph style={{ textAlign: 'center', color: token.colorTextSecondary, marginBottom: 48 }}>
            Mulai pakai hemat dalam tiga langkah. Tidak perlu tutorial panjang.
          </Paragraph>
          <Row gutter={[32, 32]}>
            {HOW_IT_WORKS.map((item) => (
              <Col xs={24} sm={8} key={item.step}>
                <div style={{ textAlign: 'center', padding: '0 16px' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    background: token.colorPrimaryBg,
                    color: token.colorPrimary,
                    fontSize: 24,
                    marginBottom: 16,
                  }}>
                    {item.icon}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: token.colorTextSecondary, marginBottom: 8, textTransform: 'uppercase' }}>
                    Langkah {item.step}
                  </div>
                  <Title level={5} style={{ marginTop: 0, marginBottom: 8, color: token.colorText }}>
                    {item.title}
                  </Title>
                  <Text style={{ color: token.colorTextSecondary }}>
                    {item.description}
                  </Text>
                </div>
              </Col>
            ))}
          </Row>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section id="fitur" style={{ padding: '64px 24px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <Title level={3} style={{ textAlign: 'center', marginBottom: 8, color: token.colorText }}>
            Semua yang kamu butuhkan
          </Title>
          <Paragraph style={{ textAlign: 'center', color: token.colorTextSecondary, marginBottom: 48 }}>
            Fitur yang tepat sasaran — tidak lebih, tidak kurang.
          </Paragraph>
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
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────────────── */}
      <section style={{
        padding: '80px 24px',
        textAlign: 'center',
        background: token.colorPrimaryBg,
        borderTop: `1px solid ${token.colorBorderSecondary}`,
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto' }}>
          <Title level={2} style={{ marginBottom: 16, color: token.colorText }}>
            Siap mulai hemat?
          </Title>
          <Paragraph style={{ fontSize: 16, color: token.colorTextSecondary, marginBottom: 32 }}>
            Gratis selamanya. Tidak perlu kartu kredit. Langsung pakai.
          </Paragraph>
          <Link to="/login" data-track="login_clicked" data-track-cta="landing-bottom">
            <Button type="primary" size="large" icon={<GoogleOutlined />}>
              Masuk dengan Google
            </Button>
          </Link>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer style={{
        padding: '24px',
        textAlign: 'center',
        borderTop: `1px solid ${token.colorBorderSecondary}`,
      }}>
        <Text style={{ color: token.colorTextSecondary, fontSize: 13 }}>
          © 2026 hemat · Dibuat dengan semangat di Indonesia
        </Text>
        <ChangeChoice />
      </footer>

    </div>
  );
}
