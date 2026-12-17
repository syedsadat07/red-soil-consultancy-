import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { availableSlots, isWorkingDate } from "@/lib/slots";

export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ open: false, slots: [] }, { status: 400 });
  const settings = await getSettings();
  return NextResponse.json({
    open: isWorkingDate(date, settings),
    slotBooking: settings.slotBooking,
    slots: await availableSlots(date, settings),
  });
}
