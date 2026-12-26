<?php

declare(strict_types=1);

use yii\db\Migration;

/**
 * One booking of one motorcycle by one client.
 */
class m261224_020300_create_rental_table extends Migration
{
    public function safeUp(): void
    {
        $this->createTable('{{%rental}}', [
            'id' => $this->primaryKey()->unsigned(),
            'reference' => $this->char(8)->notNull()->unique()->comment('Short code people can read out'),
            'motorcycle_id' => $this->integer()->unsigned()->notNull(),
            'client_id' => $this->integer()->unsigned()->notNull(),
            'created_by' => $this->integer()->unsigned()->notNull()->comment('The client, or the agent who booked for them'),
            'status' => "ENUM('reserved', 'active', 'completed', 'cancelled') NOT NULL DEFAULT 'reserved'",
            'start_date' => $this->date()->notNull(),
            'end_date' => $this->date()->notNull()->comment('Due date. The motorcycle can go out again on this day'),
            'daily_rate' => $this->decimal(10, 2)->notNull()->comment('Copied from the motorcycle at booking'),
            'late_days' => $this->smallInteger()->unsigned()->notNull()->defaultValue(0)->comment('Set at check-in'),
            'total_amount' => $this->decimal(12, 2)->notNull(),
            'cancelled_at' => $this->dateTime()->null(),
            'created_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
            'updated_at' => 'DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
        ]);
        $this->execute('ALTER TABLE {{%rental}} ADD CONSTRAINT [[ck-rental-dates]] CHECK ([[end_date]] > [[start_date]])');

        // Finds rentals that overlap a date range for one motorcycle.
        $this->createIndex('idx-rental-availability', '{{%rental}}', ['motorcycle_id', 'status', 'start_date', 'end_date']);
        // Finds what is due today or overdue.
        $this->createIndex('idx-rental-due', '{{%rental}}', ['status', 'end_date']);
        $this->createIndex('idx-rental-client', '{{%rental}}', ['client_id', 'start_date']);

        // RESTRICT: motorcycles and people with rentals can never be deleted.
        $this->addForeignKey('fk-rental-motorcycle_id', '{{%rental}}', 'motorcycle_id', '{{%motorcycle}}', 'id', 'RESTRICT');
        $this->addForeignKey('fk-rental-client_id', '{{%rental}}', 'client_id', '{{%user}}', 'id', 'RESTRICT');
        $this->addForeignKey('fk-rental-created_by', '{{%rental}}', 'created_by', '{{%user}}', 'id', 'RESTRICT');
    }

    public function safeDown(): void
    {
        $this->dropTable('{{%rental}}');
    }
}
