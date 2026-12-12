# The three GitHub repo variables the workflow needs
# (repo > Settings > Secrets and variables > Actions > Variables).

output "github_var_AWS_DEPLOY_ROLE_ARN" {
  value = aws_iam_role.site_deploy.arn
}

output "github_var_SITE_BUCKET" {
  value = aws_s3_bucket.site.bucket
}

output "github_var_CLOUDFRONT_DISTRIBUTION_ID" {
  value = aws_cloudfront_distribution.site.id
}

# Useful for testing and reference

output "cloudfront_domain_name" {
  description = "Test before DNS: https://<this>/"
  value       = aws_cloudfront_distribution.site.domain_name
}

output "name_servers" {
  description = "Must match what Namecheap (or later Squarespace) lists for the domain."
  value       = aws_route53_zone.main.name_servers
}

output "contact_api_endpoint" {
  description = "Raw API Gateway URL (the site calls https://<domain>/api/contact through CloudFront instead)."
  value       = aws_apigatewayv2_api.contact.api_endpoint
}
