import * as React from "react";
import { cn } from "@/lib/utils";

const sizeClasses: Record<NonNullable<SecondaryButtonProps["size"]>, string> = {
    sm: "h-8 rounded-full px-4 text-xs",
    md: "h-10 rounded-full px-5 text-sm",
    lg: "h-11 rounded-full px-6 text-[15px]",
};

export interface SecondaryButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    size?: "sm" | "md" | "lg";
}

export const SecondaryButton = React.forwardRef<
    HTMLButtonElement,
    SecondaryButtonProps
>(({ className, size = "md", children, type = "button", ...props }, ref) => (
    <button
        ref={ref}
        type={type}
        className={cn(
            "inline-flex items-center justify-center gap-2 font-medium text-[#111827]",
            "border-[1.5px] border-[#d9dce1]",
            "bg-gradient-to-b from-[#ffffff] to-[#f4f5f7]",
            "shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.05)]",
            "disabled:pointer-events-none disabled:opacity-50",
            sizeClasses[size],
            className
        )}
        {...props}
    >
        {children}
    </button>
));

SecondaryButton.displayName = "SecondaryButton";
