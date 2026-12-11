import React, { forwardRef } from 'react';
import {
  TabList,
  TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

import { MaxContentWidth, Spacing } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Početna</TabButton>
          </TabTrigger>
          <TabTrigger name="explore" href="/osoba-list" asChild>
            <TabButton>Rad s listama</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

// Zamijenjen ElementRef s ComponentRef
export const TabButton = forwardRef<
  React.ComponentRef<typeof Pressable>,
  TabTriggerSlotProps
>(({ children, isFocused, ...props }, ref) => {
  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <ThemedView
        type={isFocused ? 'accent.muted' : 'surface.card'}
        style={styles.tabButtonView}>
        <ThemedText type="small" themeColor={isFocused ? 'accent.strong' : 'text.secondary'}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
});
TabButton.displayName = 'TabButton';

export const CustomTabList = forwardRef<
  React.ComponentRef<typeof View>,
  TabListProps
>((props, ref) => {
  return (
    <View ref={ref} {...props} style={styles.tabListContainer}>
      <ThemedView type="surface.card" style={styles.innerContainer}>
        <ThemedText type="smallBold" style={styles.brandText}>
          P3 vježbe 
        </ThemedText>

        {props.children}
      </ThemedView>
    </View>
  );
});
CustomTabList.displayName = 'CustomTabList';

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  brandText: {
    marginRight: 'auto',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    minWidth: 48,
    minHeight: 48,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  externalPressable: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
    marginLeft: Spacing.three,
  },
});