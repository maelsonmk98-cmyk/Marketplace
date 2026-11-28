import {
  Smartphone,
  Shirt,
  Laptop,
  Sofa,
  Heart,
  Dumbbell,
  PawPrint,
  Hammer,
  BookOpen,
  Refrigerator,
  ShoppingBasket,
  Grid,
  Car,
  Bike,
  Truck,
  Wrench,
  Settings,
  Watch,
  Glasses,
  Headphones,
  Camera,
  Monitor,
  Tv,
  Gamepad2,
  Gift,
  Flower2,
  Baby,
  ShoppingBag,
  Footprints,
  Briefcase,
  Utensils,
  Coffee,
  Pizza,
  Apple,
  Cake,
  Milk,
  Pill,
  Stethoscope,
  Scissors,
  Paintbrush,
  Lightbulb,
  Armchair,
  BedDouble,
  House,
  Music,
  Package,
  Store,
  Sprout
} from "lucide-react";

export const categoryIcons = {
  Smartphone,
  Shirt,
  Laptop,
  Sofa,
  Heart,
  Dumbbell,
  PawPrint,
  Hammer,
  BookOpen,
  Refrigerator,
  ShoppingBasket,
  Grid,
  Car,
  Bike,
  Truck,
  Wrench,
  Settings,
  Watch,
  Glasses,
  Headphones,
  Camera,
  Monitor,
  Tv,
  Gamepad2,
  Gift,
  Flower2,
  Baby,
  ShoppingBag,
  Footprints,
  Briefcase,
  Utensils,
  Coffee,
  Pizza,
  Apple,
  Cake,
  Milk,
  Pill,
  Stethoscope,
  Scissors,
  Paintbrush,
  Lightbulb,
  Armchair,
  BedDouble,
  House,
  Music,
  Package,
  Store,
  Sprout
};

export const categoryIconNames = Object.keys(categoryIcons);

export function getCategoryIconName(name) {
  return (
    categoryIconNames.find(
      (key) =>
        key.toLowerCase() ===
        (name || "").trim().toLowerCase()
    ) || "Grid"
  );
}

export function getCategoryIcon(name) {
  return categoryIcons[getCategoryIconName(name)];
}
