import React from 'react';
import { View, ViewStyle } from 'react-native';

interface ColumnProps {
  children: React.ReactNode;
  gap?: number;
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  style?: ViewStyle;
}

export function Column({
  children,
  gap = 0,
  align = 'stretch',
  justify = 'flex-start',
  style,
}: ColumnProps) {
  return (
    <View
      style={[
        {
          flexDirection: 'column',
          alignItems: align,
          justifyContent: justify,
          gap,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default Column;

