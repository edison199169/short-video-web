import { Injectable } from '@nestjs/common';
import type { LibrarySnapshot } from '@liuguang/shared';
import { PrismaService } from '../common/prisma.service';
import { SyncLibraryDto } from './dto/library.dto';

const knownVideoIds = new Set([
  'nature', 'food', 'beauty', 'city', 'travel', 'animals', 'tech', 'coast',
]);

@Injectable()
export class LibraryService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<LibrarySnapshot> {
    const [likes, favorites, follows, history] = await Promise.all([
      this.prisma.videoLike.findMany({ where: { userId }, select: { videoId: true } }),
      this.prisma.favorite.findMany({ where: { userId }, select: { videoId: true } }),
      this.prisma.follow.findMany({ where: { userId }, select: { creatorName: true } }),
      this.prisma.watchHistory.findMany({
        where: { userId },
        orderBy: { watchedAt: 'desc' },
        take: 100,
        select: { videoId: true, watchedAt: true, progress: true },
      }),
    ]);
    return {
      likedIds: likes.map((item) => item.videoId),
      favoriteIds: favorites.map((item) => item.videoId),
      followingNames: follows.map((item) => item.creatorName),
      history: history.map((item) => ({
        videoId: item.videoId,
        watchedAt: item.watchedAt.getTime(),
        progress: item.progress,
      })),
    };
  }

  async replace(userId: string, dto: SyncLibraryDto): Promise<LibrarySnapshot> {
    const likedIds = this.uniqueVideoIds(dto.likedIds);
    const favoriteIds = this.uniqueVideoIds(dto.favoriteIds);
    const followingNames = [...new Set(dto.followingNames.map((name) => name.trim()).filter(Boolean))].slice(0, 200);
    const historyMap = new Map<string, { watchedAt: Date; progress: number }>();
    for (const item of dto.history) {
      if (!knownVideoIds.has(item.videoId)) continue;
      const watchedAt = new Date(item.watchedAt);
      if (!Number.isFinite(watchedAt.getTime())) continue;
      const previous = historyMap.get(item.videoId);
      if (!previous || previous.watchedAt < watchedAt) {
        historyMap.set(item.videoId, { watchedAt, progress: item.progress ?? 0 });
      }
    }

    await this.prisma.$transaction([
      this.prisma.videoLike.deleteMany({ where: { userId } }),
      this.prisma.favorite.deleteMany({ where: { userId } }),
      this.prisma.follow.deleteMany({ where: { userId } }),
      this.prisma.watchHistory.deleteMany({ where: { userId } }),
      this.prisma.videoLike.createMany({
        data: likedIds.map((videoId) => ({ userId, videoId })),
        skipDuplicates: true,
      }),
      this.prisma.favorite.createMany({
        data: favoriteIds.map((videoId) => ({ userId, videoId })),
        skipDuplicates: true,
      }),
      this.prisma.follow.createMany({
        data: followingNames.map((creatorName) => ({ userId, creatorName })),
        skipDuplicates: true,
      }),
      this.prisma.watchHistory.createMany({
        data: [...historyMap].map(([videoId, item]) => ({
          userId,
          videoId,
          watchedAt: item.watchedAt,
          progress: item.progress,
        })),
        skipDuplicates: true,
      }),
    ]);
    return this.get(userId);
  }

  private uniqueVideoIds(ids: string[]) {
    return [...new Set(ids.filter((id) => knownVideoIds.has(id)))].slice(0, 500);
  }
}
