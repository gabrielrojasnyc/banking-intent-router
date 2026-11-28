import type { Domain } from "./types";

interface DomainMeta {
  label: string;
  /** Card ground. Deep enough for white text at AA contrast. */
  color: string;
}

export const DOMAIN_META: Record<Domain, DomainMeta> = {
  cards: { label: "Cards", color: "#1d3b63" },
  payments: { label: "Payments", color: "#0e5a49" },
  disputes: { label: "Disputes", color: "#7b3a1c" },
  accounts: { label: "Accounts", color: "#3a3d8a" },
  lending: { label: "Lending", color: "#6a4c14" },
  investing: { label: "Investing", color: "#17522f" },
  fraud: { label: "Fraud", color: "#8a1d2c" },
  business: { label: "Business", color: "#2e4756" },
  support: { label: "Support", color: "#5a396a" },
  settings: { label: "Settings", color: "#3a3f47" },
};
