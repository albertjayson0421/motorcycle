<?php

declare(strict_types=1);

namespace app\models;

use app\components\Clock;
use Yii;
use yii\db\ActiveQuery;
use yii\db\ActiveRecord;

/**
 * Proof that someone signed in. The token itself is sent once and never stored: the table only has its hash, so a
 * copy of the database can't be used to sign in.
 *
 * @property int $id
 * @property int $user_id
 * @property string $token_hash
 * @property string $expires_at
 * @property string $created_at
 *
 * @property-read User $user
 */
class AccessToken extends ActiveRecord
{
    private const LIFETIME = '+7 days';

    public static function tableName(): string
    {
        return '{{%access_token}}';
    }

    /**
     * Signs a person in.
     * @return array{token: string, expires_at: string} the only time the token can be read
     */
    public static function issue(User $user): array
    {
        $now = self::now();
        // Signing in is a good moment to clear out what this person left behind.
        self::deleteAll(['and', ['user_id' => $user->id], ['<=', 'expires_at', $now->format('Y-m-d H:i:s')]]);

        $token = Yii::$app->security->generateRandomString(43);
        $record = new self([
            'user_id' => $user->id,
            'token_hash' => self::hash($token),
            'expires_at' => $now->modify(self::LIFETIME)->format('Y-m-d H:i:s'),
        ]);
        $record->insert(false);

        return ['token' => $token, 'expires_at' => $record->expires_at];
    }

    /** Finds a token that hasn't expired. */
    public static function findValid(string $token): ?self
    {
        $record = self::find()
            ->where(['token_hash' => self::hash($token)])
            ->andWhere(['>', 'expires_at', self::now()->format('Y-m-d H:i:s')])
            ->one();

        return $record instanceof self ? $record : null;
    }

    public function getUser(): ActiveQuery
    {
        return $this->hasOne(User::class, ['id' => 'user_id']);
    }

    /** The token is long and random, so a fast hash is safe here. Passwords need the slow kind. */
    private static function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    private static function now(): \DateTimeImmutable
    {
        return Yii::$container->get(Clock::class)->now();
    }
}
