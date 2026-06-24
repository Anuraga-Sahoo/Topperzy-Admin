import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Subscription from "@/models/Subscription";
// Ensure referenced models are registered
import "@/models/Student"; // Registers User model
import "@/models/Plan";    // Registers Plan model
import "@/models/Payment"; // Registers Payment model

export async function GET() {
  try {
    await dbConnect();
    const subscriptions = await Subscription.find({})
      .populate("userId", "name email phone image")
      .populate("planId", "name price durationDays")
      .populate("paymentId", "amount paymentGateway transactionId status")
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, data: subscriptions });
  } catch (error) {
    console.error("GET Subscriptions API Error:", error);
    return NextResponse.json({ error: "Failed to fetch subscriptions." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { id, status, endDate } = data;

    if (!id) {
      return NextResponse.json({ error: "Subscription ID is required." }, { status: 400 });
    }

    const updateFields = {};
    if (status) {
      if (!["active", "expired", "cancelled"].includes(status)) {
        return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
      }
      updateFields.status = status;
    }
    if (endDate) {
      updateFields.endDate = new Date(endDate);
    }

    const updated = await Subscription.findByIdAndUpdate(id, updateFields, { new: true })
      .populate("userId", "name email phone image")
      .populate("planId", "name price durationDays")
      .populate("paymentId", "amount paymentGateway transactionId status");

    if (!updated) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Subscription API Error:", error);
    return NextResponse.json({ error: "Failed to update subscription." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Subscription ID is required." }, { status: 400 });
    }

    const deleted = await Subscription.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Subscription deleted successfully." });
  } catch (error) {
    console.error("DELETE Subscription API Error:", error);
    return NextResponse.json({ error: "Failed to delete subscription." }, { status: 500 });
  }
}
