"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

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

const icons = {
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

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("*")
          .eq("active", true)
          .order("sort_order");

        if (error) throw error;

        setCategories(data || []);
      } catch (err) {
        setError("Não foi possível carregar as categorias.");
      } finally {
        setLoading(false);
      }
    }

    loadCategories();
  }, []);

  return (
    <section id="categorias" className="section">
      <h2>Categorias</h2>

      {loading && <p>Carregando categorias...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && categories.length === 0 && (
        <p>Nenhuma categoria disponível.</p>
      )}

      <div className="categories">
        {categories.map((category) => {
          const iconName = Object.keys(icons).find(
            (key) =>
              key.toLowerCase() ===
              (category.icon || "").trim().toLowerCase()
          );

          const Icon = iconName ? icons[iconName] : Grid;

          return (
            <div className="card category" key={category.id}>
              <Icon size={32} />
              <span>{category.name}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
