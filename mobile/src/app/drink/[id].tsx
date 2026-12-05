import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chip, Field, Muted, Screen, SectionTitle } from '@/components/ui';
import { newId, normalize, totalMl, validateDrink } from '@/lib/recipes';
import { useStore } from '@/lib/store';
import { colors, space } from '@/lib/theme';
import type { Drink } from '@/lib/types';

type DraftPart = { key: string; ingredient: string; ml: string };

export default function DrinkEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { drinks, pumps, saveDrink, deleteDrink } = useStore();
  const existing = drinks.find((d) => d.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [parts, setParts] = useState<DraftPart[]>(
    existing?.parts.map((p) => ({ key: newId(), ingredient: p.ingredient, ml: String(p.ml) })) ?? [],
  );

  const toDrink = (): Drink => ({
    id: existing?.id ?? newId(),
    name: name.trim(),
    parts: parts.map((p) => ({ ingredient: p.ingredient.trim(), ml: Number(p.ml) })),
  });

  const used = new Set(parts.map((p) => normalize(p.ingredient)));
  const loaded = pumps.map((p) => p.ingredient.trim()).filter((i) => i && !used.has(normalize(i)));

  const updatePart = (key: string, patch: Partial<DraftPart>) =>
    setParts((ps) => ps.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const addPart = (ingredient = '') => setParts((ps) => [...ps, { key: newId(), ingredient, ml: '' }]);

  const save = () => {
    const drink = toDrink();
    const error = validateDrink(drink);
    if (error) return Alert.alert("Can't save yet", error);
    saveDrink(drink);
    router.back();
  };

  const remove = () =>
    Alert.alert(`Delete ${existing?.name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (existing) deleteDrink(existing.id);
          router.back();
        },
      },
    ]);

  const draftTotal = totalMl(toDrink());

  return (
    <Screen>
      <Stack.Screen options={{ title: existing ? 'Edit drink' : 'New drink' }} />

      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Margarita" autoCapitalize="words" />

      <SectionTitle>Ingredients{Number.isFinite(draftTotal) && draftTotal > 0 ? ` · ${draftTotal} ml` : ''}</SectionTitle>

      {parts.map((part) => (
        <Card key={part.key}>
          <View style={styles.row}>
            <View style={{ flex: 3 }}>
              <Field
                value={part.ingredient}
                placeholder="Ingredient"
                autoCapitalize="words"
                onChangeText={(ingredient) => updatePart(part.key, { ingredient })}
              />
            </View>
            <View style={{ flex: 1.3 }}>
              <Field
                value={part.ml}
                placeholder="ml"
                keyboardType="number-pad"
                onChangeText={(ml) => updatePart(part.key, { ml: ml.replace(/[^0-9]/g, '') })}
              />
            </View>
            <Pressable
              accessibilityLabel={`Remove ${part.ingredient || 'ingredient'}`}
              hitSlop={8}
              onPress={() => setParts((ps) => ps.filter((p) => p.key !== part.key))}
            >
              <Text style={styles.remove}>✕</Text>
            </Pressable>
          </View>
        </Card>
      ))}

      {loaded.length > 0 ? (
        <>
          <Muted>On the pumps now:</Muted>
          <View style={styles.chips}>
            {loaded.map((ingredient) => (
              <Chip key={ingredient} label={ingredient} onPress={() => addPart(ingredient)} />
            ))}
          </View>
        </>
      ) : null}

      <Button title="Add other ingredient" variant="secondary" onPress={() => addPart()} />
      <Button title="Save" onPress={save} />
      {existing ? <Button title="Delete drink" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space(2) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  remove: { color: colors.muted, fontSize: 18, paddingHorizontal: space(1) },
});
