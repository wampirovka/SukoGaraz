import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { listVisibleServiceRecords } from "@/lib/authz";

export async function GET(_request: Request, context: { params: Promise<{ vehicleId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Nepřihlášen." }, { status: 401 });
  const { vehicleId } = await context.params;
  try {
    const records = await listVisibleServiceRecords(vehicleId, session.user.id);
    return NextResponse.json({ records });
  } catch {
    return NextResponse.json({ error: "Vozidlo nebylo nalezeno nebo k němu nemáte přístup." }, { status: 404 });
  }
}
