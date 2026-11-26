
import { NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(request: Request) {
  try {
    // Read email configuration
    const apiKey = process.env.RESEND_API_KEY;
    const receiverEmail = process.env.CONTACT_EMAIL_TO;
    const senderEmail = process.env.CONTACT_EMAIL_FROM;

    if (!apiKey || !receiverEmail || !senderEmail) {
      console.error("Missing Resend configuration");

      return NextResponse.json(
        { error: "Email service is not configured." },
        { status: 500 }
      );
    }

    // Get form data
    const body = await request.json();

    const firstName =
      typeof body.firstName === "string"
        ? body.firstName.trim()
        : "";

    const lastName =
      typeof body.lastName === "string"
        ? body.lastName.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim()
        : "";

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    // Validate required fields
    if (
      !firstName ||
      !email ||
      !message ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Please enter valid contact details." },
        { status: 400 }
      );
    }

    // Limit field lengths
    if (
      firstName.length > 100 ||
      lastName.length > 100 ||
      email.length > 254 ||
      message.length > 5000
    ) {
      return NextResponse.json(
        { error: "One or more fields are too long." },
        { status: 400 }
      );
    }

    // Send email using Resend
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: senderEmail,
      to: [receiverEmail],
      replyTo: email,
      subject: "New Contact Enquiry - Kerala Explorer",
      text: `
New Contact Form Submission

First Name: ${firstName}
Last Name: ${lastName || "Not provided"}
Email: ${email}

Message:
${message}
      `,
    });

   if (error) {
  console.error("Resend error:", {
    statusCode: error.statusCode,
    name: error.name,
    message: error.message,
  });

  return NextResponse.json(
    {
      error: "Failed to send email. Check the server terminal for details.",
    },
    { status: 500 }
  );
}

    // Success response
    return NextResponse.json(
      {
        success: true,
        message: "Your message has been sent successfully.",
        id: data?.id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Contact API error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
