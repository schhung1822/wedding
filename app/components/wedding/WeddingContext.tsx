'use client';

import { createContext, useContext } from 'react';
import { useThemeStore } from '@stores';
import type { WeddingConfig } from '@/weddings/types';

interface WeddingContextValue {
  wedding: WeddingConfig;
  /** '' for the default wedding (served at /), '/<slug>' for the others. */
  basePath: string;
}

const WeddingContext = createContext<WeddingContextValue | null>(null);

export function WeddingProvider({
  wedding,
  basePath,
  children,
}: WeddingContextValue & { children: React.ReactNode }) {
  return <WeddingContext.Provider value={{ wedding, basePath }}>{children}</WeddingContext.Provider>;
}

export function useWedding(): WeddingContextValue {
  const value = useContext(WeddingContext);
  if (!value) throw new Error('useWedding must be used inside <WeddingProvider>');
  return value;
}

/** Current home background color: the theme store holds the index, the wedding config holds the palette. */
export function useThemeColor(): string {
  const { wedding } = useWedding();
  const colorIndex = useThemeStore((state) => state.colorIndex);
  const colors = wedding.theme.colors;
  return colors[colorIndex % colors.length];
}

export const homePath = (basePath: string) => basePath || '/';
