# Private origin bucket. Nobody reads it directly: CloudFront fetches objects
# with SigV4-signed requests (OAC), and the bucket policy trusts only those.

resource "aws_s3_bucket" "site" {
  # Bucket names are global across ALL AWS accounts: if this one is taken,
  # the apply fails with BucketAlreadyExists and a different name is needed.
  bucket = "twt-site-tallwalltech-s3"
}

# Belt and braces: even a mistaken public policy or ACL is refused.
# OAC access isn't "public", so this never gets in CloudFront's way.
resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ACLs off: access is decided by policies only.
resource "aws_s3_bucket_ownership_controls" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256" # SSE-S3: free; KMS would add cost + key policies
    }
  }
}

# Undo button: a bad deploy (sync --delete) can be rolled back from versions.
resource "aws_s3_bucket_versioning" "site" {
  bucket = aws_s3_bucket.site.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Old versions cost storage: keep 30 days of rollback, then delete.
resource "aws_s3_bucket_lifecycle_configuration" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    id     = "expire-old-versions"
    status = "Enabled"

    filter {} # whole bucket

    noncurrent_version_expiration {
      noncurrent_days = 30
    }

    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }

  depends_on = [aws_s3_bucket_versioning.site]
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        # The CloudFront SERVICE principal matches every customer's
        # distribution. AWS:SourceArn (sent with every OAC-signed request)
        # narrows it to ours. GetObject only: no listing, no writing.
        Sid       = "AllowCloudFrontRead"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.site.arn}/*"
        Condition = { StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.site.arn } }
      },
      {
        # Explicit Deny beats every Allow, admin included: no plain-HTTP access.
        # Two resources = bucket-level and object-level actions.
        Sid       = "DenyInsecureTransport"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource  = [aws_s3_bucket.site.arn, "${aws_s3_bucket.site.arn}/*"]
        Condition = { Bool = { "aws:SecureTransport" = "false" } }
      }
    ]
  })

  # A policy naming a principal can be refused while the public access block
  # is still being applied; order them explicitly.
  depends_on = [aws_s3_bucket_public_access_block.site]
}
