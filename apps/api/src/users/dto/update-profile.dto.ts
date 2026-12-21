import { IsOptional, IsString, IsUrl, Length, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 24)
  nickname?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  bio?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['https'] }, { message: '头像需为 HTTPS 地址' })
  @MaxLength(2048)
  avatarUrl?: string;
}
