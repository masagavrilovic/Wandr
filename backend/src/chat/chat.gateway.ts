import { UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { parse } from 'cookie';
import { Namespace, Socket } from 'socket.io';
import { Repository } from 'typeorm';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { TripService } from '../trip/trip.service';
import { User } from '../user/entities/user.entity';
import { UserSummaryDto } from '../user/dto/user-response.dto';
import { ChatService } from './chat.service';
import { ChatRoomDto } from './dto/chat-room.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { DeleteMessageDto } from './dto/delete-message.dto';
import { ChatExceptionFilter } from './chat-exception.filter';
import { UpdateMessageDto } from './dto/update-message.dto';
import { MarkReadDto } from './dto/mark-read.dto';

@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
@UseFilters(new ChatExceptionFilter())
@WebSocketGateway({
  namespace: 'chat',
  cors: { origin: 'http://localhost:4200', credentials: true },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server: Namespace;

  constructor(
    private readonly chatService: ChatService,
    private readonly tripService: TripService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
  ) {}

  afterInit(namespace: Namespace) {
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
        socket.data.user = new UserSummaryDto(user);
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }
  handleConnection(client: Socket) {
    void client.join(this.userRoom(client.data.userId));
  }

  private room(tripId: number) {
    return `trip:${tripId}`;
  }

  private userRoom(userId: number) {
    return `user:${userId}`;
  }

  private emitRead(userId: number, tripId: number, state: unknown) {
    this.server.to(this.room(tripId)).emit('message:read', state);
    this.server.to(this.userRoom(userId)).emit('notification:read', { tripId });
  }

  emitToTrip(tripId: number, event: string, payload: unknown) {
    this.server.to(this.room(tripId)).emit(event, payload);
  }

  @SubscribeMessage('trip:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() dto: ChatRoomDto) {
    const userId: number = client.data.userId;
    await this.tripService.ensureTripAccess(dto.tripId, userId);
    await client.join(this.room(dto.tripId));
    return { tripId: dto.tripId };
  }

  @SubscribeMessage('trip:leave')
  async leave(@ConnectedSocket() client: Socket, @MessageBody() dto: ChatRoomDto) {
    await client.leave(this.room(dto.tripId));
    return { tripId: dto.tripId };
  }

  @SubscribeMessage('message:send')
  async send(@ConnectedSocket() client: Socket, @MessageBody() dto: SendMessageDto) {
    const userId: number = client.data.userId;
    const message = await this.chatService.create(userId, dto.tripId, { content: dto.content });

    this.server.to(this.room(dto.tripId)).emit('message:new', message);

    const readState = await this.chatService.markRead(userId, dto.tripId, message.id);
    this.emitRead(userId, dto.tripId, readState);

    const trip = await this.tripService.ensureTripAccess(dto.tripId, userId);
    const rooms = trip.members
      .filter((m) => m.id !== userId)
      .map((m) => this.userRoom(m.id));

    if (rooms.length) {
      this.server.to(rooms).emit('notification:message', {
        tripId: dto.tripId,
        destination: trip.destination,
        messageId: message.id,
      });
    }
  }

  @SubscribeMessage('message:delete')
  async remove(@ConnectedSocket() client: Socket, @MessageBody() dto: DeleteMessageDto) {
    const message = await this.chatService.remove(client.data.userId, dto.tripId, dto.id);
    this.server.to(this.room(dto.tripId)).emit('message:deleted', message);
  }

  @SubscribeMessage('message:update')
  async update(@ConnectedSocket() client: Socket, @MessageBody() dto: UpdateMessageDto) {
    const message = await this.chatService.update(client.data.userId, dto.tripId, dto.id, {
      content: dto.content,
    });
    this.server.to(this.room(dto.tripId)).emit('message:updated', message);
  }

  @SubscribeMessage('message:read')
  async read(@ConnectedSocket() client: Socket, @MessageBody() dto: MarkReadDto) {
    const userId: number = client.data.userId;
    const state = await this.chatService.markRead(userId, dto.tripId, dto.messageId);
    this.emitRead(userId, dto.tripId, state);
  }
}