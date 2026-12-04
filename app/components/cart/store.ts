import { create } from "zustand";

type CartDrawerStore = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: (open?: boolean) => void;
};

/** Drawer-only UI state. Cart data and mutations live in Hydrogen's store. */
export const useCartStore = create<CartDrawerStore>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: (open) =>
    set((state) => ({ isOpen: open === undefined ? !state.isOpen : open })),
}));
