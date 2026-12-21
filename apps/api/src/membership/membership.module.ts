import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MembershipController } from './membership.controller';

@Module({
  imports: [UsersModule],
  controllers: [MembershipController],
})
export class MembershipModule {}
