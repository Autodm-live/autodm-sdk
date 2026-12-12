#!/usr/bin/env bash
# One-time repository setup for automatic releases. Run once, by a repo admin, after the repo exists:
#   REPO=Autodm-live/autodm-sdk ./scripts/setup-github.sh
# Safe to re-run. Needs `gh auth login` with admin rights on the repo.
set -euo pipefail
REPO="${REPO:-Autodm-live/autodm-sdk}"

echo "Merge settings: squash only, PR title becomes the commit (release-please reads it), auto-merge on"
gh repo edit "$REPO" --enable-auto-merge --delete-branch-on-merge \
  --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false
gh api -X PATCH "repos/$REPO" -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY >/dev/null

echo "Secret scanning with push protection, Dependabot alerts and security updates"
gh api -X PATCH "repos/$REPO" --input - >/dev/null <<'JSON'
{ "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" } } }
JSON
gh api -X PUT "repos/$REPO/vulnerability-alerts" >/dev/null
gh api -X PUT "repos/$REPO/automated-security-fixes" >/dev/null

echo "Labels"
for label in "spec:0e8a16" "breaking:b60205" "not-breaking:c5def5" "release-failed:b60205" "live-contract:d93f0b"; do
  gh label create "${label%%:*}" --repo "$REPO" --color "${label##*:}" --force >/dev/null
done

echo "Ruleset on main: changes only through PRs, ci-ok must pass, branch must be up to date"
ruleset=$(cat <<'JSON'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true,
        "allowed_merge_methods": ["squash"] } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "ci-ok" }] } }
  ]
}
JSON
)
existing=$(gh api "repos/$REPO/rulesets" -q '.[] | select(.name=="main") | .id' || true)
if [ -n "$existing" ]; then
  echo "$ruleset" | gh api -X PUT "repos/$REPO/rulesets/$existing" --input - >/dev/null
else
  echo "$ruleset" | gh api -X POST "repos/$REPO/rulesets" --input - >/dev/null
fi

echo "Publishing environments, deployable only from main"
for environment in npm pypi crates-io maven-central; do
  gh api -X PUT "repos/$REPO/environments/$environment" --input - >/dev/null <<'JSON'
{ "deployment_branch_policy": { "protected_branches": true, "custom_branch_policies": false } }
JSON
done

cat <<EOF

Done. Still to do by hand (see docs/RELEASING.md):
  1. Create a GitHub App with Contents, Pull requests and Issues: read & write; install it on $REPO.
     gh variable set SDK_BOT_APP_ID --repo $REPO --body <app id>
     gh secret set SDK_BOT_PRIVATE_KEY --repo $REPO < app-private-key.pem
  2. Registries (details in docs/RELEASING.md): npm, PyPI and crates.io trusted publishing; Maven Central
     namespace + secrets on the maven-central environment; Autodm-live/autodm-sdk-php mirror + Packagist.
  3. gh secret set AUTODM_LIVE_API_KEY --repo $REPO   (a READ-ONLY key from Developer settings)
EOF
