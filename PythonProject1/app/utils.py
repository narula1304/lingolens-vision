import torch
import cv2
import mediapipe as mp
import numpy as np
from torchvision import models, transforms
from PIL import Image
import io
import os

# Render Free Tier Memory Optimizations
torch.set_grad_enabled(False)
torch.set_num_threads(1)
cv2.setNumThreads(1)
cv2.ocl.setUseOpenCL(False)

# Globals to hold model and transform
model = None
class_names = []
transform = None
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# MediaPipe setup
import mediapipe.python.solutions.hands as mp_hands
hands = mp_hands.Hands(static_image_mode=False, max_num_hands=2, min_detection_confidence=0.5)

def setup_model():
    global model, class_names, transform

    model = models.efficientnet_b0(pretrained=False)
    num_classes = 30
    model.classifier[1] = torch.nn.Linear(model.classifier[1].in_features, num_classes)

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    checkpoint_path = os.path.join(base_dir, "best_efficientnet_isl_model.pth")

    if not os.path.exists(checkpoint_path):
        raise FileNotFoundError(f"Model file not found at: {checkpoint_path}")

    checkpoint = torch.load(checkpoint_path, map_location=device)
    model.load_state_dict(checkpoint["model_state_dict"])
    class_names = checkpoint["class_names"]

    model = model.to(device)
    model.eval()

    transform = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406],
                             [0.229, 0.224, 0.225])
    ])

def predict_from_image(image_bytes):
    global model, class_names, transform

    if model is None:
        setup_model()


    np_img = np.frombuffer(image_bytes, np.uint8)
    frame = cv2.imdecode(np_img, cv2.IMREAD_COLOR)
    image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(image_rgb)

    if results.multi_hand_landmarks:
        h, w, _ = frame.shape
        x_min, y_min, x_max, y_max = w, h, 0, 0

        for hand_landmarks in results.multi_hand_landmarks:
            for lm in hand_landmarks.landmark:
                x, y = int(lm.x * w), int(lm.y * h)
                x_min = min(x, x_min)
                y_min = min(y, y_min)
                x_max = max(x, x_max)
                y_max = max(y, y_max)

        pad = 30
        x_min = max(x_min - pad, 0)
        y_min = max(y_min - pad, 0)
        x_max = min(x_max + pad, w)
        y_max = min(y_max + pad, h)

        cropped_hand = frame[y_min:y_max, x_min:x_max]
        if cropped_hand.size == 0:
            return None, 0.0

        pil_img = Image.fromarray(cv2.cvtColor(cropped_hand, cv2.COLOR_BGR2RGB))
        input_tensor = transform(pil_img).unsqueeze(0).to(device)

        with torch.no_grad():
            outputs = model(input_tensor)
            probs = torch.nn.functional.softmax(outputs[0], dim=0)
            pred_index = torch.argmax(probs).item()
            confidence = probs[pred_index].item()

        return class_names[pred_index], confidence
    else:
        return None, 0.0
