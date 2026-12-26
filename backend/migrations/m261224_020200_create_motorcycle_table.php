<?php

declare(strict_types=1);

use yii\db\Migration;

/**
 * One row for each physical motorcycle. Its status covers only what an admin decides. Whether it is
 * rented comes from the rental table.
 */
class m261224_020200_create_motorcycle_table extends Migration
{
    public function safeUp(): void
    {
        $this->createTable('{{%motorcycle}}', [
            'id' => $this->primaryKey()->unsigned(),
            'plate_number' => $this->string(20)->notNull()->unique(),
            'brand' => $this->string(60)->notNull(),
            'model' => $this->string(80)->notNull(),
            'year' => $this->smallInteger()->unsigned()->notNull(),
            'category' => "ENUM('scooter', 'naked', 'sport', 'cruiser', 'touring', 'adventure') NOT NULL",
            'engine_cc' => $this->smallInteger()->unsigned()->notNull(),
            'daily_rate' => $this->decimal(10, 2)->notNull(),
            'odometer_km' => $this->integer()->unsigned()->notNull()->defaultValue(0)->comment('Latest reading'),
            'status' => "ENUM('in_service', 'maintenance', 'retired') NOT NULL DEFAULT 'in_service'",
            'image_url' => $this->string()->null(),
            'description' => $this->text()->null(),
            'created_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
            'updated_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
        ]);
        $this->createIndex('idx-motorcycle-status-category', '{{%motorcycle}}', ['status', 'category']);
        $this->execute('ALTER TABLE {{%motorcycle}} ADD CONSTRAINT [[ck-motorcycle-daily_rate]] CHECK ([[daily_rate]] > 0)');
    }

    public function safeDown(): void
    {
        $this->dropTable('{{%motorcycle}}');
    }
}
