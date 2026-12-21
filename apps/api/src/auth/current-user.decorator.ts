import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthPrincipal {
  userId: string;
  type: 'access';
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthPrincipal => context.switchToHttp().getRequest().user,
);
