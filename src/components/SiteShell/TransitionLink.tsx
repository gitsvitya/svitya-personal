"use client";

import type { ComponentProps } from "react";
import { shouldHandleClientNavigation } from "../../utils/navigation";
import { useRouteTransition } from "./RouteTransitionContext";
import RoutePrefetchLink from "./RoutePrefetchLink";

export default function TransitionLink({
  href,
  onClick,
  replace,
  ...props
}: ComponentProps<typeof RoutePrefetchLink>) {
  const { navigate, pendingHref } = useRouteTransition();
  return (
    <RoutePrefetchLink
      {...props}
      href={href}
      data-navigation-pending={pendingHref === href || undefined}
      replace={replace}
      onClick={(event) => {
        onClick?.(event);
        if (!shouldHandleClientNavigation(event) || props.target || props.download) return;
        event.preventDefault();
        navigate(href, { replace });
      }}
    />
  );
}
