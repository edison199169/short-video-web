import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import type { AuthUser } from '@liuguang/shared';
import { CurrentUser, type AuthPrincipal } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser() principal: AuthPrincipal): Promise<AuthUser> {
    return this.users.findById(principal.userId);
  }

  @Patch('me')
  update(@CurrentUser() principal: AuthPrincipal, @Body() dto: UpdateProfileDto): Promise<AuthUser> {
    return this.users.updateProfile(principal.userId, dto);
  }
}
