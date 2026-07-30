import Geolocation from 'react-native-geolocation-service';
import {GeoPoint} from '@/types';

// 沙箱/无 GPS 时启用模拟轨迹（沿示例城市线路缓慢移动）
const LOCATION_MOCK = false;

export interface LocationWatcher {
  remove: () => void;
}

export function getCurrentLocation(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (pos) => resolve({latitude: pos.coords.latitude, longitude: pos.coords.longitude}),
      (err) => reject(err),
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 1000},
    );
  });
}

export function watchLocation(
  onUpdate: (loc: GeoPoint) => void,
  onError?: (e: any) => void,
): LocationWatcher {
  if (LOCATION_MOCK) return mockWatch(onUpdate);
  const id = Geolocation.watchPosition(
    (pos) => onUpdate({latitude: pos.coords.latitude, longitude: pos.coords.longitude}),
    onError,
    {enableHighAccuracy: true, distanceFilter: 10, interval: 3000, fastestInterval: 1000},
  );
  return {remove: () => Geolocation.clearWatch(id as number)};
}

/** 模拟沿一条直线来回移动，便于无设备时演示进站/站点计数 */
function mockWatch(onUpdate: (loc: GeoPoint) => void): LocationWatcher {
  const base = {latitude: 31.2304, longitude: 121.44};
  let t = 0;
  const timer = setInterval(() => {
    t += 1;
    const offset = (Math.sin(t / 10) * 0.056); // 沿经度方向摆动，覆盖 1 号线
    onUpdate({latitude: base.latitude, longitude: base.longitude + offset});
  }, 3000);
  return {remove: () => clearInterval(timer)};
}
