import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface MediaItem {
  type: 'image' | 'video';
  base64: string;
  thumbnail?: string;
}

interface Note {
  id: string;
  title: string;
  content: string;
  media: MediaItem[];
  created_at: string;
  updated_at: string;
}

export default function NotesListScreen() {
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotes = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/notes`);
      if (response.ok) {
        const data = await response.json();
        setNotes(data);
      }
    } catch (error) {
      console.error('Error fetching notes:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotes();
  }, [fetchNotes]);

  const handleDeleteNote = (noteId: string) => {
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
              const response = await fetch(`${API_URL}/api/notes/${noteId}`, {
                method: 'DELETE',
              });
              if (response.ok) {
                setNotes((prev) => prev.filter((note) => note.id !== noteId));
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderNoteItem = ({ item }: { item: Note }) => {
    const firstImage = item.media.find((m) => m.type === 'image');
    const firstVideo = item.media.find((m) => m.type === 'video');
    const mediaCount = item.media.length;

    return (
      <TouchableOpacity
        style={styles.noteCard}
        onPress={() => router.push({ pathname: '/note/[id]', params: { id: item.id } })}
        activeOpacity={0.8}
      >
        <View style={styles.noteContent}>
          <View style={styles.noteHeader}>
            <Text style={styles.noteTitle} numberOfLines={1}>
              {item.title || 'بدون عنوان'}
            </Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteNote(item.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="trash-outline" size={20} color="#ff4444" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.noteText} numberOfLines={2}>
            {item.content || 'لا يوجد محتوى'}
          </Text>
          
          {mediaCount > 0 && (
            <View style={styles.mediaPreviewContainer}>
              {firstImage && (
                <Image
                  source={{ uri: `data:image/jpeg;base64,${firstImage.base64}` }}
                  style={styles.mediaThumbnail}
                  contentFit="cover"
                />
              )}
              {firstVideo && !firstImage && (
                <View style={styles.videoThumbnail}>
                  <Ionicons name="videocam" size={24} color="#fff" />
                </View>
              )}
              {mediaCount > 1 && (
                <View style={styles.mediaCountBadge}>
                  <Text style={styles.mediaCountText}>+{mediaCount - 1}</Text>
                </View>
              )}
            </View>
          )}
          
          <View style={styles.noteFooter}>
            <View style={styles.mediaIcons}>
              {item.media.some((m) => m.type === 'image') && (
                <Ionicons name="image-outline" size={16} color="#888" style={styles.mediaIcon} />
              )}
              {item.media.some((m) => m.type === 'video') && (
                <Ionicons name="videocam-outline" size={16} color="#888" style={styles.mediaIcon} />
              )}
            </View>
            <Text style={styles.noteDate}>{formatDate(item.created_at)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ملاحظاتي</Text>
        <Text style={styles.headerSubtitle}>{notes.length} ملاحظة</Text>
      </View>

      {notes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={80} color="#444" />
          <Text style={styles.emptyText}>لا توجد ملاحظات</Text>
          <Text style={styles.emptySubtext}>اضغط على + لإضافة ملاحظة جديدة</Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          renderItem={renderNoteItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />
          }
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/note/create')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'right',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
    textAlign: 'right',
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#888',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  listContainer: {
    padding: 16,
  },
  noteCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  noteContent: {
    padding: 16,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    textAlign: 'right',
    marginLeft: 12,
  },
  deleteButton: {
    padding: 4,
  },
  noteText: {
    fontSize: 14,
    color: '#aaa',
    lineHeight: 20,
    textAlign: 'right',
    marginBottom: 12,
  },
  mediaPreviewContainer: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'center',
  },
  mediaThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#333',
  },
  videoThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaCountBadge: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  mediaCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mediaIcons: {
    flexDirection: 'row',
  },
  mediaIcon: {
    marginRight: 8,
  },
  noteDate: {
    fontSize: 12,
    color: '#666',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
