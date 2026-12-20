// Public surface of the identity module. Other modules import only from here.
export { IdentityModule } from './identity.module';
export { UserAccounts } from './application/user-accounts';
export type { User } from './domain/user';
export { AccessTokenGuard } from './interface/access-token.guard';
export { CurrentUserId } from './interface/current-user-id.decorator';
export { Public } from './interface/public.decorator';
