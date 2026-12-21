import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo account in production. Set ALLOW_DEMO_SEED=true only for an isolated demo.');
  }
  const email = 'demo@liuguang.local';
  const passwordHash = await bcrypt.hash('liuguang123', 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      nickname: '流光体验官',
      bio: '用镜头收藏日常里的光。',
      membership: {
        create: {
          plan: 'PRO',
          trial: true,
          expiresAt: new Date(Date.now() + 365 * 86_400_000),
        },
      },
    },
    include: { membership: true },
  });
  if (!user.membership) {
    await prisma.membership.create({
      data: { userId: user.id, plan: 'PRO', trial: true, expiresAt: new Date(Date.now() + 365 * 86_400_000) },
    });
  }
  console.log('Demo account ready: demo@liuguang.local / liuguang123');
}

main().finally(() => prisma.$disconnect());
