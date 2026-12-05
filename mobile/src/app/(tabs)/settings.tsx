import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Field, Muted, Screen, SectionTitle } from '@/components/ui';
import { BartenderError, clean, getStatus, stopAll } from '@/lib/api';
import { useStore } from '@/lib/store';
import { colors, space } from '@/lib/theme';

const CLEAN_SECONDS = 20;

export default function SettingsScreen() {
  const { settings, updateSettings } = useStore();
  const [busy, setBusy] = useState<'test' | 'clean' | 'stop' | null>(null);

  const run = async (kind: 'test' | 'clean' | 'stop', fn: () => Promise<string>) => {
    setBusy(kind);
    try {
      Alert.alert('Done', await fn());
    } catch (err) {
      Alert.alert('Something went wrong', err instanceof BartenderError ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  };

  const testConnection = () =>
    run('test', async () => {
      const status = await getStatus(settings);
      return `Connected. ${status.pumps} pumps${status.version ? `, service ${status.version}` : ''}.`;
    });

  const confirmClean = () =>
    Alert.alert('Clean all pumps?', `Runs every pump for ${CLEAN_SECONDS}s. Put the lines in warm water and a container under the spout.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clean', onPress: () => run('clean', async () => (await clean(settings, CLEAN_SECONDS), 'Cleaning started.')) },
    ]);

  return (
    <Screen>
      <SectionTitle>Connection</SectionTitle>
      <Card>
        <Field
          label="Bartender address"
          value={settings.host}
          placeholder="bartender.local:8000"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onChangeText={(host) => updateSettings({ host })}
        />
        <Muted>Use the Pi’s IP address (e.g. 192.168.1.50:8000) if bartender.local doesn’t work on your phone.</Muted>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Demo mode</Text>
            <Muted>Pretend to pour. Use this until the hardware is ready.</Muted>
          </View>
          <Switch
            value={settings.demoMode}
            onValueChange={(demoMode) => updateSettings({ demoMode })}
            trackColor={{ true: colors.accent, false: colors.border }}
          />
        </View>
        <Button title="Test connection" variant="secondary" loading={busy === 'test'} onPress={testConnection} />
      </Card>

      <SectionTitle>Machine</SectionTitle>
      <Card>
        <Button
          title="Stop all pumps"
          variant="danger"
          loading={busy === 'stop'}
          onPress={() => run('stop', async () => (await stopAll(settings), 'All pumps stopped.'))}
        />
        <Button title="Clean all pumps" variant="secondary" loading={busy === 'clean'} onPress={confirmClean} />
      </Card>

      <SectionTitle>About</SectionTitle>
      <Card>
        <Text style={styles.label}>Smart Bartender</Text>
        <Muted>
          A Raspberry Pi drink dispenser with 6 pumps, controlled over WiFi. Version{' '}
          {Constants.expoConfig?.version ?? '1.0.0'}.
        </Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space(3), marginVertical: space(2) },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
