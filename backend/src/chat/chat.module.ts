import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TripModule } from '../trip/trip.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { Message } from './entities/chat.entity';
import { ReadState } from './entities/read-state.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Message, ReadState]), TripModule],
  controllers: [ChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}