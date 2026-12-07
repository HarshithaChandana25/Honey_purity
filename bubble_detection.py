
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

# Reduce noise
blurred = cv2.GaussianBlur(gray, (9, 9), 2)

# Detect circular objects
circles = cv2.HoughCircles(
    blurred,
    cv2.HOUGH_GRADIENT,
    dp=1.2,
    minDist=20,
    param1=100,
    param2=30,
    minRadius=3,
    maxRadius=40
)

count = 0

# Draw detected circles
if circles is not None:
    circles = circles[0]

    for circle in circles:
        x, y, radius = map(int, circle)

        cv2.circle(image, (x, y), radius, (0, 255, 0), 2)
        cv2.circle(image, (x, y), 2, (0, 0, 255), 3)

        count += 1

print("Detected circular objects:", count)

cv2.imshow("Bubble Detection", image)
cv2.waitKey(0)
cv2.destroyAllWindows()
