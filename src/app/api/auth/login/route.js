import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { dataService } from "@/lib/dataService";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const admin = await dataService.verifyAdmin(email, password);

    if (!admin) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // Sign JWT
    const secret = process.env.JWT_SECRET || "topperzy_admin_jwt_secret_key_change_me_in_production";
    const token = jwt.sign(
      { id: admin.id, name: admin.name, email: admin.email },
      secret,
      { expiresIn: "1d" }
    );

    // Create response
    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      user: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        avatar: admin.avatar,
      },
    });

    // Set cookie (Secure, HttpOnly, SameSite=Strict)
    response.cookies.set("topperzy_admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24, // 1 day in seconds
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { error: "An internal server error occurred." },
      { status: 500 }
    );
  }
}
