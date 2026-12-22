import { StyleSheet, View } from 'react-native';

/** 프리뷰 위에 그리는 고정 3×3 격자. */
export function GridOverlay() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.vertical, { left: '33.333%' }]} />
      <View style={[styles.vertical, { left: '66.667%' }]} />
      <View style={[styles.horizontal, { top: '33.333%' }]} />
      <View style={[styles.horizontal, { top: '66.667%' }]} />
    </View>
  );
}

const LINE_COLOR = 'rgba(255, 255, 255, 0.5)';

const styles = StyleSheet.create({
  vertical: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: LINE_COLOR },
  horizontal: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: LINE_COLOR },
});
