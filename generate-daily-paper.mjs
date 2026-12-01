name: Daily CBT Exam Paper Generator

on:
  schedule:
    - cron: "30 23 * * *" # Runs at 5:00 AM IST (23:30 UTC) every day
  workflow_dispatch:      # Also lets you click "Run" once during setup to test

permissions:
  contents: write

jobs:
  build-daily-paper:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Generate Today's Paper via Gemini
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
        run: node generate-daily-paper.mjs
      - name: Publish New Daily Paper
        run: |
          git config user.name "ExamForge Bot"
          git config user.email "bot@users.noreply.github.com"
          git add daily-paper.json
          git commit -m "Auto-update daily exam paper" || exit 0
          git push