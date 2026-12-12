# AWS-managed policies, looked up by name rather than hard-coded IDs.
data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

data "aws_cloudfront_response_headers_policy" "security_headers" {
  name = "Managed-SecurityHeadersPolicy" # HSTS, nosniff, X-Frame-Options, Referrer-Policy
}

# Origin Access Control: CloudFront signs every origin request (SigV4) as
# this OAC; the bucket policy accepts only those signed requests.
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "twt-site-oac"
  description                       = "CloudFront to the private site bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Viewer-request function (runs at the edge, before the cache).
# S3 behind OAC is a pure key/value store: "/dnd/" is not a key.
#   /dnd/        -> internal rewrite to /dnd/index.html (URL unchanged)
#   /dnd         -> 301 to /dnd/ so relative links resolve under /dnd/
#   /css/a.css   -> untouched
resource "aws_cloudfront_function" "index_rewrite" {
  name    = "twt-index-rewrite"
  runtime = "cloudfront-js-2.0"
  comment = "Directory index rewrite + trailing-slash redirect"
  publish = true # publish to LIVE; only LIVE can be associated
  code    = file("${path.module}/functions/index-rewrite.js")
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  comment             = "twt-site-cf"
  aliases             = [var.domain_name, "www.${var.domain_name}"]
  default_root_object = "index.html"
  is_ipv6_enabled     = true # needed for the AAAA alias records
  http_version        = "http2and3"
  price_class         = "PriceClass_100" # North America + Europe: cheapest
  tags = {
    Name = "twt-site-cf"
  }

  origin {
    origin_id                = "s3-site"
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name # REST endpoint, never s3-website
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  default_cache_behavior {
    target_origin_id           = "s3-site"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = data.aws_cloudfront_response_headers_policy.security_headers.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }

  viewer_certificate {
    # Referencing the VALIDATION resource (not the certificate) makes
    # CloudFront wait until the certificate is ISSUED.
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only" # dedicated IPs cost $600/month
    minimum_protocol_version = "TLSv1.2_2021"
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }
}
