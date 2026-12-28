<?php
declare(strict_types=1);

// Keep PHP warnings/notices out of the response body; the endpoint must always
// return JSON so the browser can display a useful status message.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, bool $success, string $message): never {
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message], JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) return false;
    error_log("AutoCyber contact form: {$message} in {$file}:{$line}");
    respond(500, false, 'The server encountered a problem while processing your message. Please try again later.');
});

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') respond(405, false, 'Method not allowed.');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    if (!$originHost || !$host || !hash_equals(strtolower($host), strtolower($originHost))) {
        respond(403, false, 'Request origin could not be validated.');
    }
}

if (!empty($_POST['website'] ?? '')) respond(200, true, 'Thank you. Your message has been received.');

if (session_status() !== PHP_SESSION_ACTIVE) session_start();
$now = time();
if (isset($_SESSION['ac_contact_last']) && ($now - (int)$_SESSION['ac_contact_last']) < 30) {
    respond(429, false, 'Please wait a moment before sending another message.');
}

$category = trim((string)($_POST['category'] ?? ''));
$name = trim((string)($_POST['name'] ?? ''));
$email = trim((string)($_POST['email'] ?? ''));
$whatsapp = trim((string)($_POST['whatsapp'] ?? ''));
$subject = trim((string)($_POST['subject'] ?? ''));
$message = trim((string)($_POST['message'] ?? ''));
$allowed = ['Feedback', 'Suggestion or feature request', 'Issue report', 'General inquiry', 'Business or partnership inquiry'];
if (!in_array($category, $allowed, true)) respond(422, false, 'Please select a valid message category.');
if ($name === '' || strlen($name) > 400) respond(422, false, 'Please enter a name of 1–100 characters.');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) respond(422, false, 'Please enter a valid email address.');
if ($whatsapp !== '' && !preg_match('/^[+0-9() .-]{7,25}$/', $whatsapp)) respond(422, false, 'Please enter a valid WhatsApp number, including country code, or leave it blank.');
if ($subject === '' || strlen($subject) > 640) respond(422, false, 'Please enter a subject of 1–160 characters.');
if ($message === '' || strlen($message) > 20000) respond(422, false, 'Please enter a message of 1–5,000 characters.');

$config = require __DIR__ . '/config.php';
$recipient = (string)($config['recipient'] ?? '');
$fromEmail = (string)($config['from_email'] ?? '');
$fromName = (string)($config['from_name'] ?? 'AutoCyber Website');
if (!filter_var($recipient, FILTER_VALIDATE_EMAIL) || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
    respond(500, false, 'The contact email configuration is incomplete. Please contact the site administrator.');
}

$safeSubject = preg_replace('/[\\r\\n]+/', ' ', $subject) ?? 'Website inquiry';
$encodeHeader = static fn(string $value): string => '=?UTF-8?B?' . base64_encode($value) . '?=';
$mailSubject = $encodeHeader('[AutoCyber ' . $category . '] ' . $safeSubject);
$body = "A new message was submitted through the AutoCyber About page.\n\n"
    . "Category: {$category}\nName: {$name}\nEmail: {$email}\nWhatsApp: " . ($whatsapp !== '' ? $whatsapp : 'Not provided') . "\n\n"
    . "Message:\n{$message}\n\nWhatsApp ownership status: Not verified by this form.\n";
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: ' . $encodeHeader($fromName) . ' <' . $fromEmail . '>',
    'Reply-To: ' . $email,
];

$sent = mail($recipient, $mailSubject, $body, implode("\r\n", $headers));
if (!$sent) respond(503, false, 'The mail service is not available right now. Please try again later.');
$_SESSION['ac_contact_last'] = $now;
respond(200, true, 'Thank you. Your message has been sent to the AutoCyber team.');
