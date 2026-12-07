import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPointsEarnedToAnswer1796670068528 implements MigrationInterface {
    name = 'AddPointsEarnedToAnswer1796670068528'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "answer"
            ADD "points_earned" integer NOT NULL DEFAULT '0'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "answer" DROP COLUMN "points_earned"
        `);
    }

}
