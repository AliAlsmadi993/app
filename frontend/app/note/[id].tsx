import React, { useState, useEffect, useCallback } from 'react';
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
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Video, ResizeMode } from 'expo-av';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface MediaItem {
  type: 'image' | 'video';
  base64: string;
  uri?: string;
}

interface Note {
  id: string;
  title: string;
  content: string;
  media: MediaItem[];
  created_at: string;
  updated_at: string;
}

export default function NoteDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [selectedMediaIndex, setSelectedMediaIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const fetchNote = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/notes/${id}`);
      if (response.ok) {
        const data = await response.json();
        setNote(data);
        setTitle(data.title);
        setContent(data.content);
        setMedia(data.media || []);
      } else {
        throw new Error('Note not found');
      }
    } catch (error) {
      console.error('Error fetching note:', error);
      Alert.alert('خطأ', 'فشل تحميل الملاحظة');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    if (id) {
      fetchNote();
    }
  }, [id, fetchNote]);

  useEffect(() => {
    if (note) {
      const titleChanged = title !== note.title;
      const contentChanged = content !== note.content;
      const mediaChanged = media.length !== note.media.length;
      setHasChanges(titleChanged || contentChanged || mediaChanged);
    }
  }, [title, content, media, note]);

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

  const removeMedia = (index: number) => {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!hasChanges) return;

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/api/notes/${id}`, {
        method: 'PUT',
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
        const updatedNote = await response.json();
        setNote(updatedNote);
        setHasChanges(false);
        Alert.alert('تم الحفظ', 'تم تحديث الملاحظة بنجاح');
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

  const handleDelete = () => {
    Alert.alert(
      'حذف الملاحظة',
      'هل أنت متأكد من حذف هذه الملاحظة؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_URL}/api/notes/${id}`, {
                method: 'DELETE',
              });
              if (response.ok) {
                router.back();
              }
            } catch (error) {
              console.error('Error deleting note:', error);
              Alert.alert('خطأ', 'فشل حذف الملاحظة');
            }
          },
        },
      ]
    );
  };

  const getMediaUri = (item: MediaItem) => {
    if (item.uri) return item.uri;
    if (item.type === 'image') {
      return `data:image/jpeg;base64,${item.base64}`;
    }
    return `data:video/mp4;base64,${item.base64}`;
  };

  const openMediaViewer = (index: number) => {
    setSelectedMediaIndex(index);
    setIsPlaying(false);
  };

  const closeMediaViewer = () => {
    setSelectedMediaIndex(null);
    setIsPlaying(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>جاري التحميل...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const selectedMedia = selectedMediaIndex !== null ? media[selectedMediaIndex] : null;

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
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={handleDelete}
            >
              <Ionicons name="trash-outline" size={24} color="#ff4444" />
            </TouchableOpacity>
            {hasChanges && (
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
            )}
          </View>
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
              <View style={styles.mediaGrid}>
                {media.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.mediaItem}
                    onPress={() => openMediaViewer(index)}
                  >
                    {item.type === 'image' ? (
                      <Image
                        source={{ uri: getMediaUri(item) }}
                        style={styles.mediaPreview}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.videoPreview}>
                        <View style={[styles.mediaPreview, styles.videoPlaceholder]}>
                          <Ionicons name="videocam" size={30} color="#888" />
                        </View>
                        <View style={styles.videoOverlay}>
                          <Ionicons name="play-circle" size={36} color="#fff" />
                        </View>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.removeMediaButton}
                      onPress={() => removeMedia(index)}
                    >
                      <Ionicons name="close-circle" size={24} color="#ff4444" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {note && (
            <View style={styles.noteInfo}>
              <Text style={styles.noteInfoText}>
                تم الإنشاء: {new Date(note.created_at).toLocaleDateString('ar-SA')}
              </Text>
              <Text style={styles.noteInfoText}>
                آخر تحديث: {new Date(note.updated_at).toLocaleDateString('ar-SA')}
              </Text>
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
        </View>
      </KeyboardAvoidingView>

      {/* Media Viewer Modal */}
      <Modal
        visible={selectedMediaIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={closeMediaViewer}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={closeMediaViewer}
          >
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
          
          {selectedMedia && (
            <View style={styles.modalContent}>
              {selectedMedia.type === 'image' ? (
                <Image
                  source={{ uri: getMediaUri(selectedMedia) }}
                  style={styles.fullScreenMedia}
                  contentFit="contain"
                />
              ) : (
                <Video
                  source={{ uri: getMediaUri(selectedMedia) }}
                  style={styles.fullScreenMedia}
                  resizeMode={ResizeMode.CONTAIN}
                  shouldPlay={isPlaying}
                  isLooping
                  useNativeControls
                />
              )}
            </View>
          )}
          
          {selectedMedia?.type === 'video' && !isPlaying && (
            <TouchableOpacity
              style={styles.playButton}
              onPress={() => setIsPlaying(true)}
            >
              <Ionicons name="play-circle" size={80} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#888',
    fontSize: 16,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    minHeight: 150,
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
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  mediaItem: {
    position: 'relative',
  },
  mediaPreview: {
    width: 100,
    height: 100,
    borderRadius: 12,
    backgroundColor: '#222',
  },
  videoPreview: {
    position: 'relative',
  },
  videoPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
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
  noteInfo: {
    marginTop: 32,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  noteInfoText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    textAlign: 'right',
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
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  modalContent: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenMedia: {
    width: '100%',
    height: '100%',
  },
  playButton: {
    position: 'absolute',
  },
});
