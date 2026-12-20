import "./src/tracking/store";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Linking, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pedometer } from "expo-sensors";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { elapsed, type Kind, type Session } from "./src/tracking/model";
import { getConfirmationLink } from "./src/confirmation-link";
import RoutePreview from "./src/tracking/RoutePreview";
import { beginSession, clearSession, finishTracking, invalidateSteps, loadSession, pauseTracking,
  recoverSession, requestPermissions, resumeTracking, updateSteps } from "./src/tracking/store";

const ORIGIN = __DEV__ && process.env.EXPO_PUBLIC_EVOLUT_URL
  ? new URL(process.env.EXPO_PUBLIC_EVOLUT_URL).origin : "https://evolutvida.fit";
const labels: Record<Kind, string> = { walk: "Caminhada", run: "Corrida", steps: "Passos" };
const formatTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, "0")).join(":");
};
function trusted(url: string) {
  try { return new URL(url).origin === ORIGIN; } catch { return false; }
}
function Action({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, secondary && styles.secondary]}>
    <Text style={[styles.actionText, secondary && styles.secondaryText]}>{title}</Text>
  </Pressable>;
}

export default function App() {
  const web = useRef<WebView<{}>>(null);
  const owner = useRef<string | null>(null);
  const busy = useRef(false);
  const [session, setSession] = useState<Session | null>(null);
  const [visible, setVisible] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState<{ uri: string; revision: number }>();

  useEffect(() => {
    let active = true;

    function openConfirmation(value: string) {
      const uri = getConfirmationLink(value, ORIGIN);
      if (!active || !uri) return;
      setLoaded(false);
      setPage(previous => ({ uri, revision: (previous?.revision ?? 0) + 1 }));
    }

    const subscription = Linking.addEventListener("url", ({ url }) => openConfirmation(url));
    void Linking.getInitialURL().catch(() => null).then(url => {
      if (!active) return;
      setPage(previous => previous ?? {
        uri: (url && getConfirmationLink(url, ORIGIN)) || ORIGIN,
        revision: 0,
      });
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const deliver = useCallback((s: Session | null) => {
    if (!s || s.phase !== "review" || s.owner !== owner.current) return;
    const payload = JSON.stringify({ id: s.id, owner: s.owner, kind: s.kind, startedAt: s.startedAt,
      seconds: Math.floor(elapsed(s, Date.now()) / 1000), steps: s.steps, distance: Math.round(s.distance), points: s.points });
    const quoted = JSON.stringify(payload).replace(/</g, "\\u003c");
    web.current?.injectJavaScript(`window.dispatchEvent(new CustomEvent("evolut-native-result",{detail:JSON.parse(${quoted})}));true;`);
  }, []);

  useEffect(() => {
    void recoverSession().then(s => { setSession(s); if (s && s.phase !== "review") setVisible(true); })
      .catch(() => Alert.alert("Evolut", "Não foi possível recuperar a sessão local."));
    const timer = setInterval(() => {
      setNow(Date.now());
      void loadSession().then(setSession).catch(() => {});
    }, 3000);
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active" && Platform.OS === "android") {
        void invalidateSteps().then(async () => {
          const s = await loadSession();
          if (s?.kind === "steps" && s.phase === "recording" && !s.healthConnectSteps) await pauseTracking();
        });
      }
    });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);

  useEffect(() => {
    if (session?.phase !== "recording" || !session.stepsReliable) return;
    const base = session.steps ?? 0;
    let sub: ReturnType<typeof Pedometer.watchStepCount> | undefined;
    let cancelled = false;
    void Pedometer.isAvailableAsync().then(available => {
      if (!available || cancelled) return;
      sub = Pedometer.watchStepCount(({ steps }) => { void updateSteps(base + steps); });
    }).catch(() => {});
    return () => { cancelled = true; sub?.remove(); };
    // Restart the live sensor only when an activity starts or resumes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, session?.phase, session?.activeSince, session?.stepsReliable]);

  async function run(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    try { await action(); }
    catch (e) { Alert.alert("Evolut", e instanceof Error ? e.message : "Não foi possível concluir a operação."); }
    finally { busy.current = false; }
  }
  async function start(user: string, kind: Kind) {
    await run(async () => {
      const existing = await loadSession();
      if (existing) {
        if (existing.owner !== user) throw new Error("Há uma atividade local de outra conta. Entre nela para concluir ou descarte-a no app.");
        if (existing.phase === "review") { deliver(existing); return; }
        setSession(existing); setVisible(true); return;
      }
      const permissions = await requestPermissions(kind);
      if (kind === "steps" && !permissions.motion && !permissions.healthConnectSteps)
        throw new Error("Permita o sensor de movimento ou o acesso aos passos no Health Connect.");
      const s = await beginSession(user, kind, permissions.healthConnectSteps);
      if (!permissions.motion) await invalidateSteps();
      setSession(await loadSession() ?? s); setVisible(true);
    });
  }
  async function onMessage(event: WebViewMessageEvent) {
    if (!trusted(event.nativeEvent.url)) return;
    let msg: { type?: string; owner?: string; kind?: Kind; id?: string };
    try { msg = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (!msg || typeof msg.owner !== "string" || msg.owner.length > 200) return;
    if (msg.type === "ready") { owner.current = msg.owner; deliver(await loadSession()); }
    if (msg.type === "start" && msg.owner === owner.current && msg.kind &&
        ["walk", "run", "steps"].includes(msg.kind)) await start(msg.owner, msg.kind);
    if (msg.type === "ack" && msg.owner === owner.current) {
      const s = await loadSession();
      if (s?.phase === "review" && s.owner === msg.owner && s.id === msg.id) {
        await clearSession(); setSession(null); setVisible(false);
      }
    }
  }
  async function finish() {
    await run(async () => {
      const s = await finishTracking();
      setSession(s); setVisible(false); deliver(s);
      if (__DEV__ && s?.owner === "dev-local") {
        Alert.alert("Teste local concluído", "O percurso permanece neste aparelho até ser descartado.", [
          { text: "Fechar", style: "cancel" }, { text: "Descartar teste", style: "destructive", onPress: discard },
        ]);
      } else if (s && s.owner !== owner.current) Alert.alert("Atividade pronta", "Entre na conta usada para iniciar a atividade e abra Passos e percursos.");
    });
  }
  function discard() {
    Alert.alert("Descartar atividade?", "O percurso local será apagado.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Descartar", style: "destructive", onPress: () => void run(async () => {
        await pauseTracking(); await clearSession(); setSession(null); setVisible(false);
      }) },
    ]);
  }
  return <SafeAreaView style={styles.root}>
    {page && <WebView<{}> key={page.revision} ref={web} source={{ uri: page.uri }} style={styles.web}
      originWhitelist={[ORIGIN]}
      injectedJavaScriptBeforeContentLoaded="window.__EVOLUT_NATIVE__=true;true;"
      injectedJavaScript="window.__EVOLUT_NATIVE__=true;window.dispatchEvent(new Event('evolut-native-bridge'));true;"
      onShouldStartLoadWithRequest={request => {
        if (trusted(request.url) || request.url === "about:blank") return true;
        if (request.navigationType === "click" && request.url.startsWith("https://")) void Linking.openURL(request.url);
        return false;
      }}
      onMessage={event => void onMessage(event).catch(() => Alert.alert("Evolut", "Falha ao processar a atividade."))}
      onLoadEnd={() => setLoaded(true)}
      renderError={() => <View style={styles.error}><Text style={styles.text}>Sem conexão com o Evolut.</Text>
        <Action title="Tentar novamente" onPress={() => web.current?.reload()} /></View>} />}
    {__DEV__ && !session && <Pressable accessibilityRole="button" style={styles.banner}
      onPress={() => void start("dev-local", "walk")}><Text style={styles.actionText}>Testar GPS nativo</Text></Pressable>}
    {loaded && session && session.phase !== "review" && !visible &&
      <Pressable style={styles.banner} onPress={() => setVisible(true)}><Text style={styles.actionText}>Abrir atividade em andamento</Text></Pressable>}
    {loaded && session?.phase === "review" && !visible &&
      <Pressable style={styles.banner} onPress={() => {
        if (session.owner === owner.current) deliver(session);
        else if (__DEV__ && session.owner === "dev-local") discard();
        else Alert.alert("Atividade salva localmente", "Entre na conta usada para iniciar e abra Passos e percursos.", [
          { text: "Fechar", style: "cancel" }, { text: "Descartar", style: "destructive", onPress: discard },
        ]);
      }}><Text style={styles.actionText}>Revisar atividade pendente</Text></Pressable>}
    <Modal visible={visible && !!session} animationType="slide" onRequestClose={() => setVisible(false)}>
      <SafeAreaView style={styles.modal}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.eyebrow}>EVOLUT FIT · MOVIMENTO</Text>
          <Text style={styles.title}>{session ? labels[session.kind] : "Atividade"}</Text>
          <Text style={styles.sub}>{session?.phase === "recording" ? "Registrando em segundo plano" : "Atividade pausada"}</Text>
          <View style={styles.card}>
            <Text style={styles.caption}>TEMPO ATIVO</Text>
            <Text style={styles.big}>{session ? formatTime(elapsed(session, now)) : "00:00:00"}</Text>
            <Text style={styles.caption}>DISTÂNCIA</Text>
            <Text style={styles.metric}>{((session?.distance ?? 0) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} km</Text>
            <Text style={styles.caption}>PASSOS</Text>
            <Text style={styles.metric}>{session?.steps == null ? "Indisponível" : session.steps.toLocaleString("pt-BR")}</Text>
          </View>
          {session?.kind !== "steps" && <RoutePreview points={session?.points ?? []} />}
          <Text style={styles.sub}>No Android, os passos em segundo plano são recuperados do Health Connect ao finalizar, quando há dados disponíveis e permissão.</Text>
          {session?.phase === "recording" ? <Action title="Pausar" onPress={() => void run(async () => setSession(await pauseTracking()))} /> :
            <Action title="Retomar" onPress={() => void run(async () => setSession(await resumeTracking()))} />}
          <Action title="Finalizar e revisar" onPress={() => void finish()} />
          <Action title="Minimizar" secondary onPress={() => setVisible(false)} />
          <Action title="Descartar" secondary onPress={discard} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101710" }, web: { flex: 1, backgroundColor: "#101710" },
  modal: { flex: 1, backgroundColor: "#101710" }, content: { flexGrow: 1, padding: 24, gap: 14, justifyContent: "center" },
  eyebrow: { color: "#b5ec36", fontSize: 12, fontWeight: "700", letterSpacing: 2 },
  title: { color: "#f4f8f0", fontSize: 34, fontWeight: "700" }, sub: { color: "#bac8b9", fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: "#1c2b20", borderRadius: 22, padding: 20, gap: 6 },
  caption: { color: "#b5ec36", fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  big: { color: "#f4f8f0", fontSize: 36, fontWeight: "700" }, metric: { color: "#f4f8f0", fontSize: 22, fontWeight: "600" },
  action: { minHeight: 48, backgroundColor: "#b5ec36", borderRadius: 14, alignItems: "center", justifyContent: "center", padding: 10 },
  actionText: { color: "#14200d", fontSize: 15, fontWeight: "700" }, secondary: { backgroundColor: "#26392a" },
  secondaryText: { color: "#e0ebdc" }, banner: { padding: 12, alignItems: "center", backgroundColor: "#b5ec36" },
  error: { flex: 1, justifyContent: "center", padding: 24, gap: 12 }, text: { color: "#f4f8f0", fontSize: 16 },
});
