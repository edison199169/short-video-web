import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MembershipPlan, Prisma, User } from '@prisma/client';
import type { AuthUser, Membership } from '@liuguang/shared';
import { PrismaService } from '../common/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const userWithMembership = Prisma.validator<Prisma.UserDefaultArgs>()({
  include: { membership: true },
});

type UserWithMembership = Prisma.UserGetPayload<typeof userWithMembership>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({ where: { id }, include: { membership: true } });
    if (!user) throw new NotFoundException('用户不存在');
    return this.toAuthUser(user);
  }

  async findRawByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email }, include: { membership: true } });
  }

  async findRawByPhone(phone: string) {
    return this.prisma.user.findUnique({ where: { phone }, include: { membership: true } });
  }

  async findRawByWechat(openId: string, unionId?: string | null) {
    return this.prisma.user.findFirst({
      where: unionId ? { OR: [{ wechatOpenId: openId }, { wechatUnionId: unionId }] } : { wechatOpenId: openId },
      include: { membership: true },
    });
  }

  async createIdentity(data: {
    email?: string | null;
    phone?: string | null;
    passwordHash?: string | null;
    nickname?: string;
    avatarUrl?: string | null;
    wechatOpenId?: string | null;
    wechatUnionId?: string | null;
  }): Promise<UserWithMembership> {
    const trialDays = Math.max(0, Number(process.env.MEMBERSHIP_TRIAL_DAYS ?? 7));
    const expiresAt = new Date(Date.now() + trialDays * 86_400_000);
    return this.prisma.user.create({
      data: {
        email: data.email,
        phone: data.phone,
        passwordHash: data.passwordHash,
        nickname: data.nickname?.trim() || `流光用户${Math.floor(1000 + Math.random() * 9000)}`,
        avatarUrl: data.avatarUrl,
        wechatOpenId: data.wechatOpenId,
        wechatUnionId: data.wechatUnionId,
        lastLoginAt: new Date(),
        membership: {
          create: {
            plan: trialDays > 0 ? MembershipPlan.PRO : MembershipPlan.FREE,
            trial: trialDays > 0,
            expiresAt: trialDays > 0 ? expiresAt : null,
          },
        },
      },
      include: { membership: true },
    });
  }

  async recordLogin(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<AuthUser> {
    if (dto.nickname !== undefined && !dto.nickname.trim()) {
      throw new BadRequestException('昵称不能为空');
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        nickname: dto.nickname?.trim(),
        bio: dto.bio?.trim(),
        avatarUrl: dto.avatarUrl,
      },
      include: { membership: true },
    });
    return this.toAuthUser(user);
  }

  toAuthUser(user: UserWithMembership | (User & { membership: UserWithMembership['membership'] })): AuthUser {
    const membership = this.toMembership(user.membership);
    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      role: user.role,
      wechatBound: Boolean(user.wechatOpenId || user.wechatUnionId),
      createdAt: user.createdAt.toISOString(),
      membership,
    };
  }

  toMembership(record: UserWithMembership['membership']): Membership {
    if (!record) {
      return {
        plan: 'FREE',
        status: 'ACTIVE',
        startedAt: new Date(0).toISOString(),
        expiresAt: null,
        active: true,
        trial: false,
      };
    }
    const expired = Boolean(record.expiresAt && record.expiresAt.getTime() <= Date.now());
    return {
      plan: record.plan,
      status: expired && record.status === 'ACTIVE' ? 'EXPIRED' : record.status,
      startedAt: record.startedAt.toISOString(),
      expiresAt: record.expiresAt?.toISOString() ?? null,
      active: record.status === 'ACTIVE' && !expired,
      trial: record.trial,
    };
  }
}
