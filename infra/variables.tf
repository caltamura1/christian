variable "aws_profile" {
  type        = string
  description = "Local AWS CLI profile NAME (not an ARN). null = use AWS_PROFILE / the default profile."
  default     = null
}

variable "aws_account_id" {
  type        = string
  description = "The account being used to deploy the resources in AWS"

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "aws_account_id must be the 12-digit AWS account ID."
  }
}

variable "domain_name" {
  type        = string
  description = "Apex domain. Example: tallwall.tech"
}

############################################################
# IDs of resources built by hand in phase 1 that Terraform
# ADOPTS (imports.tf) instead of recreating.
############################################################

variable "hosted_zone_id" {
  type        = string
  description = "Existing Route 53 hosted zone ID (Route 53 > Hosted zones). Example: Z0123456789ABCDEFGHIJ"
}

variable "certificate_arn" {
  type        = string
  description = "Existing, ISSUED ACM certificate ARN in us-east-1 (covers apex + www)."
}

variable "budget_name" {
  type        = string
  description = "Name of the budget created in phase 1 (Billing > Budgets)."
}

############################################################
# Records copied from Namecheap
############################################################

variable "reflect_target" {
  type        = string
  description = "Firebase Hosting target for reflect.<domain>. Example: reflect-adddc.web.app"
}

variable "pal_initial_ip" {
  type        = string
  description = <<-EOT
    Home IP for pal.<domain>. Only used when the record is first created:
    after that a DDNS updater owns the value and Terraform ignores changes
    (lifecycle.ignore_changes in dns.tf). Set to null to not manage pal.
  EOT
  default     = null
}

############################################################
# CI/CD
############################################################

variable "github_repository" {
  type        = string
  description = "owner/repo allowed to deploy through OIDC. Example: caltamura1/christian"
}

variable "github_branch" {
  type        = string
  description = "Only workflow runs on this branch can assume the deploy role."
  default     = "main"
}

############################################################
# Budget
############################################################

variable "budget_email" {
  type        = string
  description = "Address for budget alerts."
}

variable "monthly_budget_usd" {
  type        = number
  description = "Monthly spend that triggers alerts."
  default     = 5
}

############################################################
# Contact form
############################################################

variable "contact_recipient_email" {
  type        = string
  description = "Inbox that receives contact form messages. Must be verified in SES (a verification email is sent on first apply)."
}

###########################################################
# Firebase W4D Records
############################################################

variable "firebase_w4d_cname" {
  type = string
  description = "CNAME record for Whats for Dinner app in Firestore"
}

variable "firebase_w4d_txt" {
  type = string
  description = "TXT record for Whats for Dinner app in Firestore"
}

variable "firebase_w4d_mint_cert" {
  type = string
  description = "TXT certificate record."
}