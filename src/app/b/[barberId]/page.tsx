import type { Metadata } from "next";
import { PublicBooking } from "@/components/booking/PublicBooking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "رزرو نوبت",
  description: "نوبت خود را آنلاین و بدون تماس تلفنی رزرو کنید."
};

export default function BarberBookingPage({ params }: { params: { barberId: string } }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicBooking barberId={params.barberId} />
    </div>
  );
}
