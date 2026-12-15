import React, { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth';
import AuthStack from './AuthStack';
import { ROLE_NAVIGATORS } from './roleNavigators';
import SplashScreen from '../screens/auth/SplashScreen';
import EmptyState from '../components/EmptyState';
import PrimaryButton from '../components/PrimaryButton';

const MIN_SPLASH_MS = 1200;

/**
 * Protected routing: logged-out users only reach the auth stack,
 * logged-in users only reach their own role's tabs.
 */
export default function RootNavigator() {
  const { user, restoring, logout } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), MIN_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  if (restoring || !splashDone) return <SplashScreen />;
  if (!user) return <AuthStack />;

  const RoleNavigator = ROLE_NAVIGATORS[user.role];
  if (!RoleNavigator) {
    return (
      <>
        <EmptyState variant="error" title="Unsupported role" message={`No screens are set up for role "${user.role}".`} />
        <PrimaryButton title="Log out" onPress={logout} />
      </>
    );
  }
  return <RoleNavigator key={user.id} />;
}
