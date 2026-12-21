import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const videoId = /^[a-z0-9][a-z0-9-]{0,63}$/i;

export class HistoryEntryDto {
  @IsString()
  @Matches(videoId)
  videoId: string;

  @IsNumber()
  @Min(0)
  watchedAt: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  progress?: number;
}

export class SyncLibraryDto {
  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @Matches(videoId, { each: true })
  likedIds: string[];

  @IsArray()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @Matches(videoId, { each: true })
  favoriteIds: string[];

  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  followingNames: string[];

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => HistoryEntryDto)
  history: HistoryEntryDto[];
}
