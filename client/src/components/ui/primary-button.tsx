import * as React from "react";
import { cn } from "@/lib/utils";

const sizeClasses: Record<NonNullable<PrimaryButtonProps["size"]>, string> = {
    sm: "h-8 rounded-full px-4 text-xs",
    md: "h-10 rounded-full px-5 text-sm",
    lg: "h-11 rounded-full px-6 text-[15px]",
};

export interface PrimaryButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    size?: "sm" | "md" | "lg";
}

export const PrimaryButton = React.forwardRef<
    HTMLButtonElement,
    PrimaryButtonProps
>(({ className, size = "md", children, type = "button", ...props }, ref) => (
    <button
        ref={ref}
        type={type}
        className={cn(
            "inline-flex items-center justify-center gap-2 font-medium text-white",
            "border-[1.5px] border-[#1646c7]",
            "bg-gradient-to-b from-[#558fff] to-[#1f5be3]",
            "shadow-[inset_0_1px_0_rgba(255,255,255,0.45),inset_0_0_0_1px_rgba(255,255,255,0.18),inset_0_-2px_4px_rgba(10,40,130,0.28),0_1px_3px_rgba(15,40,120,0.2)]",
            "disabled:pointer-events-none disabled:opacity-50",
            sizeClasses[size],
            className
        )}
        {...props}
    >
        {children}
    </button>
));

PrimaryButton.displayName = "PrimaryButton";
