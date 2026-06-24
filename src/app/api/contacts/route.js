import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Contact from "@/models/Contact";

export async function GET() {
  try {
    await dbConnect();
    const messages = await Contact.find({}).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: messages });
  } catch (error) {
    console.error("GET Contacts API Error:", error);
    return NextResponse.json({ error: "Failed to fetch contact submissions." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { id, status } = data; // status: 'unread', 'read', 'archived'

    if (!id || !status) {
      return NextResponse.json({ error: "Message ID and Status are required." }, { status: 400 });
    }

    if (!["unread", "read", "archived"].includes(status)) {
      return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
    }

    const updated = await Contact.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Contact submission not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Contact API Error:", error);
    return NextResponse.json({ error: "Failed to update contact submission." }, { status: 500 });
  }
}
