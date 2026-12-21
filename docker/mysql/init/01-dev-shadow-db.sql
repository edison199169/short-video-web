-- Local Docker development only: Prisma Migrate uses a temporary shadow database.
-- Production should run `prisma migrate deploy` with a least-privilege runtime account.
GRANT CREATE, DROP ON *.* TO 'liuguang'@'%';
GRANT ALL PRIVILEGES ON `prisma\_migrate\_shadow\_db\_%`.* TO 'liuguang'@'%';
FLUSH PRIVILEGES;
