#!/usr/bin/env bash
# ينشر مجلد site على فرع gh-pages بإيداع واحد دائمًا
set -euo pipefail
touch site/.nojekyll
rm -rf /tmp/pub && cp -r site /tmp/pub && cd /tmp/pub
git init -q -b gh-pages && git add -A
git -c user.name=allapp -c user.email=actions@github.com commit -qm "تحديث $(date -u +%FT%H:%MZ)"
git push -qf "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" gh-pages
