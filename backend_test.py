#!/usr/bin/env python3
"""
Backend API Testing for Notes App
Tests all CRUD operations for the Notes API
"""

import requests
import json
import base64
from datetime import datetime
import sys
import os

# Get backend URL from frontend .env file
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                    return line.split('=')[1].strip()
    except:
        pass
    return "https://media-notes-3.preview.emergentagent.com"

BASE_URL = get_backend_url()
API_BASE = f"{BASE_URL}/api"

print(f"Testing Notes API at: {API_BASE}")

# Test data
SAMPLE_IMAGE_BASE64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

def test_api_root():
    """Test API root endpoint"""
    print("\n=== Testing API Root ===")
    try:
        response = requests.get(f"{API_BASE}/")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        return response.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_create_note_without_media():
    """Test creating a note without media"""
    print("\n=== Testing Create Note (No Media) ===")
    try:
        note_data = {
            "title": "My First Note",
            "content": "This is a test note without any media attachments.",
            "media": []
        }
        
        response = requests.post(f"{API_BASE}/notes", json=note_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Created note ID: {result['id']}")
            print(f"Title: {result['title']}")
            print(f"Content: {result['content']}")
            print(f"Media count: {len(result['media'])}")
            return result['id']
        else:
            print(f"Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_create_note_with_media():
    """Test creating a note with media"""
    print("\n=== Testing Create Note (With Media) ===")
    try:
        note_data = {
            "title": "Note with Image",
            "content": "This note contains an image attachment.",
            "media": [
                {
                    "type": "image",
                    "base64": SAMPLE_IMAGE_BASE64
                }
            ]
        }
        
        response = requests.post(f"{API_BASE}/notes", json=note_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Created note ID: {result['id']}")
            print(f"Title: {result['title']}")
            print(f"Media count: {len(result['media'])}")
            print(f"Media type: {result['media'][0]['type'] if result['media'] else 'None'}")
            return result['id']
        else:
            print(f"Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_get_all_notes():
    """Test getting all notes"""
    print("\n=== Testing Get All Notes ===")
    try:
        response = requests.get(f"{API_BASE}/notes")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            notes = response.json()
            print(f"Total notes: {len(notes)}")
            
            if notes:
                print("First note details:")
                print(f"  ID: {notes[0]['id']}")
                print(f"  Title: {notes[0]['title']}")
                print(f"  Created: {notes[0]['created_at']}")
                
                # Check if sorted by created_at desc
                if len(notes) > 1:
                    first_date = datetime.fromisoformat(notes[0]['created_at'].replace('Z', '+00:00'))
                    second_date = datetime.fromisoformat(notes[1]['created_at'].replace('Z', '+00:00'))
                    print(f"Sorted correctly: {first_date >= second_date}")
                    
            return notes
        else:
            print(f"Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_get_single_note(note_id):
    """Test getting a single note by ID"""
    print(f"\n=== Testing Get Single Note (ID: {note_id}) ===")
    try:
        response = requests.get(f"{API_BASE}/notes/{note_id}")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            note = response.json()
            print(f"Note ID: {note['id']}")
            print(f"Title: {note['title']}")
            print(f"Content: {note['content']}")
            print(f"Media count: {len(note['media'])}")
            return note
        else:
            print(f"Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_get_invalid_note():
    """Test getting a note with invalid ID"""
    print("\n=== Testing Get Invalid Note ===")
    try:
        invalid_id = "invalid_id_123"
        response = requests.get(f"{API_BASE}/notes/{invalid_id}")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        return response.status_code == 400  # Should return 400 for invalid ID
        
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_get_nonexistent_note():
    """Test getting a note that doesn't exist"""
    print("\n=== Testing Get Non-existent Note ===")
    try:
        # Use a valid ObjectId format but non-existent
        nonexistent_id = "507f1f77bcf86cd799439011"
        response = requests.get(f"{API_BASE}/notes/{nonexistent_id}")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        return response.status_code == 404  # Should return 404 for not found
        
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_update_note(note_id):
    """Test updating a note"""
    print(f"\n=== Testing Update Note (ID: {note_id}) ===")
    try:
        update_data = {
            "title": "Updated Note Title",
            "content": "This content has been updated with new information.",
            "media": [
                {
                    "type": "image",
                    "base64": SAMPLE_IMAGE_BASE64
                }
            ]
        }
        
        response = requests.put(f"{API_BASE}/notes/{note_id}", json=update_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Updated note ID: {result['id']}")
            print(f"New title: {result['title']}")
            print(f"New content: {result['content']}")
            print(f"Media count: {len(result['media'])}")
            return result
        else:
            print(f"Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_update_invalid_note():
    """Test updating a note with invalid ID"""
    print("\n=== Testing Update Invalid Note ===")
    try:
        invalid_id = "invalid_id_123"
        update_data = {"title": "Should fail"}
        
        response = requests.put(f"{API_BASE}/notes/{invalid_id}", json=update_data)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        return response.status_code == 400  # Should return 400 for invalid ID
        
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_delete_note(note_id):
    """Test deleting a note"""
    print(f"\n=== Testing Delete Note (ID: {note_id}) ===")
    try:
        response = requests.delete(f"{API_BASE}/notes/{note_id}")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Response: {result}")
            return True
        else:
            print(f"Error: {response.text}")
            return False
            
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_delete_invalid_note():
    """Test deleting a note with invalid ID"""
    print("\n=== Testing Delete Invalid Note ===")
    try:
        invalid_id = "invalid_id_123"
        response = requests.delete(f"{API_BASE}/notes/{invalid_id}")
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
        
        return response.status_code == 400  # Should return 400 for invalid ID
        
    except Exception as e:
        print(f"Error: {e}")
        return False

def verify_note_deleted(note_id):
    """Verify that a note has been deleted"""
    print(f"\n=== Verifying Note Deleted (ID: {note_id}) ===")
    try:
        response = requests.get(f"{API_BASE}/notes/{note_id}")
        print(f"Status: {response.status_code}")
        
        return response.status_code == 404  # Should return 404 for deleted note
        
    except Exception as e:
        print(f"Error: {e}")
        return False

def main():
    """Run all tests"""
    print("Starting Notes API Backend Tests")
    print("=" * 50)
    
    test_results = {}
    created_note_ids = []
    
    # Test API root
    test_results['api_root'] = test_api_root()
    
    # Test create note without media
    note_id_1 = test_create_note_without_media()
    test_results['create_note_no_media'] = note_id_1 is not None
    if note_id_1:
        created_note_ids.append(note_id_1)
    
    # Test create note with media
    note_id_2 = test_create_note_with_media()
    test_results['create_note_with_media'] = note_id_2 is not None
    if note_id_2:
        created_note_ids.append(note_id_2)
    
    # Test get all notes
    all_notes = test_get_all_notes()
    test_results['get_all_notes'] = all_notes is not None
    
    # Test get single note (if we have a note ID)
    if created_note_ids:
        note = test_get_single_note(created_note_ids[0])
        test_results['get_single_note'] = note is not None
    
    # Test get invalid note
    test_results['get_invalid_note'] = test_get_invalid_note()
    
    # Test get non-existent note
    test_results['get_nonexistent_note'] = test_get_nonexistent_note()
    
    # Test update note (if we have a note ID)
    if created_note_ids:
        updated_note = test_update_note(created_note_ids[0])
        test_results['update_note'] = updated_note is not None
    
    # Test update invalid note
    test_results['update_invalid_note'] = test_update_invalid_note()
    
    # Test delete note (if we have a note ID to delete)
    if len(created_note_ids) > 1:
        test_results['delete_note'] = test_delete_note(created_note_ids[1])
        
        # Verify note was deleted
        if test_results['delete_note']:
            test_results['verify_deleted'] = verify_note_deleted(created_note_ids[1])
    
    # Test delete invalid note
    test_results['delete_invalid_note'] = test_delete_invalid_note()
    
    # Print summary
    print("\n" + "=" * 50)
    print("TEST SUMMARY")
    print("=" * 50)
    
    passed = 0
    total = 0
    
    for test_name, result in test_results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name}: {status}")
        if result:
            passed += 1
        total += 1
    
    print(f"\nOverall: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed!")
        return 1

if __name__ == "__main__":
    sys.exit(main())