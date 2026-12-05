import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TripModule } from '../trip/trip.module';
import { PollOption } from './entities/poll-option.entity';
import { PollVote } from './entities/poll-vote.entity';
import { Poll } from './entities/poll.entity';
import { PollController } from './poll.controller';
import { PollService } from './poll.service';
import { RealtimeModule } from '../common/realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([Poll, PollOption, PollVote]), TripModule, RealtimeModule],
  controllers: [PollController],
  providers: [PollService],
})
export class PollModule {}