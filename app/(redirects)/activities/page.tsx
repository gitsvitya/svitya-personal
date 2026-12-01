import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function LegacyActivitiesPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("activities", searchParams);
}
