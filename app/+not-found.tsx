import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Noor' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This screen is not part of Noor.</Text>
        <Link href="/" style={styles.link}>
          <Text style={styles.linkText}>Back to today’s prayers</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.cream,
  },
  title: {
    fontSize: 18,
    color: colors.ink,
  },
  link: {
    marginTop: 16,
  },
  linkText: {
    fontSize: 15,
    color: colors.green,
    fontWeight: '700',
  },
});
