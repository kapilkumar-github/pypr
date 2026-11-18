export type ProductStatus = "live" | "beta" | "coming-soon";
export type ProductId = "apply" | "board" | "motion";

export interface Product {
  id: ProductId;
  /** Lowercase brand name, as displayed. */
  name: string;
  tagline: string;
  /** One line for menus and tiles. */
  short: string;
  description: string;
  capabilities: string[];
  status: ProductStatus;
  /** Single source of truth for destinations. Update here only. */
  href: string;
}

export const STATUS_LABEL: Record<ProductStatus, string> = {
  live: "live",
  beta: "beta",
  "coming-soon": "coming soon",
};

export const products: Product[] = [
  {
    id: "apply",
    name: "pyprapply",
    tagline: "Your next opportunity starts here.",
    short: "Resumes, mock interviews and job tracking.",
    description:
      "Build a resume that fits the role, practice the interview, and keep every application in one place.",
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
    name: "pyprboard",
    tagline: "From data to clarity.",
    short: "Turn spreadsheets into dashboards.",
    description:
      "Bring in a CSV, Excel file or Google Sheet and get charts you can explore and share.",
    capabilities: [
      "Dashboards from CSV, Excel and Sheets",
      "AI-assisted charts and exploration",
      "Shareable, customizable insights",
    ],
    status: "beta",
    href: "https://board.pypr.work",
  },
  {
    id: "motion",
    name: "pyprmotion",
    tagline: "From idea to published.",
    short: "Make videos with AI and publish to YouTube.",
    description:
      "Start with an idea. pyprmotion writes the script, voices it, assembles the scenes and publishes to YouTube.",
    capabilities: [
      "AI scripts and voiceovers",
      "Automated video production",
      "YouTube publishing",
    ],
    status: "beta",
    href: "https://motion.pypr.work",
  },
];

export const nav = [{ label: "About", href: "/#about" }] as const;
