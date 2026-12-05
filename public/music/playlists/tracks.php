<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const COLUMNS = [
    'track_uri', 'playlist_title', 'playlist_order', 'artist', 'title',
    'duration', 'parent_release', 'record_label', 'release_date', 'popularity',
    'added_at', 'genres', 'loudness', 'tempo', 'notes',
];

function failRequest(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_THROW_ON_ERROR);
    exit;
}

function requestInteger(mixed $value, int $min, int $max): int
{
    if (!is_string($value) && !is_int($value)) {
        failRequest(400, 'Invalid paging or ordering parameter.');
    }
    $number = filter_var($value, FILTER_VALIDATE_INT);
    if ($number === false || $number < $min || $number > $max) {
        failRequest(400, 'Invalid paging or ordering parameter.');
    }
    return $number;
}

function searchValue(mixed $search): string
{
    if (!is_array($search) || !isset($search['value']) || !is_string($search['value'])) {
        failRequest(400, 'Invalid search parameter.');
    }
    if (($search['regex'] ?? 'false') !== 'false') {
        failRequest(400, 'Regular expression searches are not supported.');
    }
    if (strlen($search['value']) > 200 || preg_match('//u', $search['value']) !== 1) {
        failRequest(400, 'Search must be valid UTF-8 and at most 200 bytes.');
    }
    return trim($search['value']);
}

function searchTerms(string $value): array
{
    preg_match_all('/"([^"]+)"|(\S+)/u', $value, $matches, PREG_SET_ORDER);
    if (count($matches) > 10) {
        failRequest(400, 'Search may contain at most 10 terms.');
    }
    return array_map(
        static fn(array $match): string => $match[1] !== '' ? $match[1] : $match[2],
        $matches
    );
}

function whereTerms(array $terms, array $columns, array &$params): array
{
    $conditions = [];
    foreach ($terms as $term) {
        $parts = [];
        $escaped = str_replace(['=', '%', '_'], ['==', '=%', '=_'], $term);
        foreach ($columns as $column) {
            $parts[] = "`$column` LIKE ? ESCAPE '='";
            $params[] = '%' . $escaped . '%';
        }
        $conditions[] = '(' . implode(' OR ', $parts) . ')';
    }
    return $conditions;
}

function databaseSettings(): array
{
    $settings = [
        'host' => getenv('PLAYLIST_DB_HOST'),
        'database' => getenv('PLAYLIST_DB_NAME'),
        'user' => getenv('PLAYLIST_DB_USER'),
        'password' => getenv('PLAYLIST_DB_PASSWORD'),
        'port' => getenv('PLAYLIST_DB_PORT'),
    ];
    if ($settings['host'] !== false && $settings['host'] !== '' &&
        $settings['database'] !== false && $settings['database'] !== '' &&
        $settings['user'] !== false && $settings['user'] !== '' &&
        $settings['password'] !== false) {
        return $settings;
    }

    $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($documentRoot === false || $documentRoot === DIRECTORY_SEPARATOR) {
        throw new RuntimeException('Cannot locate a private playlist database configuration.');
    }
    $path = dirname($documentRoot) . DIRECTORY_SEPARATOR . 'playlist-db.php';
    $resolvedPath = realpath($path);
    if ($resolvedPath === false || dirname($resolvedPath) !== dirname($documentRoot) ||
        !is_file($resolvedPath) || !is_readable($resolvedPath)) {
        throw new RuntimeException('Playlist database environment variables or private configuration are missing.');
    }
    $private = require $resolvedPath;
    if (!is_array($private)) {
        throw new RuntimeException('Invalid private playlist database configuration.');
    }
    foreach (['host', 'database', 'user', 'password'] as $key) {
        if (!isset($private[$key]) || !is_string($private[$key]) ||
            ($key !== 'password' && $private[$key] === '')) {
            throw new RuntimeException('Private playlist database configuration is incomplete.');
        }
    }
    if (isset($private['port']) && !is_string($private['port']) && !is_int($private['port'])) {
        throw new RuntimeException('Invalid playlist database port.');
    }
    return [
        'host' => $private['host'],
        'database' => $private['database'],
        'user' => $private['user'],
        'password' => $private['password'],
        'port' => $private['port'] ?? false,
    ];
}

