import { BookOpen, Croissant, Flower2, Gift, Pencil, Pill, ShoppingBasket, UtensilsCrossed } from "lucide-react";
import type { CategoryId } from "@/lib/types";

const icons = {
  food: UtensilsCrossed,
  books: BookOpen,
  gifts: Gift,
  stationery: Pencil,
  grocery: ShoppingBasket,
  pharmacy: Pill,
  flowers: Flower2,
  bakery: Croissant,
};

export function CategoryIcon({ id, size = 18 }: { id: CategoryId; size?: number }) {
  const Icon = icons[id];
  return <Icon size={size} strokeWidth={1.75} />;
}
