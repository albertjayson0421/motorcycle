<?php

declare(strict_types=1);

use yii\db\Migration;

/**
 * One row for each device someone is signed in on.
 */
class m261224_020100_create_access_token_table extends Migration
{
    public function safeUp(): void
    {
        $this->createTable('{{%access_token}}', [
            'id' => $this->primaryKey()->unsigned(),
            'user_id' => $this->integer()->unsigned()->notNull(),
            'token_hash' => $this->char(64)->notNull()->unique()->comment('SHA-256 of the token, which itself is never stored'),
            'expires_at' => $this->dateTime()->notNull(),
            'created_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
        ]);
        $this->addForeignKey('fk-access_token-user_id', '{{%access_token}}', 'user_id', '{{%user}}', 'id', 'CASCADE');
    }

    public function safeDown(): void
    {
        $this->dropTable('{{%access_token}}');
    }
}
