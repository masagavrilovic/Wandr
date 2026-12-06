import { UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayInit, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { parse } from 'cookie';
import { Namespace, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { RealtimeExceptionFilter } from '../../common/realtime/realtime-exception.filter';
import { ChatService } from '../../chat/chat.service';
import { TripService } from '../trip.service';
import { RealtimeService, tripRoom, userRoom } from '../../common/realtime/realtime.service';
import { User } from '../../user/entities/user.entity';
import { JwtPayload } from '../../auth/jwt-payload.interface';
import { UserSummaryDto } from '../../user/dto/user-response.dto';
import { TripRoomDto } from '../dto/trip-room.dto';
import { MarkReadDto } from '../../chat/dto/mark-read.dto';
import { UpdateMessageDto } from '../../chat/dto/update-message.dto';
import { DeleteMessageDto } from '../../chat/dto/delete-message.dto';
import { SendMessageDto } from '../../chat/dto/send-message.dto';
import { ReadStateResponseDto } from '../../chat/dto/read-state-response.dto';


@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
@UseFilters(new RealtimeExceptionFilter())
@WebSocketGateway({
  namespace: 'realtime',
  cors: { origin: 'http://localhost:4200', credentials: true },
})
export class TripGateway implements OnGatewayInit, OnGatewayConnection {
  constructor(
    private readonly chatService: ChatService,
    private readonly tripService: TripService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly realtime: RealtimeService,
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
  ) {}

  afterInit(namespace: Namespace) {
    this.realtime.attach(namespace);
    namespace.use(async (socket, next) => {
      try {
        const token = parse(socket.handshake.headers.cookie ?? '')['access_token'];
        if (!token) throw new Error('no token');

        const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
          secret: this.config.getOrThrow<string>('JWT_SECRET'),
        });
        const user = await this.usersRepository.findOneBy({ id: payload.sub });
        if (!user) throw new Error('no user');

        socket.data.userId = user.id;
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  async handleConnection(client: Socket) {
    await client.join(userRoom(client.data.userId));
  }

  private emitRead(userId: number, tripId: number, state: ReadStateResponseDto) {
    this.realtime.emitToTrip(tripId, 'message:read', state);
    this.realtime.emitToUser(userId, 'notification:read', { tripId });
  }

  @SubscribeMessage('trip:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() dto: TripRoomDto) {
    await this.tripService.ensureTripAccess(dto.tripId, client.data.userId);
    await client.join(tripRoom(dto.tripId));
    return { tripId: dto.tripId };
  }

  @SubscribeMessage('trip:leave')
  async leave(@ConnectedSocket() client: Socket, @MessageBody() dto: TripRoomDto) {
    await client.leave(tripRoom(dto.tripId));
    return { tripId: dto.tripId };
  }

  @SubscribeMessage('message:send')
  async send(@ConnectedSocket() client: Socket, @MessageBody() dto: SendMessageDto) {
    const userId: number = client.data.userId;
    const message = await this.chatService.create(userId, dto.tripId, { content: dto.content });

    this.realtime.emitToTrip(dto.tripId, 'message:new', message);

    const readState = await this.chatService.markRead(userId, dto.tripId, message.id);
    this.emitRead(userId, dto.tripId, readState);

    const trip = await this.tripService.ensureTripAccess(dto.tripId, userId);
    const recipientIds = trip.members.filter((m) => m.id !== userId).map((m) => m.id);

    this.realtime.emitToUsers(recipientIds, 'notification:message', {
      tripId: dto.tripId,
      destination: trip.destination,
      messageId: message.id,
    });
  }

  @SubscribeMessage('message:delete')
  async remove(@ConnectedSocket() client: Socket, @MessageBody() dto: DeleteMessageDto) {
    const message = await this.chatService.remove(client.data.userId, dto.tripId, dto.id);
    this.realtime.emitToTrip(dto.tripId, 'message:deleted', message);
  }

  @SubscribeMessage('message:update')
  async update(@ConnectedSocket() client: Socket, @MessageBody() dto: UpdateMessageDto) {
    const message = await this.chatService.update(client.data.userId, dto.tripId, dto.id, {
      content: dto.content,
    });
    this.realtime.emitToTrip(dto.tripId, 'message:updated', message);
  }

  @SubscribeMessage('message:read')
  async read(@ConnectedSocket() client: Socket, @MessageBody() dto: MarkReadDto) {
    const userId: number = client.data.userId;
    const state = await this.chatService.markRead(userId, dto.tripId, dto.messageId);
    this.emitRead(userId, dto.tripId, state);
  }
}