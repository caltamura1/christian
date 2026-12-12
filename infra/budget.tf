# Imported from phase 1. Alerts only: a budget never stops anything.
resource "aws_budgets_budget" "monthly" {
  name         = var.budget_name
  budget_type  = "COST"
  limit_amount = format("%.1f", var.monthly_budget_usd) # AWS stores e.g. "5.0"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  # Credits excluded: otherwise credits cancel usage, spend reads $0 and the
  # alerts never fire (the "untick Credits" choice from phase 1).
  cost_types {
    include_credit = false
  }

  dynamic "notification" {
    for_each = [50, 80, 100]
    content {
      comparison_operator        = "GREATER_THAN"
      threshold                  = notification.value
      threshold_type             = "PERCENTAGE"
      notification_type          = "ACTUAL"
      subscriber_email_addresses = [var.budget_email]
    }
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.budget_email]
  }
}
