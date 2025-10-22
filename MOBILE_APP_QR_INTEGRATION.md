# 📱 Integrazione QR Fedeltà - App Mobile

## 🎯 Panoramica

Questo documento contiene tutto il codice necessario per integrare il sistema QR fedeltà nella tua app mobile.

## 🔌 API Endpoint

### Base URL
```
https://tuosito.com/api/loyalty
```

### Endpoint: Scansione QR
```
POST /qr-scan
Content-Type: application/json
```

**IMPORTANTE**: Il QR code contiene un JSON. Devi fare il parse e estrarre il `token`.

**Request Body:**
```json
{
  "token": "8dfdf7524e337b8e929b2353bec90ea5b67c556a9f806d1a48a09eabfa9ade98",
  "userId": "zRedq6vQPKMPtns39qUjfqXSmFe2"
}
```

**Esempio QR Code Scansionato:**
```json
{
  "token": "8dfdf7524e337b8e929b2353bec90ea5b67c556a9f806d1a48a09eabfa9ade98",
  "type": "loyalty_checkin",
  "appointmentId": "f8wsbrTM9Z4Ic1Xw6RQu"
}
```

⚠️ **Devi estrarre solo il campo `token` dal JSON del QR!**

**Response Success (200):**
```json
{
  "success": true,
  "message": "Punto fedeltà assegnato!",
  "totalPoints": 15,
  "tier": "silver"
}
```

**Response Error (400/403/500):**
```json
{
  "error": "QR non valido o scaduto"
}
```

## 📱 Codice React Native

### 1. Installa Dipendenze

```bash
npm install react-native-qrcode-scanner
npm install react-native-camera
npm install react-native-permissions
```

### 2. Configurazione Permessi

**iOS (ios/YourApp/Info.plist):**
```xml
<key>NSCameraUsageDescription</key>
<string>Abbiamo bisogno della fotocamera per scansionare i QR code</string>
```

**Android (android/app/src/main/AndroidManifest.xml):**
```xml
<uses-permission android:name="android.permission.CAMERA" />
```

### 3. Componente Scanner QR

```typescript
import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import QRCodeScanner from 'react-native-qrcode-scanner';
import { RNCamera } from 'react-native-camera';
import auth from '@react-native-firebase/auth';

interface QRScannerProps {
  onSuccess: (points: number, tier: string) => void;
  onClose: () => void;
}

export default function LoyaltyQRScanner({ onSuccess, onClose }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleScan = async (e: any) => {
    if (isLoading || isScanning) return;
    
    setIsScanning(true);
    setIsLoading(true);

    try {
      console.log('QR scanned, raw data:', e.data);
      
      // Parse QR data
      let qrData;
      try {
        qrData = JSON.parse(e.data);
        console.log('Parsed QR data:', qrData);
      } catch (parseError) {
        console.error('Failed to parse QR data:', parseError);
        Alert.alert('Errore', 'QR code non valido (formato non corretto)');
        setIsLoading(false);
        setIsScanning(false);
        return;
      }
      
      // Verifica che sia un QR di tipo loyalty_checkin
      if (qrData.type !== 'loyalty_checkin') {
        Alert.alert('Errore', 'QR code non valido (tipo non corretto)');
        setIsLoading(false);
        setIsScanning(false);
        return;
      }

      // Verifica che ci sia il token
      if (!qrData.token) {
        Alert.alert('Errore', 'QR code non valido (token mancante)');
        setIsLoading(false);
        setIsScanning(false);
        return;
      }

      // Ottieni userId corrente
      const currentUser = auth().currentUser;
      if (!currentUser) {
        Alert.alert('Errore', 'Devi essere autenticato');
        setIsLoading(false);
        setIsScanning(false);
        return;
      }

      // Chiama API per rivendicare il punto
      console.log('Calling API with:', {
        token: qrData.token,
        userId: currentUser.uid
      });

      const response = await fetch('https://tuosito.com/api/loyalty/qr-scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: qrData.token,
          userId: currentUser.uid
        })
      });

      console.log('API response status:', response.status);
      const data = await response.json();
      console.log('API response data:', data);

      if (data.success) {
        Alert.alert(
          '🎉 Punto Assegnato!',
          `Hai ricevuto 1 punto fedeltà!\n\nTotale punti: ${data.totalPoints}\nTier: ${data.tier.toUpperCase()}`,
          [
            {
              text: 'OK',
              onPress: () => {
                onSuccess(data.totalPoints, data.tier);
                onClose();
              }
            }
          ]
        );
      } else {
        Alert.alert('Errore', data.error || 'Impossibile assegnare il punto');
        setIsLoading(false);
        setIsScanning(false);
      }

    } catch (error) {
      console.error('QR Scan error:', error);
      Alert.alert('Errore', 'QR code non valido o errore di rete');
      setIsLoading(false);
      setIsScanning(false);
    }
  };

  return (
    <View style={styles.container}>
      <QRCodeScanner
        onRead={handleScan}
        reactivate={!isScanning}
        reactivateTimeout={3000}
        flashMode={RNCamera.Constants.FlashMode.auto}
        topContent={
          <View style={styles.topContent}>
            <Text style={styles.title}>Scansiona QR Fedeltà</Text>
            <Text style={styles.subtitle}>
              Inquadra il QR code mostrato dal barbiere
            </Text>
          </View>
        }
        bottomContent={
          <View style={styles.bottomContent}>
            {isLoading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={styles.loadingText}>Verifica in corso...</Text>
              </View>
            )}
          </View>
        }
        cameraStyle={styles.camera}
        markerStyle={styles.marker}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  topContent: {
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#FFF',
    textAlign: 'center',
  },
  bottomContent: {
    padding: 20,
    alignItems: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFF',
    marginTop: 10,
    fontSize: 16,
  },
  camera: {
    height: 400,
  },
  marker: {
    borderColor: '#FFD700',
    borderWidth: 2,
  },
});
```

