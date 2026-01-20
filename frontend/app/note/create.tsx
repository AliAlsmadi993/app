import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Video, ResizeMode } from 'expo-av';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface MediaItem {
  type: 'image' | 'video';
  base64: string;
  uri: string;
}

export default function CreateNoteScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [saving, setSaving] = useState(false);

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'الأذونات مطلوبة',
        'نحتاج إلى إذن للوصول إلى الصور والفيديوهات'
      );
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setMedia((prev) => [
            ...prev,
            {
              type: 'image',
              base64: asset.base64!,
              uri: asset.uri,
            },
          ]);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('خطأ', 'فشل اختيار الصورة');
    }
  };

  const pickVideo = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 0.5,
        base64: true,
        videoMaxDuration: 60,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setMedia((prev) => [
            ...prev,
            {
              type: 'video',
              base64: asset.base64!,
              uri: asset.uri,
            },
          ]);
        } else {
          Alert.alert('تنبيه', 'الفيديو كبير جداً. يرجى اختيار فيديو أصغر حجماً.');
        }
      }
    } catch (error) {
      console.error('Error picking video:', error);
      Alert.alert('خطأ', 'فشل اختيار الفيديو');
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('الأذونات مطلوبة', 'نحتاج إلى إذن للوصول إلى الكاميرا');
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          setMedia((prev) => [
            ...prev,
            {
              type: 'image',
              base64: asset.base64!,
              uri: asset.uri,
            },
          ]);
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('خطأ', 'فشل التقاط الصورة');
    }
  };

  const removeMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim() && media.length === 0) {
      Alert.alert('تنبيه', 'الرجاء إضافة عنوان أو محتوى أو وسائط');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          media: media.map((m) => ({
            type: m.type,
            base64: m.base64,
          })),
        }),
      });

      if (response.ok) {
        router.back();
      } else {
        throw new Error('Failed to save note');
      }
    } catch (error) {
      console.error('Error saving note:', error);
      Alert.alert('خطأ', 'فشل حفظ الملاحظة');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => router.back()}
          >
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ملاحظة جديدة</Text>
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.saveButtonText}>حفظ</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TextInput
            style={styles.titleInput}
            placeholder="العنوان"
            placeholderTextColor="#666"
            value={title}
            onChangeText={setTitle}
            textAlign="right"
          />

          <TextInput
            style={styles.contentInput}
            placeholder="اكتب ملاحظتك هنا..."
            placeholderTextColor="#666"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            textAlign="right"
          />

          {media.length > 0 && (
            <View style={styles.mediaContainer}>
              <Text style={styles.mediaSectionTitle}>الوسائط ({media.length})</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {media.map((item, index) => (
                  <View key={index} style={styles.mediaItem}>
                    {item.type === 'image' ? (
                      <Image
                        source={{ uri: item.uri }}
                        style={styles.mediaPreview}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.videoPreview}>
                        <Video
                          source={{ uri: item.uri }}
                          style={styles.mediaPreview}
                          resizeMode={ResizeMode.COVER}
                          shouldPlay={false}
                          isLooping={false}
                        />
                        <View style={styles.videoOverlay}>
                          <Ionicons name="play-circle" size={40} color="#fff" />
                        </View>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.removeMediaButton}
                      onPress={() => removeMedia(index)}
                    >
                      <Ionicons name="close-circle" size={24} color="#ff4444" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </ScrollView>

        <View style={styles.toolbar}>
          <TouchableOpacity style={styles.toolButton} onPress={pickImage}>
            <Ionicons name="image-outline" size={26} color="#6366f1" />
            <Text style={styles.toolButtonText}>صورة</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={pickVideo}>
            <Ionicons name="videocam-outline" size={26} color="#6366f1" />
            <Text style={styles.toolButtonText}>فيديو</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={takePhoto}>
            <Ionicons name="camera-outline" size={26} color="#6366f1" />
            <Text style={styles.toolButtonText}>كاميرا</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  titleInput: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
    paddingVertical: 8,
  },
  contentInput: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
    minHeight: 200,
  },
  mediaContainer: {
    marginTop: 24,
  },
  mediaSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#888',
    marginBottom: 12,
    textAlign: 'right',
  },
  mediaItem: {
    marginRight: 12,
    position: 'relative',
  },
  mediaPreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#222',
  },
  videoPreview: {
    position: 'relative',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 12,
  },
  removeMediaButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: '#222',
    backgroundColor: '#0f0f0f',
  },
  toolButton: {
    alignItems: 'center',
    padding: 8,
  },
  toolButtonText: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
  },
});
