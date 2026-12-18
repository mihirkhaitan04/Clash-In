import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';

/**
 * Embedded LinkedIn Experience Editor so /edit/forms/ URLs open directly inside Clash-In
 * without getting hijacked by the external LinkedIn app.
 * @param {Object} props
 * @param {boolean} props.visible
 * @param {string} props.url
 * @param {string} props.formattedText
 * @param {() => void} props.onClose
 */
export function LinkedInEditorModal({ visible, url, formattedText, onClose }) {
  const [loading, setLoading] = useState(true);
  const [copiedRecently, setCopiedRecently] = useState(false);

  const handleCopy = async () => {
    if (!formattedText) return;
    await Clipboard.setStringAsync(formattedText);
    setCopiedRecently(true);
    setTimeout(() => setCopiedRecently(false), 1800);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            LinkedIn Experience Editor
          </Text>
          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerBtn}
              onPress={() => {
                if (url) Linking.openURL(url);
              }}
            >
              <Text style={styles.headerBtnText}>External</Text>
            </Pressable>
            <Pressable style={[styles.headerBtn, styles.doneBtn]} onPress={onClose}>
              <Text style={styles.doneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.copyBanner}>
          <View style={styles.copyTextWrap}>
            <Text style={styles.copyLabel}>COPIED TO CLIPBOARD — PASTE IN DESCRIPTION:</Text>
            <Text style={styles.copyPreview} numberOfLines={2}>
              {formattedText || 'Sync stats first to copy your Experience line.'}
            </Text>
          </View>
          <Pressable style={styles.copyBtn} onPress={handleCopy}>
            <Text style={styles.copyBtnText}>{copiedRecently ? 'Copied!' : 'Copy'}</Text>
          </Pressable>
        </View>

        <View style={styles.webviewWrap}>
          {loading ? (
            <View style={styles.loaderOverlay}>
              <ActivityIndicator size="large" color="#3b82f6" />
              <Text style={styles.loaderText}>Loading LinkedIn Experience form...</Text>
            </View>
          ) : null}
          {visible && url ? (
            <WebView
              source={{ uri: url }}
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              onLoadStart={() => setLoading(true)}
              onLoadEnd={() => setLoading(false)}
            />
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1020',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    backgroundColor: '#111827',
    gap: 8,
  },
  title: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerBtnText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  doneBtn: {
    backgroundColor: '#2563eb',
  },
  doneBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  copyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#172033',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    gap: 10,
  },
  copyTextWrap: {
    flex: 1,
  },
  copyLabel: {
    color: '#93c5fd',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  copyPreview: {
    color: '#e2e8f0',
    fontSize: 12,
    marginTop: 2,
  },
  copyBtn: {
    backgroundColor: '#16a34a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  copyBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  webviewWrap: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loaderOverlay: {
    position: 'absolute',
    top: 24,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
    gap: 8,
  },
  loaderText: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '600',
  },
});
