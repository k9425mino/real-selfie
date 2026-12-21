import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TextButton } from '@/shared/ui/TextButton';

type Props = {
  canRequest: boolean;
  onRequest: () => Promise<boolean>;
};

/** 카메라 권한이 없을 때의 화면. 처음에는 바로 권한을 요청하고, 거부하면 안내를 보여준다. */
export function PermissionScreen({ canRequest, onRequest }: Props) {
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(canRequest);

  useEffect(() => {
    if (isAsking) void onRequest().finally(() => setIsAsking(false));
  }, [isAsking, onRequest]);

  return (
    <SafeAreaView style={styles.root}>
      {isAsking ? null : (
        <>
          <Text style={styles.title}>{t('permission.title')}</Text>
          <Text style={styles.message}>{t('permission.message')}</Text>
          {canRequest ? (
            <TextButton label={t('permission.request')} onPress={() => setIsAsking(true)} />
          ) : (
            <TextButton
              label={t('permission.openSettings')}
              onPress={() => void Linking.openSettings()}
            />
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#000000',
  },
  title: { color: '#FFFFFF', fontSize: 20, textAlign: 'center' },
  message: { color: '#CCCCCC', fontSize: 16, textAlign: 'center' },
});
