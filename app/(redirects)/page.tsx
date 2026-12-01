import { redirectToPreferredSection, type RedirectPageProps } from "@/app/route-helpers";

export default async function HomePage({ searchParams }: RedirectPageProps) {
  await redirectToPreferredSection("about", searchParams);
}
