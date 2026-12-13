# Security Policy

## Contact

For security questions or reports, contact [research@sidhubbard.com](mailto:research@sidhubbard.com).

We prefer reported problems to be fixed when possible. Fixes may be submitted as pull requests to the repository.

## Archived source HTML

Publisher JavaScript can contain third-party API keys even when the HTML is a public data source. Remove these values before archiving or committing source captures. Keep the observed tables and original source URL; record both the original and sanitized SHA256 and byte counts in the capture audit. Raw backups belong only in private local storage, never in this repository.

Check all HTML captures with `python -m src.sanitize_source_captures --check data/raw`. The Source capture credential check also runs on pushes and pull requests. To sanitize a new capture without replacing the original, run `python -m src.sanitize_source_captures --redact input.html --output sanitized.html`, then record the sanitized file hash.

The December 2026 AAA cleanup removed a publisher Google Sheets API key from both archived AAA pages. The project does not own that credential; removal does not prove revocation. The key may remain in historical Git commits. Only its issuing account can rotate or revoke it.
