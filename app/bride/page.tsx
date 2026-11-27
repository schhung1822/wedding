import InvitationPage from "../components/invitation/InvitationPage";
import { getDefaultWedding } from "@/weddings";
import { buildWeddingMetadata } from "@/weddings/metadata";

// /bride = trang nhà gái của đám cưới mặc định
const wedding = getDefaultWedding();

export const metadata = buildWeddingMetadata(wedding, '/bride');

export default function Page() {
  return <InvitationPage wedding={wedding} side="bride" basePath="" />;
}
