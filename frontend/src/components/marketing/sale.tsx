"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";

import { intlLocale } from "@/i18n/config";
import { activeSale, type Sale } from "@/lib/sale";

export function useActiveSale(): Sale | null {
  const [sale, setSale] = useState<Sale | null>(null);
  useEffect(() => {
    const update = () => setSale(activeSale());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return sale;
}

export function useSaleLastDay(sale: Sale | null): string {
  const locale = useLocale();
  if (!sale) return "";
  return new Date(sale.endsAt.getTime() - 1).toLocaleDateString(intlLocale(locale), {
    month: "short",
    day: "numeric",
    timeZone: "America/Los_Angeles",
  });
}

export function SalePill() {
  return null;
}

export function SaleBand() {
  return null;
}

export function SaleNote() {
  return null;
}
