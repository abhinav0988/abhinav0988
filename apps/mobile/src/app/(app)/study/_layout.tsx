import { Stack } from 'expo-router';
export default function StudyLayout() {
  return (
    <Stack>
      {['topics', 'topic', 'task', 'timer', 'notes', 'practice', 'progress'].map((name) => (
        <Stack.Screen key={name} name={name} options={{ headerShown: false }} />
      ))}
    </Stack>
  );
}
