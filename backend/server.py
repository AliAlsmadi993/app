from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
from bson import ObjectId


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class MediaItem(BaseModel):
    type: str  # "image" or "video"
    base64: str
    thumbnail: Optional[str] = None  # For videos, we can store a thumbnail

class NoteCreate(BaseModel):
    title: str
    content: str
    media: List[MediaItem] = []

class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    media: Optional[List[MediaItem]] = None

class NoteResponse(BaseModel):
    id: str
    title: str
    content: str
    media: List[MediaItem] = []
    created_at: datetime
    updated_at: datetime

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Notes API is running"}

# Create a new note
@api_router.post("/notes", response_model=NoteResponse)
async def create_note(note: NoteCreate):
    note_dict = {
        "title": note.title,
        "content": note.content,
        "media": [media.dict() for media in note.media],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    result = await db.notes.insert_one(note_dict)
    note_dict["id"] = str(result.inserted_id)
    return NoteResponse(**note_dict)

# Get all notes
@api_router.get("/notes", response_model=List[NoteResponse])
async def get_notes():
    notes = await db.notes.find().sort("created_at", -1).to_list(1000)
    result = []
    for note in notes:
        note["id"] = str(note["_id"])
        del note["_id"]
        result.append(NoteResponse(**note))
    return result

# Get a single note by ID
@api_router.get("/notes/{note_id}", response_model=NoteResponse)
async def get_note(note_id: str):
    try:
        note = await db.notes.find_one({"_id": ObjectId(note_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid note ID")
    
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    note["id"] = str(note["_id"])
    del note["_id"]
    return NoteResponse(**note)

# Update a note
@api_router.put("/notes/{note_id}", response_model=NoteResponse)
async def update_note(note_id: str, note_update: NoteUpdate):
    try:
        existing_note = await db.notes.find_one({"_id": ObjectId(note_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid note ID")
    
    if not existing_note:
        raise HTTPException(status_code=404, detail="Note not found")
    
    update_data = {}
    if note_update.title is not None:
        update_data["title"] = note_update.title
    if note_update.content is not None:
        update_data["content"] = note_update.content
    if note_update.media is not None:
        update_data["media"] = [media.dict() for media in note_update.media]
    
    update_data["updated_at"] = datetime.utcnow()
    
    await db.notes.update_one(
        {"_id": ObjectId(note_id)},
        {"$set": update_data}
    )
    
    updated_note = await db.notes.find_one({"_id": ObjectId(note_id)})
    updated_note["id"] = str(updated_note["_id"])
    del updated_note["_id"]
    return NoteResponse(**updated_note)

# Delete a note
@api_router.delete("/notes/{note_id}")
async def delete_note(note_id: str):
    try:
        result = await db.notes.delete_one({"_id": ObjectId(note_id)})
    except:
        raise HTTPException(status_code=400, detail="Invalid note ID")
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Note not found")
    
    return {"message": "Note deleted successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
