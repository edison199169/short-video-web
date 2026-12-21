import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { PrismaService } from '../common/prisma.service';
import { SendCodeDto } from './dto/auth.dto';

@Injectable()
export class VerificationService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeTarget(channel: 'email' | 'phone', dto: Pick<SendCodeDto, 'email' | 'phone'>): string {
    if (channel === 'email') {
      const email = dto.email?.trim().toLowerCase();
      if (!email) throw new BadRequestException('请输入邮箱');
      return email;
    }
    let phone = dto.phone?.replace(/[\s-]/g, '');
    if (!phone) throw new BadRequestException('请输入手机号');
    if (/^1\d{10}$/.test(phone)) phone = `+86${phone}`;
    if (!/^\+?[1-9]\d{6,14}$/.test(phone)) throw new BadRequestException('手机号格式不正确');
    return phone;
  }

  async send(dto: SendCodeDto) {
    const target = this.normalizeTarget(dto.channel, dto);
    const recent = await this.prisma.verificationCode.findFirst({
      where: { target, purpose: 'AUTH' },
      orderBy: { createdAt: 'desc' },
    });
    if (recent && Date.now() - recent.createdAt.getTime() < 55_000) {
      throw new BadRequestException('验证码发送过于频繁，请稍后再试');
    }
    const tenMinutesAgo = new Date(Date.now() - 10 * 60_000);
    const sentCount = await this.prisma.verificationCode.count({
      where: { target, purpose: 'AUTH', createdAt: { gte: tenMinutesAgo } },
    });
    if (sentCount >= 5) throw new BadRequestException('尝试次数过多，请 10 分钟后再试');

    const code = process.env.NODE_ENV !== 'production'
      ? (process.env.AUTH_DEV_CODE || '123456')
      : String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, '0');

    const delivered = await this.deliver(dto.channel, target, code);
    if (!delivered && process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException('验证码服务暂未配置，请使用密码或微信登录');
    }

    await this.prisma.verificationCode.create({
      data: {
        target,
        channel: dto.channel,
        purpose: 'AUTH',
        codeHash: await bcrypt.hash(code, 10),
        expiresAt: new Date(Date.now() + 5 * 60_000),
      },
    });

    return {
      success: true,
      retryAfter: 60,
      // Never returned in production. Non-production only when no real provider delivered the message.
      devCode: process.env.NODE_ENV !== 'production' && !delivered ? code : undefined,
    };
  }

  async consume(target: string, channel: 'email' | 'phone', code: string) {
    const record = await this.prisma.verificationCode.findFirst({
      where: { target, channel, purpose: 'AUTH', consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('验证码已过期，请重新获取');
    }
    if (record.attempts >= 5) throw new UnauthorizedException('验证码错误次数过多，请重新获取');
    if (!(await bcrypt.compare(code, record.codeHash))) {
      await this.prisma.verificationCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('验证码不正确');
    }
    await this.prisma.verificationCode.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
  }

  private async deliver(channel: 'email' | 'phone', target: string, code: string): Promise<boolean> {
    if (channel === 'email' && process.env.SMTP_HOST) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: target,
        subject: '流光登录验证码',
        text: `你的流光验证码是 ${code}，5 分钟内有效。请勿转发给他人。`,
        html: `<div style="font-family:sans-serif"><h2>流光登录验证码</h2><p style="font-size:28px;letter-spacing:6px"><strong>${code}</strong></p><p>5 分钟内有效，请勿转发给他人。</p></div>`,
      });
      return true;
    }

    if (channel === 'phone' && process.env.ALIYUN_SMS_ACCESS_KEY_ID) {
      await this.sendAliyunSms(target, code);
      return true;
    }

    if (process.env.NODE_ENV === 'production') return false;
    // Local development intentionally avoids contacting a provider unless explicitly configured.
    return false;
  }

  private async sendAliyunSms(phone: string, code: string) {
    const accessKeyId = process.env.ALIYUN_SMS_ACCESS_KEY_ID;
    const accessKeySecret = process.env.ALIYUN_SMS_ACCESS_KEY_SECRET;
    const signName = process.env.ALIYUN_SMS_SIGN_NAME;
    const templateCode = process.env.ALIYUN_SMS_TEMPLATE_CODE;
    if (!accessKeyId || !accessKeySecret || !signName || !templateCode) {
      throw new ServiceUnavailableException('短信服务配置不完整');
    }
    const params: Record<string, string> = {
      AccessKeyId: accessKeyId,
      Action: 'SendSms',
      Format: 'JSON',
      PhoneNumbers: phone,
      RegionId: 'cn-hangzhou',
      SignName: signName,
      SignatureMethod: 'HMAC-SHA1',
      SignatureNonce: randomUUID(),
      SignatureVersion: '1.0',
      TemplateCode: templateCode,
      TemplateParam: JSON.stringify({ code }),
      Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      Version: '2017-05-25',
    };
    const encode = (value: string) => encodeURIComponent(value)
      .replace(/\+/g, '%20')
      .replace(/\*/g, '%2A')
      .replace(/%7E/g, '~');
    const canonical = Object.keys(params).sort().map((key) => `${encode(key)}=${encode(params[key])}`).join('&');
    const stringToSign = `GET&%2F&${encode(canonical)}`;
    const signature = createHmac('sha1', `${accessKeySecret}&`).update(stringToSign).digest('base64');
    const query = new URLSearchParams({ ...params, Signature: signature });
    let payload: { Code?: string; Message?: string };
    try {
      const response = await fetch(`https://dysmsapi.aliyuncs.com/?${query}`, {
        signal: AbortSignal.timeout(8000),
      });
      payload = await response.json() as typeof payload;
    } catch {
      throw new BadGatewayException('短信服务暂时不可用，请稍后重试');
    }
    if (payload.Code !== 'OK') {
      throw new BadGatewayException(`短信发送失败：${payload.Message || payload.Code || '未知错误'}`);
    }
  }
}
