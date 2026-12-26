<?php

declare(strict_types=1);

namespace app\tests\Support;

use JsonSchema\Validator;
use RuntimeException;
use Symfony\Component\Yaml\Yaml;

/**
 * Reads docs/api.yaml, so the tests can compare the API with what it promises.
 */
final class Contract
{
    private const METHODS = ['get', 'post', 'patch'];

    private static ?array $document = null;

    /**
     * Every operation, such as "GET /rentals/{id}".
     * @return array<string, array<string, mixed>>
     */
    public static function operations(): array
    {
        $operations = [];
        foreach (self::document()['paths'] as $path => $item) {
            foreach (self::METHODS as $method) {
                if (isset($item[$method])) {
                    $operations[strtoupper($method) . ' ' . $path] = $item[$method];
                }
            }
        }

        return $operations;
    }

    /**
     * The names an operation reads from the query string, such as "status" and "page".
     * @return string[]
     */
    public static function filters(string $operation): array
    {
        $parameters = array_map(self::expand(...), self::operations()[$operation]['parameters'] ?? []);

        return array_column(array_filter($parameters, static fn(array $parameter): bool => $parameter['in'] === 'query'), 'name');
    }

    /**
     * What is wrong with an answer: a status the contract doesn't list, or missing, extra or wrong fields.
     * @return string[]
     */
    public static function problems(string $operation, int $status, string $body): array
    {
        $responses = self::operations()[$operation]['responses'] ?? throw new RuntimeException("$operation is not in docs/api.yaml.");
        if (!isset($responses[$status])) {
            return ["docs/api.yaml doesn't list status $status for $operation."];
        }

        $schema = self::expand($responses[$status])['content']['application/json']['schema'] ?? null;
        if ($schema === null) {
            return $body === '' ? [] : ["The contract says that status $status has no body."];
        }

        $data = json_decode($body);
        $validator = new Validator();
        $validator->validate($data, json_decode((string) json_encode(self::expand($schema))));

        return array_map(static fn(array $error): string => trim("$error[property] $error[message]"), $validator->getErrors());
    }

    /** Follows references and joins "allOf" parts, so that a field the contract doesn't know can be refused. */
    private static function expand(array $schema): array
    {
        if (isset($schema['$ref'])) {
            $target = self::document();
            foreach (explode('/', substr($schema['$ref'], 2)) as $key) {
                $target = $target[$key];
            }

            return self::expand($target);
        }

        foreach ($schema['allOf'] ?? [] as $part) {
            $part = self::expand($part);
            $schema['properties'] = ($schema['properties'] ?? []) + ($part['properties'] ?? []);
            $schema['required'] = [...$schema['required'] ?? [], ...$part['required'] ?? []];
            $schema += $part;
        }
        unset($schema['allOf']);
        $schema = array_filter($schema, static fn(mixed $value): bool => $value !== []);

        if (isset($schema['properties'])) {
            $schema['properties'] = array_map(self::expand(...), $schema['properties']);
            $schema['additionalProperties'] = false;
        }
        if (isset($schema['items'])) {
            $schema['items'] = self::expand($schema['items']);
        }
        if (isset($schema['oneOf'])) {
            $schema['oneOf'] = array_map(self::expand(...), $schema['oneOf']);
        }

        return $schema;
    }

    private static function document(): array
    {
        return self::$document ??= Yaml::parseFile(dirname(__DIR__, 3) . '/docs/api.yaml');
    }
}