try {
    $draw = requestInteger($_GET['draw'] ?? null, 0, 2147483647);
    $start = requestInteger($_GET['start'] ?? null, 0, 2147483647);
    $length = requestInteger($_GET['length'] ?? null, 1, 100);
    $globalSearch = searchValue($_GET['search'] ?? null);
    $requestedColumns = $_GET['columns'] ?? null;
    if (!is_array($requestedColumns) || count($requestedColumns) !== count(COLUMNS)) {
        failRequest(400, 'Invalid column parameters.');
    }

    $params = [];
    $conditions = whereTerms(searchTerms($globalSearch), COLUMNS, $params);
    foreach (COLUMNS as $index => $column) {
        if (!isset($requestedColumns[$index]) || !is_array($requestedColumns[$index])) {
            failRequest(400, 'Invalid column parameters.');
        }
        $search = searchValue($requestedColumns[$index]['search'] ?? null);
        $conditions = array_merge($conditions, whereTerms(searchTerms($search), [$column], $params));
    }
    $where = $conditions ? ' WHERE ' . implode(' AND ', $conditions) : '';

    $requestedOrder = $_GET['order'] ?? [];
    if (!is_array($requestedOrder) || count($requestedOrder) > count(COLUMNS)) {
        failRequest(400, 'Invalid ordering parameters.');
    }
    $order = [];
    foreach ($requestedOrder as $item) {
        if (!is_array($item)) {
            failRequest(400, 'Invalid ordering parameters.');
        }
        $index = requestInteger($item['column'] ?? null, 0, count(COLUMNS) - 1);
        $direction = $item['dir'] ?? null;
        if ($direction !== 'asc' && $direction !== 'desc') {
            failRequest(400, 'Invalid ordering direction.');
        }
        $order[] = '`' . COLUMNS[$index] . '` ' . strtoupper($direction);
    }
    $order[] = '`id` ASC';

    $settings = databaseSettings();
    $host = $settings['host'];
    $database = $settings['database'];
    $user = $settings['user'];
    $password = $settings['password'];
    $port = $settings['port'];
    if (strpbrk($host . $database, ";\r\n") !== false) {
        throw new RuntimeException('Invalid playlist database connection settings.');
    }
    if ($port === false || $port === '') {
        $port = 3306;
    } else {
        $port = filter_var($port, FILTER_VALIDATE_INT);
        if ($port === false || $port < 1 || $port > 65535) {
            throw new RuntimeException('Invalid playlist database port.');
        }
    }
    $pdo = new PDO(
        "mysql:host=$host;port=$port;dbname=$database;charset=utf8mb4",
        $user,
        $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
    $total = (int) $pdo->query('SELECT COUNT(*) FROM `playlist_tracks`')->fetchColumn();
    if ($where === '') {
        $filtered = $total;
    } else {
        $count = $pdo->prepare('SELECT COUNT(*) FROM `playlist_tracks`' . $where);
        $count->execute($params);
        $filtered = (int) $count->fetchColumn();
    }
    $fields = implode(', ', array_map(static fn(string $column): string => "`$column`", COLUMNS));
    $query = $pdo->prepare(
        "SELECT $fields FROM `playlist_tracks`$where ORDER BY " . implode(', ', $order) . ' LIMIT ? OFFSET ?'
    );
    foreach ($params as $index => $value) {
        $query->bindValue($index + 1, $value, PDO::PARAM_STR);
    }
    $query->bindValue(count($params) + 1, $length, PDO::PARAM_INT);
    $query->bindValue(count($params) + 2, $start, PDO::PARAM_INT);
    $query->execute();
    $rows = $query->fetchAll(PDO::FETCH_NUM);
    foreach ($rows as &$row) {
        foreach ($row as &$value) {
            if ($value === null) $value = '';
        }
        unset($value);
    }
    unset($row);
    echo json_encode(
        ['draw' => $draw, 'recordsTotal' => $total, 'recordsFiltered' => $filtered, 'data' => $rows],
        JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE
    );
} catch (Throwable $error) {
    error_log('Playlist database request failed: ' . $error->getMessage());
    failRequest(500, 'Unable to load playlist tracks.');
}
