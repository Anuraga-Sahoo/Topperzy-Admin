import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Plan from "@/models/Plan";

export async function GET() {
  try {
    await dbConnect();
    const plans = await Plan.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: plans });
  } catch (error) {
    console.error("GET Plans API Error:", error);
    return NextResponse.json({ error: "Failed to fetch plans." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();

    if (!data.name || data.price === undefined || !data.durationDays) {
      return NextResponse.json({ error: "Plan name, price, and durationDays are required." }, { status: 400 });
    }

    const newPlan = await Plan.create({
      name: data.name,
      price: Number(data.price),
      durationDays: Number(data.durationDays),
      features: data.features || [],
      description: data.description || "",
      isActive: data.isActive !== undefined ? !!data.isActive : true,
    });

    return NextResponse.json({ success: true, data: newPlan }, { status: 201 });
  } catch (error) {
    console.error("POST Plan API Error:", error);
    return NextResponse.json({ error: "Failed to create plan." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { id, ...updateFields } = data;

    if (!id) {
      return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
    }

    const updated = await Plan.findByIdAndUpdate(id, updateFields, { new: true });
    
    if (!updated) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Plan API Error:", error);
    return NextResponse.json({ error: "Failed to update plan." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
    }

    const deleted = await Plan.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Plan deleted successfully." });
  } catch (error) {
    console.error("DELETE Plan API Error:", error);
    return NextResponse.json({ error: "Failed to delete plan." }, { status: 500 });
  }
}
