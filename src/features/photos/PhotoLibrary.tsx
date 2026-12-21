import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { deletePhoto, listPhotos } from './photoStore';

/** 앱 안에 저장된 사진 목록. 열 때마다 새로 마운트해 최신 목록을 읽는다. */
export function PhotoLibrary({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState(listPhotos);
  const [selected, setSelected] = useState<string>();

  const goBack = () => (selected ? setSelected(undefined) : onClose());

  const confirmDelete = (uri: string) =>
    Alert.alert(t('photos.deleteTitle'), t('photos.deleteMessage'), [
      { text: t('photos.cancel'), style: 'cancel' },
      {
        text: t('photos.delete'),
        style: 'destructive',
        onPress: () => {
          deletePhoto(uri);
          setPhotos(listPhotos());
          setSelected(undefined);
        },
      },
    ]);

  return (
    <Modal
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={goBack}
    >
      <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={goBack} style={styles.button}>
            <Text style={styles.text}>{selected ? t('photos.back') : t('photos.close')}</Text>
          </Pressable>
          {selected ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => confirmDelete(selected)}
              style={styles.button}
            >
              <Text style={styles.delete}>{t('photos.delete')}</Text>
            </Pressable>
          ) : null}
        </View>
        {selected ? (
          <Image source={{ uri: selected }} style={styles.full} resizeMode="contain" />
        ) : (
          <FlatList
            data={photos}
            keyExtractor={(uri) => uri}
            numColumns={3}
            ListEmptyComponent={<Text style={styles.empty}>{t('photos.empty')}</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('photos.open')}
                onPress={() => setSelected(item)}
                style={styles.cell}
              >
                {/* 원본이 커서 목록에서는 줄여서 읽는다 */}
                <Image source={{ uri: item }} style={styles.thumbnail} resizeMethod="resize" />
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  button: { padding: 16 },
  text: { color: '#FFFFFF', fontSize: 16 },
  delete: { color: '#FF6B6B', fontSize: 16 },
  empty: { color: '#AAAAAA', textAlign: 'center', marginTop: 80 },
  cell: { width: '33.333%', aspectRatio: 3 / 4, padding: 1 },
  thumbnail: { flex: 1 },
  full: { flex: 1 },
});
