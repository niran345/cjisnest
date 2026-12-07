# Security notes for agencies

- CJISNest is designed to hold **compliance metadata only**. Do not upload CJI (criminal history, NCIC/Nlets returns, case files) as evidence.
- On shared PCs, use the desktop app with a Windows/macOS account per user. Browser storage is tied to that user profile.
- Export a backup regularly (Settings → Export backup) and store it in your agency's records system.
- For team use, deploy the API inside your agency network or AWS GovCloud, set a long `CJISNEST_API_KEY`, restrict `CORS_ORIGINS`, and serve over HTTPS only.
- The optional AI assistant sends a short summary (score, gap and deadline titles; staff names are replaced by counts) to the provider you choose. Leave AI off if your policy does not allow that.
- Report security issues with CJISNest itself through your Gumroad receipt.
