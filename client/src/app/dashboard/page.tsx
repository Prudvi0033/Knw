import { Inter } from "next/font/google";
import { Dashboard } from "@/components/dashboard";

const font = Inter({ subsets: ["latin"] });

export const metadata = { title: "Projects — Cerevia" };

export default function DashboardPage() {
  return (
    <div className={font.className}>
      <Dashboard />
    </div>
  );
}
