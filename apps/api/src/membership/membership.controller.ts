import { Controller, Get, UseGuards } from '@nestjs/common';
import { MEMBERSHIP_BENEFITS, type MembershipBenefit, type MembershipPlan } from '@liuguang/shared';
import { CurrentUser, type AuthPrincipal } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from '../users/users.service';

@Controller('memberships')
export class MembershipController {
  constructor(private readonly users: UsersService) {}

  @Get('plans')
  plans() {
    return (['FREE', 'PRO'] as MembershipPlan[]).map((plan) => ({
      id: plan,
      name: plan === 'PRO' ? '流光 PRO' : '免费版',
      price: plan === 'PRO' ? null : 0,
      benefits: MEMBERSHIP_BENEFITS[plan] as MembershipBenefit[],
      // Payment/renewal is intentionally not simulated. Connect a billing provider before selling plans.
      purchasable: false,
    }));
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async mine(@CurrentUser() principal: AuthPrincipal) {
    const user = await this.users.findById(principal.userId);
    return user.membership;
  }
}
