import { useMemo } from "react";
import { back, navigate, useLoc } from "./router";

export const usePathname = () => useLoc().pathname;
export const useSearchParams = () => {
  const { search } = useLoc();
  return useMemo(() => new URLSearchParams(search), [search]);
};
export const useRouter = () => ({
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, { replace: true }),
  back,
  refresh: () => {},
  prefetch: () => {},
});
export function notFound(): never {
  throw new Error("not found");
}
export function redirect(href: string): never {
  navigate(href);
  throw new Error("redirect");
}
