"""Flask backend: serves the website and runs the ResNet50 fundus model."""
import io
from pathlib import Path

import torch
from flask import Flask, jsonify, render_template, request
from PIL import Image, UnidentifiedImageError
from torch import nn
from torchvision import models, transforms

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "../models" / "resnet50.pt"

# Must match the notebook (03_train_model_resnet50.ipynb)
LABELS = ["N", "D", "G", "C", "A", "H", "M", "O"]
LABEL_NAMES = {
    "N": "Normal",
    "D": "Diabetic Retinopathy",
    "G": "Glaucoma",
    "C": "Cataract",
    "A": "Age-related Macular Degeneration",
    "H": "Hypertensive Retinopathy",
    "M": "Pathological Myopia",
    "O": "Other Abnormalities",
}
IMG_SIZE = 384
THRESHOLD = 0.5  # same for every class; tune per class on the validation set for better results

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ---- load model once at startup
model = models.resnet50(weights=None)
model.fc = nn.Linear(model.fc.in_features, len(LABELS))
model.load_state_dict(torch.load(MODEL_PATH, map_location=device, weights_only=True))
model.to(device).eval()


# Same as val_transform in the training notebook
preprocess = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024  # 20 MB per request


def load_image(file_storage):
    try:
        return Image.open(io.BytesIO(file_storage.read())).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise ValueError(f"'{file_storage.filename}' is not a valid image.")
    



def build_eye_result(probs):
    predictions = [
        {
            "code": code,
            "label": LABEL_NAMES[code],
            "probability": float(p),
            "detected": bool(p >= THRESHOLD),
        }
        for code, p in zip(LABELS, probs)
    ]
    predictions.sort(key=lambda x: x["probability"], reverse=True)

    detected = [p for p in predictions if p["detected"]]
    # "Normal" next to a disease is contradictory; keep the disease.
    if any(p["code"] != "N" for p in detected):
        detected = [p for p in detected if p["code"] != "N"]
        for p in predictions:
            if p["code"] == "N":
                p["detected"] = False

    summary = ", ".join(p["label"] for p in detected) if detected else "No condition above threshold"
    return {"summary": summary, "predictions": predictions}


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    left_file = request.files.get("left_eye")
    right_file = request.files.get("right_eye")
    if not left_file or not right_file:
        return jsonify(error="Both 'left_eye' and 'right_eye' images are required."), 400

    try:
        batch = torch.stack([
            preprocess(load_image(left_file)),
            preprocess(load_image(right_file)),
        ]).to(device)
    except ValueError as e:
        return jsonify(error=str(e)), 400

    with torch.inference_mode():
        probs = torch.sigmoid(model(batch)).cpu().numpy()

    return jsonify(left=build_eye_result(probs[0]), right=build_eye_result(probs[1]))


@app.errorhandler(413)
def too_large(_):
    return jsonify(error="Images are too large (max 20 MB total)."), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
