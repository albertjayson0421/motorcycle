<?php

declare(strict_types=1);

use yii\db\Migration;

/**
 * Everyone the shop knows: admins, agents and clients.
 */
class m261224_020000_create_user_table extends Migration
{
    public function safeUp(): void
    {
        $this->createTable('{{%user}}', [
            'id' => $this->primaryKey()->unsigned(),
            'role' => "ENUM('admin', 'agent', 'client') NOT NULL",
            'status' => "ENUM('active', 'inactive') NOT NULL DEFAULT 'active'",
            'name' => $this->string(120)->notNull(),
            'email' => $this->string(190)->notNull()->unique(),
            'phone' => $this->string(30)->notNull(),
            'password_hash' => $this->string()->null()->comment('Empty for walk-in clients, who cannot sign in'),
            'created_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
            'updated_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
        ]);
        $this->createIndex('idx-user-role-name', '{{%user}}', ['role', 'name']);
    }

    public function safeDown(): void
    {
        $this->dropTable('{{%user}}');
    }
}
