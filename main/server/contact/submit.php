<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, bool $success, string $message): never {
    http_response_code($status);
    echo json_encode(['success' => $success, 'message' => $message], JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, false, 'Method not allowed.');
// Reject cross-origin browser submissions. Configure the canonical host if needed.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    if (!$originHost || !hash_equals(strtolower($host), strtolower($originHost))) respond(403, false, 'Request origin could not be validated.');
}

// Honeypot: silently accept bot submissions without sending mail.
if (!empty($_POST['website'] ?? '')) respond(200, true, 'Thank you. Your message has been received.');

session_start();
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
if ($name === '' || mb_strlen($name) > 100) respond(422, false, 'Please enter a name of 1–100 characters.');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) respond(422, false, 'Please enter a valid email address.');
if ($whatsapp !== '' && !preg_match('/^[+0-9() .-]{7,25}$/', $whatsapp)) respond(422, false, 'Please enter a valid WhatsApp number, including country code, or leave it blank.');
if ($subject === '' || mb_strlen($subject) > 160) respond(422, false, 'Please enter a subject of 1–160 characters.');
if ($message === '' || mb_strlen($message) > 5000) respond(422, false, 'Please enter a message of 1–5,000 characters.');

$config = require __DIR__ . '/config.php';
$recipient = $config['recipient'];
$fromEmail = $config['from_email'];
$fromName = $config['from_name'];
$safeSubject = preg_replace('/[\r\n]+/', ' ', $subject);
$mailSubject = '[AutoCyber ' . $category . '] ' . $safeSubject;
$body = "A new message was submitted through the AutoCyber About page.\n\n"
    . "Category: {$category}\nName: {$name}\nEmail: {$email}\nWhatsApp: " . ($whatsapp !== '' ? $whatsapp : 'Not provided') . "\n\nMessage:\n{$message}\n\n"
    . "WhatsApp ownership status: Not verified by this form.\n";
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: ' . mb_encode_mimeheader($fromName, 'UTF-8') . ' <' . $fromEmail . '>',
    'Reply-To: ' . $email,
];
$sent = mail($recipient, mb_encode_mimeheader($mailSubject, 'UTF-8'), $body, implode("\r\n", $headers));
if (!$sent) respond(503, false, 'The mail service is not available right now. Please try again later.');
$_SESSION['ac_contact_last'] = $now;
respond(200, true, 'Thank you. Your message has been sent to the AutoCyber team.');
