<?php
// The newsletter's sign-ups (src/news/, public/letter.php). The same way as nnart.co's Letters from the Studio (the
// artist, 2026-12-23: "could we do the same here"), with a list of its own.
//
// An address waits on his own server until its owner taps yes in the one email it is sent (double opt-in); then it is
// handed to his MailerLite account, in BECOMING's own group, and wiped from here: MailerLite holds the list, sends the
// newsletters, and takes people off it (its unsubscribe link stands in each one). Without the key, or while MailerLite
// cannot be reached, a confirmed address waits here and is handed over at the next confirmation.
//
// Beside the site, never served: <the folder above the site>/becoming-private/
//   letters/list.json  one entry per address, by its hash: 'pending' (seven days), 'confirmed', then 'done' (no address)
//   config.php         <?php return ['mailerlite_key' => '…', 'mailerlite_group' => '…', 'from' => '…'];
// If that file gives no key, nnart.co's own settings are asked for theirs (nnart-private/config.php, on the same
// server); its group never is.

declare(strict_types=1);

const LETTERS_KEEP = 7 * 86400;   // an address nobody confirmed is forgotten
const LETTERS_DONE = 60 * 86400;  // its link still says "on the list" for this long, without the address
const LETTERS_FROM = 'art@nnart.co';
const LETTERS_NAME = 'Niels Nielsen, BECOMING';
const LETTERS_GROUP = '207676614040881017'; // BECOMING's list at MailerLite (a number, not a secret); config.php may name another

function reply(int $code, array $body): never {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  echo json_encode($body);
  exit;
}

function letters_dir(string $of = 'becoming'): string {
  return dirname(__DIR__, 2) . '/' . $of . '-private';
}

function letters_config(): array {
  static $c = null;
  if ($c !== null) return $c;
  $read = function (string $of): array {
    $file = letters_dir($of) . '/config.php';
    $v = @is_readable($file) ? (require $file) : [];
    return is_array($v) ? $v : [];
  };
  $c = $read('becoming');
  if (empty($c['mailerlite_key'])) $c['mailerlite_key'] = (string)($read('nnart')['mailerlite_key'] ?? '');
  return $c += ['mailerlite_group' => LETTERS_GROUP, 'from' => LETTERS_FROM, 'site' => 'https://becomingnn.com', 'api' => 'https://connect.mailerlite.com/api'];
}

/** Only from the site's own pages. */
function same_origin(): void {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  if ($origin !== '' && $origin !== rtrim((string)letters_config()['site'], '/')) reply(403, ['ok' => false, 'error' => 'origin']);
}

/** At most $per tries an hour from one visitor, and $all from everyone (DreamHost lets a site write to 200 an hour).
 *  The CDN stands before the server, so the visitor is told apart by what it passes on; that can be made up, and the
 *  second limit cannot. */
function slow_down(int $per, int $all): void {
  $who = ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
  $now = time();
  foreach ([[hash('sha256', $who . '|becoming'), $per], ['all', $all]] as [$name, $most]) {
    $file = sys_get_temp_dir() . '/becoming-letter-' . $name;
    $times = is_file($file) ? array_filter(array_map('intval', explode(',', (string)file_get_contents($file))), fn($t) => $t > $now - 3600) : [];
    if (count($times) >= $most) reply(429, ['ok' => false, 'error' => 'busy']);
    $times[] = $now;
    @file_put_contents($file, implode(',', $times), LOCK_EX);
  }
}

