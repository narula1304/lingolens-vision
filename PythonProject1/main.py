from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse, Response
import uvicorn
from starlette.middleware.cors import CORSMiddleware
import os

from app.utils import setup_model, predict_from_image

# ✅ Initialize FastAPI app
app = FastAPI()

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

# ✅ Run the app manually if needed
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=int(os.environ.get("PORT", 8000)))
