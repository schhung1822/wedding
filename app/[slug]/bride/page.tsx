import { notFound } from "next/navigation";
import InvitationPage from "../../components/invitation/InvitationPage";
import { getWeddingSlugs } from "@/weddings";
import { buildWeddingMetadata } from "@/weddings/metadata";
import { resolveWedding } from "@/weddings/resolve";

type Props = { params: Promise<{ slug: string }> };

// Trang được lưu đệm; API làm mới ngay khi thiệp thay đổi. Mốc 1 giờ phòng khi sửa file trực tiếp trên R2
export const revalidate = 3600;

// Thiệp trong mã nguồn được dựng sẵn khi build. Thiệp tạo qua API được dựng ở lượt xem đầu tiên
// rồi lưu đệm; slug không có ở cả 2 nơi → 404 (notFound)
export function generateStaticParams() {
  return getWeddingSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const wedding = await resolveWedding(slug);
  return wedding ? buildWeddingMetadata(wedding, `/${slug}/bride`) : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const wedding = await resolveWedding(slug);
  if (!wedding) notFound();

  return <InvitationPage wedding={wedding} side="bride" basePath={`/${slug}`} />;
}
