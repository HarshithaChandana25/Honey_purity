
import cv2
import numpy as np
import joblib

from skimage.feature import graycomatrix, graycoprops

# Load trained model
model = joblib.load("model/honey_model.pkl")

# Enter image path
image_path = input("Enter honey image path: ")

image = cv2.imread(image_path)

if image is None:
    print("Error: Image not found!")
    exit()

# Resize image
image = cv2.resize(image, (256, 256))

# Colour features
hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

blue, green, red = np.mean(image, axis=(0, 1))
hue, saturation, brightness = np.mean(hsv, axis=(0, 1))

# Texture features
gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

glcm = graycomatrix(
    gray,
    distances=[1],
    angles=[0],
    levels=256,
    symmetric=True,
    normed=True
)

contrast = graycoprops(glcm, "contrast")[0, 0]
homogeneity = graycoprops(glcm, "homogeneity")[0, 0]
energy = graycoprops(glcm, "energy")[0, 0]
correlation = graycoprops(glcm, "correlation")[0, 0]

# Prepare features in the same order as training
features = np.array([[
    blue, green, red,
    hue, saturation, brightness,
    contrast, homogeneity, energy, correlation
]])

# Predict adulterant percentage
prediction = model.predict(features)[0]

prediction = np.clip(prediction, 0, 50)

print("\nPredicted adulterant percentage:", round(prediction, 2), "%")

if prediction <= 5:
    print("Result: Low estimated adulteration")
elif prediction <= 20:
    print("Result: Moderate estimated adulteration")
else:
    print("Result: High estimated adulteration")

print("\nNote: This is an experimental visual estimate, not a laboratory purity test.")
