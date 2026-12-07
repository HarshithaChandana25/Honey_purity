
import cv2
import numpy as np
from skimage.feature import graycomatrix, graycoprops

# Load honey image
image = cv2.imread("honey.jpg")

if image is None:
    print("Image not found!")
    exit()

# Convert to grayscale
gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

# Resize image
gray = cv2.resize(gray, (256, 256))

# Calculate GLCM
glcm = graycomatrix(
    gray,
    distances=[1],
    angles=[0],
    levels=256,
    symmetric=True,
    normed=True
)

# Extract texture features
contrast = graycoprops(glcm, "contrast")[0, 0]
homogeneity = graycoprops(glcm, "homogeneity")[0, 0]
energy = graycoprops(glcm, "energy")[0, 0]
correlation = graycoprops(glcm, "correlation")[0, 0]

print("Honey Texture Features")
print("----------------------")
print("Contrast:", round(contrast, 4))
print("Homogeneity:", round(homogeneity, 4))
print("Energy:", round(energy, 4))
print("Correlation:", round(correlation, 4))
