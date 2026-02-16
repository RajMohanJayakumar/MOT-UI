import React from 'react';
import { View } from 'react-native';

interface SpacerProps {
  size?: number;
  horizontal?: boolean;
  flex?: number;
}

export function Spacer({ size, horizontal = false, flex }: SpacerProps) {
  if (flex) {
    return <View style={{ flex }} />;
  }

  return (
    <View
      style={
        horizontal
          ? { width: size || 16 }
          : { height: size || 16 }
      }
    />
  );
}

export default Spacer;

