<!DOCTYPE html>
<html lang="en">
<?php
/**
 * Access Denied Page Template
 * Displays 403 Forbidden error message when user lacks permission.
 */
?>
<head>
    <meta charset="utf-8">
    <title>403 Forbidden · <?= function_exists('cfg') ? e(cfg('app_name')) : 'Cafe Agapita' ?></title>
    <style>
        body { font-family: sans-serif; background: #f7f6f0; color: #25332b; display: grid; place-items: center; min-height: 100vh; margin: 0; }
        .box { text-align: center; }
        h1 { color: #df6258; }
        a { color: #354a40; }
    </style>
</head>
<body>
    <div class="box">
        <h1>403 — Forbidden</h1>
        <p>You don't have permission to access this resource.</p>
        <p><a href="javascript:history.back()">Go back</a></p>
    </div>
</body>
</html>
