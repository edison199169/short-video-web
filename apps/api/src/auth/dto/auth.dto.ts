import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

const normalizeEmail = Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value);
const normalizePhone = Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.replace(/[\s-]/g, '') : value);

export class SendCodeDto {
  @IsIn(['email', 'phone'])
  channel: 'email' | 'phone';

  @ValidateIf((dto: SendCodeDto) => dto.channel === 'email')
  @IsEmail({}, { message: '邮箱格式不正确' })
  @MaxLength(254)
  @normalizeEmail
  email?: string;

  @ValidateIf((dto: SendCodeDto) => dto.channel === 'phone')
  @Matches(/^\+?[1-9]\d{6,14}$/, { message: '请输入有效的手机号（中国大陆可直接输入 11 位号码）' })
  @normalizePhone
  phone?: string;
}

export class CodeLoginDto extends SendCodeDto {
  @IsString()
  @Length(6, 6)
  code: string;

  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;
}

export class PasswordRegisterDto {
  @IsEmail({}, { message: '邮箱格式不正确' })
  @MaxLength(254)
  @normalizeEmail
  email: string;

  @IsString()
  @MinLength(8, { message: '密码至少 8 位' })
  @MaxLength(72, { message: '密码最多 72 位' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, { message: '密码需同时包含字母和数字' })
  password: string;

  @IsOptional()
  @IsString()
  @Length(2, 24)
  nickname?: string;

  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;
}

export class PasswordLoginDto {
  @IsEmail({}, { message: '请输入有效邮箱' })
  @normalizeEmail
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

export class WechatLoginDto {
  @IsIn(['web', 'mini'])
  channel: 'web' | 'mini';

  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  code: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  nickname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  avatarUrl?: string;

  @IsOptional()
  @IsBoolean()
  acceptTerms?: boolean;
}

export class RefreshTokenDto {
  @IsString()
  @MinLength(20)
  @MaxLength(512)
  refreshToken: string;
}

export class WechatAuthorizeQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  redirectUri?: string;
}
