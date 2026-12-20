import { View } from 'react-native';
import { Text } from '@/shared/ui';
import { spacing } from '@/shared/theme';

// Temporary entry: replaced by the phone screen in the next step.
export default function Entry() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: spacing.gutter }}>
      <Text variant="display">Hale</Text>
    </View>
  );
}
