import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('请先登录');
    }
    try {
      const payload = await this.jwt.verifyAsync(authorization.slice(7), {
        secret: process.env.JWT_ACCESS_SECRET,
      });
      if (payload.type !== 'access' || typeof payload.sub !== 'string') throw new Error('invalid token');
      request.user = { userId: payload.sub, type: 'access' };
      return true;
    } catch {
      throw new UnauthorizedException('登录状态已失效，请重新登录');
    }
  }
}
