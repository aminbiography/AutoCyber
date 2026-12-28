# AutoCyber About-page contact form

Endpoint: `POST /main/main/main/server-shared/contact/submit.php`  
Recipient: `official.autocyber@gmail.com`

The browser client now reads the response as text and validates JSON before parsing it. If the server returns an HTML error page (for example, a PHP-disabled host, a 404 page, or a PHP fatal-error page), the form displays a specific diagnostic instead of the confusing `Unexpected token '<'` JSON parsing error.

Deployment requirements:
1. Host the site on a PHP-enabled server (PHP 8.1+ recommended).
2. Configure PHP mail delivery. For reliable production delivery, use authenticated SMTP or a trusted transactional email provider.
3. In `config.php`, replace `no-reply@autocyber.com` with a sender address authorized by your hosting/domain and configure SPF, DKIM, and DMARC for that sender domain.
4. Keep this directory server-side; never publish SMTP passwords or API credentials in client-side files.
5. If the site is deployed below a URL subdirectory, preserve the relative folder structure so the endpoint remains reachable at `main/main/main/server-shared/contact/submit.php` relative to the root-level `index.html`.

A WhatsApp number is required as a contact field and is included in the notification email. The form collects the number but does not independently verify ownership or initiate a live call.
