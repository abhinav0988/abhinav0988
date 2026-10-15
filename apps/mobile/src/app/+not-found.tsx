import { useRouter } from 'expo-router';
import { Button } from '@/ui/primitives';
import { Screen } from '@/ui/Screen';
import { NotFound } from '@/ui/states';

/** Unknown `progressstack://` paths; mirrors the website's 404 page. */
export default function UnmatchedRoute() {
  const router = useRouter();
  return (
    <Screen topInset>
      <NotFound title="Page not found" body="This page doesn't exist." />
      <Button title="Back to dashboard" icon="home-outline" onPress={() => router.replace('/')} />
    </Screen>
  );
}
