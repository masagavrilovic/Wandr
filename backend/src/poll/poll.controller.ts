import { Controller, Get, Post, Body, Param, Delete, UseGuards, ParseIntPipe, Req, Put, Query } from '@nestjs/common';
import { PollService } from './poll.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { VoteDto } from './dto/vote.dto';
import { CursorPaginationQueryDto } from '../common/dto/cursor-pagination.dto';

@UseGuards(JwtAuthGuard)
@Controller('poll')
export class PollController {
  constructor(private readonly pollService: PollService) {}

  @Put('/:tripId/vote/:id')
  vote(@Req() req: any, @Param('tripId', ParseIntPipe) tripId: number, @Param('id', ParseIntPipe) pollId: number, @Body() voteDto: VoteDto) {
    return this.pollService.vote(req.user.id, tripId, pollId, voteDto.optionId);
  }

  @Delete('/:tripId/vote/:id')
  removeVote(@Req() req: any, @Param('tripId', ParseIntPipe) tripId: number, @Param('id', ParseIntPipe) pollId: number) {
    return this.pollService.removeVote(req.user.id, tripId, pollId);
  }
  
  @Post('/:tripId')
  create(@Req() req: any, @Param('tripId', ParseIntPipe) tripId: number, @Body() createPollDto: CreatePollDto) {
    return this.pollService.create(req.user.id, tripId, createPollDto);
  }

  @Get('/:tripId')
  findAll(@Req() req: any, @Param('tripId', ParseIntPipe) tripId: number, @Query() query: CursorPaginationQueryDto) {
    return this.pollService.findAll(req.user.id, tripId, query);
  }
  
  @Delete('/:tripId/:id')
  remove(@Req() req: any, @Param('tripId', ParseIntPipe) tripId: number, @Param('id', ParseIntPipe) id: number) {
    return this.pollService.remove(req.user.id, tripId, id);
  }
}
