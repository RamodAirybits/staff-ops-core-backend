import nodemailer from "nodemailer";
import { env } from "../config/env";

let transporter: nodemailer.Transporter | null = null;

async function createTransporter(): Promise<nodemailer.Transporter | null> {
  if (env.smtp.host && env.smtp.port) {
    return nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }

  // In production, SMTP must be configured — fall back is not acceptable
  if (env.isProduction) {
    console.warn(
      "[Mailer] WARNING: SMTP credentials are not configured in production. " +
      "Email sending is DISABLED. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in your .env."
    );
    return null;
  }

  // Development fallback: use Ethereal test account
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log("[Mailer] No SMTP credentials — using Ethereal test account for development.");
    return nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  } catch (error: any) {
    console.warn("[Mailer] Failed to create Ethereal test account. Email sending disabled:", error.message);
    return null;
  }
}

// Initialise on startup (non-blocking)
createTransporter()
  .then(t => { transporter = t; })
  .catch(err => console.error("[Mailer] Initialisation error:", err));

export const sendTaskAssignmentEmail = async (
  to: string,
  taskTitle: string,
  projectName: string
): Promise<void> => {
  if (!transporter) {
    transporter = await createTransporter();
  }
  if (!transporter) {
    console.warn("[Mailer] Email not sent — no transporter configured.");
    return;
  }

  try {
    const info = await transporter.sendMail({
      from: '"Staff Ops" <no-reply@staffops.com>',
      to,
      subject: `New Task Assigned: ${taskTitle}`,
      text: `You have been assigned a new task: "${taskTitle}" in project "${projectName}".`,
      html: `<b>You have been assigned a new task: "${taskTitle}"</b><p>Project: ${projectName}</p>`,
    });

    console.log("[Mailer] Message sent:", info.messageId);

    // Only show preview URL in development
    if (!env.isProduction) {
      console.log("[Mailer] Preview URL:", nodemailer.getTestMessageUrl(info));
    }
  } catch (error) {
    console.error("[Mailer] Error sending email:", error);
  }
};
