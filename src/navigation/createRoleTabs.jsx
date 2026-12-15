import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CustomBottomTab from '../components/CustomBottomTab';

/**
 * tabs: [{ name, label, icon, stack }]
 * Returns a bottom tab navigator component for a role.
 */
const renderTabBar = props => <CustomBottomTab {...props} />;

export default function createRoleTabs(tabs) {
  const Tab = createBottomTabNavigator();

  return function RoleTabs() {
    return (
      <Tab.Navigator
        tabBar={renderTabBar}
        screenOptions={{ headerShown: false }}>
        {tabs.map(tab => (
          <Tab.Screen
            key={tab.name}
            name={tab.name}
            component={tab.stack}
            options={{ tabBarLabel: tab.label, tabBarIconComponent: tab.icon }}
          />
        ))}
      </Tab.Navigator>
    );
  };
}
