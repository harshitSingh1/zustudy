export type SessionAccessMode = 'demo' | 'authenticated';

export interface ActiveAuthSession {
  userId: string;
  mode: SessionAccessMode;
  email?: string;
  emailVerified?: boolean;
}

export type DemoAuthSession = ActiveAuthSession;
