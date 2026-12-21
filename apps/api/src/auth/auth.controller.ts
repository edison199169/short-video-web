import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import {
  CodeLoginDto,
  PasswordLoginDto,
  PasswordRegisterDto,
  RefreshTokenDto,
  SendCodeDto,
  WechatAuthorizeQueryDto,
  WechatLoginDto,
} from './dto/auth.dto';
import { WechatService } from './wechat.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly wechat: WechatService,
  ) {}

  @Get('providers')
  providers() {
    return this.wechat.options;
  }

  @Post('verification-code')
  @HttpCode(200)
  @Throttle({ default: { limit: 4, ttl: 600_000 } })
  sendCode(@Body() dto: SendCodeDto) {
    return this.auth.sendCode(dto);
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: PasswordRegisterDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.registerPassword(dto, userAgent);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: PasswordLoginDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.loginPassword(dto, userAgent);
  }

  @Post('login/code')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  loginWithCode(@Body() dto: CodeLoginDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.loginWithCode(dto, userAgent);
  }

  @Post('wechat')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  wechatLogin(@Body() dto: WechatLoginDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.loginWithWechat(dto, userAgent);
  }

  @Post('wechat/dev')
  @HttpCode(200)
  devWechat(@Headers('user-agent') userAgent?: string) {
    return this.auth.devWechatLogin(userAgent);
  }

  @Get('wechat/authorize')
  wechatAuthorize(@Query() query: WechatAuthorizeQueryDto) {
    return this.wechat.createAuthorizeUrl(query.redirectUri);
  }

  @Get('wechat/callback')
  async wechatCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() response: Response,
    @Headers('user-agent') userAgent?: string,
  ) {
    let origin = process.env.WEB_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173';
    let message: { type: 'liuguang:wechat-success'; session: unknown } | { type: 'liuguang:wechat-error'; error: string };
    try {
      origin = await this.wechat.verifyState(state);
      if (!code) throw new Error('微信未返回授权码');
      const session = await this.auth.loginWithWechat({ channel: 'web', code, state }, userAgent);
      message = { type: 'liuguang:wechat-success', session };
    } catch (error) {
      message = {
        type: 'liuguang:wechat-error',
        error: error instanceof Error ? error.message : '微信登录失败',
      };
    }
    const serialized = JSON.stringify(message).replace(/</g, '\\u003c');
    response.status(200).type('html').set({
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'",
      'Cache-Control': 'no-store',
    }).send(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>微信登录</title></head><body style="background:#161823;color:#e7e9ef;font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center"><h2>正在返回流光…</h2><p>请保留此窗口，登录完成后会自动关闭。</p><a id="back" href="${origin}" style="color:#fe6683">返回流光</a></div><script>(function(){var data=${serialized};if(window.opener){window.opener.postMessage(data,${JSON.stringify(origin)});setTimeout(function(){window.close()},300)}else{document.body.textContent='登录已完成，请返回流光页面。';}})()</script></body></html>`);
  }

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshTokenDto, @Headers('user-agent') userAgent?: string) {
    return this.auth.refresh(dto.refreshToken, userAgent);
  }

  @Post('logout')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  logout(@Body() dto: RefreshTokenDto) {
    return this.auth.logout(dto.refreshToken);
  }
}
