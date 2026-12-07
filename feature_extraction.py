
import cv2
import numpy as np

# Load honey image
image = cv2.imread("honey.jpg")

if image is None:
    print("Image not found!")
    exit()

# Resize image
image = cv2.resize(image, (600, 600))

# Convert BGR to HSV
hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

# Extract average colour values
mean_bgr = np.mean(image, axis=(0, 1))
mean_hsv = np.mean(hsv, axis=(0, 1))

print("Honey Colour Features")
print("---------------------")

print("Average Blue:", round(mean_bgr[0], 2))
print("Average Green:", round(mean_bgr[1], 2))
print("Average Red:", round(mean_bgr[2], 2))

print("Average Hue:", round(mean_hsv[0], 2))
print("Average Saturation:", round(mean_hsv[1], 2))
print("Average Brightness:", round(mean_hsv[2], 2))
