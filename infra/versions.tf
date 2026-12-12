terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.23"
    }
    archive = {
      source  = "hashicorp/archive" # zips the Lambda code
      version = "~> 2.7"
    }
  }

  # Local state: terraform.tfstate in this folder (gitignored).
  # It is the ONLY copy. Back it up outside the repo after every apply.
}
