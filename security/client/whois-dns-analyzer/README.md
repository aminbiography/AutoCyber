# WHOIS & DNS Analyzer

The WHOIS & DNS Analyzer is available from the Security Operations workspace. It uses the shared tool workspace and route controller in `../web-tools.js`, with dedicated JavaScript and CSS assets.

## Comprehensive analysis

The **Domain Analysis Settings** panel appears directly below the domain input. **Comprehensive Analysis** is enabled by default, so clicking **Analyze Domain** runs all six modules. Turn it off to choose individual modules; DNS and registration dependencies are fetched automatically when another selected module needs them. Unselected modules are clearly marked **Not run**.

The six available modules are:

1. **Registration intelligence** — public RDAP registrar, registration/expiration/last-change events, domain status, registry handle and nameservers.
2. **DNS configuration** — A, AAAA, MX, NS, TXT, CNAME, SOA and CAA records through Cloudflare DNS-over-HTTPS.
3. **Domain lifecycle** — calculated domain age and time to reported expiration, when RDAP dates are available.
4. **Email security observations** — SPF TXT detection, DMARC lookup at `_dmarc`, and limited checks for common DKIM selector names.
5. **Infrastructure mapping** — returned IPv4/IPv6 addresses, MX hosts, nameservers and reverse-DNS PTR checks for up to five returned IPv4 addresses.
6. **Findings and recommendations** — evidence-linked warnings and informational observations derived from the returned data.

Each rendered module has a **Rerun module** control. Rerunning DNS also refreshes dependent email, infrastructure and findings data; rerunning registration refreshes lifecycle and findings. Other module refreshes are scoped to their own data and relevant findings.

## Exports

- Registration report: PDF and JSON.
- DNS report: PDF and JSON.
- Complete domain intelligence report: PDF and JSON.

## Data sources and limitations

- Registration lookup uses RDAP via `https://rdap.org/domain/`, not the legacy WHOIS TCP service on port 43.
- DNS lookups use Cloudflare DNS-over-HTTPS at `https://cloudflare-dns.com/dns-query`.
- Public registration records can be redacted, incomplete or unavailable.
- DNS answers may vary by resolver, cache, geography and time. A successful query with no answer is reported as **Complete** with “No record returned”; absence of a record is not a resolver failure.
- SPF and DMARC presence does not prove correct email authentication. DKIM selector checks use a small list of common candidates and are not exhaustive; provider-specific selectors must be checked separately.
- Reverse DNS checks are performed only for up to five returned IPv4 addresses.
- Browser access depends on upstream services permitting cross-origin requests (CORS).
- Findings are observations and recommendations, not a security score, ownership verification or security certification. Missing records are not automatically faults.

## Route

`#security/whois-dns-analyzer`
