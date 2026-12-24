# Automatic GitHub progress updates — operator notes

The public portfolio uses two read-only files in this repository:
- `portfolio-sync.js` — fetches current status and public GitHub activity.
- `portfolio-sync.css` — styles the status panels.

The four public lab repositories contain a `portfolio-status.json` file. A status panel appears on the homepage and on each technical project page.

## What happens automatically

When a reader opens or reloads a portfolio page, it retrieves:
1. `portfolio-status.json` from that project's public repository, showing its latest documented status, progress, and verified milestones.
2. The latest public GitHub commit and date via GitHub's REST API.
3. On project-detail pages only, up to eight publicly accessible Markdown/PDF files detected via the GitHub repository tree API.

This is a **read-only** browser-based integration. No token, password, secret, private repository, or automated commit is exposed in the portfolio.

## How to update a lab's status

After confirming a lab exercise, update the corresponding repository's `portfolio-status.json` file and commit. For example:

```json
{
  "schema_version": 1,
  "title": "Wazuh SIEM & Endpoint Monitoring",
  "status": "In progress",
  "progress": "Phase 2 — endpoint onboarding",
  "completed": [
    "Verified Ubuntu access",
    "Started Phase 2: endpoint onboarding"
  ],
  "note": "Do not claim endpoint agent or alerts as completed until verified."
}
```

Keep verified work separate from planned work. The website reads these values when visitors next load the page. The site **does not automatically infer a lab pass from a ChatGPT conversation or an unstructured README**. Ask ChatGPT to update both the README and `portfolio-status.json` when a milestone is complete.

New committed files with a `.md` or `.pdf` extension will be included in the detail page's document list automatically (up to eight per page). Other files remain available from the repository link.

## Reliability and refresh

- Public GitHub REST requests may be rate-limited, especially for visitors behind shared networks. The website shows a fallback link to GitHub if live data is unavailable.
- GitHub's content CDN and Pages deployments can cache changes briefly; reload the page after the repository commit if a new status is not visible yet.
- Only four projects are configured: NIST, IAM, SentinelOne/Arctic Wolf, and Wazuh. The research publication is presented separately with its Zenodo DOI.
- Static project narratives and screenshots remain manually curated; only the live status panel is synchronized.

## Safety

Use sanitized documentation. Do not place credentials, internal network diagrams with sensitive details, private logs, production screenshots, or personal information in public repositories.
