<?php
// The newsletter's sign-up (src/news/). How it works: _private/letters.php.
//   POST action=join, email, topic (a trap no person sees): keeps the address as pending and writes to it, once.
//   GET  ?yes=<token>: its owner tapped yes in that email. Shows a page of its own that says so.
// The answer to a sign-up never tells whether the address was on the list already.

declare(strict_types=1);

require_once __DIR__ . '/_private/letters.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET' && isset($_GET['yes'])) {
  $t = is_string($_GET['yes']) ? $_GET['yes'] : '';
  $known = preg_match('/^[a-f0-9]{48}$/', $t) && letters_edit(function (array $list) use ($t) {
    foreach ($list as $k => $e) {
      if (!hash_equals($e['token'], $t)) continue;
      if ($e['status'] === 'pending') $list[$k] = ['status' => 'confirmed', 'at' => time()] + $e;
      return [$list, true];
    }
    return [$list, false];
  });
  if ($known) {
    // hand over what waits, a few at a time, without holding the list while MailerLite answers
    $waiting = letters_edit(fn(array $list) => [$list, array_slice(array_filter($list, fn($e) => $e['status'] === 'confirmed'), -4, null, true)]);
    $gone = [];
    foreach ($waiting as $k => $e) {
      if (!letters_hand_over($e['email'], $e['at'])) break;
      $gone[$k] = $e['token'];
    }
    if ($gone) letters_edit(function (array $list) use ($gone) {
      foreach ($gone as $k => $token) if (($list[$k]['token'] ?? '') === $token) $list[$k] = ['status' => 'done', 'at' => time(), 'token' => $token];
      return [$list, null];
    });
  }
  http_response_code($known ? 200 : 410);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-store');
  header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self'");
  [$head, $line, $way] = $known
    ? ['You are on the list.', 'Thank you for staying with the story.', 'Go to BECOMING']
    : ['This link has expired.', 'Sign up once more, and a new one is on its way.', 'Go to BECOMING'];
  echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">'
    . '<meta name="theme-color" content="#060504"><title>' . $head . ' | BECOMING</title><style>'
    . 'body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;background:radial-gradient(circle at 50% 34%,rgba(214,158,70,.2),transparent 24em) #060504;color:#f4efe6;font:20px/1.4 Didot,"Bodoni 72",Georgia,serif;text-align:center}'
    . 'main{padding:32px 26px}img{display:block;width:210px;height:210px;margin:0 auto 34px;border-radius:50%;mix-blend-mode:screen}h1{margin:0 0 14px;font-size:clamp(32px,9vw,54px);line-height:1.08}p{margin:0 0 34px;color:#cfc7b8}'
    . 'a{display:inline-block;padding:14px 4px;color:#e8c57a;font:600 14px/1 "Helvetica Neue",Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;text-underline-offset:7px}'
    . 'a:focus-visible{outline:1px solid;outline-offset:6px}</style></head><body><main><img src="house/seal-1.webp" alt="">'
    . '<h1>' . $head . '</h1><p>' . $line . '</p><a href="./">' . $way . '</a></main></body></html>';
  exit;
}

if ($method !== 'POST' || ($_POST['action'] ?? '') !== 'join') reply(405, ['ok' => false, 'error' => 'method']);
same_origin();
// a bot fills every field it finds
if (trim((string)($_POST['topic'] ?? '')) !== '') reply(200, ['ok' => true]);
$email = trim((string)($_POST['email'] ?? ''));
if (strlen($email) > 200 || !filter_var($email, FILTER_VALIDATE_EMAIL)) reply(422, ['ok' => false, 'error' => 'email']);
slow_down(6, 80);

$key = hash('sha256', strtolower($email));
$token = letters_edit(function (array $list) use ($key, $email) {
  $e = $list[$key] ?? null;
  // one was written minutes ago, or the address waits to be handed over: nothing more to write
  if ($e && ($e['status'] === 'confirmed' || ($e['status'] === 'pending' && $e['at'] > time() - 600))) return [$list, null];
  $list[$key] = ['status' => 'pending', 'at' => time(), 'token' => bin2hex(random_bytes(24)), 'email' => $email];
  return [$list, $list[$key]['token']];
});
if ($token !== null && !letters_ask($email, $token)) {
  letters_edit(function (array $list) use ($key, $token) {
    if (($list[$key]['token'] ?? '') === $token) unset($list[$key]);
    return [$list, null];
  });
  reply(502, ['ok' => false, 'error' => 'mail']);
}
reply(200, ['ok' => true]);
