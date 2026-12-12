# Everything lives in us-east-1: CloudFront only accepts ACM certificates
# from us-east-1, so one Region avoids a second (aliased) provider.
provider "aws" {
  region  = "us-east-1"
  profile = var.aws_profile

  default_tags {
    tags = {
      Project   = "twt-website"
      ManagedBy = "terraform"
    }
  }
}
