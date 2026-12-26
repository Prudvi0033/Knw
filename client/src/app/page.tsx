import { Landing } from "@/components/landing";
import { Instrument_Sans, Josefin_Sans } from "next/font/google";


const font = Instrument_Sans({subsets: ['latin']})

export default function HomePage() {
  return <div className={font.className}>
    <Landing />
  </div>;
}
