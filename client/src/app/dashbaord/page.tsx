import { Figtree, Inter } from "next/font/google";
import { Dashboard } from "@/components/dashboard";

const font = Inter({ subsets: ['latin'] })

export default function DashboardPage() {
  return <div className={font.className}>
    <Dashboard />
  </div>
}
