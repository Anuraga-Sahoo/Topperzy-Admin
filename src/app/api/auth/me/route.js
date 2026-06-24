import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { dataService } from "@/lib/dataService";

// GET session info
export async function GET(request) {
  try {
    const token = request.cookies.get("topperzy_admin_token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET || "topperzy_admin_jwt_secret_key_change_me_in_production";
    
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      return NextResponse.json(
        { error: "Invalid session token" },
        { status: 401 }
      );
    }

    const admin = await dataService.getAdminById(decoded.id);

    if (!admin) {
      return NextResponse.json(
        { error: "Admin user not found" },
        { status: 404 }
      );
    }

    const dbMode = await dataService.getDbMode();

    return NextResponse.json({
      success: true,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        avatar: admin.avatar || "",
      },
      dbMode,
    });
  } catch (error) {
    console.error("Auth Me GET API Error:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}

// PUT update administrator details
export async function PUT(request) {
  try {
    const token = request.cookies.get("topperzy_admin_token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET || "topperzy_admin_jwt_secret_key_change_me_in_production";
    
    let decoded;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err) {
      return NextResponse.json(
        { error: "Invalid session token" },
        { status: 401 }
      );
    }

    const { name, password, avatar } = await request.json();

    const updateObj = {};
    if (name) updateObj.name = name;
    if (avatar !== undefined) updateObj.avatar = avatar;
    if (password) updateObj.password = password; // dataService hashes it

    const updatedAdmin = await dataService.updateAdmin(decoded.id, updateObj);

    if (!updatedAdmin) {
      return NextResponse.json(
        { error: "Admin user not found." },
        { status: 404 }
      );
    }

    // Re-sign token with updated info
    const newToken = jwt.sign(
      { id: updatedAdmin._id || updatedAdmin.id, name: updatedAdmin.name, email: updatedAdmin.email },
      secret,
      { expiresIn: "1d" }
    );

    const response = NextResponse.json({
      success: true,
      message: "Admin profile updated successfully.",
      user: {
        id: updatedAdmin._id || updatedAdmin.id,
        name: updatedAdmin.name,
        email: updatedAdmin.email,
        avatar: updatedAdmin.avatar || "",
      },
    });

    // Set updated token cookie
    response.cookies.set("topperzy_admin_token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24, // 1 day
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Auth Me PUT API Error:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}
