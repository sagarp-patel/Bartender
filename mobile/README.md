# Smart Bartender: mobile app

React Native (Expo) app for the bartender. It replaces the Kotlin app in `/Android_App` and runs on both iPhone and Android.
The app talks to the Pi over WiFi. See [`/docs/API.md`](../docs/API.md).

## Run it

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone. The app starts in **Demo mode**, so it works before any hardware is ready.

## Screens

- **Menu**: drinks you can make with what's on the pumps right now. Tap **Pour**. Drinks with missing ingredients are listed underneath.
- **Pumps**: what's loaded on pumps 1–6, plus a **Prime** button for each pump.
- **Settings**: the Pi's address, Demo mode, connection test, **Stop all**, and **Clean**.
- **Drink editor**: name plus ingredients in ml. Tap a chip to add an ingredient that's already on a pump.

Recipes match pumps by **ingredient name**, so moving a bottle to a different pump doesn't break any recipes.
For now, data is stored on the phone (AsyncStorage). Once the Pi service exists, it can move there.

## Layout

```
src/app/            routes (Expo Router)
  (tabs)/           Menu, Pumps, Settings
  drink/[id].tsx    add/edit drink ("new" = add)
src/lib/            api client, store, recipe logic, theme
src/components/     shared UI
```

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