/** Runs $change on the list under a lock and saves the list it gives back; what else it gives back is returned. */
function letters_edit(callable $change): mixed {
  $dir = letters_dir() . '/letters';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $h = @fopen($dir . '/list.json', 'c+');
  if (!$h || !flock($h, LOCK_EX)) {
    error_log('newsletter: the list cannot be opened');
    reply(503, ['ok' => false, 'error' => 'storage']);
  }
  @chmod($dir . '/list.json', 0600);
  $now = time();
  $list = array_filter(json_decode((string)stream_get_contents($h), true) ?: [], fn($e) => match ($e['status']) {
    'pending' => $e['at'] > $now - LETTERS_KEEP,
    'done' => $e['at'] > $now - LETTERS_DONE,
    default => true,
  });
  [$list, $out] = $change($list);
  $json = json_encode($list, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  rewind($h);
  ftruncate($h, 0);
  fwrite($h, $json);
  fflush($h);
  flock($h, LOCK_UN);
  fclose($h);
  return $out;
}

/** Puts a confirmed address on BECOMING's list at MailerLite. False if it is not set up or did not answer yes. */
function letters_hand_over(string $email, int $at): bool {
  $c = letters_config();
  if ($c['mailerlite_key'] === '' || (string)$c['mailerlite_group'] === '') return false;
  $when = gmdate('Y-m-d H:i:s', $at);
  $h = curl_init($c['api'] . '/subscribers');
  curl_setopt_array($h, [
    CURLOPT_POST => true,
    // resubscribe: someone who had left, and has now asked again and confirmed it
    CURLOPT_POSTFIELDS => json_encode(['email' => $email, 'status' => 'active', 'resubscribe' => true, 'groups' => [(string)$c['mailerlite_group']],
      'subscribed_at' => $when, 'opted_in_at' => $when]),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT => 9,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json', 'Authorization: Bearer ' . $c['mailerlite_key']],
  ]);
  curl_exec($h);
  $code = (int)curl_getinfo($h, CURLINFO_RESPONSE_CODE);
  if ($code === 200 || $code === 201) return true;
  error_log('newsletter: MailerLite answered ' . $code);
  return false;
}

/** The one email: plain words, and the same in his black and gold with a button. */
function letters_ask(string $email, string $token): bool {
  $c = letters_config();
  $link = rtrim((string)$c['site'], '/') . '/letter.php?yes=' . $token;
  $line = 'You asked for new art, music and stories from BECOMING by email. Tap yes, and you are on the list.';
  $not = 'If it was not you, do nothing: no more emails will come.';
  $text = "Stay with the story.\r\n\r\n$line\r\n\r\nYes: $link\r\n\r\n$not\r\n\r\nNiels Nielsen, becomingnn.com\r\n";
  $html = '<!doctype html><html lang="en"><body style="margin:0;background:#060504"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#060504"><tr><td align="center" style="padding:56px 24px">'
    . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px"><tr><td align="center" style="font-family:Georgia,serif;color:#f4efe6">'
    . '<p style="margin:0 0 26px;font:600 12px Helvetica,Arial,sans-serif;letter-spacing:.2em;color:#e8c57a">BECOMING</p>'
    . '<h1 style="margin:0 0 20px;font:700 34px/1.1 Didot,\'Bodoni 72\',Georgia,serif">Stay with the story.</h1>'
    . '<p style="margin:0 0 32px;font-size:18px;line-height:1.5;color:#cfc7b8">' . $line . '</p>'
    . '<a href="' . $link . '" style="display:inline-block;padding:16px 46px;border-radius:40px;background:#e9bd68;color:#14100a;font:700 16px Helvetica,Arial,sans-serif;letter-spacing:.14em;text-decoration:none">YES</a>'
    . '<p style="margin:34px 0 0;font:14px/1.5 Helvetica,Arial,sans-serif;color:#a39a8b">' . $not . '</p>'
    . '<p style="margin:30px 0 0;font:14px Helvetica,Arial,sans-serif;color:#a39a8b">Niels Nielsen, <a href="' . $c['site'] . '" style="color:#e8c57a">becomingnn.com</a></p>'
    . '</td></tr></table></td></tr></table></body></html>';
  $part = 'becoming-' . bin2hex(random_bytes(12));
  $body = '';
  foreach (['text/plain' => $text, 'text/html' => $html] as $type => $words)
    $body .= "--$part\r\nContent-Type: $type; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($words)) . "\r\n";
  $from = (string)$c['from'];
  $headers = ['From: ' . '"' . LETTERS_NAME . '" <' . $from . '>', 'MIME-Version: 1.0', 'Content-Type: multipart/alternative; boundary="' . $part . '"', 'Auto-Submitted: auto-generated'];
  return mail($email, 'Stay with the story: tap yes', $body . "--$part--\r\n", implode("\r\n", $headers), '-f' . $from);
}
