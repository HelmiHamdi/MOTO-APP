import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, Text, View, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import logo from '../../../assets/images/logo.png';

type Icon = keyof typeof Ionicons.glyphMap;

// Effet "verre" : blanc transparent sur fond noir
const glass: ViewStyle = {
  backgroundColor: 'rgba(255,255,255,0.07)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.14)',
};

const features: [Icon, string][] = [
  ['car-sport-outline', 'Moto & Voiture'],
  ['pricetag-outline', 'Tarif connu'],
  ['location-outline', 'En Tunisie'],
];

function RoleCard({
  icon,
  title,
  subtitle,
  onPress,
  filled,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  onPress: () => void;
  filled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => (
        <View
          style={[
            glass,
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 14,
              borderRadius: 22,
              opacity: pressed ? 0.75 : 1,
            },
            filled && { backgroundColor: 'rgba(11,94,215,0.85)', borderColor: 'rgba(255,255,255,0.25)' },
          ]}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.15)',
            }}
          >
            <Ionicons name={icon} size={24} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{title}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>{subtitle}</Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </View>
      )}
    </Pressable>
  );
}

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const float = useRef(new Animated.Value(0)).current;

  // Le logo flotte doucement
  useEffect(() => {
    const step = (toValue: number) =>
      Animated.timing(float, {
        toValue,
        duration: 1600,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [float]);

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [6, -10] });

  return (
    <View style={{ flex: 1, backgroundColor: '#050608', overflow: 'hidden' }}>
      <StatusBar style="light" />

      {/* Halos bleus transparents */}
      <View
        style={{
          position: 'absolute',
          top: -140,
          right: -120,
          width: 360,
          height: 360,
          borderRadius: 180,
          backgroundColor: 'rgba(11,94,215,0.22)',
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: -160,
          left: -140,
          width: 380,
          height: 380,
          borderRadius: 190,
          backgroundColor: 'rgba(11,94,215,0.14)',
        }}
      />

      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingTop: insets.top,
        }}
      >
        <Animated.Image
          source={logo}
          style={{ width: 170, height: 170, borderRadius: 40, transform: [{ translateY }] }}
          resizeMode="contain"
        />

        <Text
          style={{
            marginTop: 26,
            textAlign: 'center',
            fontSize: 16,
            lineHeight: 23,
            color: 'rgba(255,255,255,0.72)',
          }}
        >
          Votre course en moto ou en voiture en Tunisie, rapide et au tarif connu à l’avance.
        </Text>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 22 }}>
          {features.map(([icon, label]) => (
            <View
              key={label}
              style={[glass, { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 18 }]}
            >
              <Ionicons name={icon} size={22} color="#4d94ff" />
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 20 }}>
        <RoleCard
          filled
          icon="person"
          title="Je suis client"
          subtitle="Réserver une moto ou une voiture"
          onPress={() => router.push('/register?role=client')}
        />
        <RoleCard
          icon="car-sport"
          title="Je suis chauffeur"
          subtitle="Moto ou voiture · créer mon compte"
          onPress={() => router.push('/register?role=driver')}
        />
        <Text
          onPress={() => router.push('/login')}
          style={{ paddingVertical: 10, textAlign: 'center', fontSize: 15, color: 'rgba(255,255,255,0.7)' }}
        >
          J’ai déjà un compte · <Text style={{ fontWeight: '800', color: '#fff' }}>Se connecter</Text>
        </Text>
      </View>
    </View>
  );
}