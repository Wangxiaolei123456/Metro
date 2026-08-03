import {AirdropRule} from '@/types';

export const SAMPLE_AIRDROPS: AirdropRule[] = [
  {
    id: 'air1',
    name: '首发乘车空投',
    totalAmount: 100000,
    distributed: 12000,
    perUserAmount: 88,
    startAt: Date.now() - 7 * 86400000,
    endAt: Date.now() + 23 * 86400000,
    minPoints: 100,
    minStops: 10,
    minActiveDays: 3,
  },
  {
    id: 'air2',
    name: '邀请裂变空投',
    totalAmount: 50000,
    distributed: 3000,
    perUserAmount: 50,
    startAt: Date.now() - 3 * 86400000,
    endAt: Date.now() + 27 * 86400000,
    minPoints: 50,
    minStops: 5,
    minActiveDays: 1,
  },
];
