import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { cachedImage } from '@/core/files';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from '@/ui/primitives';

const initialsOf = (name: string | null | undefined) =>
  (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** Profile photo from `/api/files/<avatarKey>` (downloaded with the session token), falling back to initials. */
export function UserAvatar({ name, avatarKey, size = 52 }: { name: string | null | undefined; avatarKey?: string | null; size?: number }) {
  const { colors } = useTheme();
  const [uri, setUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    setUri(null);
    if (!avatarKey) return;
    let live = true;
    cachedImage(avatarKey).then(
      (u) => live && setUri(u),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [avatarKey]);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri && !failed) return <Image source={{ uri }} style={box} onError={() => setFailed(true)} accessibilityLabel={`${name ?? 'User'} profile photo`} />;
  return (
    <View style={[box, { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel={`${name ?? 'User'} initials`}>
      <Text weight="700" style={{ color: colors.onPrimary, fontSize: size * 0.36 }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}
