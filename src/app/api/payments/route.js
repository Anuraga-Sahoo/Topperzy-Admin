import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Payment from "@/models/Payment";
import "@/models/Student"; // Registers User model
import "@/models/Plan";    // Registers Plan model

export async function GET() {
  try {
    await dbConnect();
    const payments = await Payment.find({})
      .populate("userId", "name email phone image")
      .populate("planId", "name price durationDays")
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: payments });
  } catch (error) {
    console.error("GET Payments API Error:", error);
    return NextResponse.json({ error: "Failed to fetch payment history." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { id, status } = data;

    if (!id || !status) {
      return NextResponse.json({ error: "Payment ID and status are required." }, { status: 400 });
    }

    if (!["pending", "completed", "failed", "refunded"].includes(status)) {
      return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
    }

    const updated = await Payment.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    )
      .populate("userId", "name email phone image")
      .populate("planId", "name price durationDays");

    if (!updated) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Payment API Error:", error);
    return NextResponse.json({ error: "Failed to update payment status." }, { status: 500 });
  }
}
