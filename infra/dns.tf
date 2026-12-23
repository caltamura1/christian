############################################################
# Hosted zone (imported)
############################################################

resource "aws_route53_zone" "main" {
  name = var.domain_name

  # Console-created zones have an empty comment; the provider's default is
  # "Managed by Terraform". Matching the console avoids a pointless update.
  comment = ""

  lifecycle {
    prevent_destroy = true # destroying it = new nameservers = redo Step 10
  }
}

############################################################
# Email: ImprovMX forwarding (imported)
############################################################

# Both MX hosts live in ONE record set: Route 53 stores all values for a
# given name + type together. Lower number = tried first.
resource "aws_route53_record" "mx" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "MX"
  ttl     = 300
  records = [
    "10 mx1.improvmx.com",
    "20 mx2.improvmx.com",
  ]
}

# SPF: which servers may send mail AS this domain (ImprovMX forwards do).
# All apex TXT values share one record set; add others to this list.
# Terraform adds the quotes Route 53 requires.
resource "aws_route53_record" "apex_txt" {
  zone_id = aws_route53_zone.main.zone_id
  name    = var.domain_name
  type    = "TXT"
  ttl     = 300
  records = ["v=spf1 include:spf.improvmx.com ~all"]
}

############################################################
# Other services (imported)
############################################################

# reflect.<domain> -> Firebase Hosting. Firebase issues/renews its own
# certificate through this CNAME, so it must stay exactly as is.
resource "aws_route53_record" "reflect" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "reflect.${var.domain_name}"
  type    = "CNAME"
  ttl     = 300
  records = [var.reflect_target]
}

# pal.<domain> -> home IP. Terraform creates/owns the RECORD, but a DDNS
# updater (planned) owns its VALUE. ignore_changes stops every plan from
# trying to reset the IP back to pal_initial_ip after the updater changes it.
resource "aws_route53_record" "pal" {
  count = var.pal_initial_ip == null ? 0 : 1

  zone_id = aws_route53_zone.main.zone_id
  name    = "pal.${var.domain_name}"
  type    = "A"
  ttl     = 300
  records = [var.pal_initial_ip]

  lifecycle {
    ignore_changes = [records, ttl]
  }
}

############################################################
# Website: apex + www -> CloudFront (created by Terraform)
############################################################

# ALIAS records, not CNAMEs: a CNAME isn't allowed at the apex (it would
# conflict with the SOA/NS records there). Route 53 resolves the alias to
# CloudFront's current IPs and answers with plain A/AAAA records.
# Alias queries to AWS resources are free. No TTL: CloudFront's is used.
locals {
  site_aliases = {
    apex_A    = { name = var.domain_name, type = "A" }
    apex_AAAA = { name = var.domain_name, type = "AAAA" }
    www_A     = { name = "www.${var.domain_name}", type = "A" }
    www_AAAA  = { name = "www.${var.domain_name}", type = "AAAA" }
  }
}

resource "aws_route53_record" "site_alias" {
  for_each = local.site_aliases

  zone_id = aws_route53_zone.main.zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id # CloudFront's fixed zone, Z2FDTNDATAQYW2
    evaluate_target_health = false
  }
}

### DNS for Whats For Dinner App ###

# resource "aws_route53_record" "twt_wfd_cname" {
#   zone_id = aws_route53_zone.main.zone_id
#   name    = "whatsfordinner.tallwall.tech"
#   type    = "CNAME"
#   ttl     = 300
#   records = [var.firebase_w4d_cname]
# }

resource "aws_route53_record" "twt_wfd_a" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "whatsfordinner.tallwall.tech"
  type    = "A"
  ttl     = 300
  records = ["199.36.158.100"]
}

resource "aws_route53_record" "twt_wfd_txt" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "whatsfordinner.tallwall.tech"
  type    = "TXT"
  ttl     = 300
  records = [var.firebase_w4d_txt]
}

resource "aws_route53_record" "twt_wfd_acme" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "_acme-challenge.whatsfordinner.tallwall.tech"
  type    = "TXT"
  ttl     = 300
  records = [var.firebase_w4d_mint_cert]
}