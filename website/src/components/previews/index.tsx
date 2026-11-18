import type { ProductId } from "@/lib/products";
import { ApplyPreview } from "./apply-preview";
import { BoardPreview } from "./board-preview";
import { MotionPreview } from "./motion-preview";

export function Preview({ id, still }: { id: ProductId; still?: boolean }) {
  if (id === "apply") return <ApplyPreview still={still} />;
  if (id === "board") return <BoardPreview still={still} />;
  return <MotionPreview still={still} />;
}
