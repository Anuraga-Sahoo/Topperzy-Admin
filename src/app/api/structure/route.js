import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import Class from "@/models/Class";
import Subject from "@/models/Subject";
import Chapter from "@/models/Chapter";

export async function GET() {
  try {
    await dbConnect();
    const classes = await Class.find({}).sort({ name: 1 });
    const subjects = await Subject.find({}).sort({ name: 1 });
    const chapters = await Chapter.find({}).sort({ name: 1 });

    return NextResponse.json({
      success: true,
      classes,
      subjects,
      chapters,
    });
  } catch (error) {
    console.error("GET Structure API Error:", error);
    return NextResponse.json({ error: "Failed to fetch structure details." }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { type, name, parentId } = data; // type: 'class', 'subject', 'chapter'

    if (!type || !name) {
      return NextResponse.json({ error: "Type and Name parameters are required." }, { status: 400 });
    }

    if (type === "class") {
      const newClass = await Class.create({ name, associatedSubjectIds: [] });
      return NextResponse.json({ success: true, data: newClass }, { status: 201 });
    }

    if (type === "subject") {
      if (!parentId) {
        return NextResponse.json({ error: "Class ID (parentId) is required to associate a subject." }, { status: 400 });
      }
      const newSubject = await Subject.create({ name, associatedChapterIds: [] });
      
      // Link to parent Class
      await Class.findByIdAndUpdate(parentId, {
        $push: { associatedSubjectIds: newSubject._id }
      });

      return NextResponse.json({ success: true, data: newSubject }, { status: 201 });
    }

    if (type === "chapter") {
      if (!parentId) {
        return NextResponse.json({ error: "Subject ID (parentId) is required to associate a chapter." }, { status: 400 });
      }
      const newChapter = await Chapter.create({ name, quizIds: [] });
      
      // Link to parent Subject
      await Subject.findByIdAndUpdate(parentId, {
        $push: { associatedChapterIds: newChapter._id }
      });

      return NextResponse.json({ success: true, data: newChapter }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid type parameter." }, { status: 400 });
  } catch (error) {
    console.error("POST Structure API Error:", error);
    return NextResponse.json({ error: "Failed to create structure node." }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await dbConnect();
    const data = await request.json();
    const { type, id, name } = data;

    if (!type || !id || !name) {
      return NextResponse.json({ error: "Type, ID, and Name parameters are required." }, { status: 400 });
    }

    let updated;
    if (type === "class") {
      updated = await Class.findByIdAndUpdate(id, { name }, { new: true });
    } else if (type === "subject") {
      updated = await Subject.findByIdAndUpdate(id, { name }, { new: true });
    } else if (type === "chapter") {
      updated = await Chapter.findByIdAndUpdate(id, { name }, { new: true });
    }

    if (!updated) {
      return NextResponse.json({ error: `${type} not found.` }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT Structure API Error:", error);
    return NextResponse.json({ error: "Failed to update node." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");
    const parentId = searchParams.get("parentId"); // Required to pull from parent references

    if (!type || !id) {
      return NextResponse.json({ error: "Type and ID parameters are required." }, { status: 400 });
    }

    if (type === "class") {
      await Class.findByIdAndDelete(id);
    } else if (type === "subject") {
      await Subject.findByIdAndDelete(id);
      if (parentId) {
        await Class.findByIdAndUpdate(parentId, { $pull: { associatedSubjectIds: id } });
      }
    } else if (type === "chapter") {
      await Chapter.findByIdAndDelete(id);
      if (parentId) {
        await Subject.findByIdAndUpdate(parentId, { $pull: { associatedChapterIds: id } });
      }
    }

    return NextResponse.json({ success: true, message: "Node deleted successfully." });
  } catch (error) {
    console.error("DELETE Structure API Error:", error);
    return NextResponse.json({ error: "Failed to delete node." }, { status: 500 });
  }
}