### 4. Uso del Componente

```typescript
import React, { useState } from 'react';
import { View, Button, Modal } from 'react-native';
import LoyaltyQRScanner from './components/LoyaltyQRScanner';

export default function LoyaltyScreen() {
  const [showScanner, setShowScanner] = useState(false);

  const handleScanSuccess = (points: number, tier: string) => {
    console.log('Punti totali:', points);
    console.log('Tier:', tier);
    // Aggiorna UI con nuovi punti
  };

  return (
    <View>
      <Button 
        title="Scansiona QR Fedeltà" 
        onPress={() => setShowScanner(true)} 
      />

      <Modal
        visible={showScanner}
        animationType="slide"
        onRequestClose={() => setShowScanner(false)}
      >
        <LoyaltyQRScanner
          onSuccess={handleScanSuccess}
          onClose={() => setShowScanner(false)}
        />
      </Modal>
    </View>
  );
}
```

## 🔒 Sicurezza

Il sistema implementa 5 livelli di sicurezza:

1. ✅ **Token temporaneo**: QR valido solo 3 minuti
2. ✅ **Match userId**: Il QR può essere usato solo dall'utente dell'appuntamento
3. ✅ **Monouso**: Ogni QR può essere scansionato una sola volta
4. ✅ **Transazione atomica**: Previene race conditions
5. ✅ **Verifica appuntamento**: Controlla che l'appuntamento esista e sia completato

## 📊 Formato QR Code

Il QR code contiene un JSON con questa struttura:

```json
{
  "token": "8dfdf7524e337b8e929b2353bec90ea5b67c556a9f806d1a48a09eabfa9ade98",
  "type": "loyalty_checkin",
  "appointmentId": "f8wsbrTM9Z4Ic1Xw6RQu"
}
```

## 🎨 Personalizzazione UI

Puoi personalizzare i colori e lo stile modificando gli `styles` nel componente:

```typescript
const styles = StyleSheet.create({
  // Cambia colore principale
  title: {
    color: '#TUO_COLORE', // Invece di #FFD700
  },
  marker: {
    borderColor: '#TUO_COLORE', // Colore bordo scanner
  },
});
```

## 🧪 Test

### Test Manuale

1. Genera un QR code dalla dashboard admin (`/admin/loyalty-qr`)
2. Apri l'app mobile e vai alla sezione fedeltà
3. Clicca "Scansiona QR"
4. Inquadra il QR mostrato sullo schermo
5. Verifica che il punto venga assegnato

### Possibili Errori

| Errore | Causa | Soluzione |
|--------|-------|-----------|
| "QR non valido o scaduto" | QR più vecchio di 3 minuti | Genera nuovo QR |
| "QR già utilizzato" | QR già scansionato | Genera nuovo QR |
| "QR non valido per questo utente" | userId non corrisponde | Verifica di essere l'utente corretto |
| "Punto fedeltà già rivendicato" | Appuntamento già utilizzato | Normale, non puoi rivendicare 2 volte |

## 📱 Alternative: Expo

Se usi Expo, usa invece:

```bash
expo install expo-camera expo-barcode-scanner
```

```typescript
import { BarCodeScanner } from 'expo-barcode-scanner';

// Nel componente
<BarCodeScanner
  onBarCodeScanned={handleScan}
  style={StyleSheet.absoluteFillObject}
/>
```

---

**Il sistema è pronto! 🎉**

Hai domande? Controlla la documentazione completa in `LOYALTY_QR_SYSTEM.md`
