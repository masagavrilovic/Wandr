import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { TripModule } from './trip/trip.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ActivityModule } from './activity/activity.module';
import { PhotonModule } from './photon/photon.module';
import { PackingListModule } from './packing-list/packing-list.module';
import { CurrencyModule } from './currency/currency.module';
import { BudgetModule } from './budget/budget.module';
import { NotesModule } from './notes/notes.module';
import { ChatModule } from './chat/chat.module';
import { PollModule } from './poll/poll.module';
import { RealtimeModule } from './common/realtime/realtime.module';
import { TripGatewayModule } from './trip/trip-gateway/trip-gateway.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads'
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: 'localhost',
        port: 5432,
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    UserModule,
    AuthModule,
    TripModule,
    ActivityModule,
    PhotonModule,
    PackingListModule,
    CurrencyModule,
    BudgetModule,
    NotesModule,
    ChatModule,
    PollModule,
    RealtimeModule,
    TripGatewayModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
