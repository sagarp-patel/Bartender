import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Muted, Screen, StatusDot } from '@/components/ui';
import { BartenderError, pour } from '@/lib/api';
import { resolveDrink, totalMl } from '@/lib/recipes';
import { useStore } from '@/lib/store';
import { colors, space } from '@/lib/theme';
import type { Drink } from '@/lib/types';
import { useConnection } from '@/lib/useConnection';

export default function MenuScreen() {
  const { drinks, pumps, settings } = useStore();
  const connection = useConnection(settings);
  const [pouringId, setPouringId] = useState<string | null>(null);

  const available = drinks.filter((d) => resolveDrink(d, pumps).ok);
  const unavailable = drinks.filter((d) => !resolveDrink(d, pumps).ok);

  const confirmPour = (drink: Drink) => {
    const resolution = resolveDrink(drink, pumps);
    if (!resolution.ok) return;
    Alert.alert(`Pour ${drink.name}?`, `${totalMl(drink)} ml. Put a glass under the spout.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pour',
        onPress: async () => {
          setPouringId(drink.id);
          try {
            await pour(settings, drink.name, resolution.pours);
            connection.refresh();
          } catch (err) {
            Alert.alert("Couldn't pour", err instanceof BartenderError ? err.message : String(err));
          } finally {
            setPouringId(null);
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <StatusDot state={connection.state} />

      {drinks.length === 0 ? (
        <Card>
          <Text style={styles.title}>No drinks yet</Text>
          <Muted>Add a recipe and it’ll show up here once its ingredients are loaded on the pumps.</Muted>
        </Card>
      ) : null}

      {available.map((drink) => (
        <DrinkCard
          key={drink.id}
          drink={drink}
          pouring={pouringId === drink.id}
          disabled={pouringId !== null || connection.state === 'busy'}
          onPour={() => confirmPour(drink)}
        />
      ))}

      {unavailable.length > 0 ? (
        <>
          <Text style={styles.section}>Missing ingredients</Text>
          {unavailable.map((drink) => {
            const res = resolveDrink(drink, pumps);
            return (
              <Pressable key={drink.id} onPress={() => router.push({ pathname: '/drink/[id]', params: { id: drink.id } })}>
                <Card style={{ opacity: 0.6 }}>
                  <Text style={styles.title}>{drink.name}</Text>
                  <Muted>Needs: {res.ok ? '' : res.missing.join(', ')}</Muted>
                </Card>
              </Pressable>
            );
          })}
        </>
      ) : null}

      <Button title="Add a drink" variant="secondary" onPress={() => router.push({ pathname: '/drink/[id]', params: { id: 'new' } })} />
    </Screen>
  );
}

function DrinkCard(props: { drink: Drink; pouring: boolean; disabled: boolean; onPour: () => void }) {
  const { drink } = props;
  return (
    <Card>
      <Pressable onPress={() => router.push({ pathname: '/drink/[id]', params: { id: drink.id } })}>
        <View style={styles.row}>
          <Text style={styles.title}>{drink.name}</Text>
          <Muted>{totalMl(drink)} ml</Muted>
        </View>
        <Muted>{drink.parts.map((p) => `${p.ml} ml ${p.ingredient}`).join(' · ')}</Muted>
      </Pressable>
      <Button title="Pour" onPress={props.onPour} loading={props.pouring} disabled={props.disabled} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: space(1) },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  section: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: space(2),
  },
});
