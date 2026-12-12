import { CardExplorer } from "./CardExplorer";
import { discoverCards } from "@/lib/card-discovery";
export function CardRankingBoard({ view }: { view?: "personal" | "compare" }) {
  return (
    <CardExplorer
      initial={discoverCards()}
      personal={view === "personal"}
      compare={view === "compare"}
    />
  );
}
