import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatModule } from '../../chat/chat.module';
import { TripModule } from '../trip.module';
import { User } from '../../user/entities/user.entity';
import { TripGateway } from './trip.gateway';
import { RealtimeModule } from '../../common/realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), JwtModule, TripModule, ChatModule, RealtimeModule],
  providers: [TripGateway],
})
export class TripGatewayModule {}