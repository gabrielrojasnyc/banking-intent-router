import {
  Briefcase,
  CreditCard,
  Landmark,
  LifeBuoy,
  ArrowLeftRight,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Domain } from "./types";

interface DomainMeta {
  label: string;
  /** Card ground. Deep enough for white text at AA contrast. */
  color: string;
  icon: LucideIcon;
}

export const DOMAIN_META: Record<Domain, DomainMeta> = {
  cards: { label: "Cards", color: "#1d3b63", icon: CreditCard },
  payments: { label: "Payments", color: "#0e5a49", icon: ArrowLeftRight },
  disputes: { label: "Disputes", color: "#7b3a1c", icon: Scale },
  accounts: { label: "Accounts", color: "#3a3d8a", icon: Wallet },
  lending: { label: "Lending", color: "#6a4c14", icon: Landmark },
  investing: { label: "Investing", color: "#17522f", icon: TrendingUp },
  fraud: { label: "Fraud", color: "#8a1d2c", icon: ShieldAlert },
  business: { label: "Business", color: "#2e4756", icon: Briefcase },
  support: { label: "Support", color: "#5a396a", icon: LifeBuoy },
  settings: { label: "Settings", color: "#3a3f47", icon: SlidersHorizontal },
};
