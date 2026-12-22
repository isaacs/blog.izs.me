#!/bin/bash

set -e

if ! [ "$(git status --porcelain)" = "" ]; then
  echo "git env not clean, abort" >&2
  exit 1
fi

if ! [ "$(git branch | grep \*)" = "* main" ]; then
  echo "not on main branch, just pushing"
  git push origin
  exit 0
fi

rm -rf _site
npm run build
node cloudflare/deploy.js

git push origin main
