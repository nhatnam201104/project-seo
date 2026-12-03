#!/usr/bin/env bash
set -euo pipefail

OWNER="${1:?Usage: worktree-gate-check.sh <be|fe> <worktree_path>}"
WT_DIR="${2:?Usage: worktree-gate-check.sh <be|fe> <worktree_path>}"

REPO_ROOT="$(git rev-parse --show-toplevel)"
PARENT_DIR="$(dirname "$REPO_ROOT")"
HASH_FILE="${PARENT_DIR}/.delivery-test-hashes.sha256"
DISPUTE_FILE="${PARENT_DIR}/.disputes/${OWNER}.json"
GATE_ENV="${PARENT_DIR}/.gate-${OWNER}.env"

pushd "$WT_DIR" >/dev/null

if [[ -f "$HASH_FILE" ]]; then
  PREFIX="frontend/"
  [[ "$OWNER" == "be" ]] && PREFIX="backend/"
  while IFS= read -r line; do
    [[ -z "$line" ]] && continue
    TARGET_FILE="${line#*  }"
    if [[ "$TARGET_FILE" == "${PREFIX}"* ]]; then
      echo "$line" | sha256sum -c - >/dev/null || {
        echo "GATE_FAIL: Locked Phase 1 test modified: ${TARGET_FILE}"
        exit 1
      }
    fi
  done < "$HASH_FILE"
fi

DISPUTED_FILES=()
HAS_DISPUTE="false"

if [[ -f "$DISPUTE_FILE" ]]; then
  mapfile -t DISPUTED_FILES < <(node -e '
  const fs = require("fs");
  const disputePath = process.argv[1];
  const hashPath = process.argv[2];
  const owner = process.argv[3];
  const locked = new Set(
    fs.readFileSync(hashPath, "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .map(l => l.split(/\s+/).slice(1).join(" "))
  );
  const data = JSON.parse(fs.readFileSync(disputePath, "utf8"));
  if (!data || !Array.isArray(data.disputes) || data.disputes.length === 0) {
    console.error("GATE_FAIL: Invalid dispute JSON: non-empty disputes array required.");
    process.exit(1);
  }
  const requiredFields = ["file", "lines", "owner", "reason", "contractRef"];
  const files = new Set();
  for (const d of data.disputes) {
    for (const k of requiredFields) {
      if (typeof d[k] !== "string" || d[k].trim() === "") {
        console.error(`GATE_FAIL: Dispute entry missing non-empty field: ${k}`);
        process.exit(1);
      }
    }
    if (d.owner !== owner) {
      console.error(`GATE_FAIL: Dispute owner mismatch: expected ${owner}, got ${d.owner}`);
      process.exit(1);
    }
    if (!locked.has(d.file)) {
      console.error(`GATE_FAIL: Disputed file is not in locked SHA-256 manifest: ${d.file}`);
      process.exit(1);
    }
    files.add(d.file);
  }
  for (const f of files) console.log(f);
  ' "$DISPUTE_FILE" "$HASH_FILE" "$OWNER")
  HAS_DISPUTE="true"
fi

if [[ "$OWNER" == "fe" ]]; then
  pushd "${WT_DIR}/frontend" >/dev/null
  [[ -d node_modules ]] || npm ci
  node --check server.js
  npm run lint
  npm run typecheck
  EXCLUDE_ARGS=()
  for f in "${DISPUTED_FILES[@]}"; do
    EXCLUDE_ARGS+=(--exclude "${f#frontend/}")
  done
  CI=true ./node_modules/.bin/vitest run --testTimeout=15000 --maxWorkers=2 "${EXCLUDE_ARGS[@]}"
  npm run build
  popd >/dev/null
elif [[ "$OWNER" == "be" ]]; then
  if command -v java >/dev/null 2>&1; then
    pushd "${WT_DIR}/backend" >/dev/null
    if [[ "$HAS_DISPUTE" == "true" ]]; then
      EXCLUDES=""
      for f in "${DISPUTED_FILES[@]}"; do
        CLASS_NAME="$(basename "$f" .java)"
        EXCLUDES+="!${CLASS_NAME},"
      done
      ./mvnw -B test -Dtest="${EXCLUDES%,}"
    else
      ./mvnw -B test
    fi
    popd >/dev/null
  fi
fi

HEAD_SHA="$(git rev-parse HEAD)"
GATE_STATUS="GREEN"
[[ "$HAS_DISPUTE" == "true" ]] && GATE_STATUS="DISPUTED_GREEN"

cat > "$GATE_ENV" <<EOF
GATE_PASSED=true
GATE_STATUS=${GATE_STATUS}
GATE_VERIFIED_SHA=${HEAD_SHA}
DISPUTE_COUNT=${#DISPUTED_FILES[@]}
EOF

popd >/dev/null
echo "GATE_OK: OWNER=${OWNER} STATUS=${GATE_STATUS} SHA=${HEAD_SHA}"
