import { useState, useEffect } from 'react';

interface Props { text: string; }

export function SpeechBubble({ text }: Props) {
  const [visible, setVisible] = useState(true);

  // Reset visibility whenever the text prop changes
  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timer);
  }, [text]);

  if (!text || !visible) return null;

  return (
    <div style={{
      position: 'absolute',
      bottom: 58,
      left: '50%',
      transform: 'translateX(-50%)',
      background: '#1a1625',
      border: '1px solid #2d2640',
      borderRadius: 6,
      padding: '3px 6px',
      fontSize: 9,
      color: '#d1d5db',
      whiteSpace: 'nowrap',
      maxWidth: 140,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      zIndex: 20,
      animation: 'fadeOut 0.4s ease 4.6s forwards',
    }}>
      {text}
      {/* Triangle pointer pointing downward to the sprite */}
      <div style={{
        position: 'absolute',
        bottom: -6,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 0,
        height: 0,
        borderLeft: '5px solid transparent',
        borderRight: '5px solid transparent',
        borderTop: '6px solid #2d2640',
      }} />
      {/* Inner triangle for fill colour */}
      <div style={{
        position: 'absolute',
        bottom: -4,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 0,
        height: 0,
        borderLeft: '4px solid transparent',
        borderRight: '4px solid transparent',
        borderTop: '5px solid #1a1625',
      }} />
    </div>
  );
}
