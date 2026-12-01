import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function LegacySettingsPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("settings", searchParams);
}
