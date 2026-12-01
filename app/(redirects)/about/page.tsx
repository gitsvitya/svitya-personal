import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function LegacyAboutPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("about", searchParams);
}
