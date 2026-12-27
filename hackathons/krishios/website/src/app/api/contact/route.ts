import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message fields are required." },
        { status: 400 }
      );
    }

    // No mail service is connected, so do not pretend the message was sent.
    // The contact page now opens the visitor's email app instead.
    return NextResponse.json(
      {
        success: false,
        error: "This site cannot send email. Please write to zorodev.exe@gmail.com.",
      },
      { status: 501 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process contact submission." },
      { status: 500 }
    );
  }
}
