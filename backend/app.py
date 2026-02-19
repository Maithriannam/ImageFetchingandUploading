from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
from redis_config import r

app = Flask(__name__)
CORS(app)

# ✅ Home Route
@app.route("/")
def home():
    return "Backend Running Successfully 🚀"


# ✅ Upload Image API
@app.route("/api/uploadImage", methods=["POST"])
def upload_image():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]

    # Convert image to Base64
    encoded = base64.b64encode(file.read()).decode("utf-8")

    # Auto increment ID
    image_id = r.incr("image_id")

    # Store in Redis
    r.set(f"image:{image_id}", encoded)

    return jsonify({
        "message": "Image Uploaded Successfully",
        "id": image_id
    })


# ✅ Fetch Image API
@app.route("/api/fetchImage/<int:image_id>", methods=["GET"])
def fetch_image(image_id):

    data = r.get(f"image:{image_id}")

    if not data:
        return jsonify({"error": "Image Not Found"}), 404

    return jsonify({
        "id": image_id,
        "image": data
    })


# ✅ Fetch All Images API (Optional)
@app.route("/api/fetchAll", methods=["GET"])
def fetch_all_images():
    keys = r.keys("image:*")

    images = []
    for key in keys:
        img_id = key.split(":")[1]
        images.append({
            "id": img_id,
            "image": r.get(key)
        })

    return jsonify(images)


# ✅ Run Flask Server
if __name__ == "__main__":
    app.run(port=5000, debug=True)
