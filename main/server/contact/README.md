AutoCyber About-page contact form

Endpoint: POST /main/server/contact/submit.php
Recipient: official.autocyber@gmail.com

Deployment requirements:
1. Host the site on a PHP-enabled server (PHP 8.1+ recommended) with mbstring enabled.
2. Configure PHP mail delivery on the server. For reliable production delivery, replace mail() with an authenticated SMTP transport or a trusted mail provider.
3. In config.php, replace no-reply@autocyber.com with a sender address authorized by your hosting/domain and configure SPF, DKIM, and DMARC for that sender domain.
4. Keep this directory server-side; do not publish SMTP passwords or API credentials in client-side files.

The WhatsApp field is optional contact information only. This form does not verify number ownership. Real WhatsApp verification requires a WhatsApp Business Platform integration or a separate approved OTP provider.
