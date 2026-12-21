import { BadGatewayException, BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface WechatAccessToken {
  access_token?: string;
  openid?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

interface WechatUserInfo {
  nickname?: string;
  headimgurl?: string;
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}

@Injectable()
export class WechatService {
  constructor(private readonly jwt: JwtService) {}

  get options() {
    return {
      web: Boolean(process.env.WECHAT_WEB_APP_ID && process.env.WECHAT_WEB_APP_SECRET),
      mini: Boolean(process.env.WECHAT_MINI_APP_ID && process.env.WECHAT_MINI_APP_SECRET),
      devLogin: process.env.NODE_ENV !== 'production' && process.env.AUTH_ENABLE_DEV_LOGIN !== 'false',
    };
  }

  allowedOrigin(requested?: string): string {
    const origins = (process.env.WEB_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (!requested) return origins[0];
    let origin: string;
    try {
      origin = new URL(requested).origin;
    } catch {
      throw new BadRequestException('回调地址不正确');
    }
    if (!origins.includes(origin)) throw new BadRequestException('未授权的前端来源');
    return origin;
  }

  async createAuthorizeUrl(requestedOrigin?: string) {
    if (!this.options.web) throw new ServiceUnavailableException('微信网页登录尚未配置');
    const origin = this.allowedOrigin(requestedOrigin);
    const state = await this.jwt.signAsync(
      { purpose: 'wechat-state', origin },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: '10m' },
    );
    const apiPublicUrl = (process.env.API_PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');
    const redirectUri = encodeURIComponent(`${apiPublicUrl}/v1/auth/wechat/callback`);
    const appId = encodeURIComponent(process.env.WECHAT_WEB_APP_ID!);
    return {
      url: `https://open.weixin.qq.com/connect/qrconnect?appid=${appId}&redirect_uri=${redirectUri}&response_type=code&scope=snsapi_login&state=${encodeURIComponent(state)}#wechat_redirect`,
    };
  }

  async verifyState(state: string | undefined): Promise<string> {
    try {
      const payload = await this.jwt.verifyAsync(state || '', { secret: process.env.JWT_ACCESS_SECRET });
      if (payload.purpose !== 'wechat-state' || typeof payload.origin !== 'string') throw new Error('invalid');
      return this.allowedOrigin(payload.origin);
    } catch {
      throw new BadRequestException('微信登录状态已过期，请重新发起');
    }
  }

  async exchangeWebCode(code: string) {
    const appId = process.env.WECHAT_WEB_APP_ID;
    const secret = process.env.WECHAT_WEB_APP_SECRET;
    if (!appId || !secret) throw new ServiceUnavailableException('微信网页登录尚未配置');
    const token = await this.getJson<WechatAccessToken>('https://api.weixin.qq.com/sns/oauth2/access_token', {
      appid: appId,
      secret,
      code,
      grant_type: 'authorization_code',
    });
    if (token.errcode || !token.access_token || !token.openid) {
      throw new BadGatewayException(`微信登录失败：${token.errmsg || token.errcode || '未返回授权信息'}`);
    }
    let profile: WechatUserInfo = {};
    try {
      profile = await this.getJson<WechatUserInfo>('https://api.weixin.qq.com/sns/userinfo', {
        access_token: token.access_token,
        openid: token.openid,
      });
    } catch {
      // The openid alone is sufficient when the user declines profile information.
    }
    return {
      openId: token.openid,
      unionId: token.unionid || profile.unionid || null,
      nickname: profile.nickname,
      avatarUrl: profile.headimgurl,
    };
  }

  async exchangeMiniCode(code: string) {
    const appId = process.env.WECHAT_MINI_APP_ID;
    const secret = process.env.WECHAT_MINI_APP_SECRET;
    if (!appId || !secret) throw new ServiceUnavailableException('微信小程序登录尚未配置');
    const session = await this.getJson<WechatAccessToken>('https://api.weixin.qq.com/sns/jscode2session', {
      appid: appId,
      secret,
      js_code: code,
      grant_type: 'authorization_code',
    });
    if (session.errcode || !session.openid) {
      throw new BadGatewayException(`微信登录失败：${session.errmsg || session.errcode || '未返回 openid'}`);
    }
    return { openId: session.openid, unionId: session.unionid || null };
  }

  private async getJson<T>(url: string, query: Record<string, string>): Promise<T> {
    try {
      const response = await fetch(`${url}?${new URLSearchParams(query)}`, {
        signal: AbortSignal.timeout(8000),
      });
      return await response.json() as T;
    } catch {
      throw new BadGatewayException('微信服务暂时不可用，请稍后重试');
    }
  }
}
