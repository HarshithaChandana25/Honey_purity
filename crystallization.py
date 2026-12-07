
import cv2

# Load honey image
image = cv2.imread("honey.jpg")

if image is None:
    print("Image not found!")
    exit()

# Resize image
image = cv2.resize(image, (600, 600))

# Convert to grayscale
gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

# Apply thresholding
_, threshold = cv2.threshold(
    gray, 180, 255, cv2.THRESH_BINARY
)

# Find possible bright regions
contours, _ = cv2.findContours(
    threshold,
    cv2.RETR_EXTERNAL,
    cv2.CHAIN_APPROX_SIMPLE
)

count = 0

for contour in contours:
    area = cv2.contourArea(contour)

    # Ignore very small regions
    if area > 10:
        x, y, w, h = cv2.boundingRect(contour)

        cv2.rectangle(
            image, (x, y), (x + w, y + h),
            (0, 255, 0), 2
        )

        count += 1

print("Possible bright regions:", count)

cv2.imshow("Possible Crystallization Regions", image)
cv2.imshow("Threshold Image", threshold)

cv2.waitKey(0)
cv2.destroyAllWindows()
