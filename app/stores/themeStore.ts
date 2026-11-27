import { create } from "zustand";

// The palette itself lives in each wedding's config (weddings/<slug>.ts → theme.colors, first = default).
// The store only remembers which color of that palette is active.
interface ThemeStore {
  colorIndex: number;
  nextColor: (paletteSize: number) => void;
  resetColor: () => void;
}

export const useThemeStore = create<ThemeStore>()((set) => ({
  colorIndex: 0,
  nextColor: (paletteSize) =>
    set((state) => ({ colorIndex: (state.colorIndex + 1) % Math.max(paletteSize, 1) })),
  resetColor: () => set({ colorIndex: 0 }),
}));
