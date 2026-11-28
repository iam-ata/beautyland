<?php

declare(strict_types=1);

namespace Tests\Stress;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

abstract class ParallelStressTestCase extends TestCase
{
    protected ?string $sqliteFile = null;

    /**
     * @var array<string, string>
     */
    protected array $workerEnv = [];

    protected function prepareSharedDatabase(): void
    {
        $mysqlPort = getenv('BEAUTYLAND_MYSQL_STRESS_PORT');

        if (is_string($mysqlPort) && $mysqlPort !== '') {
            $host = getenv('BEAUTYLAND_MYSQL_STRESS_HOST') ?: '127.0.0.1';
            $database = getenv('BEAUTYLAND_MYSQL_STRESS_DB') ?: 'beautyland_stress';
            $username = getenv('BEAUTYLAND_MYSQL_STRESS_USER') ?: 'root';
            $password = getenv('BEAUTYLAND_MYSQL_STRESS_PASS') ?: '';

            Config::set('database.default', 'mysql');
            Config::set('database.connections.mysql.host', $host);
            Config::set('database.connections.mysql.port', (int) $mysqlPort);
            Config::set('database.connections.mysql.database', $database);
            Config::set('database.connections.mysql.username', $username);
            Config::set('database.connections.mysql.password', $password);
            Config::set('cache.default', 'database');

            DB::purge('mysql');
            Artisan::call('migrate:fresh', ['--force' => true]);
            Artisan::call('db:seed', ['--force' => true]);

            $this->workerEnv = [
                'APP_ENV' => 'testing',
                'APP_KEY' => 'base64:pqQzSiwR4hOaTctRYL7W1LiWmsRsDqA4IXJsq5jA4mA=',
                'DB_CONNECTION' => 'mysql',
                'DB_HOST' => $host,
                'DB_PORT' => $mysqlPort,
                'DB_DATABASE' => $database,
                'DB_USERNAME' => $username,
                'DB_PASSWORD' => $password,
                'CACHE_STORE' => 'database',
                'QUEUE_CONNECTION' => 'sync',
                'SMS_DRIVER' => 'log',
                'ADMIN_INITIAL_PASSWORD' => 'TestingAdmin#2026Strong',
            ];

            return;
        }

        $dir = storage_path('framework/testing');
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }

        $this->sqliteFile = $dir.'/stress_'.uniqid('', true).'.sqlite';
        touch($this->sqliteFile);

        Config::set('database.default', 'sqlite');
        Config::set('database.connections.sqlite.database', $this->sqliteFile);
        Config::set('database.connections.sqlite.busy_timeout', 15000);
        Config::set('database.connections.sqlite.journal_mode', 'WAL');
        Config::set('database.connections.sqlite.transaction_mode', 'IMMEDIATE');
        Config::set('cache.default', 'file');

        DB::purge('sqlite');
        DB::connection('sqlite')->statement('PRAGMA journal_mode=WAL;');
        DB::connection('sqlite')->statement('PRAGMA busy_timeout=15000;');

        Artisan::call('migrate:fresh', ['--force' => true]);
        Artisan::call('db:seed', ['--force' => true]);

        $this->workerEnv = [
            'APP_ENV' => 'testing',
            'APP_KEY' => 'base64:pqQzSiwR4hOaTctRYL7W1LiWmsRsDqA4IXJsq5jA4mA=',
            'DB_CONNECTION' => 'sqlite',
            'DB_DATABASE' => $this->sqliteFile,
            'DB_BUSY_TIMEOUT' => '15000',
            'DB_JOURNAL_MODE' => 'WAL',
            'DB_SQLITE_TX_MODE' => 'IMMEDIATE',
            'CACHE_STORE' => 'file',
            'QUEUE_CONNECTION' => 'sync',
            'SMS_DRIVER' => 'log',
            'ADMIN_INITIAL_PASSWORD' => 'TestingAdmin#2026Strong',
        ];
    }

    protected function tearDown(): void
    {
        if ($this->sqliteFile !== null) {
            DB::disconnect();
            foreach (['', '-wal', '-shm'] as $suffix) {
                $path = $this->sqliteFile.$suffix;
                if (is_file($path)) {
                    @unlink($path);
                }
            }
        }

        parent::tearDown();
    }

    /**
     * Spawns N concurrent worker processes firing requests simultaneously.
     *
     * @param  list<array{method: string, uri: string, headers?: array<string, string>, body?: array<string, mixed>}>  $jobs
     * @return list<array{exit: int, status: int, body: array<string, mixed>|null, stderr: string}>
     */
    protected function runConcurrentWorkers(array $jobs): array
    {
        $phpBinary = PHP_BINARY;
        $workerScript = base_path('tests/Stress/worker.php');

        /** @var list<Process> $processes */
        $processes = [];
        foreach ($jobs as $job) {
            $process = new Process(
                command: [$phpBinary, $workerScript],
                cwd: base_path(),
                env: $this->workerEnv,
                input: json_encode($job, JSON_THROW_ON_ERROR),
                timeout: 60.0,
            );
            $processes[] = $process;
        }

        // Launch all workers concurrently
        foreach ($processes as $process) {
            $process->start();
        }

        $results = [];
        foreach ($processes as $process) {
            $exit = $process->wait();
            $out = trim($process->getOutput());
            $decoded = $out !== '' ? json_decode($out, true) : null;

            $results[] = [
                'exit' => $exit,
                'status' => is_array($decoded) && isset($decoded['status']) ? (int) $decoded['status'] : 500,
                'body' => is_array($decoded) && is_array($decoded['body'] ?? null) ? $decoded['body'] : null,
                'stderr' => trim($process->getErrorOutput()),
            ];
        }

        return $results;
    }
}
