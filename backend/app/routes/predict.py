from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from PIL import Image
import torch
import io
import os
from torchvision import transforms
import timm  # Use timm for the models

# =========================
# ⚙️ Paths & Device
# =========================
from app.config import ENV_FILE
from dotenv import load_dotenv

load_dotenv(ENV_FILE)  # so the optional MODEL2_DIR can come from backend/.env

# Repo root (parent of backend/); weights default to ai/model2/weights/
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
MODEL2_DIR = os.getenv("MODEL2_DIR") or os.path.join(REPO_ROOT, "ai", "model2", "weights")
GLOBAL_MODEL_PATH = os.path.join(MODEL2_DIR, "food_model_final.pth")
ALGERIAN_MODEL_PATH = os.path.join(MODEL2_DIR, "food_model_algerian_v3.pth")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# =========================
# ⚙️ Labels
# =========================
algerian_labels1 = [
    "chakhchouka",
    "chekchoukha",
    "couscous",
    "lham hlou",
    "mtaoem",
    "rachta",
    "tajine"
]

# Food-101 label names, in the dataset's own label order (copied from the
# Hugging Face "food101" ClassLabel). This replaces load_dataset("food101"),
# which downloaded the whole dataset at startup just to read these names.
food101_labels = [
    "apple_pie", "baby_back_ribs", "baklava", "beef_carpaccio", "beef_tartare",
    "beet_salad", "beignets", "bibimbap", "bread_pudding", "breakfast_burrito",
    "bruschetta", "caesar_salad", "cannoli", "caprese_salad", "carrot_cake",
    "ceviche", "cheesecake", "cheese_plate", "chicken_curry", "chicken_quesadilla",
    "chicken_wings", "chocolate_cake", "chocolate_mousse", "churros", "clam_chowder",
    "club_sandwich", "crab_cakes", "creme_brulee", "croque_madame", "cup_cakes",
    "deviled_eggs", "donuts", "dumplings", "edamame", "eggs_benedict",
    "escargots", "falafel", "filet_mignon", "fish_and_chips", "foie_gras",
    "french_fries", "french_onion_soup", "french_toast", "fried_calamari", "fried_rice",
    "frozen_yogurt", "garlic_bread", "gnocchi", "greek_salad", "grilled_cheese_sandwich",
    "grilled_salmon", "guacamole", "gyoza", "hamburger", "hot_and_sour_soup",
    "hot_dog", "huevos_rancheros", "hummus", "ice_cream", "lasagna",
    "lobster_bisque", "lobster_roll_sandwich", "macaroni_and_cheese", "macarons", "miso_soup",
    "mussels", "nachos", "omelette", "onion_rings", "oysters",
    "pad_thai", "paella", "pancakes", "panna_cotta", "peking_duck",
    "pho", "pizza", "pork_chop", "poutine", "prime_rib",
    "pulled_pork_sandwich", "ramen", "ravioli", "red_velvet_cake", "risotto",
    "samosa", "sashimi", "scallops", "seaweed_salad", "shrimp_and_grits",
    "spaghetti_bolognese", "spaghetti_carbonara", "spring_rolls", "steak", "strawberry_shortcake",
    "sushi", "tacos", "takoyaki", "tiramisu", "tuna_tartare",
    "waffles",
]
algerian_labels=food101_labels + algerian_labels1
# =========================
# ⚙️ Image transform
# =========================
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225])
])

# =========================
# ⚙️ Load Models
# =========================
# Global Food101 model
print("Loading global model...")
model_global = timm.create_model('efficientnet_b0', pretrained=False, num_classes=len(food101_labels))
state_dict_global = torch.load(GLOBAL_MODEL_PATH, map_location=device)
print(f"Global state_dict keys sample: {list(state_dict_global.keys())[:5]}")
try:
    model_global.load_state_dict(state_dict_global, strict=True)
    print(f"✓ Loaded global model (strict=True)")
except RuntimeError as e:
    error_msg = str(e)[:300]
    print(f"Strict loading failed: {error_msg}...")
    model_global.load_state_dict(state_dict_global, strict=False)
    print(f"✓ Loaded global model (strict=False)")

model_global.to(device)
model_global.eval()

# Algerian model
print("Loading algerian model...")
model_algerian = timm.create_model('efficientnet_b0', pretrained=False, num_classes=len(algerian_labels))
state_dict_algerian = torch.load(ALGERIAN_MODEL_PATH, map_location=device)
print(f"Algerian state_dict keys sample: {list(state_dict_algerian.keys())[:5]}")
try:
    model_algerian.load_state_dict(state_dict_algerian, strict=True)
    print(f"✓ Loaded algerian model (strict=True)")
except RuntimeError as e:
    error_msg = str(e)[:300]
    print(f"Strict loading failed: {error_msg}...")
    model_algerian.load_state_dict(state_dict_algerian, strict=False)
    print(f"✓ Loaded algerian model (strict=False)")

model_algerian.to(device)
model_algerian.eval()

# =========================
# ⚡ FastAPI Router
# =========================
router = APIRouter()

@router.post("/predict")
async def predict(
    file: UploadFile = File(...),
    food_type: str = Form(...)  # "algerian" or "global"
):
    # Choose model and labels
    if food_type == "algerian":
        model = model_algerian
        labels = algerian_labels
    elif food_type == "global":
        model = model_global
        labels = food101_labels
    else:
        raise HTTPException(status_code=400, detail="food_type must be 'algerian' or 'global'")

    # Read & preprocess image
    contents = await file.read()
    img = Image.open(io.BytesIO(contents)).convert("RGB")
    print(f"[DEBUG] Image size before transform: {img.size}")

    img = transform(img).unsqueeze(0).to(device)
    print(f"[DEBUG] Input tensor shape: {img.shape}, device: {img.device}")
    print(f"[DEBUG] Input tensor range: [{img.min():.4f}, {img.max():.4f}]")

    # Prediction
    with torch.no_grad():
        outputs = model(img)
        print(f"[DEBUG] Raw outputs shape: {outputs.shape}")
        print(f"[DEBUG] Raw logits: {outputs}")

        probs = torch.nn.functional.softmax(outputs, dim=1)
        print(f"[DEBUG] Probabilities - min: {probs.min():.4f}, max: {probs.max():.4f}, sum: {probs.sum():.4f}")

        top1_prob, top1_idx = torch.topk(probs, 1)

    idx = top1_idx[0][0].item()
    prob = top1_prob[0][0].item()

    print(f"Prediction: {labels[idx]} → {prob*100:.2f}%")

    return {
        "food_name": labels[idx],
        "confidence": round(prob, 4),
        "food_type": food_type,
    }