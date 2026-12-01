import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function LegacyWorkPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("work", searchParams);
}
