import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useMemo, useState } from "react";
import Svg, { Circle, Polyline } from "react-native-svg";
import type { Point } from "./model";

const HEIGHT = 180;
function project(p: Point, zoom: number) {
  const world = 256 * 2 ** zoom;
  const sin = Math.sin(Math.max(-85, Math.min(85, p.lat)) * Math.PI / 180);
  return { x: (p.lon + 180) / 360 * world,
    y: (.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world };
}
function near(x: number, origin: number, world: number) {
  return x + Math.round((origin - x) / world) * world;
}
export default function RoutePreview({ points }: { points: Point[] }) {
  const [width, setWidth] = useState(0);
  const drawing = useMemo(() => {
    if (!points.length || width < 60) return null;
    let zoom = 19, left = 0, top = 0;
    for (; zoom >= 3; zoom--) {
      const world = 256 * 2 ** zoom, origin = project(points[0], zoom);
      const pixels = points.map(p => { const q = project(p, zoom); return { x: near(q.x, origin.x, world), y: q.y }; });
      const xs = pixels.map(p => p.x), ys = pixels.map(p => p.y);
      const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
      if ((r - l < width - 40 && b - t < HEIGHT - 40) || zoom === 3) {
        left = (l + r - width) / 2; top = (t + b - HEIGHT) / 2; break;
      }
    }
    const world = 256 * 2 ** zoom, count = 2 ** zoom;
    const tiles: { x: number; y: number; uri: string }[] = [];
    for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
      for (let y = Math.floor(top / 256); y <= Math.floor((top + HEIGHT) / 256); y++) {
        if (y >= 0 && y < count) tiles.push({ x: x * 256 - left, y: y * 256 - top,
          uri: `https://tile.openstreetmap.org/${zoom}/${((x % count) + count) % count}/${y}.png` });
      }
    }
    const segments: { x: number; y: number }[][] = [];
    let previous = -1;
    for (const p of points) {
      if (p.segment !== previous) { segments.push([]); previous = p.segment; }
      const q = project(p, zoom);
      segments[segments.length - 1].push({ x: near(q.x, left + width / 2, world) - left, y: q.y - top });
    }
    return { tiles, segments };
  }, [points, width]);
  return <View style={styles.map} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
    {drawing ? <>
      {drawing.tiles.map((tile, i) => <Image key={i} source={{ uri: tile.uri }} resizeMode="stretch"
        style={{ position: "absolute", left: tile.x, top: tile.y, width: 256, height: 256 }} />)}
      <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
        {drawing.segments.map((segment, i) => <Polyline key={i} points={segment.map(p => `${p.x},${p.y}`).join(" ")}
          fill="none" stroke="#183c29" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />)}
        {drawing.segments.map((segment, i) => <Polyline key={i} points={segment.map(p => `${p.x},${p.y}`).join(" ")}
          fill="none" stroke="#b5ec36" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />)}
        {drawing.segments[0]?.[0] && <Circle cx={drawing.segments[0][0].x} cy={drawing.segments[0][0].y} r={5} fill="#b5ec36" />}
      </Svg>
      <Pressable style={styles.credit} onPress={() => void Linking.openURL("https://www.openstreetmap.org/copyright")}>
        <Text style={styles.creditText}>© OpenStreetMap</Text>
      </Pressable>
    </> : <Text style={styles.empty}>O percurso aparecerá quando o GPS receber pontos.</Text>}
  </View>;
}
const styles = StyleSheet.create({
  map: { height: HEIGHT, overflow: "hidden", borderRadius: 16, backgroundColor: "#26392a", justifyContent: "center" },
  empty: { color: "#bac8b9", textAlign: "center", padding: 14 },
  credit: { position: "absolute", right: 0, bottom: 0, backgroundColor: "#fff", padding: 3 },
  creditText: { fontSize: 10, color: "#173629" },
});
