import { MirroringSpikeScreen } from '@/features/spike/MirroringSpikeScreen';

// M1 스파이크 동안만 검증 화면을 띄운다. 브랜치를 main에 머지하기 전에 원래 화면으로 되돌린다.
export default function Index() {
  return <MirroringSpikeScreen />;
}
