import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import type { LibrarySnapshot } from '@liuguang/shared';
import { CurrentUser, type AuthPrincipal } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SyncLibraryDto } from './dto/library.dto';
import { LibraryService } from './library.service';

@Controller('library')
@UseGuards(JwtAuthGuard)
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  get(@CurrentUser() principal: AuthPrincipal): Promise<LibrarySnapshot> {
    return this.library.get(principal.userId);
  }

  @Put()
  replace(@CurrentUser() principal: AuthPrincipal, @Body() dto: SyncLibraryDto): Promise<LibrarySnapshot> {
    return this.library.replace(principal.userId, dto);
  }
}
