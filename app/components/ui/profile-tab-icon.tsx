import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { type ColorValue, View } from 'react-native';

import { colors } from '@/constants/design-system';
import { useAuthStore } from '@/stores/auth.store';

interface ProfileTabIconProps {
  color: ColorValue;
  size: number;
  focused: boolean;
}

/**
 * Icon of the profile tab: the player's photo as a circle, or the person
 * icon when there is no photo. The photo carries a ring while the tab is
 * focused, since it cannot take the tint the icon does.
 */
export function ProfileTabIcon({ color, size, focused }: ProfileTabIconProps) {
  const avatar = useAuthStore((s) => s.user?.avatar);

  if (!avatar) {
    return (
      <View testID="profile-tab-fallback">
        <Ionicons name="person" size={size} color={typeof color === 'string' ? color : undefined} />
      </View>
    );
  }

  const side = size + 4;

  return (
    <Image
      testID="profile-tab-avatar"
      source={{ uri: avatar }}
      contentFit="cover"
      style={{
        width: side,
        height: side,
        borderRadius: side / 2,
        borderWidth: 2,
        borderColor: focused ? colors.accent : colors.border,
      }}
    />
  );
}
