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
  const [selected, setSelected] = useState<number>(); // 크게 보는 사진의 순서

  const goBack = () => (selected == null ? onClose() : setSelected(undefined));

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
      {selected == null ? (
        <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={styles.header}>
            <HeaderButton label={t('photos.close')} onPress={goBack} />
          </View>
          <FlatList
            data={photos}
            keyExtractor={(uri) => uri}
            numColumns={3}
            ListEmptyComponent={<Text style={styles.empty}>{t('photos.empty')}</Text>}
            renderItem={({ item, index }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('photos.open')}
                onPress={() => setSelected(index)}
                style={styles.cell}
              >
                {/* 원본이 커서 목록에서는 줄여서 읽는다 */}
                <Image source={{ uri: item }} style={styles.thumbnail} resizeMethod="resize" />
              </Pressable>
            )}
          />
        </View>
      ) : (
        <View style={styles.root}>
          <PhotoPager photos={photos} index={selected} onIndexChange={setSelected} />
          {/* 사진이 화면 한가운데에 오도록 버튼은 사진 위에 띄운다 */}
          <View style={[styles.header, styles.floating, { top: insets.top }]}>
            <HeaderButton label={t('photos.back')} onPress={goBack} />
            <HeaderButton
              label={t('photos.delete')}
              onPress={() => confirmDelete(photos[selected])}
              destructive
            />
          </View>
        </View>
      )}
    </Modal>
  );
}

/** 좌우로 넘기며 사진을 화면 가득 본다. */
function PhotoPager({
  photos,
  index,
  onIndexChange,
}: {
  photos: string[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const [size, setSize] = useState<{ width: number; height: number }>();

  return (
    <View style={styles.pager} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {size ? (
        <FlatList
          data={photos}
          keyExtractor={(uri) => uri}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: size.width, offset: size.width * i, index: i })}
          initialNumToRender={1}
          windowSize={3}
          onMomentumScrollEnd={(e) =>
            onIndexChange(Math.round(e.nativeEvent.contentOffset.x / size.width))
          }
          renderItem={({ item }) => (
            <Image
              source={{ uri: item }}
              style={{ width: size.width, height: size.height }}
              resizeMode="contain"
              resizeMethod="resize"
            />
          )}
        />
      ) : null}
    </View>
  );
}

function HeaderButton({
  label,
  onPress,
  destructive,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={[styles.text, destructive && styles.destructive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  floating: { position: 'absolute', left: 0, right: 0 },
  button: { padding: 16 },
  text: { color: '#FFFFFF', fontSize: 16 },
  destructive: { color: '#FF6B6B' },
  empty: { color: '#AAAAAA', textAlign: 'center', marginTop: 80 },
  cell: { width: '33.333%', aspectRatio: 3 / 4, padding: 1 },
  thumbnail: { flex: 1 },
  pager: { flex: 1 },
});
