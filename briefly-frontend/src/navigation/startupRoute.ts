import { getCurrentUserProfile } from '../services/authService';

export type StartupRoute = 'MainTabs' | 'InterestsDiscovery';

export async function resolveStartupRoute(): Promise<StartupRoute> {
  const session = await getCurrentUserProfile();
  return session ? 'MainTabs' : 'InterestsDiscovery';
}
