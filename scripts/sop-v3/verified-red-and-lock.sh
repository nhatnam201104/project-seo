#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel)"
PARENT_DIR="$(dirname "$REPO_ROOT")"
SCOPE_ENV="${PARENT_DIR}/.delivery-scope.env"
HASH_FILE="${PARENT_DIR}/.delivery-test-hashes.sha256"
VITEST_JSON="${PARENT_DIR}/.phase1-vitest-red.json"

source "$SCOPE_ENV"

mapfile -t CHANGED_TESTS < <(git diff --name-only --diff-filter=ACMR origin/dev...HEAD -- 'frontend/**/*.test.*' 'frontend/**/*.spec.*' 'backend/src/test/**')

if [[ "${#CHANGED_TESTS[@]}" -eq 0 ]]; then
  echo "VERIFIED_RED_FAIL: No Phase 1 test files found in origin/dev...HEAD"
  exit 1
fi

FE_TESTS=()
BE_TESTS=()
for f in "${CHANGED_TESTS[@]}"; do
  if [[ "$f" == frontend/* ]]; then
    FE_TESTS+=("$f")
  elif [[ "$f" == backend/* ]]; then
    BE_TESTS+=("$f")
  fi
done

node -e '
const fs = require("fs");
const files = process.argv.slice(1);
const commentRe = /(^|\s)\/\/|\/\*|\*\/|<!--/;
const violations = [];
for (const f of files) {
  const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    const cleaned = line.replace(/(["\x27`])(?:\\.|(?!\1).)*\1/g, "");
    if (commentRe.test(cleaned)) {
      violations.push(`${f}:${i + 1}`);
    }
  });
}
if (violations.length > 0) {
  console.error("VERIFIED_RED_FAIL: Zero Code Comments violated at:\n" + violations.join("\n"));
  process.exit(1);
}
' "${CHANGED_TESTS[@]}"

if [[ "${FE_REQUIRED:-false}" == "true" && "${#FE_TESTS[@]}" -gt 0 ]]; then
  FE_REL_TESTS=()
  for f in "${FE_TESTS[@]}"; do
    FE_REL_TESTS+=("${f#frontend/}")
  done

  pushd "${REPO_ROOT}/frontend" >/dev/null
  [[ -d node_modules ]] || npm ci
  npx eslint "${FE_REL_TESTS[@]}"
  npm run typecheck
  set +e
  CI=true ./node_modules/.bin/vitest run "${FE_REL_TESTS[@]}" --testTimeout=15000 --reporter=json --outputFile="$VITEST_JSON"
  VITEST_EXIT=$?
  set -e
  popd >/dev/null

  if [[ "$VITEST_EXIT" -eq 0 ]]; then
    echo "VERIFIED_RED_FAIL: Phase 1 FE tests passed before implementation (expected behavioral Red)."
    exit 1
  fi

  node -e '
  const fs = require("fs");
  const report = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
  const fatalRe = /SyntaxError|Cannot find module|Failed to resolve import|Transform failed|ERR_MODULE_NOT_FOUND|Parse error/i;
  let behavioralFailures = 0;
  const brokenSuites = [];
  for (const suite of report.testResults || []) {
    const failedAssertions = (suite.assertionResults || []).filter(a => a.status === "failed");
    if (suite.status === "failed" && failedAssertions.length === 0) {
      brokenSuites.push(`${suite.name}: suite crashed at load/compile time (${suite.message || "no assertionResults"})`);
      continue;
    }
    for (const a of failedAssertions) {
      const msg = (a.failureMessages || []).join("\n");
      if (fatalRe.test(msg)) {
        brokenSuites.push(`${suite.name} :: ${a.fullName}: fatal compile/import error`);
      } else {
        behavioralFailures++;
      }
    }
  }
  if (brokenSuites.length > 0) {
    console.error("VERIFIED_RED_FAIL: Broken Red detected:\n" + brokenSuites.join("\n"));
    process.exit(1);
  }
  if (behavioralFailures === 0) {
    console.error("VERIFIED_RED_FAIL: Zero behavioral assertion failures detected.");
    process.exit(1);
  }
  console.log(`VERIFIED_RED_OK: ${behavioralFailures} clean behavioral failures locked.`);
  ' "$VITEST_JSON"
fi

if [[ "${BE_REQUIRED:-false}" == "true" && "${#BE_TESTS[@]}" -gt 0 ]]; then
  if command -v java >/dev/null 2>&1; then
    pushd "${REPO_ROOT}/backend" >/dev/null
    ./mvnw -B test-compile
    popd >/dev/null
  else
    echo "VERIFIED_RED_WARN: JDK absent in sandbox; BE test-compile deferred to GitHub Actions."
  fi
fi

rm -f "$HASH_FILE"
for f in "${CHANGED_TESTS[@]}"; do
  sha256sum "$f" >> "$HASH_FILE"
done

echo "LOCKED_TEST_COUNT=${#CHANGED_TESTS[@]}"
echo "HASH_FILE=${HASH_FILE}"
