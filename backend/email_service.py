import os
import smtplib
from email.message import EmailMessage
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv

load_dotenv()

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", 465))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")

def send_onboarding_email(to_email: str, first_name: str, last_name: str, username: str, temporary_password: str):
    """
    Sends a formal Quantem branded onboarding email with a temporary password.
    Falls back to console print if SMTP credentials are not configured.
    """
    subject = "Welcome to the Quantem Client Portal"
    
    html_content = f"""
    <html>
        <body style="font-family: Arial, sans-serif; color: #1a1a1a; line-height: 1.6;">
            <div style="max-w-md: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #ef4444; padding: 24px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px; text-transform: uppercase;">Quantem</h1>
                </div>
                <div style="padding: 32px;">
                    <p>Dear {first_name or 'Client'},</p>
                    <p>An administrator has provisioned an account for you on the Quantem Client Portal.</p>
                    <p>Please use the temporary credentials below to access the platform. Upon your first login, you will be required to set a permanent password.</p>
                    
                    <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; margin: 24px 0;">
                        <p style="margin: 0 0 8px 0;"><strong>Username:</strong> {username}</p>
                        <p style="margin: 0;"><strong>Temporary Password:</strong> {temporary_password}</p>
                    </div>
                    
                    <p>You can access the portal by visiting: <a href="http://localhost:3000/login" style="color: #ef4444; font-weight: bold; text-decoration: none;">Quantem Client Portal</a></p>
                    
                    <p style="margin-top: 32px; color: #64748b; font-size: 14px;">If you have any issues accessing your account, please contact the Quantem administration team.</p>
                </div>
                <div style="background-color: #f8fafc; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="margin: 0; color: #94a3b8; font-size: 12px; letter-spacing: 2px; text-transform: uppercase;">Secure Project Interface</p>
                </div>
            </div>
        </body>
    </html>
    """

    if not SMTP_USER or not SMTP_PASS:
        print("\n" + "="*50)
        print(f"MOCK EMAIL SENT TO: {to_email}")
        print(f"SUBJECT: {subject}")
        print(f"USERNAME: {username} | TEMP PASS: {temporary_password}")
        print("Set SMTP_USER and SMTP_PASS env vars to send real emails.")
        print("="*50 + "\n")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"Quantem Portal <{SMTP_USER}>"
        msg["To"] = to_email

        part = MIMEText(html_content, "html")
        msg.attach(part)

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
        return True
    except Exception as e:
        print(f"Failed to send email to {to_email}: {str(e)}")
        return False
