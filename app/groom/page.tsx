import InvitationPage from "../components/invitation/InvitationPage";
import { getDefaultWedding } from "@/weddings";
import { buildWeddingMetadata } from "@/weddings/metadata";

// /groom = trang nhà trai của đám cưới mặc định
const wedding = getDefaultWedding();

export const metadata = buildWeddingMetadata(wedding, '/groom');

export default function Page() {
  return <InvitationPage wedding={wedding} side="groom" basePath="" />;
}
