export type ProductStatus = "live" | "beta" | "coming-soon";
export type ProductId = "apply";

export interface Product {
  id: ProductId;
  /** Lowercase brand name, as displayed. */
  name: string;
  tagline: string;
  /** One line for menus and tiles. */
  short: string;
  description: string;
  /** What exists today, one entry per capability. */
  capabilities: { title: string; text: string }[];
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
    short: "Resumes, interview practice and job tracking.",
    description:
      "Build a resume that fits the role, practice the interview, and keep every application in one place.",
    capabilities: [
      {
        title: "Resume builder",
        text: "Write a resume once, tailor it per role, share it by link and export a PDF. Upload an existing one to start.",
      },
      {
        title: "Job match",
        text: "Paste a posting and see how your resume lines up with it, with optional AI analysis.",
      },
      {
        title: "Job tracker and Chrome extension",
        text: "Save a job from any employer site, apply there, then mark it applied. pyprapply never submits for you.",
      },
      {
        title: "Interview practice",
        text: "Preparation workspaces per career goal, with multiple-choice rounds, a code playground, machine coding and system design boards.",
      },
    ],
    status: "beta",
    href: "https://apply.pypr.work",
  },
];

export const [apply] = products;

export const nav = [
  { label: "pyprapply", href: "/#pyprapply" },
  { label: "About", href: "/#about" },
] as const;
