import * as React from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "icon";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-[var(--shadow-primary)] hover:bg-primary/90 hover:shadow-[var(--shadow-primary-hover)]",
  secondary:
    "bg-fill-button text-secondary hover:bg-fill-button-hover hover:text-strong",
  outline:
    "border border-line bg-transparent text-secondary hover:border-primary/50 hover:bg-primary/[0.06] hover:text-strong",
  ghost: "bg-transparent text-muted hover:bg-fill-button hover:text-strong",
  icon: "bg-transparent text-muted hover:bg-fill-button hover:text-strong",
};

export function Button({
  className = "",
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}

export type { ButtonProps };
