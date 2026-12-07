

import cv2

# Load honey image
image = cv2.imread("honey.jpg")

if image is None:
    print("Image not found!")
    exit()

# Resize image
height, width = image.shape[:2]
new_width = 600
new_height = int(height * new_width / width)
resized = cv2.resize(image, (new_width, new_height))

# Convert to grayscale
gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)

# Remove noise
blurred = cv2.GaussianBlur(gray, (5, 5), 0)

# Display images
cv2.imshow("Original Image", image)
cv2.imshow("Resized Image", resized)
cv2.imshow("Grayscale Image", gray)
cv2.imshow("Blurred Image", blurred)

print("Image preprocessing completed!")

cv2.waitKey(0)
cv2.destroyAllWindows()
