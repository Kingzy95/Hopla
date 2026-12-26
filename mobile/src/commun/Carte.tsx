// Carte dans l'app du téléphone : la page /carte de la passerelle, dans une vue web.
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import type { PropsCarte } from './carte.types';
import { API } from './serveur';
import { useCouleurs } from './theme';

export function Carte({ vue, onTouche }: PropsCarte) {
  const c = useCouleurs();
  const web = useRef<WebView<object>>(null);
  const prete = useRef(false);
  const texte = JSON.stringify(vue);
  const envoyer = () => {
    if (prete.current) web.current?.injectJavaScript(`window.recevoir(${texte});true;`);
  };
  useEffect(envoyer, [texte]);
  return (
    <WebView<object>
      ref={web}
      source={{ uri: `${API}/carte` }}
      originWhitelist={[`${API}*`]}
      onMessage={e => {
        const m = JSON.parse(e.nativeEvent.data);
        if (m.type === 'chargee') {
          prete.current = true;
          envoyer();
        }
        if (m.type === 'touche') onTouche?.(m.p);
      }}
      onContentProcessDidTerminate={() => {
        prete.current = false;
        web.current?.reload();
      }}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      contentInsetAdjustmentBehavior="never"
      style={[StyleSheet.absoluteFill, { backgroundColor: c.carte }]}
    />
  );
}
