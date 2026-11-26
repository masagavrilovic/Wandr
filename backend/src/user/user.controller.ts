import { BadRequestException, Body, Controller, Patch, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './user.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { imageFileFilter, userImageStorage } from '../common/multer.config';
import { CleanupUploadOnErrorInterceptor } from '../common/multer.interceptor';

const USER_IMAGE_URL_PREFIX = '/uploads/users';

const userImageInterceptor = () =>
  FileInterceptor('image', {
    storage: userImageStorage,
    fileFilter: imageFileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  });

const toImagePath = (file?: Express.Multer.File) =>
  file ? `${USER_IMAGE_URL_PREFIX}/${file.filename}` : undefined;

@UseGuards(JwtAuthGuard)
@Controller('user')
export class UserController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  @UseInterceptors(userImageInterceptor(), CleanupUploadOnErrorInterceptor)
  update(
    @Req() req: any,
    @Body() updateUserDto: UpdateUserDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (file && updateUserDto.removeImage) {
      throw new BadRequestException('Cannot upload a new image and remove the image in the same request');
    }

    return this.usersService.update(req.user.id, updateUserDto, toImagePath(file));
  }
}