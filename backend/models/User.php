<?php

declare(strict_types=1);

namespace app\models;

use Yii;
use yii\db\ActiveQuery;
use yii\db\ActiveRecord;
use yii\web\IdentityInterface;

/**
 * An admin, an agent or a client.
 *
 * @property int $id
 * @property string $role
 * @property string $status
 * @property string $name
 * @property string $email
 * @property string $phone
 * @property string|null $password_hash
 * @property string $created_at
 * @property string $updated_at
 *
 * @property-read array{recorded_by: int, total: int}|null $handoverTotal
 */
class User extends ActiveRecord implements IdentityInterface
{
    public const ROLE_ADMIN = 'admin';
    public const ROLE_AGENT = 'agent';
    public const ROLE_CLIENT = 'client';

    public const STATUS_ACTIVE = 'active';
    public const STATUS_INACTIVE = 'inactive';

    /** For people who sign in. Without it a password is ignored, so walk-in clients never get one. */
    public const SCENARIO_ACCOUNT = 'account';

    /** A new password as it was typed. It is hashed on save and never stored. */
    public mixed $password = null;

    /** The token that this request was sent with. */
    public ?AccessToken $currentToken = null;

    public static function tableName(): string
    {
        return '{{%user}}';
    }

    public function rules(): array
    {
        return [
            [['name', 'email', 'phone'], 'trim'],
            ['email', 'filter', 'filter' => mb_strtolower(...), 'skipOnEmpty' => true, 'skipOnArray' => true],
            // The "!" stops a request from setting these two.
            ['!status', 'default', 'value' => self::STATUS_ACTIVE],
            [['!role', '!status', 'name', 'email', 'phone'], 'required'],
            ['!role', 'in', 'range' => [self::ROLE_ADMIN, self::ROLE_AGENT, self::ROLE_CLIENT]],
            ['!status', 'in', 'range' => [self::STATUS_ACTIVE, self::STATUS_INACTIVE]],
            ['name', 'string', 'max' => 120],
            ['email', 'string', 'max' => 190],
            ['email', 'email'],
            ['email', 'unique', 'message' => 'This email address is already in use.'],
            ['phone', 'string', 'max' => 30],
            [
                'password',
                'required',
                'when' => static fn(self $user): bool => $user->isNewRecord,
                'on' => self::SCENARIO_ACCOUNT,
            ],
            [
                'password',
                'string',
                'min' => 8,
                // Leaving the password out keeps the old one. An empty password is simply too short.
                'skipOnEmpty' => false,
                'when' => static fn(self $user): bool => $user->password !== null,
                'on' => self::SCENARIO_ACCOUNT,
            ],
            // The hash function only looks at the first 72 bytes, so a longer password would be cut off silently.
            ['password', 'string', 'max' => 72, 'encoding' => '8bit', 'on' => self::SCENARIO_ACCOUNT],
        ];
    }

    public function beforeSave($insert): bool
    {
        if ($this->password !== null) {
            $this->password_hash = Yii::$app->security->generatePasswordHash($this->password);
            $this->password = null;
        }

        return parent::beforeSave($insert);
    }

    /** A new password or a deactivated account ends every session of that person at once. */
    public function afterSave($insert, $changedAttributes): void
    {
        parent::afterSave($insert, $changedAttributes);
        $isSwitchedOff = isset($changedAttributes['status']) && $this->status === self::STATUS_INACTIVE;
        if (!$insert && (isset($changedAttributes['password_hash']) || $isSwitchedOff)) {
            AccessToken::deleteAll(['user_id' => $this->id]);
        }
    }

    /** Saves the account and ends its sessions together, or does neither. */
    public function transactions(): array
    {
        return [self::SCENARIO_DEFAULT => self::OP_UPDATE, self::SCENARIO_ACCOUNT => self::OP_UPDATE];
    }

    public function isStaff(): bool
    {
        return $this->role === self::ROLE_AGENT || $this->role === self::ROLE_ADMIN;
    }

    /** How many check-outs and check-ins someone has recorded. The database counts them, for a whole list at once. */
    public function getHandoverTotal(): ActiveQuery
    {
        return $this->hasOne(Handover::class, ['recorded_by' => 'id'])
            ->select(['recorded_by', 'total' => 'COUNT(*)'])
            ->groupBy('recorded_by')
            ->asArray();
    }

    /** Called for every request with a token. Deactivated people are refused at once, whatever their token says. */
    public static function findIdentityByAccessToken($token, $type = null): ?self
    {
        $accessToken = AccessToken::findValid($token);
        $user = $accessToken?->user;
        if ($user === null || $user->status !== self::STATUS_ACTIVE) {
            return null;
        }
        $user->currentToken = $accessToken;

        return $user;
    }

    public static function findIdentity($id): ?self
    {
        return self::findOne(['id' => $id, 'status' => self::STATUS_ACTIVE]);
    }

    public function getId(): int
    {
        return $this->id;
    }

    /** Only needed for "remember me" cookies, which this API doesn't have. */
    public function getAuthKey(): ?string
    {
        return null;
    }

    public function validateAuthKey($authKey): bool
    {
        return false;
    }
}
