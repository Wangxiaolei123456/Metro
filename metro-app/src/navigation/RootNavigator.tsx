import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Text} from 'react-native';
import {colors} from '@/theme/theme';

import {MapScreen} from '@/screens/MapScreen';
import {RoutePlanScreen} from '@/screens/RoutePlanScreen';
import {TripScreen} from '@/screens/TripScreen';
import {PointsScreen} from '@/screens/PointsScreen';
import {WalletScreen} from '@/screens/WalletScreen';
import {MeScreen} from '@/screens/MeScreen';
import {SettingsScreen} from '@/screens/SettingsScreen';
import {AirdropScreen} from '@/screens/AirdropScreen';
import {TasksScreen} from '@/screens/TasksScreen';
import {ActivitiesScreen} from '@/screens/ActivitiesScreen';
import {RankScreen} from '@/screens/RankScreen';
import {HelpScreen} from '@/screens/HelpScreen';
import {DashboardScreen} from '@/screens/DashboardScreen';

const Tab = createBottomTabNavigator();
const MapStack = createNativeStackNavigator();
const MeStack = createNativeStackNavigator();

function MapStackScreen() {
  return (
    <MapStack.Navigator screenOptions={{headerShown: false}}>
      <MapStack.Screen name="Map" component={MapScreen} />
      <MapStack.Screen name="RoutePlan" component={RoutePlanScreen} />
    </MapStack.Navigator>
  );
}

function MeStackScreen() {
  return (
    <MeStack.Navigator screenOptions={{headerShown: false}}>
      <MeStack.Screen name="Me" component={MeScreen} />
      <MeStack.Screen name="Settings" component={SettingsScreen} />
      <MeStack.Screen name="Airdrop" component={AirdropScreen} />
      <MeStack.Screen name="Tasks" component={TasksScreen} />
      <MeStack.Screen name="Activities" component={ActivitiesScreen} />
      <MeStack.Screen name="Rank" component={RankScreen} />
      <MeStack.Screen name="Dashboard" component={DashboardScreen} />
      <MeStack.Screen name="Help" component={HelpScreen} />
    </MeStack.Navigator>
  );
}

const TABS = [
  {name: 'MapTab', component: MapStackScreen, label: '地图', icon: '🗺'},
  {name: 'Trip', component: TripScreen, label: '行程', icon: '🚇'},
  {name: 'Points', component: PointsScreen, label: '积分', icon: '🏅'},
  {name: 'Wallet', component: WalletScreen, label: '钱包', icon: '👛'},
  {name: 'MeTab', component: MeStackScreen, label: '我的', icon: '👤'},
];

export function RootNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSub,
        tabBarStyle: {backgroundColor: colors.white, borderTopColor: colors.border },
      }}>
      {TABS.map((t) => (
        <Tab.Screen
          key={t.name}
          name={t.name}
          component={t.component}
          options={{
            title: t.label,
            tabBarIcon: ({color}) => <Text style={{fontSize: 20, color}}>{t.icon}</Text>,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}
