import { useState, useEffect } from 'react';

export interface ToastData {
  id: string;
  icon: string;
  name: string;
  desc: string;
}

interface Props { toast: ToastData | null; }

export function AchievementToast({ toast }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!visible || !toast) return null;

  return (
    <div style={{
      position: 'fixed', top: 48, right: 16,
      background: '#1a1625', border: '1px solid #c084fc',
      borderRadius: 8, padding: '8px 12px',
      display: 'flex', gap: 8, alignItems: 'center',
      boxShadow: '0 0 16px #c084fc44',
      animation: 'slideDown 0.3s ease',
      zIndex: 1000,
    }}>
      <span style={{ fontSize: 20 }}>{toast.icon}</span>
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#c084fc' }}>{toast.name}</div>
        <div style={{ fontSize: 10, color: '#9ca3af' }}>{toast.desc}</div>
      </div>
    </div>
  );
}
