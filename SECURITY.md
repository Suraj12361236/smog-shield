# Security policy

Report vulnerabilities privately by email to the maintainers or through GitHub's private vulnerability reporting. Please don't open public issues for security problems.

## Measures in place
- Secrets only in environment variables, never sent to the browser. `.env` is git-ignored.
- Strict Content-Security-Policy, `nosniff`, frame blocking, Permissions-Policy, and `no-store` on personal API responses.
- All input is cleaned, length-capped and allow-listed. Model output and plans returned by the browser are re-validated before use.
- User text is treated as data in prompts and quoted as JSON.
- Rate limits per IP, a daily cap on AI calls, and request timeouts on every upstream call.
- The container runs as a non-root user. CI runs `npm audit` on every push.

## Known limits
- Rate limiting is per IP and held in memory. Add a shared store and bot protection for large public deployments.
- Health-related choices are sent to a third-party AI provider. The page says so, and operators should review their provider's data terms.
