"""Website contact form handler.

Invoked by API Gateway (HTTP API, payload v2) behind CloudFront /api/contact.
Validates the submission, then emails it to the site owner through SES.
The visitor's address goes in Reply-To, so replying in the inbox reaches them.
"""

import base64
import json
import os
import re

import boto3

ses = boto3.client("sesv2")

FROM_ADDRESS = os.environ["FROM_ADDRESS"]
TO_ADDRESS = os.environ["TO_ADDRESS"]
ALLOWED_ORIGIN = os.environ["ALLOWED_ORIGIN"]
SITE_NAME = os.environ.get("SITE_NAME", "website")

MAX_NAME = 100
MAX_EMAIL = 254  # RFC 5321 limit
MAX_MESSAGE = 5000
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def respond(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Cache-Control": "no-store"},
        "body": json.dumps(body),
    }


def lambda_handler(event, context):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}

    # Browsers always send Origin on a fetch() POST. Not a security boundary
    # (scripts can fake it) but it filters drive-by traffic to the raw API URL.
    origin = headers.get("origin", "")
    if origin not in (ALLOWED_ORIGIN, ALLOWED_ORIGIN.replace("https://", "https://www.")):
        return respond(403, {"ok": False, "error": "Forbidden"})

    raw = event.get("body") or ""
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode("utf-8", errors="replace")
    try:
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError
    except ValueError:
        return respond(400, {"ok": False, "error": "Invalid request"})

    # Honeypot: a field hidden from humans. Bots fill every field. Pretend
    # success so they don't learn to skip it.
    if str(data.get("website", "")).strip():
        print(json.dumps({"result": "honeypot"}))
        return respond(200, {"ok": True})

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip()
    message = str(data.get("message", "")).strip()

    # Newlines in name/email could inject extra email headers; reject them.
    errors = []
    if not name or len(name) > MAX_NAME or "\n" in name or "\r" in name:
        errors.append("name")
    if len(email) > MAX_EMAIL or "\n" in email or "\r" in email or not EMAIL_RE.match(email):
        errors.append("email")
    if not message or len(message) > MAX_MESSAGE:
        errors.append("message")
    if errors:
        return respond(400, {"ok": False, "error": "Please check: " + ", ".join(errors)})

    try:
        ses.send_email(
            FromEmailAddress=f"{SITE_NAME} contact form <{FROM_ADDRESS}>",
            Destination={"ToAddresses": [TO_ADDRESS]},
            ReplyToAddresses=[email],
            Content={
                "Simple": {
                    "Subject": {"Data": f"[{SITE_NAME}] Message from {name}"},
                    "Body": {
                        "Text": {
                            "Data": f"Name: {name}\nEmail: {email}\n\n{message}\n"
                        }
                    },
                }
            },
        )
    except Exception as exc:  # log the reason, never leak it to the client
        print(json.dumps({"result": "ses_error", "error": type(exc).__name__, "detail": str(exc)}))
        return respond(502, {"ok": False, "error": "Could not send right now. Please try again later."})

    # Metadata only: the message content stays out of the logs.
    print(json.dumps({"result": "sent", "message_length": len(message)}))
    return respond(200, {"ok": True})
