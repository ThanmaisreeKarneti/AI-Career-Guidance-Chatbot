# backend/email_utils.py
from fastapi import BackgroundTasks
import smtplib
from email.mime.text import MIMEText

# 📨 Function to send reminder emails
def send_email_reminder(user_id: int, skill: str):
    sender_email = "your_email@example.com"         # change this
    sender_password = "your_email_password"         # change this
    recipient_email = "recipient@example.com"       # (fetch from DB ideally)

    subject = f"Reminder: Continue your {skill} learning!"
    body = f"Hey there 👋\n\nYou haven't updated your {skill} progress in a while. Let's get back on track!"

    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = recipient_email

    try:
        with smtplib.SMTP("smtp.gmail.com", 587) as server:
            server.starttls()
            server.login(sender_email, sender_password)
            server.sendmail(sender_email, recipient_email, msg.as_string())
        print(f"✅ Reminder sent to {recipient_email}")
    except Exception as e:
        print(f"❌ Failed to send email: {e}")
