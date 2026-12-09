import logging
import smtplib
from email.message import EmailMessage

import httpx

from app.config import settings


logger = logging.getLogger(__name__)


def send_registration_confirmation_email(
    to_email: str,
    participant_name: str,
    event_title: str,
    event_date: str,
    event_time: str,
    venue: str,
    ticket_name: str,
    registration_code: str,
    organization_name: str,
) -> bool:
    """
    Sends a registration confirmation email via Resend HTTPS API (when RESEND_API_KEY is set)
    or SMTP settings from .env. When neither is configured, logs the confirmation email
    cleanly and returns False without failing registration.
    """
    subject = f"Registration Confirmed: {event_title} ({registration_code})"
    plain_body = (
        f"Hi {participant_name or 'Participant'},\n\n"
        f"Your free registration for {event_title} (hosted by {organization_name}) is confirmed.\n\n"
        f"Registration ID: {registration_code}\n"
        f"Ticket Category: {ticket_name}\n"
        f"Date: {event_date}\n"
        f"Time: {event_time}\n"
        f"Venue / Link: {venue}\n\n"
        f"Please keep your Registration ID handy for check-in.\n"
    )
    html_body = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 8px;">
      <p style="font-size: 13px; color: #64748b; margin: 0 0 8px;">{organization_name}</p>
      <h2 style="margin: 0 0 16px; font-size: 20px;">Registration Confirmed</h2>
      <p style="margin: 0 0 16px; line-height: 1.5;">Hi {participant_name or 'Participant'}, your seat for <strong>{event_title}</strong> is confirmed.</p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; background: #f8fafc; border-radius: 6px;">
        <tr><td style="padding: 10px 12px; color: #475569; font-size: 14px;">Registration ID</td><td style="padding: 10px 12px; font-weight: 600; font-family: monospace;">{registration_code}</td></tr>
        <tr><td style="padding: 10px 12px; color: #475569; font-size: 14px;">Ticket Category</td><td style="padding: 10px 12px; font-weight: 600;">{ticket_name} (Free)</td></tr>
        <tr><td style="padding: 10px 12px; color: #475569; font-size: 14px;">Date & Time</td><td style="padding: 10px 12px;">{event_date} &middot; {event_time}</td></tr>
        <tr><td style="padding: 10px 12px; color: #475569; font-size: 14px;">Venue / Link</td><td style="padding: 10px 12px;">{venue}</td></tr>
      </table>
      <p style="font-size: 13px; color: #64748b; margin: 0;">Keep this Registration ID for event check-in.</p>
    </div>
    """

    if settings.RESEND_API_KEY:
        try:
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": f"{settings.SMTP_FROM_NAME} <{settings.RESEND_FROM_EMAIL}>",
                    "to": [to_email],
                    "subject": subject,
                    "html": html_body,
                    "text": plain_body,
                },
                timeout=10.0,
            )
            if 200 <= resp.status_code < 300:
                return True
            logger.warning(
                "Resend API returned %s when emailing %s: %s",
                resp.status_code,
                to_email,
                resp.text,
            )
            return False
        except Exception as exc:
            logger.warning("Failed to send Resend confirmation email to %s: %s", to_email, exc)
            return False

    if not settings.SMTP_HOST:
        logger.info(
            "[DEV EMAIL LOG] To=%s | Subject=%s | Code=%s",
            to_email,
            subject,
            registration_code,
        )
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = to_email
    msg.set_content(plain_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            server.ehlo()
            if settings.SMTP_PORT in (587, 2525):
                server.starttls()
                server.ehlo()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("Failed to send confirmation email to %s: %s", to_email, exc)
        return False
