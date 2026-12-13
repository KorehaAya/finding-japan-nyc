import type { ReactNode } from "react";

export type IconProps = {
  size?: number;
  title?: string;
  className?: string;
};

export function IconFrame({ size = 24, title, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size, strokeWidth: 1.75 }}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      focusable="false"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={!title || undefined}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}
