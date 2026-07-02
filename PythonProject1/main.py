from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse, Response
import uvicorn
from starlette.middleware.cors import CORSMiddleware
import os
import tempfile
from gtts import gTTS
from fastapi.responses import FileResponse
from pydantic import BaseModel
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv() # Load variables from .env file

from app.utils import setup_model, predict_from_image

# ✅ Initialize FastAPI app
app = FastAPI()

# ✅ Configure Google Gemini API Key
genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))

class SpeakRequest(BaseModel):
    sentence: str
    language: str

class RefineRequest(BaseModel):
    sentence: list[str]
    tense: str
    sentenceType: str
    language: str

# main.py

origins = [
    os.environ.get("FRONTEND_URL", "https://lingolens-vision.vercel.app"),  # ✅ Allow dynamic frontend domain
    "http://localhost:8080",                # ✅ Allow local development
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,         # ✅ Allow only your frontend origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Load model & dependencies at startup
@app.on_event("startup")
async def load_model():
    setup_model()

@app.get("/")
def root():
    return JSONResponse(content={"message": "Lingolens API is running!"})

@app.head("/")
def health_check():
    return Response(status_code=200)

# ✅ Inference endpoint
@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    image_data = await file.read()
    prediction, confidence = predict_from_image(image_data)

    if prediction:
        return {"prediction": prediction, "confidence": round(confidence * 100, 2)}
    else:
        return JSONResponse(content={"error": "No hand detected"}, status_code=400)

@app.post("/speak/")
async def speak(request: SpeakRequest):
    try:
        tts = gTTS(text=request.sentence, lang=request.language)
        
        # Create a temporary file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".mp3")
        temp_file.close()
        
        tts.save(temp_file.name)
        return FileResponse(temp_file.name, media_type="audio/mpeg", filename="speech.mp3")
    except Exception as e:
        return JSONResponse(content={"error": str(e)}, status_code=500)

@app.post("/refine/")
async def refine(request: RefineRequest):
    try:
        raw_sentence = " ".join(request.sentence)
        
        if not os.environ.get("GEMINI_API_KEY"):
            # Fallback if no API key is provided
            return {"corrected_sentence": raw_sentence}
            
        model = genai.GenerativeModel("gemini-1.5-flash")
        prompt = f"Convert these raw sign language words into a grammatically correct {request.language} sentence in the {request.tense} tense as a {request.sentenceType}: '{raw_sentence}'. Return ONLY the corrected sentence."
        
        response = model.generate_content(prompt)
        return {"corrected_sentence": response.text.strip()}
    except Exception as e:
        return JSONResponse(content={"error": str(e)}, status_code=500)

# ✅ Run the app manually if needed
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))
