from pymongo import MongoClient

# Replace with your MongoDB connection string
client = MongoClient("mongodb://localhost:27017/")  

db = client["career_guidance"]

users_collection = db["users"]
chat_collection = db["chats"]
formdata_collection = db["formdata"]
