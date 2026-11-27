import { notFound } from "next/navigation";
import InvitationPage from "../../components/invitation/InvitationPage";
import { getWedding, getWeddingSlugs } from "@/weddings";
import { buildWeddingMetadata } from "@/weddings/metadata";

type Props = { params: Promise<{ slug: string }> };

// Dựng sẵn 1 trang cho mỗi đám cưới trong weddings/index.ts; slug không có trong danh sách → 404 (notFound)
export function generateStaticParams() {
  return getWeddingSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const wedding = getWedding(slug);
  return wedding ? buildWeddingMetadata(wedding, `/${slug}/bride`) : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const wedding = getWedding(slug);
  if (!wedding) notFound();

  return <InvitationPage wedding={wedding} side="bride" basePath={`/${slug}`} />;
}
