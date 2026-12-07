import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataSource, DataSourceOptions } from 'typeorm';

ConfigModule.forRoot({
  envFilePath: `.env.${process.env.NODE_ENV || 'dev'}`,
});

const configService = new ConfigService();
// Environment loaded: process.env.NODE_ENV || 'dev'


export const dataSource: DataSourceOptions = {
  type: 'postgres',
  host: configService.get('DB_HOST'),
  port: +configService.get('DB_PORT'),
  username: configService.get('DB_USER'),
  password: configService.get('DB_PASSWORD'),
  database: configService.get('DB_NAME'),
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../migrations/*.{ts,js}'],
  // Schema changes only go through migrations, in every environment.
  synchronize: false,
  // Tests start from an empty schema and build it from the migrations, so the
  // suite also proves that the migrations match the entities.
  dropSchema: process.env.NODE_ENV === 'test',
  migrationsRun: process.env.NODE_ENV === 'test',
  logging: false,
};

// Used by the TypeORM CLI. It never drops the schema: `dropSchema` runs on
// initialize, so migration:generate would diff against an empty database.
export const AppDataSource = new DataSource({ ...dataSource, dropSchema: false });