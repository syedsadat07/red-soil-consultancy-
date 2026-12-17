// Email notifications. Every message is logged first; a missing or failing
// provider never blocks an enquiry from being saved.
import "server-only";
import { query } from "./db";

export async function notify(to: string, subject: string, body: string, leadId: number | null = null) {
  if (!to) return;
  try {
    const [row] = await query<{ id: number }>(
      "INSERT INTO notifications (lead_id, recipient, subject, body, status) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [leadId, to, subject, body, process.env.SMTP_HOST ? "queued" : "not_configured"],
    );
    if (!process.env.SMTP_HOST) return;
    try {
      const nodemailer = (await import("nodemailer")).default;
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
        connectionTimeout: 8000,
      });
      await transport.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text: body });
      await query("UPDATE notifications SET status = 'sent' WHERE id = $1", [row.id]);
    } catch (err) {
      await query("UPDATE notifications SET status = 'failed', error = $2 WHERE id = $1", [row.id, String(err).slice(0, 500)]);
    }
  } catch (err) {
    console.error("notification log failed", err);
  }
}
