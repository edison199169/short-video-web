import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { AuthSession, AuthUser } from '@liuguang/shared';
import { PrismaService } from '../common/prisma.service';
import { UsersService } from '../users/users.service';
import { CodeLoginDto, PasswordLoginDto, PasswordRegisterDto, WechatLoginDto } from './dto/auth.dto';
import { VerificationService } from './verification.service';
import { WechatService } from './wechat.service';

type ExistingUser = Awaited<ReturnType<UsersService['findRawByEmail']>>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly verification: VerificationService,
    private readonly wechat: WechatService,
    private readonly jwt: JwtService,
  ) {}

  async sendCode(dto: Parameters<VerificationService['send']>[0]) {
    return this.verification.send(dto);
  }

  async registerPassword(dto: PasswordRegisterDto, userAgent?: string): Promise<AuthSession> {
    if (!dto.acceptTerms) throw new UnauthorizedException('请先同意用户协议与隐私政策');
    const existing = await this.users.findRawByEmail(dto.email);
    if (existing) throw new ConflictException('该邮箱已注册，请直接登录');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const user = await this.users.createIdentity({
        email: dto.email,
        passwordHash,
        nickname: dto.nickname,
      });
      return this.createSession(user, userAgent);
    } catch (error) {
      this.rethrowIdentityConflict(error);
    }
  }

  async loginPassword(dto: PasswordLoginDto, userAgent?: string): Promise<AuthSession> {
    const user = await this.users.findRawByEmail(dto.email);
    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('邮箱或密码不正确');
    }
    await this.users.recordLogin(user.id);
    return this.createSession(user, userAgent);
  }

  async loginWithCode(dto: CodeLoginDto, userAgent?: string): Promise<AuthSession> {
    const target = this.verification.normalizeTarget(dto.channel, dto);
    await this.verification.consume(target, dto.channel, dto.code);
    let user = dto.channel === 'email'
      ? await this.users.findRawByEmail(target)
      : await this.users.findRawByPhone(target);
    if (!user) {
      if (!dto.acceptTerms) throw new UnauthorizedException('首次登录需同意用户协议与隐私政策');
      user = await this.users.createIdentity({
        email: dto.channel === 'email' ? target : null,
        phone: dto.channel === 'phone' ? target : null,
      });
    } else {
      await this.users.recordLogin(user.id);
    }
    return this.createSession(user, userAgent);
  }

  async loginWithWechat(dto: WechatLoginDto, userAgent?: string): Promise<AuthSession> {
    if (dto.channel === 'web' && dto.state) await this.wechat.verifyState(dto.state);
    const identity = dto.channel === 'web'
      ? await this.wechat.exchangeWebCode(dto.code)
      : await this.wechat.exchangeMiniCode(dto.code);
    let user = await this.users.findRawByWechat(identity.openId, identity.unionId);
    if (!user) {
      if (!dto.acceptTerms) throw new UnauthorizedException('首次登录需同意用户协议与隐私政策');
      user = await this.users.createIdentity({
        wechatOpenId: identity.openId,
        wechatUnionId: identity.unionId,
        nickname: dto.nickname,
        avatarUrl: dto.avatarUrl,
      });
    } else {
      if (!user.wechatOpenId) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { wechatOpenId: identity.openId },
          include: { membership: true },
        });
      }
      await this.users.recordLogin(user.id);
    }
    return this.createSession(user, userAgent);
  }

  async devWechatLogin(userAgent?: string): Promise<AuthSession> {
    if (process.env.NODE_ENV === 'production' || process.env.AUTH_ENABLE_DEV_LOGIN === 'false') {
      throw new UnauthorizedException('开发体验入口未启用');
    }
    const openId = 'dev_wechat_demo_user';
    let user = await this.users.findRawByWechat(openId);
    if (!user) {
      user = await this.users.createIdentity({
        wechatOpenId: openId,
        nickname: '微信体验用户',
      });
    }
    return this.createSession(user, userAgent);
  }

  async refresh(refreshToken: string, userAgent?: string): Promise<AuthSession> {
    const tokenHash = this.hashToken(refreshToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: { include: { membership: true } } },
    });
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('登录已过期，请重新登录');
    }
    await this.prisma.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return this.createSession(session.user, userAgent);
  }

  async logout(refreshToken: string) {
    if (!refreshToken) return { success: true };
    await this.prisma.refreshSession.updateMany({
      where: { tokenHash: this.hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async createSession(user: NonNullable<ExistingUser>, userAgent?: string): Promise<AuthSession> {
    const accessTtl = process.env.JWT_ACCESS_TTL || '15m';
    const expiresIn = this.accessTtlSeconds(accessTtl);
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, type: 'access', role: user.role },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn },
    );
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshDays = Math.max(1, Number(process.env.REFRESH_TOKEN_DAYS || 30));
    const expiresAt = new Date(Date.now() + refreshDays * 86_400_000);
    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        userAgent: userAgent?.slice(0, 512),
        expiresAt,
      },
    });
    return {
      accessToken,
      refreshToken,
      expiresIn,
      user: this.users.toAuthUser(user),
    };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private accessTtlSeconds(ttl: string) {
    const match = /^(\d+)([smhd])$/.exec(ttl);
    if (!match) return 900;
    const value = Number(match[1]);
    return value * ({ s: 1, m: 60, h: 3600, d: 86400 }[match[2]] ?? 60);
  }

  private rethrowIdentityConflict(error: unknown): never {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      throw new ConflictException('该登录方式已绑定其他账户，请直接登录');
    }
    throw error;
  }
}
