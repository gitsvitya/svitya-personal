import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function TerminalRedirectPage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("terminal", searchParams);
}
