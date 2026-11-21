import "server-only";
import { appById } from "@/registry/applications";
import { fromProduct } from "@/lib/adapters.ts";

/** Motion Admin API shapes (motion/app/src/lib/adminApi.ts). */
export interface MotionVideo {
  id: string; title: string; format: "long" | "short" | "post"; status: string; statusLabel: string; stage: string;
  job: "queued" | "running" | "review" | "failed" | "held" | "idle" | "done"; series: { id: string; title: string } | null; version: number;
  createdAt: string; publishAt: string | null; published: { at: string; url?: string } | null; failed: boolean; error: string | null; archived: boolean;
}
export interface MotionVideoDetail extends MotionVideo {
  policy: string | null;
  history: { at: string; status: string; note?: string }[];
  scenes: { id: string; heading?: string; state?: string; status?: string }[];
}
export interface MotionSeries { id: string; title: string; style: string; status: string; autopilot: boolean; createdAt: string; videos: number; published: number; failed: number }

const motion = () => appById("pyprmotion")!;
export const motionGet = <T,>(path: string, cacheMs?: number) => fromProduct<T>(motion(), path, { cacheMs });
export const motionPost = <T,>(path: string, body: unknown) => fromProduct<T>(motion(), path, { method: "POST", body });

/** Pipeline order for the cost waterfall (shared operation vocabulary, docs 8). */
export const OPERATIONS: { id: string; label: string }[] = [
  { id: "planning", label: "Planning" }, { id: "script_generation", label: "Script" }, { id: "scene_generation", label: "Scene code" },
  { id: "image_generation", label: "Images" }, { id: "voice_generation", label: "Voice" }, { id: "rendering", label: "Rendering" },
  { id: "listing", label: "Listing" }, { id: "chat", label: "Chat" }, { id: "evaluation", label: "Evaluation" },
];
export const opLabel = (id: string) => OPERATIONS.find((o) => o.id === id)?.label ?? id;
