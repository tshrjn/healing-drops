#!/usr/bin/env bash
# Puts the files in the folder $1 on a branch of their own, and opens one pull request for it or updates the one that is open.
# The workflow homeoxiv-sources runs this. It uses git and gh only, and never touches main.
set -euo pipefail
from=$(cd "$1" && pwd) repo=$GITHUB_REPOSITORY branch=homeoxiv-sources
bot="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_AUTHOR_NAME="github-actions[bot]" GIT_AUTHOR_EMAIL=$bot GIT_COMMITTER_NAME="github-actions[bot]" GIT_COMMITTER_EMAIL=$bot
cd "$(git rev-parse --show-toplevel)"
title=$(cat "$from/title.txt")
fail() { echo "::error::$title. $1"; exit 1; }

# An earlier run may have left the branch. What somebody else added to it, summaries for example, is never written over.
there=$(git ls-remote origin "refs/heads/$branch" | cut -f1)
if [ -n "$there" ]; then
  others=$(BOT="$bot" gh api "repos/$repo/compare/main...$branch" --jq '[.commits[] | select((.parents | length) < 2 and .commit.author.email != env.BOT)] | length')
  [ "$others" = 0 ] || fail "This was not saved, because the branch $branch has commits by somebody else. Merge or close its pull request, delete the branch, and run this again."
fi

cp "$from/papers.ndjson" "$from/sources.json" "$from/references.tsv" homeoxiv/data/
git checkout --quiet -B "$branch"
git add homeoxiv/data/papers.ndjson homeoxiv/data/sources.json homeoxiv/data/references.tsv
if git diff --cached --quiet; then echo "Nothing has changed."; exit 0; fi
git commit --quiet -m "$title"
# Only if the branch still stands where it was looked at above.
git push --quiet --force-with-lease="refs/heads/$branch:$there" origin "HEAD:refs/heads/$branch"

open=$(gh api "repos/$repo/pulls?state=open&base=main&head=${repo%%/*}:$branch" --jq '.[0].number // empty')
if [ -n "$open" ]; then
  gh api -X PATCH "repos/$repo/pulls/$open" -f title="$title" -F body=@"$from/body.md" --jq '"Updated " + .html_url'
else
  gh api -X POST "repos/$repo/pulls" -f base=main -f head="$branch" -f title="$title" -F body=@"$from/body.md" --jq '"Opened " + .html_url' ||
    fail "The branch $branch is there, but the pull request could not be opened. In the repository, open Settings, Actions, General, Workflow permissions, and switch on \"Allow GitHub Actions to create and approve pull requests\"."
fi
