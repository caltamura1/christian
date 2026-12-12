############################################################
# Contact form: browser -> CloudFront /api/contact -> API Gateway -> Lambda -> SES -> your inbox
############################################################

locals {
  contact_from_address = "contact@${var.domain_name}"
}

############################################################
# SES: permission to send AS the domain
############################################################

# Domain identity with Easy DKIM. SES generates a 2048-bit key pair and signs
# every message; receivers fetch the public key through the 3 CNAMEs below.
# DKIM signed by tallwall.tech = DMARC alignment = Gmail trusts the mail.
resource "aws_sesv2_email_identity" "domain" {
  email_identity = var.domain_name
}

# count, not for_each: the tokens are only known after SES creates the
# identity, and for_each keys must be known at plan time. There are always 3.
resource "aws_route53_record" "ses_dkim" {
  count = 3

  zone_id = aws_route53_zone.main.zone_id
  name    = "${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.domain_name}"
  type    = "CNAME"
  ttl     = 300
  records = ["${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}

# The recipient. New SES accounts are in the SANDBOX: they may only send TO
# verified addresses. You only ever mail yourself, so that's never a limit.
# Creating this sends a verification email: click the link once.
resource "aws_sesv2_email_identity" "recipient" {
  email_identity = var.contact_recipient_email
}

############################################################
# Lambda: validates the submission and sends the email
############################################################

# Terraform zips the code; source_code_hash changes when the code does, so
# `terraform apply` redeploys the function only after real edits.
data "archive_file" "contact" {
  type        = "zip"
  source_file = "${path.module}/lambda/contact/handler.py"
  output_path = "${path.module}/.build/contact.zip"
}

# Created before the function so Lambda doesn't auto-create one with
# infinite retention.
resource "aws_cloudwatch_log_group" "contact" {
  name              = "/aws/lambda/twt-contact-form"
  retention_in_days = 14
}

resource "aws_iam_role" "contact" {
  name        = "twt-contact-form"
  description = "Lambda execution role for the website contact form"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy" "contact" {
  name = "send-contact-email"
  role = aws_iam_role.contact.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "WriteLogs"
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.contact.arn}:*"
      },
      {
        # SES authorizes a send against both identities involved.
        # The condition pins the From address: even if the function were
        # abused, it can only send as contact@ and only to your verified inbox.
        Sid    = "SendAsContactOnly"
        Effect = "Allow"
        Action = "ses:SendEmail"
        Resource = [
          aws_sesv2_email_identity.domain.arn,
          aws_sesv2_email_identity.recipient.arn,
        ]
        Condition = {
          StringEquals = { "ses:FromAddress" = local.contact_from_address }
        }
      }
    ]
  })
}

resource "aws_lambda_function" "contact" {
  function_name    = "twt-contact-form"
  description      = "Website contact form: validate and email via SES"
  role             = aws_iam_role.contact.arn
  runtime          = "python3.13"
  architectures    = ["arm64"] # Graviton: cheaper per ms
  handler          = "handler.lambda_handler"
  filename         = data.archive_file.contact.output_path
  source_code_hash = data.archive_file.contact.output_base64sha256
  memory_size      = 128
  timeout          = 10

  environment {
    variables = {
      FROM_ADDRESS   = local.contact_from_address
      TO_ADDRESS     = var.contact_recipient_email
      ALLOWED_ORIGIN = "https://${var.domain_name}"
      SITE_NAME      = var.domain_name
    }
  }

  depends_on = [aws_cloudwatch_log_group.contact, aws_iam_role_policy.contact]
}

############################################################
# API Gateway (HTTP API): the endpoint CloudFront forwards to
############################################################

resource "aws_apigatewayv2_api" "contact" {
  name          = "twt-contact-api"
  description   = "Contact form endpoint (reached through CloudFront /api/*)"
  protocol_type = "HTTP"
  # No CORS config: the browser calls tallwall.tech/api/contact (same origin).
}

# AWS_PROXY: the whole HTTP request is handed to Lambda as one event
# (payload v2), and Lambda's return value becomes the HTTP response.
resource "aws_apigatewayv2_integration" "contact" {
  api_id                 = aws_apigatewayv2_api.contact.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.contact.invoke_arn
  payload_format_version = "2.0"
}

# CloudFront forwards the full path, so the route includes /api.
resource "aws_apigatewayv2_route" "contact" {
  api_id    = aws_apigatewayv2_api.contact.id
  route_key = "POST /api/contact"
  target    = "integrations/${aws_apigatewayv2_integration.contact.id}"
}

# $default stage = no stage prefix in the URL. Throttling rejects floods
# with 429 BEFORE Lambda runs, so abuse costs (almost) nothing.
resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.contact.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_rate_limit  = 1 # requests/second, steady state
    throttling_burst_limit = 5 # short bursts allowed
  }
}

# Resource-based policy on the function: lets API Gateway (this API only)
# invoke it. Without this, the integration gets AccessDenied.
resource "aws_lambda_permission" "contact_api" {
  statement_id  = "AllowApiGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.contact.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.contact.execution_arn}/*/*/api/contact"
}
