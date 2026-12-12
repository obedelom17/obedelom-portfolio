import { useSuspenseQuery } from "@tanstack/react-query";
import { portfolioQueryOptions } from "@/lib/portfolio.queries";

/** Projects, internships and certifications as edited in /admin. */
export function usePortfolio() {
  return useSuspenseQuery(portfolioQueryOptions()).data;
}
