// Bas de l'écran Profil, commun aux deux rôles : changer de rôle et se déconnecter.
import { View } from 'react-native';
import { Bouton } from './composants';
import { confirmer } from './dialogue';
import { choisirRole, sortir, useSession } from './session';

export function ActionsCompte({ bloque }: { bloque?: boolean }) {
  const role = useSession(s => s.role);
  return (
    <View style={{ gap: 4, marginTop: 'auto', paddingBottom: 16 }}>
      <Bouton
        genre="second"
        inactif={bloque}
        onPress={() => choisirRole(role === 'passager' ? 'chauffeur' : 'passager')}
      >
        {role === 'passager' ? 'Conduire avec Hopla' : 'Passer côté passager'}
      </Bouton>
      <Bouton
        genre="texte"
        onPress={() =>
          confirmer('Se déconnecter ?', 'Vous pourrez revenir avec votre numéro.', 'Se déconnecter', () =>
            sortir(),
          )
        }
      >
        Se déconnecter
      </Bouton>
    </View>
  );
}
