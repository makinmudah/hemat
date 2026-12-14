import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from 'antd';
import { applyPage, choose, reopenConsent, useAnalytics, wireClicks } from './analytics.js';

// Rendered inside the signed-out router only (src/App.jsx): it tells the analytics module which page the visitor is on, and shows the consent banner where counting is
// allowed and the visitor has not chosen. The signed-in app never renders it.
export default function Analytics() {
  const location = useLocation();
  const a = useAnalytics();

  useEffect(() => {
    wireClicks();
    applyPage(location.pathname, location.search, false);
  }, [location.pathname, location.search]);

  if (!(a.on && (a.consent === null || a.ask))) return null;
  return (
    <div
      role="dialog"
      aria-labelledby="consent-title"
      data-testid="consent-banner"
      style={{
        position: 'fixed',
        left: 12,
        right: 12,
        bottom: 12,
        maxWidth: 560,
        margin: '0 auto',
        zIndex: 2000,
        padding: 16,
        borderRadius: 12,
        background: '#fff',
        color: '#1f2937',
        border: '1px solid #d1d5db',
        boxShadow: '0 8px 24px rgba(0,0,0,.18)',
      }}
    >
      <p id="consent-title" style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>
        Hitung kunjungan untuk membantu kami berbenah?
      </p>
      <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4b5563' }}>
        Dengan izin Anda, kami memakai Google Analytics untuk menghitung berapa orang mengunjungi halaman publik ini dan tombol mana yang ditekan. Kami tidak pernah mengirim
        nama, email, data keuangan, atau apa pun yang Anda ketik. Anda dapat mengubahnya kapan saja.{' '}
        <a href="https://makinmudah.com/privacy" target="_blank" rel="noopener" style={{ textDecoration: 'underline' }}>
          Kebijakan privasi
        </a>
      </p>
      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Button size="large" data-testid="consent-decline" onClick={() => choose(false)}>
          Tolak
        </Button>
        <Button size="large" data-testid="consent-accept" onClick={() => choose(true)}>
          Terima
        </Button>
      </div>
    </div>
  );
}

/** A small link for the landing page's footer: change the choice later. Not shown where counting is off, or where the browser has already said no. */
export function ChangeChoice() {
  const a = useAnalytics();
  if (!a.on || a.gpc) return null;
  return (
    <button
      type="button"
      data-testid="consent-change"
      onClick={reopenConsent}
      style={{ background: 'none', border: 0, padding: 0, marginLeft: 12, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}
    >
      Ubah pilihan statistik
    </button>
  );
}
