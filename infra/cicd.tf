# GitHub Actions -> AWS with no stored keys.
# 1. The workflow asks GitHub for a signed OIDC token (JWT) describing the run
#    (repo, branch, ...).
# 2. sts:AssumeRoleWithWebIdentity sends it to AWS. STS checks the signature
#    against this OIDC provider, then the claims against the trust policy.
# 3. STS returns ~1 hour credentials for the deploy role.

# One provider per issuer URL per account. If another project already created
# it, import it instead (import ID = the provider's ARN).
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"] # the "aud" claim configure-aws-credentials requests
}

resource "aws_iam_role" "site_deploy" {
  name                 = "twt-site-deploy"
  description          = "GitHub Actions: sync the site to S3 and invalidate CloudFront"
  max_session_duration = 3600

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          # Exact match: only pushes/dispatches on this repo's main branch.
          # PRs, forks, tags and other branches carry a different "sub" claim.
          "token.actions.githubusercontent.com:sub" = "repo:${var.github_repository}:ref:refs/heads/${var.github_branch}"
        }
      }
    }]
  })
}

# Least privilege: content only. The pipeline cannot change infrastructure.
resource "aws_iam_role_policy" "site_deploy" {
  name = "deploy-site"
  role = aws_iam_role.site_deploy.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ListBucket" # sync compares remote vs local, so it must list
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = aws_s3_bucket.site.arn
      },
      {
        Sid      = "WriteObjects" # upload changed files; --delete removes stale ones
        Effect   = "Allow"
        Action   = ["s3:PutObject", "s3:DeleteObject"]
        Resource = "${aws_s3_bucket.site.arn}/*"
      },
      {
        Sid      = "InvalidateCache"
        Effect   = "Allow"
        Action   = "cloudfront:CreateInvalidation"
        Resource = aws_cloudfront_distribution.site.arn
      }
    ]
  })
}
