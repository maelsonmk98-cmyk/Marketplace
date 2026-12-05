"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "../lib/cart";

export default function CartLink({ mobile = false }) {
  const count = useCart().reduce((total, item) => total + item.quantity, 0);
  return (
    <Link className="cart-link" href="/carrinho" aria-label={`Meu carrinho, ${count} ${count === 1 ? "item" : "itens"}`}>
      <ShoppingCart size={mobile ? 21 : 25} aria-hidden="true" />
      {count > 0 && <span className="cart-counter" aria-hidden="true">{count}</span>}
      {mobile && "Carrinho"}
    </Link>
  );
}
