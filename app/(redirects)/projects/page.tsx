import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function LegacyProjectsPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("projects", searchParams);
}
