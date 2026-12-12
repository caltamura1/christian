# Free public certificate for the apex and www (imported: already ISSUED).
# ACM renews it automatically ~60 days before expiry, by re-checking the
# validation CNAMEs below. Delete those records and renewal fails.

resource "aws_acm_certificate" "site" {
  domain_name               = var.domain_name
  subject_alternative_names = ["www.${var.domain_name}"]
  validation_method         = "DNS"
  key_algorithm             = "RSA_2048"

  lifecycle {
    create_before_destroy = true # if ever replaced, new cert first, then swap
  }
}

# One CNAME per name on the certificate. The records already exist (the
# console's "Create records in Route 53" made them). allow_overwrite = true
# makes Terraform UPSERT the identical values and take ownership, instead of
# failing with "record already exists".
resource "aws_route53_record" "certificate_validation" {
  for_each = {
    for o in aws_acm_certificate.site.domain_validation_options : o.domain_name => o
  }

  zone_id         = aws_route53_zone.main.zone_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  ttl             = 300
  records         = [each.value.resource_record_value]
  allow_overwrite = true
}

# Not an AWS object: a wait. Terraform blocks here until the certificate is
# ISSUED, so CloudFront never gets an unusable certificate. With your
# already-issued certificate it returns immediately.
resource "aws_acm_certificate_validation" "site" {
  certificate_arn         = aws_acm_certificate.site.arn
  validation_record_fqdns = [for r in aws_route53_record.certificate_validation : r.fqdn]
}
