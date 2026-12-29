
"use client";

import { ReactNode } from "react";

interface FolderProps {
    children?: ReactNode;
    className?: string;
}

export default function Folder({
    children,
    className = "",
}: FolderProps) {
    return (
        <div
            className={`group relative isolate inline-block h-[150px] w-[230px] cursor-pointer ${className}`}
        >
            Back of folder
            <div className="absolute left-[6%] top-0 h-[55%] w-[88%] rounded-t-[17px] rounded-b-[5px] bg-gradient-to-b from-[#292929] via-[#171717] to-[#090909] shadow-[inset_0_1px_2px_rgba(255,255,255,0.16)]" />

            {/* Contents */}
            <div className="absolute inset-x-[13%] top-[15%] z-[1] h-[75%] transition-transform duration-500 ease-out group-hover:-translate-y-7">
                {children ? (
                    <div className="absolute inset-x-[13%] top-[15%] z-[1] h-[75%] transition-transform duration-500 ease-out group-hover:-translate-y-7">
                        {children}
                    </div>
                ) : (
                    <>
                        <div className="absolute inset-x-0 top-2 h-[90%] rounded-t-lg bg-gradient-to-b from-[#d8d8d8] to-[#999999] shadow-md rotate-[-3deg]" />
                        <div className="absolute inset-x-0 top-1 h-[90%] rounded-t-lg bg-gradient-to-b from-[#eeeeee] to-[#b5b5b5] shadow-md rotate-[2deg]" />
                    </>
                )}
            </div>

            {/* Front flap */}
            <svg
                viewBox="0 0 240 150"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute inset-x-0 top-[20%] z-[2] h-[100%] w-full origin-top transition-all duration-500 ease-out [transform:translateZ(0)] group-hover:[transform:translate3d(0,0,25px)_rotateX(-7deg)]"
                style={{ filter: "drop-shadow(0px 9px 9px rgba(0,0,0,0.22))" }}
            >
                <defs>
                    <linearGradient id="folder-body" x1="20" y1="0" x2="210" y2="150" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="#424242" />
                        <stop offset=".24" stopColor="#303030" />
                        <stop offset=".65" stopColor="#202020" />
                        <stop offset="1" stopColor="#101010" />
                    </linearGradient>

                    <linearGradient id="folder-gloss" x1="0" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
                        <stop stopColor="white" stopOpacity=".15" />
                        <stop offset=".35" stopColor="white" stopOpacity=".035" />
                        <stop offset=".7" stopColor="white" stopOpacity="0" />
                        <stop offset="1" stopColor="white" stopOpacity=".08" />
                    </linearGradient>

                    <linearGradient id="folder-bottom" x1="120" y1="0" x2="120" y2="150" gradientUnits="userSpaceOnUse">
                        <stop offset=".55" stopColor="#000" stopOpacity="0" />
                        <stop offset="1" stopColor="#000" stopOpacity=".28" />
                    </linearGradient>
                </defs>

                <path
                    d="M5 15 Q3 0 20 0 H220 Q238 0 237 17 L229 119 Q227 145 207 145 H34 Q13 145 10 125 Z"
                    fill="url(#folder-body)"
                    stroke="#454545"
                    strokeWidth="1.3"
                />

                <path
                    d="M5 15 Q3 0 20 0 H220 Q238 0 237 17 L229 119 Q227 145 207 145 H34 Q13 145 10 125 Z"
                    fill="url(#folder-gloss)"
                />

                <path
                    d="M5 15 Q3 0 20 0 H220 Q238 0 237 17 L229 119 Q227 145 207 145 H34 Q13 145 10 125 Z"
                    fill="url(#folder-bottom)"
                />

                <path
                    d="M15 8 Q20 3 31 3 H215"
                    stroke="white"
                    strokeOpacity=".07"
                    strokeWidth="1.2"
                />
            </svg>
        </div>
    );
}
