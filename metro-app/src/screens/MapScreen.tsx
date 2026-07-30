import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import MapView, {Marker, Polyline, PROVIDER_GOOGLE} from 'react-native-maps';
import {useNavigation} from '@react-navigation/native';
import {GeoPoint, Station} from '@/types';
import {DEFAULT_CITY_ID, getCityGraph} from '@/data/metroData';
import {watchLocation} from '@/services/location';
import {findEnclosingStation, findNearestStation} from '@/services/geofence';
import {colors, spacing, typography} from '@/theme/theme';
import {Button, Card, Chip} from '@/components/common';

const graph = getCityGraph(DEFAULT_CITY_ID);

export function MapScreen() {
  const navigation = useNavigation<any>();
  const [loc, setLoc] = useState<GeoPoint>(graph.city.center);
  const [here, setHere] = useState<Station | null>(null);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    const w = watchLocation((p) => {
      setLoc(p);
      setHere(findEnclosingStation(graph, p));
    });
    return () => w.remove();
  }, []);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: graph.city.center.latitude,
          longitude: graph.city.center.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}>
        {graph.lines.map((line) => (
          <Polyline
            key={line.id}
            coordinates={line.stationIds.map(
              (id) => graph.stations.find((s) => s.id === id)!.location,
            )}
            strokeColor={line.color}
            strokeWidth={4}
          />
        ))}
        {graph.stations.map((s) => {
          const color = graph.lines.find((l) => l.id === s.lineIds[0])?.color ?? colors.primary;
          return (
            <Marker
              key={s.id}
              coordinate={s.location}
              title={s.name}
              pinColor={s.isTransfer ? '#000' : color}
            />
          );
        })}
        <Marker coordinate={loc} title="我的位置" />
      </MapView>

      {/* 当前状态浮层 */}
      <View style={styles.overlay}>
        <Card style={{marginHorizontal: spacing.md, marginBottom: spacing.md}}>
          <Text style={{fontSize: typography.sub, color: colors.textSub}}>
            {here ? '📍 你正在站内' : '当前未在地铁站内'}
          </Text>
          <Text style={{fontSize: typography.h2, fontWeight: '700', marginTop: spacing.xs}}>
            {here ? here.name : '最近：' + findNearestStation(graph, loc).station.name}
          </Text>
          {here && here.isTransfer && <Chip text="换乘站" color={colors.warning} />}
        </Card>
        <Button title="🧭 规划路线" onPress={() => navigation.navigate('RoutePlan')} />
        <Button
          title="🚇 开始 / 查看行程"
          variant="ghost"
          onPress={() => navigation.navigate('Trip')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.sm,
  },
});
