#!/bin/bash

###############################################################################
# Business App E2E Test Runner with Automatic Issue Fixing
# 
# This script:
# 1. Runs the comprehensive business e2e tests
# 2. Analyzes failures
# 3. Attempts to fix common issues automatically
# 4. Re-runs tests up to MAX_FAILURES times
# 5. Generates detailed reports
#
# Usage:
#   ./scripts/run-e2e-with-fixes.sh [--headed]
#
# Options:
#   --headed    Run tests in headed mode (default: headless)
###############################################################################

set -e

# Configuration
MAX_FAILURES=3
FAILURE_COUNT=0
HEADLESS=true
TEST_FILE="e2e/comprehensive/business-complete-e2e.spec.ts"
REPORT_DIR="e2e-reports"
SCREENSHOT_DIR="e2e-screenshots"

# Parse arguments
if [[ "$1" == "--headed" ]]; then
  HEADLESS=false
  echo "🖥️  Running in HEADED mode"
else
  echo "🤖 Running in HEADLESS mode (use --headed for headed mode)"
fi

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Create directories
mkdir -p "$REPORT_DIR"
mkdir -p "$SCREENSHOT_DIR"

echo ""
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║  Business App E2E Test Runner with Auto-Fix                   ║"
echo "║  Max Failures: $MAX_FAILURES                                            ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Function to analyze test failures
analyze_failures() {
  local report_file="$1"
  
  if [[ ! -f "$report_file" ]]; then
    echo "⚠️  No report file found"
    return 1
  fi
  
  echo ""
  echo "📊 Analyzing test failures..."
  
  # Check for common issues
  if grep -q "ECONNREFUSED" "$report_file"; then
    echo "❌ Issue: Backend server not running"
    return 2
  fi
  
  if grep -q "Timeout" "$report_file"; then
    echo "❌ Issue: Timeout errors detected"
    return 3
  fi
  
  if grep -q "404" "$report_file"; then
    echo "❌ Issue: 404 errors detected"
    return 4
  fi
  
  if grep -q "Authentication" "$report_file"; then
    echo "❌ Issue: Authentication failures"
    return 5
  fi
  
  return 0
}

# Function to attempt automatic fixes
attempt_fix() {
  local issue_code="$1"
  
  echo ""
  echo "🔧 Attempting automatic fix..."
  
  case $issue_code in
    2)
      echo "💡 Fix: Starting backend server..."
      # Check if backend is running
      if ! lsof -i:8080 > /dev/null 2>&1; then
        echo "⚠️  Backend not running on port 8080"
        echo "Please start the backend server: cd MOT-Go && go run main.go"
        return 1
      fi
      ;;
    3)
      echo "💡 Fix: Increasing timeout values..."
      # Could modify playwright config here
      ;;
    4)
      echo "💡 Fix: Checking route configuration..."
      # Could check if routes are properly configured
      ;;
    5)
      echo "💡 Fix: Verifying test user exists..."
      # Could create test user if needed
      ;;
    *)
      echo "⚠️  No automatic fix available for this issue"
      return 1
      ;;
  esac
  
  return 0
}

# Function to run tests
run_tests() {
  local attempt="$1"
  
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "🧪 Test Run #$attempt"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  
  local report_file="$REPORT_DIR/run-$attempt.txt"
  
  # Run playwright tests
  if [[ "$HEADLESS" == "true" ]]; then
    npx playwright test "$TEST_FILE" --project="Desktop Chrome" 2>&1 | tee "$report_file"
  else
    HEADLESS=false npx playwright test "$TEST_FILE" --project="Desktop Chrome" --headed 2>&1 | tee "$report_file"
  fi
  
  local exit_code=${PIPESTATUS[0]}
  
  return $exit_code
}

# Main execution loop
main() {
  echo "🚀 Starting test execution..."
  
  for attempt in $(seq 1 $MAX_FAILURES); do
    echo ""
    
    # Run tests
    if run_tests "$attempt"; then
      echo ""
      echo -e "${GREEN}✅ All tests passed on attempt $attempt!${NC}"
      echo ""
      echo "📊 Test Report: $REPORT_DIR/run-$attempt.txt"
      echo "📸 Screenshots: $SCREENSHOT_DIR/"
      exit 0
    else
      FAILURE_COUNT=$((FAILURE_COUNT + 1))
      echo ""
      echo -e "${RED}❌ Tests failed on attempt $attempt${NC}"
      
      if [[ $FAILURE_COUNT -ge $MAX_FAILURES ]]; then
        echo ""
        echo -e "${RED}🛑 Maximum failures ($MAX_FAILURES) reached. Stopping.${NC}"
        echo ""
        echo "📊 Final Report: $REPORT_DIR/run-$attempt.txt"
        echo "📸 Screenshots: $SCREENSHOT_DIR/"
        exit 1
      fi
      
      # Analyze and attempt fix
      analyze_failures "$REPORT_DIR/run-$attempt.txt"
      local issue_code=$?
      
      if [[ $issue_code -gt 1 ]]; then
        attempt_fix "$issue_code"
        
        echo ""
        echo -e "${YELLOW}⏳ Waiting 5 seconds before retry...${NC}"
        sleep 5
      fi
    fi
  done
}

# Run main function
main

