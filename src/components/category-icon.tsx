"use client";

import {
  Armchair, Bike, Cpu, Droplets, HardHat, Hammer, House, Laptop, PaintRoller,
  Package, PawPrint, Send, ShoppingBag, ShoppingCart, Smartphone, Sparkles,
  Truck, WashingMachine, Wrench, Zap, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  house: House,
  sparkles: Sparkles,
  armchair: Armchair,
  hammer: Hammer,
  truck: Truck,
  package: Package,
  bike: Bike,
  cpu: Cpu,
  laptop: Laptop,
  smartphone: Smartphone,
  "washing-machine": WashingMachine,
  "hard-hat": HardHat,
  zap: Zap,
  droplets: Droplets,
  "paint-roller": PaintRoller,
  "shopping-bag": ShoppingBag,
  "shopping-cart": ShoppingCart,
  send: Send,
  "paw-print": PawPrint,
  wrench: Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Wrench;
  return <Icon className={className} aria-hidden />;
}
