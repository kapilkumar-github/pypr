export type ProductStatus = "live" | "beta" | "coming-soon";
export type ProductId = "apply" | "board" | "flow";

export interface Product {
  id: ProductId;
  name: string;
  tagline: string;
  category: string;
  description: string;
  capabilities: string[];
  status: ProductStatus;
  href: string;
}

export const STATUS_LABEL: Record<ProductStatus, string> = {
  live: "Live",
  beta: "Beta",
  "coming-soon": "Coming Soon",
};

export const products: Product[] = [
  {
    id: "apply",
    name: "PyprApply",
    tagline: "Your next opportunity starts here.",
    category: "Career Platform",
    description:
      "AI-powered resume building, interview preparation, and job discovery.",
    capabilities: [
      "Resume builder with AI optimization",
      "AI mock interviews",
      "Job board and application tracking",
    ],
    status: "beta",
    href: "https://apply.pypr.work",
  },
  {
    id: "board",
    name: "PyprBoard",
    tagline: "From data to clarity.",
    category: "Analytics & Data Visualization",
    description: "AI-powered dashboard creation and data visualization.",
    capabilities: [
      "Dashboards from CSV, Excel and Sheets",
      "AI-assisted charts and exploration",
      "Shareable, customizable insights",
    ],
    status: "beta",
    href: "https://board.pypr.work",
  },
  {
    id: "flow",
    name: "PyprFlow",
    tagline: "From idea to published. On autopilot.",
    category: "AI Video Production",
    description:
      "AI-powered video production and automated YouTube publishing.",
    capabilities: [
      "AI scripts and voiceovers",
      "Automated video production",
      "YouTube publishing on autopilot",
    ],
    status: "coming-soon",
    href: "https://flow.pypr.work",
  },
];

export const principles = [
  {
    title: "AI by design",
    body: "Intelligence is part of the foundation of every product, not a feature bolted on afterwards.",
  },
  {
    title: "Built for simplicity",
    body: "Each tool does its job clearly. Fewer settings, fewer steps, less to learn.",
  },
  {
    title: "Independent by purpose",
    body: "Products stand alone, with their own focus and pace. Use one or all of them.",
  },
] as const;

export const nav = [
  { label: "Products", href: "/#products" },
  { label: "Philosophy", href: "/#philosophy" },
  { label: "About", href: "/#about" },
] as const;
