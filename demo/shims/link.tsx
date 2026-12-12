import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { navigate } from "./router";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string; query?: Record<string, string> };
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
};

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, replace, scroll: _s, onClick, ...rest }, ref) {
  const to = typeof href === "string" ? href : `${href.pathname ?? ""}${href.query ? "?" + new URLSearchParams(href.query) : ""}`;
  const external = /^[a-z]+:/i.test(to);
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || external || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { replace });
  };
  return <a ref={ref} href={external ? to : `#${to.replace(/^\//, "") || "home"}`} onClick={handle} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} {...rest} />;
});
export default Link;
