import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-50",
    {
        variants: {
            variant: {
                default: "border-2 border-[#1d4fc7] bg-gradient-to-b from-[#538dff] to-[#2767ee] text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.22),inset_0_2px_1px_rgba(255,255,255,0.22),inset_0_-4px_8px_rgba(10,50,160,0.18),0_6px_16px_rgba(37,99,235,0.18)] hover:brightness-105 active:translate-y-px",
                royal: "border-2 border-[#0057e0] bg-gradient-to-b from-[#3da0ff] to-[#006bff] text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.22),inset_0_2px_1px_rgba(255,255,255,0.28),inset_0_-4px_8px_rgba(10,50,160,0.22),0_10px_24px_rgba(3,25,90,0.35)] hover:brightness-110 active:translate-y-px",
                white: "border-2 border-[#bccae2] bg-gradient-to-b from-white to-[#e6edf8] text-[#0b1a3a] shadow-[inset_0_2px_1px_white,inset_0_-4px_8px_rgba(30,60,130,0.14),0_8px_20px_rgba(2,20,70,0.3)] hover:brightness-[1.03] active:translate-y-px",
                outline: "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50",
                ghost: "text-slate-600 hover:text-slate-950",
            },
            size: { default: "h-10 rounded-xl px-4", lg: "h-11 rounded-[14px] px-6 text-[15px] font-semibold" },
        },
        defaultVariants: { variant: "default", size: "default" },
    }
);

export const Button = React.forwardRef<
    HTMLButtonElement,
    React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>
>(({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";
