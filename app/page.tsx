import WeddingHome from "./components/wedding/WeddingHome";
import { getDefaultWedding } from "@/weddings";
import { buildWeddingMetadata } from "@/weddings/metadata";

// Trang gốc "/" = đám cưới mặc định (DEFAULT_WEDDING_SLUG trong weddings/index.ts)
const wedding = getDefaultWedding();

export const metadata = buildWeddingMetadata(wedding, '/');

export default function Page() {
  return <WeddingHome wedding={wedding} basePath="" />;
}
