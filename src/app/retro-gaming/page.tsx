import type { Metadata } from "next";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import Header from "@/components/Header";
import RetroGamingShowcase from "@/components/RetroGamingShowcase";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "4K Retro Game Stick TV Console (10,000+ & 30,000+ Games) | Free COD India",
  description:
    "Plug & Play 4K HDMI Retro Game Stick TV Consoles with 2× 2.4GHz Wireless Controllers. Choose Classic Black (10,000+ Games, ₹2,000) or Pro White Ultra 3D (30,000+ Games, 18 Emulators, ₹2,499). Pre-tested in Bangalore with Free Cash on Delivery.",
};

export default function RetroGamingPage() {
  return (
    <main className="min-h-dvh bg-[#F5F5F5] text-[#111111]">
      <AnnouncementBar />
      <Header />
      <RetroGamingShowcase />
      <Footer />
    </main>
  );
}
