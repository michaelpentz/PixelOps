import { useState, useEffect } from 'react';

const STORAGE_KEY = 'split-position';
const DEFAULT_SPLIT = 55; // percent

export function useLayout() {
  const [splitPercent, setSplitPercent] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Number(saved) : DEFAULT_SPLIT;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(splitPercent));
  }, [splitPercent]);

  const isMobile = window.innerWidth < 768;

  return { splitPercent, setSplitPercent, isMobile };
}
