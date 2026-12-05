import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Field, Muted, Screen } from '@/components/ui';
import { BartenderError, prime } from '@/lib/api';
import { useStore } from '@/lib/store';
import { colors, space } from '@/lib/theme';

const PRIME_SECONDS = 3;

export default function PumpsScreen() {
  const { pumps, setPumpIngredient, settings } = useStore();
  const [priming, setPriming] = useState<number | null>(null);

  const runPrime = async (pumpId: number) => {
    setPriming(pumpId);
    try {
      await prime(settings, pumpId, PRIME_SECONDS);
    } catch (err) {
      Alert.alert("Couldn't prime", err instanceof BartenderError ? err.message : String(err));
    } finally {
      setPriming(null);
    }
  };

  return (
    <Screen>
      <Muted>
        Type what’s loaded on each pump. Recipes match by ingredient name, so you can move bottles around without
        editing drinks. Prime runs a pump for {PRIME_SECONDS}s to fill the tube.
      </Muted>
      {pumps.map((pump) => (
        <Card key={pump.id}>
          <View style={styles.row}>
            <Text style={styles.title}>Pump {pump.id}</Text>
            <Button
              small
              variant="secondary"
              title="Prime"
              loading={priming === pump.id}
              disabled={priming !== null || !pump.ingredient.trim()}
              onPress={() => runPrime(pump.id)}
            />
          </View>
          <Field
            value={pump.ingredient}
            placeholder="Empty"
            autoCapitalize="words"
            onChangeText={(text) => setPumpIngredient(pump.id, text)}
          />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space(2) },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
});
