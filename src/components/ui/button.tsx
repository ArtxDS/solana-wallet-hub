import * as React from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "icon";

type ButtonProps = React.ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-on-primary shadow-[0_8px_24px_-10px_var(--primary)] hover:bg-primary/90",
  secondary:
    "bg-fill-button text-secondary hover:bg-fill-button-hover hover:text-strong",
  outline:
    "border border-line bg-transparent text-secondary hover:border-primary/50 hover:bg-primary/[0.06] hover:text-strong",
  ghost: "bg-transparent text-muted hover:bg-fill-button hover:text-strong",
  icon: "bg-transparent text-muted hover:bg-fill-button hover:text-strong",
};

// For elements that look like a button but are not one, such as links.
export function buttonClassName(variant: ButtonVariant = "primary"): string {
  return `inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses[variant]}`;
}

export function Button({
  className = "",
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonClassName(variant)} ${className}`}
      {...props}
    />
  );
}
