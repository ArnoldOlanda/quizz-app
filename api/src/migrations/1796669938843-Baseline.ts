import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1796669938843 implements MigrationInterface {
    name = 'Baseline1796669938843'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "quiz_category" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying(100) NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                CONSTRAINT "PK_ac89194b30919dc6d8cab497ac8" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."quiz_difficulty_enum" AS ENUM('easy', 'medium', 'hard')
        `);
        await queryRunner.query(`
            CREATE TABLE "quiz" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying(100) NOT NULL,
                "difficulty" "public"."quiz_difficulty_enum" NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "categoryId" uuid,
                "userId" uuid,
                CONSTRAINT "PK_422d974e7217414e029b3e641d0" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."question_answer_enum" AS ENUM('A', 'B', 'C', 'D')
        `);
        await queryRunner.query(`
            CREATE TABLE "question" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "question" character varying(255) NOT NULL,
                "optionA" character varying(255) NOT NULL,
                "optionB" character varying(255) NOT NULL,
                "optionC" character varying(255) NOT NULL,
                "optionD" character varying(255) NOT NULL,
                "answer" "public"."question_answer_enum" NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "quizId" uuid,
                CONSTRAINT "PK_21e5786aa0ea704ae185a79b2d5" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."answer_answer_enum" AS ENUM('A', 'B', 'C', 'D')
        `);
        await queryRunner.query(`
            CREATE TABLE "answer" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "answer" "public"."answer_answer_enum" NOT NULL,
                "is_correct" boolean NOT NULL DEFAULT false,
                "response_time" integer NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "gameId" uuid,
                "questionId" uuid,
                "userId" uuid,
                CONSTRAINT "PK_9232db17b63fb1e94f97e5c224f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "game" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "started_at" TIMESTAMP,
                "ended_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "roomId" uuid,
                "quizId" uuid,
                CONSTRAINT "PK_352a30652cd352f552fef73dec5" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."room_status_enum" AS ENUM(
                'waiting',
                'in-progress',
                'completed',
                'finished'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "room" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "room_code" character varying(8) NOT NULL,
                "status" "public"."room_status_enum" NOT NULL DEFAULT 'waiting',
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "hostId" uuid,
                CONSTRAINT "UQ_f0921f07be524e7305b9221f42a" UNIQUE ("room_code"),
                CONSTRAINT "PK_c6d46db005d623e691b2fbcba23" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "email_verifications" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "tokenHash" character varying NOT NULL,
                "expiresAt" TIMESTAMP NOT NULL,
                "isUsed" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                "userId" uuid,
                CONSTRAINT "PK_c1ea2921e767f83cd44c0af203f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "permission" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying NOT NULL,
                "description" character varying NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                CONSTRAINT "UQ_240853a0c3353c25fb12434ad33" UNIQUE ("name"),
                CONSTRAINT "PK_3b8b97af9d9d8807e41e6f48362" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "role" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying NOT NULL,
                "description" character varying,
                "otherField" character varying,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP,
                CONSTRAINT "UQ_ae4578dcaed5adff96595e61660" UNIQUE ("name"),
                CONSTRAINT "PK_b36bcfe02fc8de3c57a8b2391c2" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "name" character varying(100) NOT NULL,
                "email" character varying(100) NOT NULL,
                "avatar" character varying,
                "password" character varying NOT NULL,
                "isActive" boolean NOT NULL DEFAULT false,
                "isSocialLogin" boolean NOT NULL DEFAULT false,
                "socialProvider" character varying,
                "deletedAt" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "password_reset_tokens" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "user_id" uuid NOT NULL,
                "expires_at" TIMESTAMP NOT NULL,
                "is_used" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_d16bebd73e844c48bca50ff8d3d" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "room_players_users" (
                "roomId" uuid NOT NULL,
                "usersId" uuid NOT NULL,
                CONSTRAINT "PK_632fb656265aa429f7c4bc70d6a" PRIMARY KEY ("roomId", "usersId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_d4ce899b3eeffe52929670e06a" ON "room_players_users" ("roomId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_d3037f192aea4c96903c548cac" ON "room_players_users" ("usersId")
        `);
        await queryRunner.query(`
            CREATE TABLE "role_permissions_permission" (
                "roleId" uuid NOT NULL,
                "permissionId" uuid NOT NULL,
                CONSTRAINT "PK_b817d7eca3b85f22130861259dd" PRIMARY KEY ("roleId", "permissionId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_b36cb2e04bc353ca4ede00d87b" ON "role_permissions_permission" ("roleId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_bfbc9e263d4cea6d7a8c9eb3ad" ON "role_permissions_permission" ("permissionId")
        `);
        await queryRunner.query(`
            CREATE TABLE "users_roles_role" (
                "usersId" uuid NOT NULL,
                "roleId" uuid NOT NULL,
                CONSTRAINT "PK_3fb5295f0482f3c5090b41a5427" PRIMARY KEY ("usersId", "roleId")
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_3ea8bcae76ff0b74bcc1340af8" ON "users_roles_role" ("usersId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_03c652226fd376f26b31503d40" ON "users_roles_role" ("roleId")
        `);
        await queryRunner.query(`
            ALTER TABLE "quiz"
            ADD CONSTRAINT "FK_f71164a9a1804f8ba5351bcf437" FOREIGN KEY ("categoryId") REFERENCES "quiz_category"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "quiz"
            ADD CONSTRAINT "FK_52c158a608620611799fd63a927" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "question"
            ADD CONSTRAINT "FK_4959a4225f25d923111e54c7cd2" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "answer"
            ADD CONSTRAINT "FK_cdf2cd157111cc483c57a95f3a6" FOREIGN KEY ("gameId") REFERENCES "game"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "answer"
            ADD CONSTRAINT "FK_a4013f10cd6924793fbd5f0d637" FOREIGN KEY ("questionId") REFERENCES "question"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "answer"
            ADD CONSTRAINT "FK_5a26907efcd78a856c8af5829e6" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "game"
            ADD CONSTRAINT "FK_994a98acf607acc24b090c9f161" FOREIGN KEY ("roomId") REFERENCES "room"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "game"
            ADD CONSTRAINT "FK_95bd197db52e87a3113380103c4" FOREIGN KEY ("quizId") REFERENCES "quiz"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "room"
            ADD CONSTRAINT "FK_9bc7387fd180347cbc5599270f3" FOREIGN KEY ("hostId") REFERENCES "users"("id") ON DELETE
            SET NULL ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "email_verifications"
            ADD CONSTRAINT "FK_4e63a91e0a684b31496bd50733e" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "password_reset_tokens"
            ADD CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "room_players_users"
            ADD CONSTRAINT "FK_d4ce899b3eeffe52929670e06a5" FOREIGN KEY ("roomId") REFERENCES "room"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "room_players_users"
            ADD CONSTRAINT "FK_d3037f192aea4c96903c548cac2" FOREIGN KEY ("usersId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "role_permissions_permission"
            ADD CONSTRAINT "FK_b36cb2e04bc353ca4ede00d87b9" FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "role_permissions_permission"
            ADD CONSTRAINT "FK_bfbc9e263d4cea6d7a8c9eb3ad2" FOREIGN KEY ("permissionId") REFERENCES "permission"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "users_roles_role"
            ADD CONSTRAINT "FK_3ea8bcae76ff0b74bcc1340af86" FOREIGN KEY ("usersId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "users_roles_role"
            ADD CONSTRAINT "FK_03c652226fd376f26b31503d40c" FOREIGN KEY ("roleId") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users_roles_role" DROP CONSTRAINT "FK_03c652226fd376f26b31503d40c"
        `);
        await queryRunner.query(`
            ALTER TABLE "users_roles_role" DROP CONSTRAINT "FK_3ea8bcae76ff0b74bcc1340af86"
        `);
        await queryRunner.query(`
            ALTER TABLE "role_permissions_permission" DROP CONSTRAINT "FK_bfbc9e263d4cea6d7a8c9eb3ad2"
        `);
        await queryRunner.query(`
            ALTER TABLE "role_permissions_permission" DROP CONSTRAINT "FK_b36cb2e04bc353ca4ede00d87b9"
        `);
        await queryRunner.query(`
            ALTER TABLE "room_players_users" DROP CONSTRAINT "FK_d3037f192aea4c96903c548cac2"
        `);
        await queryRunner.query(`
            ALTER TABLE "room_players_users" DROP CONSTRAINT "FK_d4ce899b3eeffe52929670e06a5"
        `);
        await queryRunner.query(`
            ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "FK_52ac39dd8a28730c63aeb428c9c"
        `);
        await queryRunner.query(`
            ALTER TABLE "email_verifications" DROP CONSTRAINT "FK_4e63a91e0a684b31496bd50733e"
        `);
        await queryRunner.query(`
            ALTER TABLE "room" DROP CONSTRAINT "FK_9bc7387fd180347cbc5599270f3"
        `);
        await queryRunner.query(`
            ALTER TABLE "game" DROP CONSTRAINT "FK_95bd197db52e87a3113380103c4"
        `);
        await queryRunner.query(`
            ALTER TABLE "game" DROP CONSTRAINT "FK_994a98acf607acc24b090c9f161"
        `);
        await queryRunner.query(`
            ALTER TABLE "answer" DROP CONSTRAINT "FK_5a26907efcd78a856c8af5829e6"
        `);
        await queryRunner.query(`
            ALTER TABLE "answer" DROP CONSTRAINT "FK_a4013f10cd6924793fbd5f0d637"
        `);
        await queryRunner.query(`
            ALTER TABLE "answer" DROP CONSTRAINT "FK_cdf2cd157111cc483c57a95f3a6"
        `);
        await queryRunner.query(`
            ALTER TABLE "question" DROP CONSTRAINT "FK_4959a4225f25d923111e54c7cd2"
        `);
        await queryRunner.query(`
            ALTER TABLE "quiz" DROP CONSTRAINT "FK_52c158a608620611799fd63a927"
        `);
        await queryRunner.query(`
            ALTER TABLE "quiz" DROP CONSTRAINT "FK_f71164a9a1804f8ba5351bcf437"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_03c652226fd376f26b31503d40"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_3ea8bcae76ff0b74bcc1340af8"
        `);
        await queryRunner.query(`
            DROP TABLE "users_roles_role"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_bfbc9e263d4cea6d7a8c9eb3ad"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_b36cb2e04bc353ca4ede00d87b"
        `);
        await queryRunner.query(`
            DROP TABLE "role_permissions_permission"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_d3037f192aea4c96903c548cac"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_d4ce899b3eeffe52929670e06a"
        `);
        await queryRunner.query(`
            DROP TABLE "room_players_users"
        `);
        await queryRunner.query(`
            DROP TABLE "password_reset_tokens"
        `);
        await queryRunner.query(`
            DROP TABLE "users"
        `);
        await queryRunner.query(`
            DROP TABLE "role"
        `);
        await queryRunner.query(`
            DROP TABLE "permission"
        `);
        await queryRunner.query(`
            DROP TABLE "email_verifications"
        `);
        await queryRunner.query(`
            DROP TABLE "room"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."room_status_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "game"
        `);
        await queryRunner.query(`
            DROP TABLE "answer"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."answer_answer_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "question"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."question_answer_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "quiz"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."quiz_difficulty_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "quiz_category"
        `);
    }

}
