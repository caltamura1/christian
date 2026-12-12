# tallwall.tech: Phase 2 (Terraform + CI)

Layout of the `christian` repo:

```
christian/
├── site/                         website content (what gets deployed)
├── infra/                        this folder's infra/ (Terraform, local state)
│   └── functions/index-rewrite.js
├── .github/workflows/deploy-site.yml
└── .gitignore                    root: .DS_Store etc.
```

| Who | Does what |
|---|---|
| **You, locally** | `terraform apply`: all infrastructure |
| **GitHub Actions** | on push to `main` touching `site/**`: sync to S3 + invalidate |

## What Terraform manages

| Resource | How |
|---|---|
| Hosted zone, certificate, MX, SPF, reflect, pal, budget | **Imported** (imports.tf): must survive |
| Certificate validation CNAMEs | Adopted via `allow_overwrite` (certificate.tf) |
| Bucket (+ settings, policy), OAC, function, distribution, apex/www aliases | **Created** by Terraform |
| GitHub OIDC provider + `twt-site-deploy` role | **Created** |

## Runbook (destroy-and-rebuild path, ~30–45 min downtime)

### 0. Prep (site stays up)
1. Copy `infra/` and `.github/` into the repo.
2. Fill in `terraform.tfvars`: `hosted_zone_id`, `certificate_arn`, `budget_name`.
3. `cd infra && terraform init && terraform validate`
4. Write down your manual stack's IDs (distribution, OAC, bucket) in case you need them.

### 1. Adopt the survivors (site stays up)
`terraform plan -target` is the cleanest way to import ONLY the survivors first:
```bash
terraform plan \
  -target=aws_route53_zone.main -target=aws_acm_certificate.site \
  -target=aws_route53_record.mx -target=aws_route53_record.apex_txt \
  -target=aws_route53_record.reflect -target='aws_route53_record.pal[0]' \
  -target=aws_budgets_budget.monthly
```
Read it: **"will be imported"** for each; **in-place updates** are OK (tags,
small setting differences); **anything replaced or destroyed = stop.**
Then `terraform apply` with the same `-target`s. Back up `terraform.tfstate`.

### 2. Tear down the manual website stack (site goes down at step a)
a. Route 53: delete the 4 alias records (apex A/AAAA, www A/AAAA).
b. CloudFront: **Disable** the distribution, wait for Deployed, **Delete**.
   Required: an alternate domain name can belong to only ONE distribution,
   so the new one fails while the old one still claims tallwall.tech.
c. CloudFront > Functions: delete `twt-index-rewrite`.
   CloudFront > Security > Origin access: delete the OAC.
d. S3: **Empty** the bucket (deletes all versions too), then delete it.

### 3. Build from code
```bash
terraform plan    # expect: creates only (bucket, OAC, function, distribution, aliases, OIDC, role)
terraform apply   # distribution takes ~5–10 min
```
Back up `terraform.tfstate`.

### 4. Wire up CI and deploy
1. Set the 3 repo **Variables** from `terraform output`.
2. Commit + push (or Actions > Deploy site > Run workflow).
3. Watch the run; the site is back when it finishes.

### 5. Verify
- `https://tallwall.tech` and `www` load; cert issued by Amazon
- `curl -sI http://tallwall.tech/ | grep -i location` → https
- resume downloads, contact form, email forwarding, reflect
- Change a line in `site/index.html`, push, see it live after the run

### Zero-downtime alternative
Uncomment the "import everything" section in `imports.tf` with your real IDs,
skip step 2, and plan: imports + in-place updates only, nothing created.

## Gotchas
- **State is local and the only copy.** Back it up after every apply.
- **Imported resources may show in-place updates** (default_tags). Fine.
  Replacements are not.
- `pal` uses `ignore_changes`: Terraform owns the record, the DDNS updater
  (later) owns the IP.
- The workflow only runs for changes under `site/**` (or the workflow file).
