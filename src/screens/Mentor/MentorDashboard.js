import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Pressable, Platform, BackHandler, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MentorAccount from './MentorAccount';
import MentorReviews from './MentorReviews';

const TABS = [
  { key: 'profile', label: 'Profile', icon: '👤' },
  { key: 'reviews', label: 'Reviews', icon: '⭐' },
];

export default function MentorDashboard() {
  const [activeTab, setActiveTab] = useState('profile');

  const title = useMemo(() => {
    const tab = TABS.find((t) => t.key === activeTab);
    return tab ? tab.label : 'Mentor';
  }, [activeTab]);

  const bottomBarHeight = useMemo(() => (Platform.OS === 'ios' ? 92 : 78), []);

  const renderContent = () => {
    if (activeTab === 'reviews') return <MentorReviews />;
    return <MentorAccount />;
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (activeTab !== 'profile') {
          setActiveTab('profile');
          return true;
        }

        Alert.alert(
          'Close App',
          'Are you sure to close this app?',
          [
            { text: 'No', style: 'cancel' },
            { text: 'Yes', onPress: () => BackHandler.exitApp() },
          ],
          { cancelable: true }
        );
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [activeTab])
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.headerBox}>
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={styles.content}>{renderContent()}</View>

      <View style={[styles.tabBar, { height: bottomBarHeight }]}>
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [
                styles.tabButton,
                isActive && styles.tabButtonActive,
                pressed && styles.btnPressed,
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f5fbff' },
  headerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  title: { fontSize: 20, fontWeight: '900', color: '#24607a' },
  logoutChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#ffe4e6',
  },
  logoutText: { fontSize: 12, fontWeight: '800', color: '#b91c1c' },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#e4e4e4',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  tabButtonActive: { backgroundColor: '#e0f2fe' },
  tabIcon: { fontSize: 20 },
  tabIconActive: { color: '#24607a' },
  tabLabel: { fontSize: 12, marginTop: 2, color: '#64748b', fontWeight: '700' },
  tabLabelActive: { color: '#24607a' },
  btnPressed: { opacity: 0.85 },
});
