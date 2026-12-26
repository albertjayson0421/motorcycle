<?php

declare(strict_types=1);

use yii\db\Migration;

/**
 * What staff recorded when a motorcycle left with a client (check-out) or came back (check-in).
 */
class m261224_020400_create_handover_table extends Migration
{
    public function safeUp(): void
    {
        $this->createTable('{{%handover}}', [
            'id' => $this->primaryKey()->unsigned(),
            'rental_id' => $this->integer()->unsigned()->notNull(),
            'type' => "ENUM('check_out', 'check_in') NOT NULL",
            'recorded_by' => $this->integer()->unsigned()->notNull(),
            'recorded_at' => $this->dateTime()->notNull(),
            'odometer_km' => $this->integer()->unsigned()->notNull(),
            'fuel_percent' => $this->tinyInteger()->unsigned()->notNull(),
            'notes' => $this->string(1000)->null(),
        ]);
        $this->execute('ALTER TABLE {{%handover}} ADD CONSTRAINT [[ck-handover-fuel]] CHECK ([[fuel_percent]] <= 100)');

        // The database itself refuses a second check-out or check-in for the same rental.
        $this->createIndex('uq-handover-rental-type', '{{%handover}}', ['rental_id', 'type'], true);
        // Adds up revenue by the day motorcycles came back.
        $this->createIndex('idx-handover-type-recorded_at', '{{%handover}}', ['type', 'recorded_at']);

        $this->addForeignKey('fk-handover-rental_id', '{{%handover}}', 'rental_id', '{{%rental}}', 'id', 'RESTRICT');
        $this->addForeignKey('fk-handover-recorded_by', '{{%handover}}', 'recorded_by', '{{%user}}', 'id', 'RESTRICT');
    }

    public function safeDown(): void
    {
        $this->dropTable('{{%handover}}');
    }
}
