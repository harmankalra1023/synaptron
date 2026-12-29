import nodemailer from "nodemailer";
import { Resend } from "resend";
import { getAppUrl, OWNER_EMAIL } from "@/lib/env";
import type { SkunkworksPayload, SubmissionType, UnchartedPayload } from "@/lib/types";

export interface SendSubmissionEmailInput {
  submissionId: string;
  type: SubmissionType;
  userName: string;
  userEmail: string;
  payload: UnchartedPayload | SkunkworksPayload;
}

export interface MailResult {
  sent: boolean;
  provider?: "smtp" | "resend";
  reason?: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderField(label: string, value?: string, isUrl = false): string {
  const safeVal = value?.trim() ? value.trim() : "—";
  const rendered =
    isUrl && value?.trim()
      ? `<a href="${escapeHtml(value.trim())}" style="color:#00D9FF;text-decoration:underline;">${escapeHtml(value.trim())}</a>`
      : escapeHtml(safeVal).replace(/\n/g, "<br/>");

  return `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #1C204A;color:#9AA4C7;font-size:13px;width:190px;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #1C204A;color:#F4F7FF;font-size:14px;vertical-align:top;">${rendered}</td>
    </tr>
  `;
}

function buildEmailContent(input: SendSubmissionEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const adminUrl = `${getAppUrl()}/admin`;
  const isUncharted = input.type === "uncharted";

  let subject = "";
  let rowsHtml = "";
  let textLines: string[] = [];

  if (isUncharted) {
    const p = input.payload as UnchartedPayload;
    subject = `[Synaptron Uncharted] New Research: ${p.title}`;
    rowsHtml = [
      renderField("1. Research Title", p.title),
      renderField("2. Author", p.author),
      renderField("3. Co-author(s)", p.coAuthors || "None"),
      renderField("4. Date", p.date),
      renderField("5. Status", p.researchStatus),
      renderField("6. Short Summary", p.summary),
      renderField("7. Link", p.link, true),
    ].join("");
    textLines = [
      `New Uncharted Research Submission`,
      `Submission ID: ${input.submissionId}`,
      `Submitted by: ${input.userName} (${input.userEmail})`,
      ``,
      `1. Title of research: ${p.title}`,
      `2. Author: ${p.author}`,
      `3. Co-author(s): ${p.coAuthors || "None"}`,
      `4. Date: ${p.date}`,
      `5. Status: ${p.researchStatus}`,
      `6. Short summary: ${p.summary}`,
      `7. Link: ${p.link}`,
    ];
  } else {
    const p = input.payload as SkunkworksPayload;
    subject = `[Synaptron Skunkworks] New Robotics Idea: ${p.ideaPitch}`;
    rowsHtml = [
      renderField("1. Idea Pitch", p.ideaPitch),
      renderField("2. Problem Statement", p.problemStatement),
      renderField("3. How It Works", p.howItWorks),
      renderField("4. Tinkercad Project", p.tinkercadUrl || "Not provided", Boolean(p.tinkercadUrl)),
      renderField("5. Rough Hardware", p.roughHardware),
      renderField("6. Required Fund / Components", p.requiredFund || "None specified"),
    ].join("");
    textLines = [
      `New Skunkworks Robotics Idea Submission`,
      `Submission ID: ${input.submissionId}`,
      `Submitted by: ${input.userName} (${input.userEmail})`,
      ``,
      `1. Idea pitch: ${p.ideaPitch}`,
      `2. Problem statement: ${p.problemStatement}`,
      `3. How it works: ${p.howItWorks}`,
      `4. Tinkercad URL: ${p.tinkercadUrl || "Not provided"}`,
      `5. Rough hardware: ${p.roughHardware}`,
      `6. Required fund / components: ${p.requiredFund || "None specified"}`,
    ];
  }

  textLines.push(``, `Review & Award SynapStars: ${adminUrl}`);

  const html = `
  <!doctype html>
  <html>
    <body style="margin:0;padding:24px;background-color:#040316;font-family:Inter,system-ui,-apple-system,sans-serif;color:#F4F7FF;">
      <div style="max-width:640px;margin:0 auto;background:#0B0A2B;border:1px solid rgba(0,217,255,0.28);border-radius:16px;overflow:hidden;">
        <div style="padding:22px 24px;background:linear-gradient(135deg,rgba(0,217,255,0.16),rgba(177,43,255,0.16));border-bottom:1px solid #1C204A;">
          <p style="margin:0;font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#00D9FF;">Synaptron · IIIT Raichur</p>
          <h1 style="margin:6px 0 0;font-size:20px;color:#F4F7FF;">
            ${isUncharted ? "New Uncharted Research Submission" : "New Skunkworks Robotics Idea"}
          </h1>
          <p style="margin:6px 0 0;font-size:13px;color:#9AA4C7;">
            Submitted by <strong style="color:#F4F7FF;">${escapeHtml(input.userName)}</strong> (${escapeHtml(input.userEmail)})
          </p>
        </div>

        <table style="width:100%;border-collapse:collapse;">
          ${rowsHtml}
          ${renderField("Submission ID", input.submissionId)}
        </table>

        <div style="padding:20px 24px;text-align:center;">
          <a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:linear-gradient(135deg,#00D9FF,#B12BFF);color:#040316;font-weight:700;text-decoration:none;font-size:14px;">
            Review &amp; Award SynapStars
          </a>
          <p style="margin:12px 0 0;font-size:12px;color:#6B7499;">
            Open the owner console at ${escapeHtml(adminUrl)}
          </p>
        </div>
      </div>
    </body>
  </html>`;

  return {
    subject,
    html,
    text: textLines.join("\n"),
  };
}

export async function sendSubmissionNotification(
  input: SendSubmissionEmailInput
): Promise<MailResult> {
  const { subject, html, text } = buildEmailContent(input);

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || "465");
  const resendKey = process.env.RESEND_API_KEY?.trim();

  // Option 1: Gmail SMTP via Nodemailer
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: `"Synaptron IIITR" <${smtpUser}>`,
        to: OWNER_EMAIL,
        replyTo: input.userEmail,
        subject,
        text,
        html,
      });
      return { sent: true, provider: "smtp" };
    } catch (error) {
      console.warn(
        "[mailer] SMTP dispatch failed; submission remains saved in Firestore:",
        error instanceof Error ? error.message : String(error)
      );
      return { sent: false, provider: "smtp", reason: "SMTP delivery failed" };
    }
  }

  // Option 2: Resend drop-in
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      const from =
        process.env.RESEND_FROM?.trim() ||
        "Synaptron IIITR <onboarding@resend.dev>";
      const res = await resend.emails.send({
        from,
        to: [OWNER_EMAIL],
        replyTo: input.userEmail,
        subject,
        html,
        text,
      });
      if (res.error) {
        console.warn(
          "[mailer] Resend dispatch error; submission remains saved in Firestore:",
          res.error.message
        );
        return { sent: false, provider: "resend", reason: res.error.message };
      }
      return { sent: true, provider: "resend" };
    } catch (error) {
      console.warn(
        "[mailer] Resend dispatch failed; submission remains saved in Firestore:",
        error instanceof Error ? error.message : String(error)
      );
      return { sent: false, provider: "resend", reason: "Resend delivery failed" };
    }
  }

  console.warn(
    `[mailer] Email env vars not configured (SMTP_USER/SMTP_PASS or RESEND_API_KEY). Submission ${input.submissionId} saved to Firestore and visible in /admin.`
  );
  return { sent: false, reason: "Email provider not configured" };
}
